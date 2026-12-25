use base64::{engine::general_purpose::STANDARD, Engine};
use rodio::{buffer::SamplesBuffer, OutputStream, OutputStreamBuilder, Sink};
use std::{
    collections::{HashMap, VecDeque},
    fs,
    path::{Path, PathBuf},
    process::Stdio,
    sync::Mutex,
    time::{Duration, Instant, SystemTime},
};
use tauri_plugin_dialog::DialogExt;

const BAD: &str = "ERR:videoError";
const TOOLS: &str = "ERR:videoTools";
pub(super) const FORMATS: &[&str] = &[
    "mp4", "m4v", "mov", "mkv", "webm", "avi", "mpg", "mpeg", "ts", "mts", "m2ts", "flv", "wmv",
    "ogv", "mxf", "3gp", "vob",
];

#[derive(Default)]
pub struct Video(
    Mutex<Option<Selection>>,
    ProbeCache,
    Mutex<Option<ClipSound>>,
    // The scrubber owns one file. The storyboard can have several sources in flight.
    Mutex<HashMap<String, PathBuf>>,
    // One explicitly granted scrubber source, independent of preview and playback.
    Mutex<Option<(String, Version)>>,
);
struct Selection {
    token: String,
    path: PathBuf,
    version: Option<Version>,
}

impl Selection {
    fn new(token: String, path: PathBuf) -> Self {
        Self {
            token,
            version: Version::read(&path),
            path,
        }
    }
}

struct ClipSound {
    id: String,
    sink: Sink,
    _stream: OutputStream,
}

// Reopening a large MKV on a network drive should not scan all its packets again.
// This bounded in-memory cache holds timestamps and chapter metadata only.
#[derive(Clone, PartialEq)]
struct Version(PathBuf, u64, SystemTime);
impl Version {
    fn read(path: &Path) -> Option<Self> {
        let meta = path.metadata().ok()?;
        Some(Self(path.to_owned(), meta.len(), meta.modified().ok()?))
    }
}
#[derive(Default)]
struct ProbeCache(Mutex<VecDeque<(Version, String)>>);
impl ProbeCache {
    fn read(
        &self,
        path: &Path,
        probe: impl FnOnce() -> Result<String, String>,
    ) -> Result<String, String> {
        let Some(version) = Version::read(path) else {
            return probe();
        };
        {
            let mut list = self.0.lock().unwrap();
            if let Some(i) = list.iter().position(|(key, _)| *key == version) {
                let hit = list.remove(i).unwrap();
                list.push_front(hit);
                return Ok(list[0].1.clone());
            }
        }
        let raw = probe()?;
        const LIMIT: usize = 48 * 1024 * 1024;
        if raw.len() <= LIMIT && Version::read(path).as_ref() == Some(&version) {
            let mut list = self.0.lock().unwrap();
            while list.len() >= 12
                || list.iter().map(|(_, data)| data.len()).sum::<usize>() + raw.len() > LIMIT
            {
                list.pop_back();
            }
            list.push_front((version, raw.clone()));
        }
        Ok(raw)
    }
}

// Keep absolute paths native. The webview gets relative names and can only
// activate an entry from the directory chosen in the system file picker.
struct Library {
    token: String,
    root: PathBuf,
    files: Vec<PathBuf>,
}
#[derive(Default)]
pub struct Folder(Mutex<Option<Library>>);

fn scan(root: &Path) -> Result<Vec<PathBuf>, String> {
    let mut pending = vec![root.to_path_buf()];
    let mut files = vec![];
    while let Some(dir) = pending.pop() {
        let entries = match fs::read_dir(&dir) {
            Ok(entries) => entries,
            Err(_) if dir == root => return Err("ERR:emptyFolder".into()),
            Err(_) => continue,
        };
        for entry in entries.flatten() {
            let name = entry.file_name();
            let text = name.to_string_lossy();
            if text.starts_with('.')
                || text.starts_with('@')
                || text == "#recycle"
                || text == "#snapshot"
            {
                continue;
            }
            let Ok(kind) = entry.file_type() else {
                continue;
            };
            let path = entry.path();
            if kind.is_dir() {
                pending.push(path)
            } else if kind.is_file()
                && path
                    .extension()
                    .and_then(|v| v.to_str())
                    .is_some_and(|ext| FORMATS.contains(&ext.to_ascii_lowercase().as_str()))
            {
                files.push(path)
            }
        }
    }
    if files.is_empty() {
        return Err("ERR:emptyFolder".into());
    }
    Ok(files)
}
#[tauri::command]
pub async fn pick_folder(
    app: tauri::AppHandle,
    folder: tauri::State<'_, Folder>,
    token: String,
) -> Result<Option<Vec<String>>, String> {
    let Some(choice) = app.dialog().file().blocking_pick_folder() else {
        return Ok(None);
    };
    let root = choice
        .into_path()
        .map_err(|_| BAD)?
        .canonicalize()
        .map_err(|_| BAD)?;
    let (root, files) =
        tauri::async_runtime::spawn_blocking(move || scan(&root).map(|files| (root, files)))
            .await
            .map_err(|_| BAD)??;
    let names = files
        .iter()
        .map(|file| {
            file.strip_prefix(&root)
                .unwrap()
                .to_string_lossy()
                .replace(std::path::MAIN_SEPARATOR, "/")
        })
        .collect();
    *folder.0.lock().unwrap() = Some(Library { root, files, token });
    Ok(Some(names))
}
#[tauri::command]
pub fn close_folder(folder: tauri::State<'_, Folder>, token: String) {
    let mut state = folder.0.lock().unwrap();
    if state.as_ref().is_some_and(|s| s.token == token) {
        *state = None
    }
}
#[tauri::command]
pub async fn select_title(
    app: tauri::AppHandle,
    folder: tauri::State<'_, Folder>,
    video: tauri::State<'_, Video>,
    library: String,
    index: usize,
    token: String,
) -> Result<u64, String> {
    let (root, chosen) = {
        let lock = folder.0.lock().unwrap();
        let list = lock.as_ref().filter(|s| s.token == library).ok_or(BAD)?;
        (list.root.clone(), list.files.get(index).ok_or(BAD)?.clone())
    };
    let path = chosen.canonicalize().map_err(|_| BAD)?;
    if !path.starts_with(&root) || !path.is_file() {
        return Err(BAD.into());
    }
    let bytes = path.metadata().map_err(|_| BAD)?.len();
    let relative = chosen
        .strip_prefix(&root)
        .ok()
        .map(|p| p.to_string_lossy().replace(std::path::MAIN_SEPARATOR, "/"));
    crate::clips::remember(&app, &path, bytes, relative.as_deref());
    *video.0.lock().unwrap() = Some(Selection::new(token, path));
    Ok(bytes)
}
#[tauri::command]
pub async fn pick_video(
    app: tauri::AppHandle,
    video: tauri::State<'_, Video>,
    token: String,
) -> Result<Option<(String, u64)>, String> {
    let Some(file) = app
        .dialog()
        .file()
        .add_filter("Video", FORMATS)
        .blocking_pick_file()
    else {
        return Ok(None);
    };
    let path = file.into_path().map_err(|_| BAD)?;
    let meta = path.metadata().map_err(|_| BAD)?;
    if !path.is_absolute() || !meta.is_file() {
        return Err(BAD.into());
    }
    let name = path.file_name().ok_or(BAD)?.to_string_lossy().into_owned();
    crate::clips::remember(&app, &path, meta.len(), None);
    *video.0.lock().unwrap() = Some(Selection::new(token, path));
    Ok(Some((name, meta.len())))
}
#[tauri::command]
pub fn close_video(video: tauri::State<'_, Video>, token: String) {
    video.3.lock().unwrap().remove(&token);
    let mut state = video.0.lock().unwrap();
    if state.as_ref().is_some_and(|s| s.token == token) {
        *video.2.lock().unwrap() = None;
        *state = None
    }
}

impl Video {
    pub(super) fn share(&self, source: Option<String>, key: String) -> Result<(), ()> {
        let next = if let Some(token) = source {
            let selected = self.0.lock().unwrap();
            let version = selected
                .as_ref()
                .filter(|s| s.token == token)
                .and_then(|s| s.version.as_ref())
                .ok_or(())?;
            if Version::read(&version.0).as_ref() != Some(version) {
                return Err(());
            }
            Some((key, version.clone()))
        } else {
            None
        };
        *self.4.lock().unwrap() = next;
        Ok(())
    }
    pub(super) fn revoke(&self) {
        self.4.lock().unwrap().take();
    }
    pub(super) fn bind_preview(&self, token: String, path: PathBuf) {
        self.3.lock().unwrap().insert(token, path);
    }
    fn session_path(&self, token: &str) -> Option<PathBuf> {
        self.0
            .lock()
            .unwrap()
            .as_ref()
            .filter(|s| s.token == token)
            .map(|s| s.path.clone())
            .or_else(|| self.granted_path(token))
            .or_else(|| self.3.lock().unwrap().get(token).cloned())
    }

    pub(super) fn granted_path(&self, token: &str) -> Option<PathBuf> {
        let shared = self.4.lock().unwrap();
        let (_, version) = shared.as_ref().filter(|(k, _)| k == token)?;
        (Version::read(&version.0).as_ref() == Some(version)).then(|| version.0.clone())
    }

    pub(super) fn clip_index(
        &self,
        path: &Path,
        active: impl Fn() -> bool,
    ) -> Result<String, String> {
        self.1
            .read(path, || run(path, None, 0, 1, false, None, active))
    }
}

// Both the desktop and local development server use the same fixed FFmpeg profiles.
// Only the native picker can grant a video path to a session.
fn run(
    path: &Path,
    seek: Option<u64>,
    target: i64,
    count: u8,
    capture: bool,
    sound: Option<&mut Vec<u8>>,
    active: impl Fn() -> bool,
) -> Result<String, String> {
    let dir = tempfile::tempdir().map_err(|_| BAD)?;
    let config: serde_json::Value = serde_json::from_str(include_str!("video-args.json")).unwrap();
    let mut cmd = crate::media_command(if seek.is_some() { "ffmpeg" } else { "ffprobe" });
    let groups = if sound.is_some() && seek.is_some() {
        vec!["soundSeek", "input", "sound"]
    } else if seek.is_some() {
        vec![
            "seek",
            "input",
            "output",
            if capture { "capture" } else { "preview" },
        ]
    } else {
        vec!["probe", "input"]
    };
    for group in groups {
        for arg in config[group].as_array().unwrap() {
            match arg.as_str().unwrap() {
                "@file" => cmd.arg(path),
                "@seconds" => cmd.arg(format!("{:.6}", seek.unwrap() as f64 / 1e6)),
                "@count" => cmd.arg(count.clamp(1, 17).to_string()),
                s => cmd.arg(s.replace("@target", &target.to_string())),
            };
        }
    }
    let probe = dir.path().join("index");
    let stdout = if seek.is_none() {
        Stdio::from(fs::File::create(&probe).map_err(|_| BAD)?)
    } else {
        Stdio::null()
    };
    let mut child = cmd
        .current_dir(dir.path())
        .stdin(Stdio::null())
        .stdout(stdout)
        .stderr(Stdio::null())
        .spawn()
        .map_err(|_| TOOLS)?;
    let started = Instant::now();
    loop {
        if let Some(result) = child.try_wait().map_err(|_| BAD)? {
            if !result.success() {
                return Err(BAD.into());
            }
            break;
        }
        if !active() || started.elapsed().as_secs() > if seek.is_none() { 900 } else { 45 } {
            let _ = child.kill();
            let _ = child.wait();
            return Err(BAD.into());
        }
        std::thread::sleep(Duration::from_millis(8));
    }
    if seek.is_none() {
        return fs::read_to_string(probe).map_err(|_| BAD.into());
    }
    if let Some(pcm) = sound {
        *pcm = fs::read(dir.path().join("sound.pcm")).map_err(|_| BAD)?;
        return Ok(String::new());
    }
    let mut frames = Vec::new();
    for entry in fs::read_dir(dir.path()).map_err(|_| BAD)? {
        let path = entry.map_err(|_| BAD)?.path();
        let pts = path
            .file_stem()
            .and_then(|v| v.to_str())
            .and_then(|v| v.parse::<i64>().ok())
            .ok_or(BAD)?;
        frames.push((pts, STANDARD.encode(fs::read(path).map_err(|_| BAD)?)));
    }
    serde_json::to_string(&frames).map_err(|_| BAD.into())
}
#[tauri::command]
pub async fn video_frames(
    app: tauri::AppHandle,
    video: tauri::State<'_, Video>,
    token: String,
    seek: Option<u64>,
    target: i64,
    count: u8,
    capture: bool,
) -> Result<String, String> {
    use tauri::Manager;
    let path = video.session_path(&token).ok_or(BAD)?;
    tauri::async_runtime::spawn_blocking(move || {
        let decode = || {
            run(&path, seek, target, count, capture, None, || {
                app.state::<Video>().session_path(&token).as_ref() == Some(&path)
            })
        };
        if seek.is_none() {
            app.state::<Video>().1.read(&path, decode)
        } else {
            let data = decode()?;
            if app.state::<Video>().session_path(&token).as_ref() != Some(&path) {
                return Err(BAD.into());
            }
            Ok(data)
        }
    })
    .await
    .map_err(|_| BAD)?
}

// Use the same native audio engine as the storyboard, with a separate sink.
// The session ID also prevents a late decode from restarting a paused clip.
#[tauri::command]
pub async fn clip_audio(
    app: tauri::AppHandle,
    video: tauri::State<'_, Video>,
    token: String,
    id: String,
    seek: Option<u64>,
    start: bool,
) -> Result<(), String> {
    use tauri::Manager;
    let Some(at) = seek else {
        let mut active = video.2.lock().unwrap();
        if active.as_ref().is_some_and(|s| s.id == id) {
            *active = None
        }
        return Ok(());
    };
    let path = {
        // Serialize opening the device with pause and closing the selected file.
        let source = video.0.lock().unwrap();
        let path = source
            .as_ref()
            .filter(|s| s.token == token)
            .ok_or(BAD)?
            .path
            .clone();
        if start {
            let mut active = video.2.lock().unwrap();
            let mut stream = OutputStreamBuilder::open_default_stream().map_err(|_| BAD)?;
            stream.log_on_drop(false);
            let sink = Sink::connect_new(stream.mixer());
            *active = Some(ClipSound {
                id: id.clone(),
                sink,
                _stream: stream,
            });
        }
        path
    };
    tauri::async_runtime::spawn_blocking(move || {
        let state = app.state::<Video>();
        let mut pcm = Vec::new();
        run(&path, Some(at), 0, 1, false, Some(&mut pcm), || {
            state.2.lock().unwrap().as_ref().is_some_and(|s| s.id == id)
        })?;
        let samples: Vec<_> = pcm
            .chunks_exact(2)
            .map(|p| i16::from_le_bytes([p[0], p[1]]) as f32 / 32768.0)
            .collect();
        if samples.is_empty() {
            return Err(BAD.to_string());
        }
        let active = state.2.lock().unwrap();
        let audio = active.as_ref().filter(|s| s.id == id).ok_or(BAD)?;
        audio.sink.append(SamplesBuffer::new(2, 44100, samples));
        Ok(())
    })
    .await
    .map_err(|_| BAD)?
}

#[cfg(test)]
mod tests {
    #[test]
    fn sharing_requires_an_explicit_current_selection() {
        use super::{fs, Selection, Video};
        let dir = tempfile::tempdir().unwrap();
        let file = dir.path().join("test.mkv");
        fs::write(&file, "first").unwrap();
        let video = Video::default();
        *video.0.lock().unwrap() = Some(Selection::new("picker".into(), file.clone()));
        assert!(video.share(Some("unknown".into()), "pin".into()).is_err());
        assert_eq!(video.session_path("pin"), None);
        video.share(Some("picker".into()), "pin".into()).unwrap();
        video.0.lock().unwrap().take();
        assert_eq!(video.session_path("pin"), Some(file.clone()));
        fs::write(&file, "changed").unwrap();
        assert_eq!(video.session_path("pin"), None);
        video.revoke();
        assert!(video.4.lock().unwrap().is_none());
    }
    #[test]
    fn probe_cache_checks_file_version() {
        let dir = tempfile::tempdir().unwrap();
        let file = dir.path().join("clip.mkv");
        let cache = super::ProbeCache::default();
        std::fs::write(&file, b"a").unwrap();
        assert_eq!(cache.read(&file, || Ok("first".into())).unwrap(), "first");
        assert_eq!(cache.read(&file, || panic!("cache miss")).unwrap(), "first");
        std::fs::write(&file, b"another version").unwrap();
        assert_eq!(cache.read(&file, || Ok("second".into())).unwrap(), "second");
    }

    #[test]
    fn library_only_lists_video_files() {
        let temp = tempfile::tempdir().unwrap();
        let root = temp.path();
        for sub in ["Staffel 02", "@eaDir", "#recycle", ".hidden"] {
            std::fs::create_dir(root.join(sub)).unwrap();
            std::fs::write(root.join(sub).join("Film.MKV"), []).unwrap();
        }
        #[cfg(unix)]
        std::os::unix::fs::symlink(root, root.join("loop")).unwrap();
        std::fs::write(root.join("cover.jpg"), []).unwrap();
        assert_eq!(
            super::scan(root).unwrap(),
            vec![root.join("Staffel 02/Film.MKV")]
        );
    }
}
