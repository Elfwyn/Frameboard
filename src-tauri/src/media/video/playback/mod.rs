//! Session-scoped audio playback for the video scrubber.

use super::{decode::run, Video, BAD};
use rodio::{buffer::SamplesBuffer, OutputStream, OutputStreamBuilder, Sink};

pub(super) struct ClipSound {
    id: String,
    sink: Sink,
    _stream: OutputStream,
}

// Use the same native audio engine as the storyboard, with a separate sink.
// The session ID also prevents a late decode from restarting a paused clip.
/// Controls audio in `app` for `video` and `token`, using playback `id`, position `seek` and the
/// `start` flag. Returns any playback error.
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
        let mut active = video.sound.lock().unwrap();
        if active.as_ref().is_some_and(|s| s.id == id) {
            *active = None
        }
        return Ok(());
    };
    let path = {
        // Serialize opening the device with pause and closing the selected file.
        let source = video.selection.lock().unwrap();
        let path = source
            .as_ref()
            .filter(|s| s.token == token)
            .ok_or(BAD)?
            .path
            .clone();
        if start {
            let mut active = video.sound.lock().unwrap();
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
            state
                .sound
                .lock()
                .unwrap()
                .as_ref()
                .is_some_and(|s| s.id == id)
        })?;
        let (words, _) = pcm.as_chunks::<2>();
        let samples: Vec<_> = words
            .iter()
            .map(|&word| i16::from_le_bytes(word) as f32 / 32768.0)
            .collect();
        if samples.is_empty() {
            return Err(BAD.to_string());
        }
        let active = state.sound.lock().unwrap();
        let audio = active.as_ref().filter(|s| s.id == id).ok_or(BAD)?;
        audio.sink.append(SamplesBuffer::new(2, 44100, samples));
        Ok(())
    })
    .await
    .map_err(|_| BAD)?
}
