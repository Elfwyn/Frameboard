//! Workspace selection, example initialization and conflict-aware board persistence.

use std::{fs, io::Write, path::PathBuf};
use tauri::Manager;

pub(crate) mod assets;

static WORKSPACE: std::sync::OnceLock<PathBuf> = std::sync::OnceLock::new();

/// Returns the active storyboard directory or the isolated test directory.
pub(crate) fn folder() -> PathBuf {
    #[cfg(test)]
    if WORKSPACE.get().is_none() {
        return std::env::temp_dir().join("frameboard-test");
    }
    WORKSPACE
        .get()
        .expect("workspace initialized in setup")
        .clone()
}

/// Opens the workspace for `app` and returns any directory or initialization error.
pub(crate) fn open(app: &tauri::AppHandle) -> Result<(), Box<dyn std::error::Error>> {
    let path = match std::env::var_os("FRAMEBOARD_DIR").filter(|p| !p.is_empty()) {
        Some(dir) => PathBuf::from(dir),
        None => app.path().app_local_data_dir()?.join("storyboard"),
    };
    initialize(&path)?;
    WORKSPACE.set(path).expect("workspace already set");
    Ok(())
}

// Seed the editable example only on the first launch. Never embed the user's live board.
/// Seeds missing example files in `dir`, returning any file system error.
fn initialize(dir: &std::path::Path) -> std::io::Result<()> {
    let images = dir.join("images");
    fs::create_dir_all(&images)?;
    let board = dir.join("board.json");
    if board.try_exists()? {
        return Ok(());
    }

    /// Writes `data` to `path` only if absent, returning any other I/O error.
    fn create_once(path: &std::path::Path, data: &[u8]) -> std::io::Result<()> {
        let mut file = tempfile::NamedTempFile::new_in(path.parent().unwrap())?;
        file.write_all(data)?;
        match file.persist_noclobber(path) {
            Ok(_) => Ok(()),
            Err(e) if e.error.kind() == std::io::ErrorKind::AlreadyExists => Ok(()),
            Err(e) => Err(e.error),
        }
    }

    /// Seeds image `$name` and propagates any write error to the caller.
    macro_rules! seed {
        ($name:literal) => {
            create_once(
                &images.join($name),
                include_bytes!(concat!(
                    env!("CARGO_MANIFEST_DIR"),
                    "/../storyboard/images/",
                    $name
                )),
            )?
        };
    }
    seed!("bahnsteig-clean.webp");
    seed!("blick-clean.webp");
    seed!("ticket-clean.webp");
    seed!("einfahrt-clean.webp");
    create_once(&board, include_bytes!("../../assets/example.json"))
}

/// Returns the current board JSON or a read error.
#[tauri::command]
pub fn read_board() -> Result<String, String> {
    fs::read_to_string(folder().join("board.json")).map_err(|e| e.to_string())
}

/// Atomically replaces `previous` JSON with `contents`, returning conflicts or I/O errors.
#[tauri::command]
pub fn save_board(previous: String, contents: String) -> Result<(), String> {
    let dir = folder();
    let path = dir.join("board.json");
    let lock = dir.join(".lock");
    let _guard = fs::File::create_new(&lock).map_err(|e| e.to_string())?;
    let result = (|| {
        let mut tmp = tempfile::NamedTempFile::new_in(&dir).map_err(|e| e.to_string())?;
        tmp.write_all(contents.as_bytes())
            .map_err(|e| e.to_string())?;
        if read_board()? != previous {
            return Err("CONFLICT".into());
        }
        tmp.persist(path).map_err(|e| e.to_string())?;
        Ok(())
    })();
    let _ = fs::remove_file(lock);
    result
}

/// Checks that seeding creates a complete board and preserves subsequent edits. Returns unit.
#[test]
fn first_run_is_independent_and_preserves_edits() {
    let temp = tempfile::tempdir().unwrap();
    let dir = temp.path().join("Übung");
    initialize(&dir).unwrap();
    let path = dir.join("board.json");
    let board: serde_json::Value = serde_json::from_slice(&fs::read(&path).unwrap()).unwrap();
    assert_eq!(board["scenes"].as_array().unwrap().len(), 4);
    for shot in board["scenes"].as_array().unwrap() {
        assert!(dir
            .join("images")
            .join(shot["image"].as_str().unwrap())
            .is_file());
    }
    fs::write(&path, "changed").unwrap();
    initialize(&dir).unwrap();
    assert_eq!(fs::read_to_string(path).unwrap(), "changed");
}
