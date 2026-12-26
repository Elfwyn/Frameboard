//! Soundtrack decoding and waveform sample collection.

use rodio::{buffer::SamplesBuffer, Decoder, Source};
use std::{
    fs,
    io::{BufReader, Read},
    path::Path,
    process::Stdio,
};

type Decoded = (SamplesBuffer, Vec<u8>);

/// Decodes `path`, returning a playback buffer and peak samples or an error.
pub(super) fn decode_audio(path: &Path) -> Result<Decoded, String> {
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

/// Returns the first audio stream's declared duration in seconds for M4A `path`.
/// Returns None when the probe fails or the stream has no usable duration.
fn m4a_duration(path: &Path) -> Option<f64> {
    let output = crate::media::media_command("ffprobe")
        .args([
            "-v",
            "error",
            "-protocol_whitelist",
            "file",
            "-format_whitelist",
            "mov",
            "-select_streams",
            "a:0",
            "-show_entries",
            "stream=duration",
            "-of",
            "default=nk=1:nw=1",
            "-i",
        ])
        .arg(path)
        .stdin(Stdio::null())
        .stderr(Stdio::null())
        .output()
        .ok()?;
    if !output.status.success() {
        return None;
    }
    let seconds = std::str::from_utf8(&output.stdout)
        .ok()?
        .trim()
        .parse::<f64>()
        .ok()?;
    (seconds.is_finite() && seconds > 0.0).then_some(seconds)
}

/// Tries FFmpeg for `path`, returning the decode result or None when unavailable.
fn ffmpeg_audio(path: &Path) -> Option<Result<Decoded, String>> {
    let mut command = crate::media::media_command("ffmpeg");
    command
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
        .arg(path);
    // FFmpeg 8 can decode the entire final AAC packet, including encoder padding.
    if path.extension().is_some_and(|ext| ext == "m4a") {
        if let Some(seconds) = m4a_duration(path) {
            command.arg("-t").arg(format!("{seconds:.6}"));
        }
    }
    let mut child = command
        .args([
            "-map", "0:a:0", "-ac", "2", "-ar", "44100", "-f", "f32le", "pipe:1",
        ])
        .stdout(Stdio::piped())
        .stderr(Stdio::null())
        .spawn()
        .ok()?;
    Some(read_samples(&mut child))
}

/// Reads PCM from `child`, returning a buffer and waveform or a decode error.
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

/// Groups `decoder` values at sample `rate` across `channels`, returning audio and 2 ms peaks or
/// an error.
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

/// Checks decoding and peak generation across audio formats. Returns unit.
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
        if ext == "m4a" {
            assert_eq!(m4a_duration(&path), Some(1.5), "{ext}/{codec}");
        }
        let (mut audio, peaks) = decode_audio(&path).unwrap();
        let secs = audio.total_duration().unwrap().as_secs_f64();
        println!("{ext}/{codec}: {secs} s");
        assert!((secs - 1.5).abs() < if ext == "m4a" { 0.001 } else { 0.1 });
        assert!((700..800).contains(&peaks.len()));
        assert!(peaks[300..450].iter().all(|v| *v > 5));
        audio.try_seek(std::time::Duration::from_secs(1)).unwrap();
        assert!(audio.take(500).any(|s| s.abs() > 0.03));
    }
}
