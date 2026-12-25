use base64::{engine::general_purpose::STANDARD, Engine};
use rodio::{buffer::SamplesBuffer, Decoder, OutputStream, OutputStreamBuilder, Sink, Source};
use std::{
    fs,
    io::{BufReader, Read, Write},
    path::{Path, PathBuf},
    process::Stdio,
    sync::Mutex,
    time::Duration,
};

pub(super) fn audio_path(name: &str) -> Result<PathBuf, String> {
    let (stem, format) = name.rsplit_once('.').ok_or("ERR:unknownFormat")?;
    if !matches!(
        format,
        "mp3" | "m4a" | "aac" | "flac" | "wav" | "ogg" | "oga" | "opus" | "aif" | "aiff" | "wma"
    ) {
        return Err("ERR:unknownFormat".into());
    }
    if stem.is_empty()
        || !stem
            .bytes()
            .all(|c| c.is_ascii_alphanumeric() || b"-_".contains(&c))
    {
        return Err("ERR:badFile".into());
    }
    let dir = super::folder().join("audio");
    let file = dir.join(name);
    if dir.is_symlink() || file.is_symlink() {
        return Err("ERR:noLinks".into());
    }
    Ok(file)
}

#[tauri::command]
pub async fn add_audio(name: String, data: String) -> Result<(), String> {
    let file = audio_path(&name)?;
    let bytes = STANDARD.decode(data).map_err(|e| e.to_string())?;
    if bytes.is_empty() || bytes.len() > 70_000_000 {
        return Err("ERR:audioLimit".into());
    }
    fs::create_dir_all(file.parent().unwrap()).map_err(|e| e.to_string())?;
    let mut out = fs::File::create_new(file).map_err(|e| e.to_string())?;
    out.write_all(&bytes).map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn read_audio(name: String) -> Result<String, String> {
    Ok(STANDARD.encode(fs::read(audio_path(&name)?).map_err(|e| e.to_string())?))
}

#[derive(Default)]
pub struct Audio {
    buffer: Option<SamplesBuffer>,
    output: Option<OutputStream>,
    playback: Option<(Sink, f64, f64)>,
}

type State<'a> = tauri::State<'a, Mutex<Audio>>;

// Decode once. The waveform and every subsequent seek share the same sample clock.
#[tauri::command]
pub async fn prepare_audio(name: String, state: State<'_>) -> Result<(f64, Vec<u8>), String> {
    let path = audio_path(&name)?;
    let (buffer, peaks) = tauri::async_runtime::spawn_blocking(move || decode_audio(&path))
        .await
        .map_err(|e| e.to_string())??;
    let length = buffer.total_duration().unwrap().as_secs_f64();
    let mut audio = state.lock().unwrap();
    audio.playback = None;
    audio.buffer = Some(buffer);
    Ok((length, peaks))
}

type Decoded = (SamplesBuffer, Vec<u8>);

fn decode_audio(path: &Path) -> Result<Decoded, String> {
    let file = fs::File::open(path).map_err(|e| e.to_string())?;
    // Honour M4A edit lists (encoder delay and end padding) when FFmpeg is installed.
    let m4a = path.extension().is_some_and(|ext| ext == "m4a");
    if m4a {
        if let Some(result) = ffmpeg_audio(path) {
            return result;
        }
    }
    match Decoder::try_from(file) {
        Ok(decoder) => collect_samples(decoder.channels(), decoder.sample_rate(), decoder),
        Err(_) if !m4a => ffmpeg_audio(path).unwrap_or_else(|| Err("ERR:decoding".into())),
        Err(_) => Err("ERR:decoding".into()),
    }
}

fn ffmpeg_audio(path: &Path) -> Option<Result<Decoded, String>> {
    let mut child = crate::media_command("ffmpeg")
        .args([
            "-nostdin",
            "-v",
            "error",
            "-protocol_whitelist",
            "file",
            "-format_whitelist",
            "mov,aac,asf,ogg,wav,flac,aiff,mp3",
            "-i",
        ])
        .arg(path)
        .args([
            "-map", "0:a:0", "-ac", "2", "-ar", "44100", "-f", "f32le", "pipe:1",
        ])
        .stdout(Stdio::piped())
        .stderr(Stdio::null())
        .spawn()
        .ok()?;
    Some(read_samples(&mut child))
}

fn read_samples(child: &mut std::process::Child) -> Result<Decoded, String> {
    let mut raw = BufReader::new(child.stdout.take().unwrap());
    let samples = std::iter::from_fn(|| {
        let mut bytes = [0; 4];
        raw.read_exact(&mut bytes).ok()?;
        Some(f32::from_le_bytes(bytes))
    });
    let result = collect_samples(2, 44100, samples);
    if result.is_err() {
        let _ = child.kill();
    }
    let status = child.wait().map_err(|e| e.to_string())?;
    if !status.success() && result.is_ok() {
        return Err("ERR:decoding".into());
    }
    result
}

fn collect_samples(
    channels: u16,
    rate: u32,
    decoder: impl Iterator<Item = f32>,
) -> Result<Decoded, String> {
    if channels == 0 || rate < 500 {
        return Err("ERR:decoding".into());
    }
    let mut samples = Vec::new();
    let mut peaks: Vec<u8> = Vec::new();
    let per_second = rate as usize * channels as usize;
    for sample in decoder {
        if samples.len() >= 128 * 1024 * 1024 {
            return Err("ERR:audioLong".into());
        }
        let bin = samples.len() * 500 / per_second;
        let level = (sample.abs() * 255.0) as u8;
        if bin >= peaks.len() {
            peaks.push(level)
        } else {
            peaks[bin] = peaks[bin].max(level)
        }
        samples.push(sample);
    }
    if samples.is_empty() {
        return Err("ERR:decoding".into());
    }
    Ok((SamplesBuffer::new(channels, rate, samples), peaks))
}

#[tauri::command]
pub fn start_audio(start: f64, end: f64, state: State<'_>) -> Result<(), String> {
    let mut audio = state.lock().unwrap();
    let mut buffer = audio.buffer.clone().ok_or("ERR:missingAudio")?;
    if !(0.0..end).contains(&start) || end > buffer.total_duration().unwrap().as_secs_f64() + 0.001
    {
        return Err("ERR:audioTime".into());
    }
    buffer
        .try_seek(Duration::from_secs_f64(start))
        .map_err(|e| e.to_string())?;
    audio.playback = None;
    if audio.output.is_none() {
        let mut output = OutputStreamBuilder::open_default_stream().map_err(|e| e.to_string())?;
        output.log_on_drop(false);
        audio.output = Some(output);
    }
    let sink = Sink::connect_new(audio.output.as_ref().unwrap().mixer());
    sink.append(buffer.take_duration(Duration::from_secs_f64(end - start)));
    audio.playback = Some((sink, start, end));
    Ok(())
}

#[tauri::command]
pub fn audio_position(state: State<'_>) -> Option<f64> {
    let audio = state.lock().unwrap();
    let (sink, start, end) = audio.playback.as_ref()?;
    Some(if sink.empty() {
        *end
    } else {
        (start + sink.get_pos().as_secs_f64()).min(*end)
    })
}

#[tauri::command]
pub fn stop_audio(unload: bool, state: State<'_>) {
    let mut audio = state.lock().unwrap();
    audio.playback = None;
    if unload {
        *audio = Audio::default()
    }
}

#[cfg(test)]
mod tests {
    #[test]
    fn restrict_audio_paths() {
        for file in [
            "../secret.mp3",
            "/tmp/test.mp3",
            "board.json",
            "a/b.mp3",
            ".mp3",
            "../secret.m4a",
            "x.y.wav",
            "no.flac.exe",
        ] {
            assert!(super::audio_path(file).is_err())
        }
        for ext in [
            "mp3", "m4a", "aac", "flac", "wav", "ogg", "oga", "opus", "aiff", "aif", "wma",
        ] {
            assert!(super::audio_path(&format!("audio_0-a.{ext}")).is_ok())
        }
    }

    #[test]
    #[ignore = "generates audio fixtures using FFmpeg"]
    fn audio_formats() {
        use rodio::Source;
        let dir = tempfile::tempdir().unwrap();
        for (ext, codec) in [
            ("mp3", "libmp3lame"),
            ("m4a", "aac"),
            ("m4a", "alac"),
            ("aac", "aac"),
            ("flac", "flac"),
            ("wav", "pcm_s24le"),
            ("ogg", "libvorbis"),
            ("opus", "libopus"),
            ("aiff", "pcm_s16be"),
            ("wma", "wmav2"),
        ] {
            let path = dir.path().join(format!("{codec}.{ext}"));
            let ok = std::process::Command::new("ffmpeg")
                .args([
                    "-nostdin",
                    "-v",
                    "error",
                    "-f",
                    "lavfi",
                    "-i",
                    "sine=frequency=440:sample_rate=48000:duration=1.5",
                    "-ac",
                    "2",
                    "-c:a",
                    codec,
                ])
                .arg(&path)
                .status()
                .unwrap();
            assert!(ok.success(), "{ext}/{codec}");
            let (mut audio, peaks) = super::decode_audio(&path).unwrap();
            let secs = audio.total_duration().unwrap().as_secs_f64();
            println!("{ext}/{codec}: {secs} s");
            assert!((secs - 1.5).abs() < if ext == "m4a" { 0.001 } else { 0.1 });
            assert!((700..800).contains(&peaks.len()));
            assert!(peaks[300..450].iter().all(|v| *v > 5));
            audio.try_seek(std::time::Duration::from_secs(1)).unwrap();
            assert!(audio.take(500).any(|s| s.abs() > 0.03));
        }
    }
}
