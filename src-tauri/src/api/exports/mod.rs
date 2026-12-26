//! Ticket-checked exports to application-selected workspace destinations.

use super::{discovery::secret, Server};
use crate::{
    export::{
        clips::{directory, valid_shots, write_shots, Index, Shot},
        Export,
    },
    media::video::{sources::matches_source, Video},
};
use base64::Engine;
use std::{fs, io::Write, path::PathBuf};
use tauri::{AppHandle, Manager};

// Export names are application-generated. The HTTP client never supplies
// filenames or destinations, and cannot retrieve files through this command.
/// Returns the dedicated workspace export directory or an access error.
fn export_dir() -> Result<PathBuf, ()> {
    let dir = crate::workspace::folder().join("KI-Exporte");
    match fs::create_dir(&dir) {
        Ok(()) => (),
        Err(e) if e.kind() == std::io::ErrorKind::AlreadyExists => (),
        _ => return Err(()),
    }
    if !dir.symlink_metadata().map_err(|_| ())?.is_dir() {
        return Err(());
    }
    Ok(dir)
}

/// Saves base64 `data` in `format` for the pending `server` write `ticket`. Returns an artifact
/// name or failure.
#[tauri::command]
pub async fn api_export(
    server: tauri::State<'_, Server>,
    ticket: String,
    format: String,
    data: String,
) -> Result<String, ()> {
    if !server.writable(&ticket) {
        return Err(());
    }
    let suffix = match format.as_str() {
        "png" => "png",
        "pdf" => "pdf",
        "project" => "frameboard.json",
        _ => return Err(()),
    };
    let bytes = base64::engine::general_purpose::STANDARD
        .decode(data)
        .map_err(|_| ())?;
    if !server.writable(&ticket) {
        return Err(());
    }
    let name = format!("Frameboard-{}.{}", &secret()?[..16], suffix);
    let dir = export_dir()?;
    let mut tmp = tempfile::NamedTempFile::new_in(&dir).map_err(|_| ())?;
    tmp.write_all(&bytes).map_err(|_| ())?;
    tmp.persist_noclobber(dir.join(&name)).map_err(|_| ())?;
    Ok(name)
}

// An API export can only use the single pin held by the current scrubber grant.
// Never resolve external paths from the project, the remembered library or a picker.
/// Exports `shots` through `app` for grant `key` and write `ticket`. Returns artifact metadata or
/// failure.
#[tauri::command]
pub async fn api_clips(
    app: AppHandle,
    shots: Vec<Shot>,
    key: String,
    ticket: String,
) -> Result<serde_json::Value, ()> {
    if !app.state::<Server>().writable(&ticket) || !valid_shots(&shots) {
        return Err(());
    }
    let path = app.state::<Video>().granted_path(&key).ok_or(())?;
    let state = app.state::<Export>();
    if !state.begin() {
        return Err(());
    }
    let worker = app.clone();
    let result = tauri::async_runtime::spawn_blocking(move || {
        let active = || {
            worker.state::<Server>().writable(&ticket)
                && worker.state::<Export>().active()
                && worker.state::<Video>().granted_path(&key).as_ref() == Some(&path)
        };
        if !active() {
            return Err(());
        }
        let dir = directory(&export_dir()?, "Clips").map_err(|_| ())?;
        let report = write_shots(
            dir,
            &shots,
            |src| {
                if !active() || !matches_source(&path, src) {
                    return Err("source_skipped".into());
                }
                let raw = worker.state::<Video>().clip_index(&path, active)?;
                Index::parse(path.clone(), &raw)
            },
            active,
            |_, _| {},
        )
        .map_err(|_| ())?;
        if report.cancelled || !active() {
            return Err(());
        }
        let artifact = report
            .folder
            .file_name()
            .and_then(|n| n.to_str())
            .ok_or(())?;
        Ok(serde_json::json!({
            "artifact": artifact, "written": report.written, "missing": report.missing,
            "failed": report.failed, "short": report.short
        }))
    })
    .await;
    state.finish();
    result.map_err(|_| ())?
}
