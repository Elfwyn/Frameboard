//! Stream rendered storyboard frames to FFmpeg without staging a sequence on disk.

use crate::{media::media_command, workspace::assets::audio_path};
use std::{
    io::Write,
    path::{Path, PathBuf},
    process::{Child, Stdio},
    sync::Mutex,
};
use tauri::{
    ipc::{InvokeBody, Request},
    AppHandle, Manager,
};
use tauri_plugin_dialog::DialogExt;

const FAILED: &str = "ERR:mp4Failed";
const FPS: usize = 30;

#[derive(Default)]
pub struct Preview(Mutex<Option<Job>>);

struct Encoder(Child);

struct Job {
    encoder: Encoder,
    temp: tempfile::TempPath,
    destination: PathBuf,
    remaining: usize,
}

impl Job {
    fn start(destination: PathBuf, track: Option<&Path>, ticks: usize) -> Result<Self, String> {
        let remaining = ticks.checked_mul(FPS).ok_or("ERR:badBoard")?.div_ceil(100);
        if remaining == 0 {
            return Err("ERR:badBoard".into());
        }
        let temp = tempfile::Builder::new()
            .suffix(".mp4")
            .tempfile_in(destination.parent().ok_or("ERR:badFile")?)
            .map_err(|e| e.to_string())?
            .into_temp_path();
        // Full system installations commonly have x264. The portable LGPL build
        // includes FFmpeg's own MPEG-4 Part 2 encoder instead.
        let encoders = media_command("ffmpeg")
            .args(["-hide_banner", "-encoders"])
            .output()
            .map_err(|_| FAILED)?;
        let h264 = String::from_utf8_lossy(&encoders.stdout)
            .split_whitespace()
            .any(|name| name == "libx264");
        let mut cmd = media_command("ffmpeg");
        cmd.args([
            "-nostdin",
            "-v",
            "error",
            "-y",
            "-f",
            "image2pipe",
            "-framerate",
            &FPS.to_string(),
            "-c:v",
            "mjpeg",
            "-i",
            "pipe:0",
        ]);
        if let Some(path) = track {
            cmd.args([
                "-protocol_whitelist",
                "file",
                "-format_whitelist",
                "mov,aac,asf,ogg,wav,flac,aiff,mp3",
                "-t",
                &format!("{}.{:02}", ticks / 100, ticks % 100),
                "-i",
            ])
            .arg(path)
            .args([
                "-map", "0:v:0", "-map", "1:a:0", "-c:a", "aac", "-b:a", "192k", "-ar", "48000",
                "-ac", "2",
            ]);
        }
        if h264 {
            cmd.args(["-c:v", "libx264", "-preset", "veryfast", "-crf", "18"]);
        } else {
            cmd.args(["-c:v", "mpeg4", "-q:v", "3"]);
        }
        let child = cmd
            .args([
                "-map_metadata",
                "-1",
                "-map_chapters",
                "-1",
                "-pix_fmt",
                "yuv420p",
                "-threads:v",
                "4",
                "-movflags",
                "+faststart",
            ])
            .arg(&temp)
            .stdin(Stdio::piped())
            .stdout(Stdio::null())
            .stderr(Stdio::inherit())
            .spawn()
            .map_err(|_| FAILED)?;
        Ok(Self {
            encoder: Encoder(child),
            temp,
            destination,
            remaining,
        })
    }

    fn write(&mut self, jpeg: &[u8], repeat: usize) -> Result<(), String> {
        if !(1..=FPS).contains(&repeat)
            || repeat > self.remaining
            || !jpeg.starts_with(&[0xff, 0xd8])
        {
            return Err(FAILED.into());
        }
        let pipe = self.encoder.0.stdin.as_mut().ok_or(FAILED)?;
        for _ in 0..repeat {
            pipe.write_all(jpeg).map_err(|_| FAILED)?;
        }
        self.remaining -= repeat;
        Ok(())
    }

    fn finish(mut self) -> Result<(), String> {
        if self.remaining != 0 || !self.encoder.0.wait().map_err(|_| FAILED)?.success() {
            return Err(FAILED.into());
        }
        // Keep any previously saved movie intact until the muxer has closed successfully.
        self.temp
            .persist(&self.destination)
            .map_err(|e| e.error.to_string())
    }
}

impl Drop for Encoder {
    fn drop(&mut self) {
        let _ = self.0.kill();
        let _ = self.0.wait();
    }
}

impl Preview {
    pub fn reset(&self) {
        self.0.lock().unwrap().take();
    }
}

/// Ask for a destination before the frontend starts drawing any frames.
#[tauri::command]
pub async fn begin_preview(
    app: AppHandle,
    name: String,
    audio: Option<String>,
    ticks: usize,
) -> Result<Option<usize>, String> {
    let Some(file) = app
        .dialog()
        .file()
        .add_filter("MP4", &["mp4"])
        .set_file_name(name)
        .blocking_save_file()
    else {
        return Ok(None);
    };
    let mut path = file.into_path().map_err(|_| "ERR:badFile")?;
    if !path
        .extension()
        .is_some_and(|ext| ext.eq_ignore_ascii_case("mp4"))
    {
        path.as_mut_os_string().push(".mp4");
        // The picker did not confirm replacement of this different filename.
        if path.exists() {
            return Err("ERR:mp4Exists".into());
        }
    }
    let track = audio.as_deref().map(audio_path).transpose()?;
    let state = app.state::<Preview>();
    let mut slot = state.0.lock().unwrap();
    if slot.is_some() {
        return Err(FAILED.into());
    }
    *slot = Some(Job::start(path, track.as_deref(), ticks)?);
    Ok(Some(FPS))
}

/// Each call waits for pipe capacity, bounding memory even on a slow encoder.
#[tauri::command]
pub async fn preview_frame(app: AppHandle, request: Request<'_>) -> Result<(), String> {
    let InvokeBody::Raw(data) = request.body() else {
        return Err(FAILED.into());
    };
    let repeat = request
        .headers()
        .get("x-repeat")
        .and_then(|n| n.to_str().ok())
        .and_then(|n| n.parse().ok())
        .ok_or(FAILED)?;
    let jpeg = data.clone();
    tauri::async_runtime::spawn_blocking(move || {
        app.state::<Preview>()
            .0
            .lock()
            .unwrap()
            .as_mut()
            .ok_or(FAILED)?
            .write(&jpeg, repeat)
    })
    .await
    .map_err(|e| e.to_string())?
}

/// Discard an interrupted job or publish a complete file.
#[tauri::command]
pub async fn end_preview(app: AppHandle, save: bool) -> Result<(), String> {
    tauri::async_runtime::spawn_blocking(move || {
        let job = app
            .state::<Preview>()
            .0
            .lock()
            .unwrap()
            .take()
            .ok_or(FAILED)?;
        if save {
            job.finish()?;
        }
        Ok(())
    })
    .await
    .map_err(|e| e.to_string())?
}

#[test]
fn preview_movie_duration_audio_and_cancellation() {
    use std::{fs, process::Command};
    let dir = tempfile::tempdir().unwrap();
    let track = dir.path().join("test.wav");
    assert!(Command::new("ffmpeg")
        .args(["-v", "error", "-f", "lavfi", "-i", "sine=duration=2"])
        .arg(&track)
        .status()
        .unwrap()
        .success());
    let mut jpeg = Vec::new();
    image::codecs::jpeg::JpegEncoder::new(&mut jpeg)
        .encode_image(&image::RgbImage::new(160, 90))
        .unwrap();
    let path = dir.path().join("Vorschau.mp4");
    fs::write(&path, "original").unwrap();
    let mut cancelled = Job::start(path.clone(), None, 100).unwrap();
    cancelled.write(&jpeg, 1).unwrap();
    drop(cancelled);
    assert_eq!(fs::read(&path).unwrap(), b"original");
    assert_eq!(fs::read_dir(dir.path()).unwrap().count(), 2);

    for audio in [None, Some(track.as_path())] {
        let mut job = Job::start(path.clone(), audio, 51).unwrap();
        job.write(&jpeg, 15).unwrap();
        assert!(job.write(&jpeg, 2).is_err());
        job.write(&jpeg, 1).unwrap();
        job.finish().unwrap();
        let probe = Command::new("ffprobe")
            .args(["-v", "error", "-show_streams", "-of", "json"])
            .arg(&path)
            .output()
            .unwrap();
        assert!(probe.status.success());
        let meta: serde_json::Value = serde_json::from_slice(&probe.stdout).unwrap();
        let streams = meta["streams"].as_array().unwrap();
        assert_eq!(streams.len(), if audio.is_some() { 2 } else { 1 });
        assert_eq!(streams[0]["nb_frames"], "16");
        assert_eq!(streams[0]["r_frame_rate"], "30/1");
        if audio.is_some() {
            assert_eq!(streams[1]["codec_name"], "aac");
            let duration: f64 = streams[1]["duration"].as_str().unwrap().parse().unwrap();
            assert!((duration - 0.51).abs() < 0.025);
        }
    }
}
