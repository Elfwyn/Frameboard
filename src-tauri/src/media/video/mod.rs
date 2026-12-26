//! Selected files, preview sessions and explicit version-bound API grants.

pub(crate) mod decode;
pub(crate) mod library;
pub(crate) mod playback;
mod probe;
pub(crate) mod sources;

use decode::run;
use playback::ClipSound;
use probe::{ProbeCache, Version};
use std::{
    collections::HashMap,
    path::{Path, PathBuf},
    sync::Mutex,
};
use tauri_plugin_dialog::DialogExt;

const BAD: &str = "ERR:videoError";
const TOOLS: &str = "ERR:videoTools";
const FORMATS: &[&str] = &[
    "mp4", "m4v", "mov", "mkv", "webm", "avi", "mpg", "mpeg", "ts", "mts", "m2ts", "flv", "wmv",
    "ogv", "mxf", "3gp", "vob",
];

#[derive(Default)]
pub struct Video {
    selection: Mutex<Option<Selection>>,
    probes: ProbeCache,
    sound: Mutex<Option<ClipSound>>,
    previews: Mutex<HashMap<String, PathBuf>>,
    grant: Mutex<Option<(String, Version)>>,
}

struct Selection {
    token: String,
    path: PathBuf,
    version: Option<Version>,
}

impl Selection {
    /// Returns a selection binding `token` to `path` and its current version.
    fn new(token: String, path: PathBuf) -> Self {
        Self {
            token,
            version: Version::read(&path),
            path,
        }
    }
}

/// Prompts through `app` to bind `video` to `token`. Returns name and byte size, cancellation or
/// an error.
#[tauri::command]
pub async fn pick_video(
    app: tauri::AppHandle,
    video: tauri::State<'_, Video>,
    token: String,
) -> Result<Option<(String, u64)>, String> {
    let Some(file) = app
        .dialog()
        .file()
        .add_filter("Video", FORMATS)
        .blocking_pick_file()
    else {
        return Ok(None);
    };
    let path = file.into_path().map_err(|_| BAD)?;
    let meta = path.metadata().map_err(|_| BAD)?;
    if !path.is_absolute() || !meta.is_file() {
        return Err(BAD.into());
    }
    let name = path.file_name().ok_or(BAD)?.to_string_lossy().into_owned();
    sources::remember(&app, &path, meta.len(), None);
    video.select(token, path);
    Ok(Some((name, meta.len())))
}

/// Releases the preview or selection in `video` matching `token`. Returns unit.
#[tauri::command]
pub fn close_video(video: tauri::State<'_, Video>, token: String) {
    video.previews.lock().unwrap().remove(&token);
    let mut state = video.selection.lock().unwrap();
    if state.as_ref().is_some_and(|s| s.token == token) {
        *video.sound.lock().unwrap() = None;
        *state = None
    }
}

impl Video {
    /// Binds `token` to the selected `path` and records its file version. Returns unit.
    fn select(&self, token: String, path: PathBuf) {
        *self.selection.lock().unwrap() = Some(Selection::new(token, path));
    }

    /// Pins the current `source` under `key` or clears it when absent. Returns an error for stale
    /// selections.
    pub(crate) fn share(&self, source: Option<String>, key: String) -> Result<(), ()> {
        let next = if let Some(token) = source {
            let selected = self.selection.lock().unwrap();
            let version = selected
                .as_ref()
                .filter(|s| s.token == token)
                .and_then(|s| s.version.as_ref())
                .ok_or(())?;
            if Version::read(&version.path).as_ref() != Some(version) {
                return Err(());
            }
            Some((key, version.clone()))
        } else {
            None
        };
        *self.grant.lock().unwrap() = next;
        Ok(())
    }

    /// Removes the API video grant. Returns unit.
    pub(crate) fn revoke(&self) {
        self.grant.lock().unwrap().take();
    }

    /// Associates preview `token` with an approved `path`. Returns unit.
    fn bind_preview(&self, token: String, path: PathBuf) {
        self.previews.lock().unwrap().insert(token, path);
    }

    /// Returns the currently authorized path for `token`, if any.
    fn session_path(&self, token: &str) -> Option<PathBuf> {
        self.selection
            .lock()
            .unwrap()
            .as_ref()
            .filter(|s| s.token == token)
            .map(|s| s.path.clone())
            .or_else(|| self.granted_path(token))
            .or_else(|| self.previews.lock().unwrap().get(token).cloned())
    }

    /// Returns the path for API `token` only while the file version still matches.
    pub(crate) fn granted_path(&self, token: &str) -> Option<PathBuf> {
        let shared = self.grant.lock().unwrap();
        let (_, version) = shared.as_ref().filter(|(k, _)| k == token)?;
        (Version::read(&version.path).as_ref() == Some(version)).then(|| version.path.clone())
    }

    /// Returns cached or freshly probed metadata for `path` while `active` allows work, or an
    /// error.
    pub(crate) fn clip_index(
        &self,
        path: &Path,
        active: impl Fn() -> bool,
    ) -> Result<String, String> {
        self.probes
            .read(path, || run(path, None, 0, 1, false, None, active))
    }
}

/// Checks that only the current selection can be shared. Returns unit.
#[test]
fn sharing_requires_an_explicit_current_selection() {
    use std::fs;
    let dir = tempfile::tempdir().unwrap();
    let file = dir.path().join("test.mkv");
    fs::write(&file, "first").unwrap();
    let video = Video::default();
    video.select("picker".into(), file.clone());
    assert!(video.share(Some("unknown".into()), "pin".into()).is_err());
    assert_eq!(video.session_path("pin"), None);
    video.share(Some("picker".into()), "pin".into()).unwrap();
    video.selection.lock().unwrap().take();
    assert_eq!(video.session_path("pin"), Some(file.clone()));
    fs::write(&file, "changed").unwrap();
    assert_eq!(video.session_path("pin"), None);
    video.revoke();
    assert!(video.grant.lock().unwrap().is_none());
}
