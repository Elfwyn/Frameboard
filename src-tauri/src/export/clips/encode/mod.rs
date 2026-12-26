//! Cancellable ProRes encoding and output timestamp checks.

use super::{
    io,
    timing::{micros, sec, Index, Range},
};
use std::{path::Path, process::Stdio, time::Duration};

/// Writes `range` from `index` to `dest` while `active` permits. Returns any encoding or I/O
/// error.
pub(super) fn render(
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
    let mut child = crate::media::media_command("ffmpeg")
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
    let probe = crate::media::media_command("ffprobe")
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
