//! Native folder selection and filtered, relative video listings.

use super::{sources, Video, BAD, FORMATS};
use std::{
    fs,
    path::{Path, PathBuf},
    sync::Mutex,
};
use tauri_plugin_dialog::DialogExt;

// Keep absolute paths native. The webview gets relative names and can only
// activate an entry from the directory chosen in the system file picker.
struct Library {
    token: String,
    root: PathBuf,
    files: Vec<PathBuf>,
}

#[derive(Default)]
pub struct Folder(Mutex<Option<Library>>);

/// Returns supported video files under `root` or a directory error.
fn scan(root: &Path) -> Result<Vec<PathBuf>, String> {
    let mut pending = vec![root.to_path_buf()];
    let mut files = vec![];
    while let Some(dir) = pending.pop() {
        let entries = match fs::read_dir(&dir) {
            Ok(entries) => entries,
            Err(_) if dir == root => return Err("ERR:emptyFolder".into()),
            Err(_) => continue,
        };
        for entry in entries.flatten() {
            let name = entry.file_name();
            let text = name.to_string_lossy();
            if text.starts_with('.')
                || text.starts_with('@')
                || text == "#recycle"
                || text == "#snapshot"
            {
                continue;
            }
            let Ok(kind) = entry.file_type() else {
                continue;
            };
            let path = entry.path();
            if kind.is_dir() {
                pending.push(path)
            } else if kind.is_file()
                && path
                    .extension()
                    .and_then(|v| v.to_str())
                    .is_some_and(|ext| FORMATS.contains(&ext.to_ascii_lowercase().as_str()))
            {
                files.push(path)
            }
        }
    }
    if files.is_empty() {
        return Err("ERR:emptyFolder".into());
    }
    Ok(files)
}

/// Opens the `app` picker and binds `folder` to `token`. Returns relative titles, cancellation or
/// an error.
#[tauri::command]
pub async fn pick_folder(
    app: tauri::AppHandle,
    folder: tauri::State<'_, Folder>,
    token: String,
) -> Result<Option<Vec<String>>, String> {
    let Some(choice) = app.dialog().file().blocking_pick_folder() else {
        return Ok(None);
    };
    let root = choice
        .into_path()
        .map_err(|_| BAD)?
        .canonicalize()
        .map_err(|_| BAD)?;
    let (root, files) =
        tauri::async_runtime::spawn_blocking(move || scan(&root).map(|files| (root, files)))
            .await
            .map_err(|_| BAD)??;
    let names = files
        .iter()
        .map(|file| {
            file.strip_prefix(&root)
                .unwrap()
                .to_string_lossy()
                .replace(std::path::MAIN_SEPARATOR, "/")
        })
        .collect();
    *folder.0.lock().unwrap() = Some(Library { root, files, token });
    Ok(Some(names))
}

/// Clears `folder` when `token` matches the active library. Returns unit.
#[tauri::command]
pub fn close_folder(folder: tauri::State<'_, Folder>, token: String) {
    let mut state = folder.0.lock().unwrap();
    if state.as_ref().is_some_and(|s| s.token == token) {
        *state = None
    }
}

/// Selects `index` from `folder` with `library` permission, stores `token` in `video` and
/// remembers the path in `app`. Returns file size in bytes or an error.
#[tauri::command]
pub async fn select_title(
    app: tauri::AppHandle,
    folder: tauri::State<'_, Folder>,
    video: tauri::State<'_, Video>,
    library: String,
    index: usize,
    token: String,
) -> Result<u64, String> {
    let (root, chosen) = {
        let lock = folder.0.lock().unwrap();
        let list = lock.as_ref().filter(|s| s.token == library).ok_or(BAD)?;
        (list.root.clone(), list.files.get(index).ok_or(BAD)?.clone())
    };
    let path = chosen.canonicalize().map_err(|_| BAD)?;
    if !path.starts_with(&root) || !path.is_file() {
        return Err(BAD.into());
    }
    let bytes = path.metadata().map_err(|_| BAD)?.len();
    let relative = chosen
        .strip_prefix(&root)
        .ok()
        .map(|p| p.to_string_lossy().replace(std::path::MAIN_SEPARATOR, "/"));
    sources::remember(&app, &path, bytes, relative.as_deref());
    video.select(token, path);
    Ok(bytes)
}

/// Checks extension filtering and link handling during library scans. Returns unit.
#[test]
fn library_only_lists_video_files() {
    let temp = tempfile::tempdir().unwrap();
    let root = temp.path();
    for sub in ["Staffel 02", "@eaDir", "#recycle", ".hidden"] {
        std::fs::create_dir(root.join(sub)).unwrap();
        std::fs::write(root.join(sub).join("Film.MKV"), []).unwrap();
    }
    #[cfg(unix)]
    std::os::unix::fs::symlink(root, root.join("loop")).unwrap();
    std::fs::write(root.join("cover.jpg"), []).unwrap();
    assert_eq!(scan(root).unwrap(), vec![root.join("Staffel 02/Film.MKV")]);
}
