//! Storyboard soundtrack state, waveform preparation and playback.

mod decode;
use crate::workspace::assets::audio_path;
use decode::decode_audio;
use rodio::{buffer::SamplesBuffer, OutputStream, OutputStreamBuilder, Sink, Source};
use std::{sync::Mutex, time::Duration};

#[derive(Default)]
pub struct Audio {
    buffer: Option<SamplesBuffer>,
    output: Option<OutputStream>,
    playback: Option<(Sink, f64, f64)>,
}

type State<'a> = tauri::State<'a, Mutex<Audio>>;

// Decode once. The waveform and every subsequent seek share the same sample clock.
/// Decodes `name` into `state`, returning seconds and waveform peaks or a decoding error.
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

/// Plays from `start` to `end` in seconds using `state`. Returns any device or playback error.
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

/// Returns the current playhead in seconds for `state`, if available.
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

/// Stops playback in `state` and frees samples when `unload` is set. Returns unit.
#[tauri::command]
pub fn stop_audio(unload: bool, state: State<'_>) {
    let mut audio = state.lock().unwrap();
    audio.playback = None;
    if unload {
        *audio = Audio::default()
    }
}
