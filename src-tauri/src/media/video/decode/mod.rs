//! Fixed FFmpeg profiles for metadata, frames and clip audio.

use super::{Video, BAD, TOOLS};
use base64::{engine::general_purpose::STANDARD, Engine};
use std::{
    fs,
    path::Path,
    process::Stdio,
    time::{Duration, Instant},
};

// Both the desktop and local development server use the same fixed FFmpeg profiles.
// Only the native picker can grant a video path to a session.
/// Probes `path` or decodes `count` frames from `seek` to `target` at `capture` quality.
/// Returns probe text, frame JSON or an empty string after filling `sound` with PCM.
/// Returns an error if decoding fails or `active` signals cancellation.
pub(super) fn run(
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
    let mut cmd = crate::media::media_command(if seek.is_some() { "ffmpeg" } else { "ffprobe" });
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

/// Resolves `token` in `video` through `app`. Returns metadata or `count` frames at `target` from
/// `seek` using `capture` quality, or a decoding error.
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
            app.state::<Video>().probes.read(&path, decode)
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
