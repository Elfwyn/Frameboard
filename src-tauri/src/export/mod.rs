//! Desktop save dialogs and coordination of clip jobs across both entry points.

pub(crate) mod clips;
pub(crate) mod preview;
use crate::media::video::{sources::locate_source, Video};
use base64::{engine::general_purpose::STANDARD, Engine};
use clips::{directory, valid_shots, write_shots, Index, Report, Shot};
use std::{
    fs,
    sync::atomic::{AtomicBool, Ordering},
};
use tauri::{ipc::Channel, AppHandle, Manager};
use tauri_plugin_dialog::DialogExt;

/// Prompts via `app` to save base64 `data` as `name`. Returns success on cancellation or
/// completion.
#[tauri::command]
pub async fn export_file(app: tauri::AppHandle, name: String, data: String) -> Result<(), String> {
    if let Some(path) = app.dialog().file().set_file_name(name).blocking_save_file() {
        let bytes = STANDARD.decode(data).map_err(|e| e.to_string())?;
        fs::write(path.into_path().map_err(|e| e.to_string())?, bytes)
            .map_err(|e| e.to_string())?;
    }
    Ok(())
}

#[derive(Default)]
pub struct Export {
    running: AtomicBool,
    cancel: AtomicBool,
}

impl Export {
    /// Reserves the shared export slot and returns whether this job acquired it.
    pub(crate) fn begin(&self) -> bool {
        if self.running.swap(true, Ordering::AcqRel) {
            return false;
        }
        self.cancel.store(false, Ordering::Relaxed);
        true
    }

    /// Returns whether the current worker can continue after a cancellation check.
    pub(crate) fn active(&self) -> bool {
        !self.cancel.load(Ordering::Relaxed)
    }

    /// Releases the export slot after the worker finishes. Returns unit.
    pub(crate) fn finish(&self) {
        self.running.store(false, Ordering::Release);
    }
}

/// Signals cancellation through export `state`. Returns unit.
#[tauri::command]
pub fn cancel_clips(state: tauri::State<'_, Export>) {
    state.cancel.store(true, Ordering::Relaxed);
}

/// Exports `shots` as `title` via `app`, using `destination` and `locate` dialog labels and a
/// `progress` channel. Returns a report, cancellation or an error.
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
    if !state.begin() {
        return Err("ERR:clipExport".into());
    }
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
        let active = || worker.state::<Export>().active();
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
    state.finish();
    result.map_err(|e| e.to_string())?
}

/// Checks job exclusion and cancellation reset between exports. Returns unit.
#[test]
fn export_slot_lasts_until_worker_finishes() {
    let state = Export::default();
    assert!(state.begin());
    state.cancel.store(true, Ordering::Relaxed);
    assert!(!state.begin());
    assert!(!state.active());
    state.finish();
    assert!(state.begin());
    assert!(state.active());
    state.finish();
}
