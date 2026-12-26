//! User-approved source links for storyboard previews and exports.

use super::{Video, FORMATS};
use serde::Deserialize;
use std::{
    collections::HashMap,
    fs,
    path::{Path, PathBuf},
    time::Duration,
};
use tauri::{AppHandle, Manager};
use tauri_plugin_dialog::DialogExt;

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Source {
    pub(crate) file: String,
    pub(crate) bytes: u64,
    pub(crate) relative: Option<String>,
    pub(crate) frame: usize,
    pub(crate) time_us: i64,
    #[serde(default)]
    pub(crate) offset_us: i64,
}

// Only the native file chooser grants access. Paths are never taken from an imported project.
type Links = HashMap<String, PathBuf>;

/// Returns a stable lookup key from file `name`, size in `bytes` and optional `relative` path.
pub(crate) fn key(name: &str, bytes: u64, relative: Option<&str>) -> String {
    serde_json::to_string(&(name, bytes, relative)).unwrap()
}

/// Returns the link cache path for `app` when its data directory is available.
fn link_file(app: &AppHandle) -> Option<PathBuf> {
    Some(
        app.path()
            .app_local_data_dir()
            .ok()?
            .join("video-links.json"),
    )
}

/// Reads approved paths for `app`, returning an empty map on failure.
fn links(app: &AppHandle) -> Links {
    link_file(app)
        .and_then(|p| fs::read(p).ok())
        .and_then(|b| serde_json::from_slice(&b).ok())
        .unwrap_or_default()
}

/// Records approved `path`, size in `bytes` and optional `relative` path for `app`. Returns unit.
pub(super) fn remember(app: &AppHandle, path: &Path, bytes: u64, relative: Option<&str>) {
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

/// Returns whether the file at `path` still matches the recorded `source`.
pub(crate) fn matches_source(path: &Path, source: &Source) -> bool {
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

/// Returns the verified path for `source`, prompting via `app` with `label` if necessary.
pub(crate) fn locate_source(
    app: &AppHandle,
    label: &str,
    source: &Source,
) -> Result<PathBuf, String> {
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
/// Resolves `source` via `app` and picker `label`, returning an error if binding `token` fails.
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
