use crate::video::{Video, FORMATS};
use serde::{Deserialize, Serialize};
use std::{
    collections::HashMap,
    fs,
    io::Write,
    path::{Path, PathBuf},
    process::Stdio,
    sync::atomic::{AtomicBool, Ordering},
    time::Duration,
};
use tauri::{ipc::Channel, AppHandle, Manager};
use tauri_plugin_dialog::DialogExt;

#[derive(Default)]
pub struct Export {
    running: AtomicBool,
    cancel: AtomicBool,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Shot {
    title: String,
    start_us: i64,
    duration_us: i64,
    transition: String,
    head_us: i64,
    tail_us: i64,
    clips: Vec<Clip>,
}
#[derive(Deserialize)]
struct Clip {
    role: String,
    source: Source,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Source {
    file: String,
    bytes: u64,
    relative: Option<String>,
    frame: usize,
    time_us: i64,
    #[serde(default)]
    offset_us: i64,
}

#[derive(Default, Serialize)]
pub struct Report {
    folder: PathBuf,
    written: usize,
    missing: usize,
    failed: usize,
    short: usize,
    cancelled: bool,
}

// Only the native file chooser grants access. Paths are never taken from an imported project.
type Links = HashMap<String, PathBuf>;
fn key(name: &str, bytes: u64, relative: Option<&str>) -> String {
    serde_json::to_string(&(name, bytes, relative)).unwrap()
}
fn link_file(app: &AppHandle) -> Option<PathBuf> {
    Some(
        app.path()
            .app_local_data_dir()
            .ok()?
            .join("video-links.json"),
    )
}
fn links(app: &AppHandle) -> Links {
    link_file(app)
        .and_then(|p| fs::read(p).ok())
        .and_then(|b| serde_json::from_slice(&b).ok())
        .unwrap_or_default()
}
pub fn remember(app: &AppHandle, path: &Path, bytes: u64, relative: Option<&str>) {
    let Some(file) = link_file(app) else { return };
    let Some(name) = path.file_name().and_then(|v| v.to_str()) else {
        return;
    };
    let mut known = links(app);
    known.insert(key(name, bytes, relative), path.to_path_buf());
    let dir = file.parent().unwrap();
    if fs::create_dir_all(dir).is_ok() {
        if let Ok(mut temp) = tempfile::NamedTempFile::new_in(dir) {
            if serde_json::to_writer(&mut temp, &known).is_ok() {
                let _ = temp.persist(file);
            }
        }
    }
}
fn matches_source(path: &Path, source: &Source) -> bool {
    if !path.is_absolute()
        || path.file_name().and_then(|n| n.to_str()) != Some(source.file.as_str())
    {
        return false;
    }
    // A cold network mount can briefly fail its first metadata lookup.
    for attempt in 0..3 {
        if let Ok(meta) = path.metadata() {
            return meta.is_file() && meta.len() == source.bytes;
        }
        if attempt < 2 {
            std::thread::sleep(Duration::from_millis(150));
        }
    }
    false
}

fn locate_source(app: &AppHandle, label: &str, source: &Source) -> Result<PathBuf, String> {
    let id = key(&source.file, source.bytes, source.relative.as_deref());
    if let Some(path) = links(app).remove(&id).filter(|p| matches_source(p, source)) {
        return Ok(path);
    }
    let path = app
        .dialog()
        .file()
        .set_title(format!("{label} — {}", source.file))
        .add_filter("Video", FORMATS)
        .blocking_pick_file()
        .and_then(|f| f.into_path().ok())
        .ok_or("source_skipped")?;
    if !matches_source(&path, source) {
        return Err("source_name_or_size_mismatch".into());
    }
    remember(app, &path, source.bytes, source.relative.as_deref());
    Ok(path)
}

// Reuse the user-approved export links. An imported board never grants access to a path.
#[tauri::command]
pub async fn preview_source(
    app: AppHandle,
    token: String,
    label: String,
    source: Source,
) -> Result<(), String> {
    tauri::async_runtime::spawn_blocking(move || {
        let path = locate_source(&app, &label, &source)?;
        app.state::<Video>().bind_preview(token, path);
        Ok(())
    })
    .await
    .map_err(|_| "source_skipped")?
}

struct Index {
    path: PathBuf,
    pts: Vec<i64>,
    offset: i64,
    transport: bool,
}
fn micros(s: &str) -> Option<i64> {
    let v = s.parse::<f64>().ok()?;
    (v.is_finite() && v.abs() < 1e10).then(|| (v * 1e6).round() as i64)
}
impl Index {
    // Match video.ts: sort presentation timestamps, ignore discard packets and subtract the container start.
    fn parse(path: PathBuf, raw: &str) -> Result<Self, String> {
        let format = raw
            .lines()
            .find(|line| line.starts_with("format|"))
            .unwrap_or("");
        let offset = format
            .split('|')
            .find_map(|s| micros(s.strip_prefix("start_time=")?))
            .unwrap_or(0);
        let mut pts = vec![];
        for line in raw
            .lines()
            .filter_map(|s| s.strip_prefix("packet|pts_time="))
        {
            let Some((timestamp, flags)) = line.split_once("|flags=") else {
                continue;
            };
            if flags.split('|').next().unwrap_or("").contains('D') {
                continue;
            }
            let time = micros(timestamp).ok_or("invalid_pts")? - offset;
            if time >= 0 {
                pts.push(time)
            }
        }
        pts.sort_unstable();
        if pts.is_empty() || pts.windows(2).any(|p| p[0] == p[1]) {
            return Err("invalid_index".into());
        }
        Ok(Self {
            path,
            pts,
            offset,
            transport: format.contains("format_name=mpegts"),
        })
    }
    fn range(&self, source: &Source, shot: &Shot) -> Result<Range, String> {
        let mark = source.frame.checked_sub(1).ok_or("invalid_mark")?;
        if self.pts.get(mark) != Some(&source.time_us) {
            return Err("frame_time_mismatch".into());
        }
        // Keep the original frame for identity checks. A split can start
        // inside a variable-duration frame, just like preview playback.
        if !(0..=86_400_000_000).contains(&source.offset_us) {
            return Err("invalid_mark".into());
        }
        let target = source.time_us + source.offset_us;
        let mark = self.pts.partition_point(|&t| t <= target) - 1;
        let at = self.pts[mark];
        let start = at - shot.head_us;
        let end = at + shot.duration_us + shot.tail_us;
        let first = self.pts.partition_point(|&t| t <= start).saturating_sub(1);
        let stop = self.pts.partition_point(|&t| t < end);
        let last = *self.pts.last().unwrap();
        let limit = last + self.pts.iter().rev().nth(1).map(|p| last - p).unwrap_or(1);
        let out = self.pts.get(stop).copied().unwrap_or(limit);
        if target >= limit {
            return Err("short_source".into());
        }
        Ok(Range {
            frame: mark + 1,
            start: self.pts[first],
            end: out,
            in_time: at - self.pts[first],
            frames: stop - first,
            mark: mark - first,
            short_head: self.pts[first] > start,
            short_tail: out < end,
            short_body: out < at + shot.duration_us,
        })
    }
}
#[derive(Debug)]
struct Range {
    frame: usize,
    start: i64,
    end: i64,
    in_time: i64,
    frames: usize,
    mark: usize,
    short_head: bool,
    short_tail: bool,
    short_body: bool,
}
fn sec(us: i64) -> String {
    format!("{:.6}", us as f64 / 1e6)
}
fn io(e: std::io::Error) -> String {
    e.to_string()
}

fn render(
    index: &Index,
    range: &Range,
    dest: &Path,
    active: &impl Fn() -> bool,
) -> Result<(), String> {
    // Seek near the cut, decode from the preceding keyframe and trim at the actual PTS.
    let start = index.offset + range.start;
    let end = index.offset + range.end;
    let seek = (range.start - if index.transport { 2_000_000 } else { 1_000 }).max(0);
    let temp = tempfile::Builder::new()
        .suffix(".mov")
        .tempfile_in(dest.parent().unwrap())
        .map_err(io)?;
    if !active() {
        return Err("cancelled".into());
    }
    let mut child = crate::media_command("ffmpeg")
        .args([
            "-nostdin",
            "-v",
            "error",
            "-y",
            "-ss",
            &sec(seek),
            "-copyts",
            "-noaccurate_seek",
            "-protocol_whitelist",
            "file",
            "-format_whitelist",
            "mov,matroska,avi,asf,mpeg,mpegts,flv,ogg,mxf",
            "-i",
        ])
        .arg(&index.path)
        .args([
            "-map",
            "0:V:0",
            "-map",
            "0:a:0?",
            "-map_metadata",
            "-1",
            "-map_chapters",
            "-1",
            "-vf",
            &format!("settb=AVTB,trim=start_pts={start}:end_pts={end},setpts=PTS-STARTPTS"),
            "-af",
            &format!(
                "atrim=start={}:end={},asetpts=PTS-({})/TB,aresample=48000:async=1:first_pts=0",
                sec(start),
                sec(end),
                sec(start)
            ),
            "-fps_mode",
            "passthrough",
            "-enc_time_base:v",
            "1:1000000",
            "-video_track_timescale",
            "1000000",
            "-c:v",
            "prores_ks",
            "-profile:v",
            "2",
            "-pix_fmt",
            "yuv422p10le",
            "-threads:v",
            "4",
            "-c:a",
            "pcm_s24le",
            "-ar",
            "48000",
        ])
        .arg(temp.path())
        .stdin(Stdio::null())
        .stdout(Stdio::null())
        .stderr(Stdio::null())
        .spawn()
        .map_err(|_| "ERR:videoTools")?;
    loop {
        if !active() {
            let _ = child.kill();
            let _ = child.wait();
            return Err("cancelled".into());
        }
        if let Some(status) = child.try_wait().map_err(io)? {
            if !status.success() {
                return Err("encoding_failed".into());
            }
            break;
        }
        std::thread::sleep(Duration::from_millis(80));
    }
    let probe = crate::media_command("ffprobe")
        .args([
            "-v",
            "error",
            "-select_streams",
            "V:0",
            "-show_entries",
            "packet=pts_time",
            "-of",
            "csv=p=0",
        ])
        .arg(temp.path())
        .output()
        .map_err(io)?;
    let times = String::from_utf8_lossy(&probe.stdout);
    if !probe.status.success()
        || times.lines().count() != range.frames
        || times.lines().next().and_then(micros) != Some(0)
        || times.lines().nth(range.mark).and_then(micros) != Some(range.in_time)
    {
        return Err("frame_count_mismatch".into());
    }
    temp.persist_noclobber(dest).map_err(|e| e.to_string())?;
    Ok(())
}

fn label(value: &str) -> String {
    value
        .chars()
        .take(56)
        .map(|c| {
            if c.is_alphanumeric() || " -_".contains(c) {
                c
            } else {
                '_'
            }
        })
        .collect::<String>()
        .trim()
        .to_owned()
}

fn directory(root: &Path, title: &str) -> Result<PathBuf, String> {
    let name = format!("Frameboard - {}", label(title))
        .trim_end_matches([' ', '-'])
        .to_owned();
    for n in 1..=9999 {
        let path = root.join(if n == 1 {
            name.clone()
        } else {
            format!("{name} ({n})")
        });
        match fs::create_dir(&path) {
            Ok(()) => return Ok(path),
            Err(e) if e.kind() == std::io::ErrorKind::AlreadyExists => continue,
            Err(e) => return Err(io(e)),
        }
    }
    Err("ERR:badFile".into())
}

fn cell(value: &str) -> String {
    let safe = value.replace(['\n', '\r'], " ").replace('"', "\"\"");
    let prefix = if safe.trim_start().starts_with(['=', '+', '-', '@']) {
        "'"
    } else {
        ""
    };
    format!("\"{prefix}{safe}\"")
}

fn write_shots(
    root: PathBuf,
    shots: &[Shot],
    resolve: impl Fn(&Source) -> Result<Index, String>,
    active: impl Fn() -> bool,
    progress: impl Fn(usize, usize),
) -> Result<Report, String> {
    let mut report = Report {
        folder: root.clone(),
        ..Report::default()
    };
    let mut csv = fs::File::create_new(root.join("Schnittliste.csv")).map_err(io)?;
    writeln!(csv,"Scene;Title;TimelineStart_s;Duration_s;Transition;HeadRequested_s;TailRequested_s;Role;Source;SourceFrame_1based;SourceMark_s;File;ClipIn_s;ClipOut_s;InFrame_0based;SourceStart_s;SourceEnd_s;Head_s;Tail_s;Status").map_err(io)?;
    let mut indices = HashMap::new();
    let mut current = 0;
    let total = shots.iter().map(|s| s.clips.len()).sum();
    for (i, s) in shots.iter().enumerate() {
        if !active() {
            break;
        }
        let num = format!("{:04}", i + 1);
        let folder = format!("{num} - {}", label(&s.title))
            .trim_end_matches([' ', '-'])
            .to_owned();
        let dir = root.join(&folder);
        fs::create_dir(&dir).map_err(io)?;
        let base = format!(
            "{num};{};{};{};{};{};{}",
            cell(&s.title),
            sec(s.start_us),
            sec(s.duration_us),
            cell(&s.transition),
            sec(s.head_us),
            sec(s.tail_us)
        );
        if s.clips.is_empty() {
            report.missing += 1;
            writeln!(csv, "{base}{}no_video_source", ";".repeat(13)).map_err(io)?;
        }
        for (j, clip) in s.clips.iter().enumerate() {
            if !active() {
                break;
            }
            current += 1;
            progress(current, total);
            let source = &clip.source;
            let file = format!("{num}_{:02}_{}.mov", j + 1, label(&clip.role));
            let id = key(&source.file, source.bytes, source.relative.as_deref());
            let result = (|| -> Result<Range, String> {
                let index = indices
                    .entry(id)
                    .or_insert_with(|| resolve(source))
                    .as_ref()
                    .map_err(Clone::clone)?;
                let range = index.range(source, s)?;
                render(index, &range, &dir.join(&file), &active)?;
                Ok(range)
            })();
            let (frame, at) = result
                .as_ref()
                .map(|r| (r.frame, r.start + r.in_time))
                .unwrap_or((source.frame, source.time_us));
            let prefix = format!(
                "{base};{};{};{};{}",
                cell(&clip.role),
                cell(source.relative.as_deref().unwrap_or(&source.file)),
                frame,
                sec(at)
            );
            match result {
                Ok(r) => {
                    report.written += 1;
                    let head = at - r.start;
                    let tail = r.end - at - s.duration_us;
                    let mut status = vec![];
                    if r.short_head {
                        status.push("short_head")
                    }
                    if r.short_body {
                        status.push("short_source")
                    } else if r.short_tail {
                        status.push("short_tail")
                    }
                    if status.is_empty() {
                        status.push("ok")
                    } else {
                        report.short += 1
                    }
                    writeln!(
                        csv,
                        "{prefix};{};{};{};{};{};{};{};{};{}",
                        cell(&format!("{folder}/{file}")),
                        sec(head),
                        sec(head + s.duration_us.min(r.end - at)),
                        r.mark,
                        sec(r.start),
                        sec(r.end),
                        sec(head),
                        sec(tail.max(0)),
                        status.join("+")
                    )
                    .map_err(io)?;
                }
                Err(e) => {
                    if !active() {
                        break;
                    }
                    report.failed += 1;
                    writeln!(csv, "{prefix}{}{}", ";".repeat(9), cell(&e)).map_err(io)?;
                }
            }
        }
    }
    report.cancelled = !active();
    Ok(report)
}

#[tauri::command]
pub fn cancel_clips(state: tauri::State<'_, Export>) {
    state.cancel.store(true, Ordering::Relaxed);
}

fn valid_shots(shots: &[Shot]) -> bool {
    !shots.iter().any(|s| {
        !(1..=86_400_000_000).contains(&s.duration_us)
            || !(0..=86_400_000_000).contains(&s.head_us)
            || !(0..=s.duration_us).contains(&s.tail_us)
    })
}
// An API export can only use the single pin held by the current scrubber grant.
// Never resolve external paths from the project, the remembered library or a picker.
#[tauri::command]
pub async fn api_clips(
    app: AppHandle,
    shots: Vec<Shot>,
    key: String,
    ticket: String,
) -> Result<serde_json::Value, ()> {
    use crate::local_api::{export_dir, Server};
    if !app.state::<Server>().writable(&ticket) || !valid_shots(&shots) {
        return Err(());
    }
    let path = app.state::<Video>().granted_path(&key).ok_or(())?;
    let state = app.state::<Export>();
    if state.running.swap(true, Ordering::AcqRel) {
        return Err(());
    }
    state.cancel.store(false, Ordering::Relaxed);
    let worker = app.clone();
    let result = tauri::async_runtime::spawn_blocking(move || {
        let active = || {
            worker.state::<Server>().writable(&ticket)
                && !worker.state::<Export>().cancel.load(Ordering::Relaxed)
                && worker.state::<Video>().granted_path(&key).as_ref() == Some(&path)
        };
        if !active() {
            return Err(());
        }
        let dir = directory(&export_dir()?, "Clips").map_err(|_| ())?;
        let report = write_shots(
            dir,
            &shots,
            |src| {
                if !active() || !matches_source(&path, src) {
                    return Err("source_skipped".into());
                }
                let raw = worker.state::<Video>().clip_index(&path, active)?;
                Index::parse(path.clone(), &raw)
            },
            active,
            |_, _| {},
        )
        .map_err(|_| ())?;
        if report.cancelled || !active() {
            return Err(());
        }
        let artifact = report
            .folder
            .file_name()
            .and_then(|n| n.to_str())
            .ok_or(())?;
        Ok(serde_json::json!({
            "artifact": artifact, "written": report.written, "missing": report.missing,
            "failed": report.failed, "short": report.short
        }))
    })
    .await;
    state.running.store(false, Ordering::Release);
    result.map_err(|_| ())?
}

#[tauri::command]
pub async fn export_clips(
    app: AppHandle,
    shots: Vec<Shot>,
    title: String,
    destination: String,
    locate: String,
    progress: Channel<(usize, usize)>,
) -> Result<Option<Report>, String> {
    if !valid_shots(&shots) {
        return Err("ERR:badBoard".into());
    }
    let state = app.state::<Export>();
    if state.running.swap(true, Ordering::AcqRel) {
        return Err("ERR:clipExport".into());
    }
    state.cancel.store(false, Ordering::Relaxed);
    let worker = app.clone();
    let result = tauri::async_runtime::spawn_blocking(move || {
        let Some(pick) = worker
            .dialog()
            .file()
            .set_title(destination)
            .blocking_pick_folder()
        else {
            return Ok(None);
        };
        let base = pick.into_path().map_err(|_| "ERR:badFile")?;
        let active = || !worker.state::<Export>().cancel.load(Ordering::Relaxed);
        if !active() {
            return Ok(None);
        }
        let root = directory(&base, &title)?;
        write_shots(
            root,
            &shots,
            |source| {
                let path = locate_source(&worker, &locate, source)?;
                let raw = worker.state::<Video>().clip_index(&path, active)?;
                Index::parse(path, &raw)
            },
            active,
            |n, total| {
                let _ = progress.send((n, total));
            },
        )
        .map(Some)
    })
    .await;
    state.running.store(false, Ordering::Release);
    result.map_err(|e| e.to_string())?
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::process::Command;
    fn scene(frame: usize, at: i64) -> Shot {
        Shot {
            title: "Train / Station".into(),
            start_us: 0,
            duration_us: 600_000,
            head_us: 200_000,
            tail_us: 400_000,
            transition: "Überblendung".into(),
            clips: vec![Clip {
                role: "main".into(),
                source: Source {
                    file: "train.mkv".into(),
                    relative: None,
                    frame,
                    time_us: at,
                    offset_us: 0,
                    bytes: 0,
                },
            }],
        }
    }
    #[test]
    fn presentation_order_and_short_handles() {
        let idx=Index::parse("test".into(),"packet|pts_time=1.500|flags=K__\npacket|pts_time=1.400|flags=___\npacket|pts_time=1.600|flags=__D\npacket|pts_time=1.750|flags=___\nformat|format_name=mpegts|start_time=1.400").unwrap();
        let s = scene(2, 100_000);
        let r = idx.range(&s.clips[0].source, &s).unwrap();
        assert_eq!((r.start, r.end, r.frames, r.mark), (0, 600_000, 3, 1));
        assert!(r.short_head && r.short_body);
        let mut split = scene(1, 0);
        split.clips[0].source.offset_us = 360_000;
        let r = idx.range(&split.clips[0].source, &split).unwrap();
        assert_eq!((r.frame, r.start + r.in_time), (3, 350_000));
        assert!(idx.range(&scene(3, 100_000).clips[0].source, &s).is_err());
    }
    #[test]
    fn nonzero_stream_offset_with_variable_timestamps() {
        let tmp = tempfile::tempdir().unwrap();
        let src = tmp.path().join("stream.ts");
        assert!(Command::new("ffmpeg")
            .args([
                "-v",
                "error",
                "-f",
                "lavfi",
                "-i",
                "testsrc2=size=160x90:rate=24000/1001:duration=5",
                "-vf",
                "select=not(eq(mod(n\\,5)\\,3))",
                "-fps_mode",
                "vfr",
                "-c:v",
                "libx264",
                "-g",
                "12",
                "-f",
                "mpegts"
            ])
            .arg(&src)
            .status()
            .unwrap()
            .success());
        let raw = Video::default().clip_index(&src, || true).unwrap();
        let idx = Index::parse(src, &raw).unwrap();
        assert!(idx.transport && idx.offset > 0);
        let s = scene(59, idx.pts[58]);
        let range = idx.range(&s.clips[0].source, &s).unwrap();
        let output = tmp.path().join("clip.mov");
        render(&idx, &range, &output, &|| true).unwrap();
        assert!(range.in_time >= 200_000);
        assert!(output.exists());
        let cancelled = tmp.path().join("cancelled.mov");
        assert!(render(&idx, &range, &cancelled, &|| false).is_err());
        assert!(!cancelled.exists());
    }
    #[test]
    fn export_prores_with_handles() {
        for audio in [false, true] {
            let tmp = tempfile::tempdir().unwrap();
            let src = tmp.path().join("train.mkv");
            let mut make = Command::new("ffmpeg");
            make.args([
                "-v",
                "error",
                "-f",
                "lavfi",
                "-i",
                "testsrc2=size=160x90:rate=25:duration=3",
            ]);
            if audio {
                make.args([
                    "-f",
                    "lavfi",
                    "-i",
                    "sine=frequency=440:duration=3",
                    "-c:a",
                    "pcm_s16le",
                ]);
            }
            assert!(make
                .args(["-c:v", "libx264", "-g", "50"])
                .arg(&src)
                .status()
                .unwrap()
                .success());
            let s = scene(26, 1_000_000);
            let mut other = scene(1, 0);
            other.clips.clear();
            let out = directory(tmp.path(), "Test").unwrap();
            assert_ne!(out, directory(tmp.path(), "Test").unwrap());
            let result = write_shots(
                out.clone(),
                &[other, s, scene(26, 1_111_111)],
                |_| {
                    let raw = Video::default().clip_index(&src, || true)?;
                    Index::parse(src.clone(), &raw)
                },
                || true,
                |_, _| {},
            )
            .unwrap();
            let csv = fs::read_to_string(out.join("Schnittliste.csv")).unwrap();
            assert_eq!(
                (result.written, result.missing, result.failed, result.short),
                (1, 1, 1, 0),
                "{csv}"
            );
            assert!(csv.lines().all(|l| l.split(';').count() == 20));
            assert!(csv.contains(";0.200000;0.800000;5;0.800000;2.000000;0.200000;0.400000;ok"));
            let mov = out.join("0002 - Train _ Station/0002_01_main.mov");
            let probe = Command::new("ffprobe")
                .args([
                    "-v",
                    "error",
                    "-show_entries",
                    "stream=codec_name,nb_frames,duration",
                    "-of",
                    "compact",
                ])
                .arg(mov)
                .output()
                .unwrap();
            let info = String::from_utf8_lossy(&probe.stdout);
            assert!(
                info.contains("prores")
                    && info.contains("nb_frames=30")
                    && info.contains("duration=1.200000"),
                "{info}"
            );
            assert_eq!(info.contains("pcm_s24le"), audio);
        }
    }
}
