#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod audio;
mod clips;
mod lan;
mod local_api;
mod video;
use base64::{engine::general_purpose::STANDARD, Engine};
use std::{fs, io::Write, path::PathBuf};
use tauri::Manager;
use tauri_plugin_dialog::DialogExt;

static WORKSPACE: std::sync::OnceLock<PathBuf> = std::sync::OnceLock::new();

fn folder() -> PathBuf {
    #[cfg(test)]
    if WORKSPACE.get().is_none() {
        return std::env::temp_dir().join("frameboard-test");
    }
    WORKSPACE
        .get()
        .expect("workspace initialized in setup")
        .clone()
}

// Seed the editable example only on the first launch. Never embed the user's live board.
fn initialize(dir: &std::path::Path) -> std::io::Result<()> {
    let images = dir.join("images");
    fs::create_dir_all(&images)?;
    let board = dir.join("board.json");
    if board.try_exists()? {
        return Ok(());
    }
    fn create_once(path: &std::path::Path, data: &[u8]) -> std::io::Result<()> {
        let mut file = tempfile::NamedTempFile::new_in(path.parent().unwrap())?;
        file.write_all(data)?;
        match file.persist_noclobber(path) {
            Ok(_) => Ok(()),
            Err(e) if e.error.kind() == std::io::ErrorKind::AlreadyExists => Ok(()),
            Err(e) => Err(e.error),
        }
    }
    macro_rules! seed {
        ($name:literal) => {
            create_once(
                &images.join($name),
                include_bytes!(concat!("../../storyboard/images/", $name)),
            )?
        };
    }
    seed!("bahnsteig-clean.webp");
    seed!("blick-clean.webp");
    seed!("ticket-clean.webp");
    seed!("einfahrt-clean.webp");
    create_once(&board, include_bytes!("../assets/example.json"))
}

fn media_command(program: &str) -> std::process::Command {
    let local = std::env::current_exe().ok().and_then(|exe| {
        let path = exe
            .parent()?
            .join("tools")
            .join(format!("{program}{}", std::env::consts::EXE_SUFFIX));
        path.is_file().then_some(path)
    });
    let command = std::process::Command::new(local.unwrap_or_else(|| program.into()));
    #[cfg(windows)]
    let command = {
        use std::os::windows::process::CommandExt;
        let mut command = command;
        // A console window on every single frame step would steal focus from the scrubber.
        command.creation_flags(0x08000000);
        command
    };
    command
}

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

fn checked_image(name: &str) -> Result<PathBuf, String> {
    if !name
        .bytes()
        .all(|c| c.is_ascii_alphanumeric() || b"-_.".contains(&c))
        || !matches!(
            name.rsplit_once('.'),
            Some((_, "webp" | "png" | "jpg" | "jpeg"))
        )
    {
        return Err("ERR:badFile".into());
    }
    let dir = folder().join("images");
    if dir.is_symlink() {
        return Err("ERR:noLinks".into());
    }
    Ok(dir.join(name))
}

#[tauri::command]
fn read_board() -> Result<String, String> {
    fs::read_to_string(folder().join("board.json")).map_err(|e| e.to_string())
}

#[tauri::command]
fn save_board(previous: String, contents: String) -> Result<(), String> {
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

#[tauri::command]
fn read_image(name: String) -> Result<String, String> {
    let file = checked_image(&name)?;
    if file.is_symlink() {
        return Err("ERR:noLinks".into());
    }
    let bytes = fs::read(file).map_err(|e| e.to_string())?;
    Ok(STANDARD.encode(bytes))
}

#[tauri::command]
fn add_image(name: String, data: String) -> Result<(), String> {
    let file = checked_image(&name)?;
    let bytes = STANDARD.decode(data).map_err(|e| e.to_string())?;
    let mut out = fs::File::create_new(file).map_err(|e| e.to_string())?;
    out.write_all(&bytes).map_err(|e| e.to_string())
}

#[tauri::command]
async fn export_file(app: tauri::AppHandle, name: String, data: String) -> Result<(), String> {
    if let Some(path) = app.dialog().file().set_file_name(name).blocking_save_file() {
        let bytes = STANDARD.decode(data).map_err(|e| e.to_string())?;
        fs::write(path.into_path().map_err(|e| e.to_string())?, bytes)
            .map_err(|e| e.to_string())?;
    }
    Ok(())
}

#[tauri::command]
fn start_in_rhythm() -> bool {
    std::env::args_os().skip(1).any(|arg| arg == "--rhythm")
}

fn main() {
    tauri::Builder::default()
        .setup(|app| {
            let path = match std::env::var_os("FRAMEBOARD_DIR").filter(|p| !p.is_empty()) {
                Some(dir) => PathBuf::from(dir),
                None => app.path().app_local_data_dir()?.join("storyboard"),
            };
            initialize(&path)?;
            WORKSPACE.set(path).expect("workspace already set");
            Ok(())
        })
        .manage(lan::Server::default())
        .manage(local_api::Server::default())
        .on_window_event(|window, event| {
            if matches!(event, tauri::WindowEvent::Destroyed) {
                local_api::disable_api(window.state(), window.state());
            }
        })
        .on_page_load(|view, _| {
            lan::stop_share(view.state());
            local_api::disable_api(view.state(), view.state());
        })
        .manage(clips::Export::default())
        .manage(video::Video::default())
        .manage(video::Folder::default())
        .manage(std::sync::Mutex::new(audio::Audio::default()))
        .plugin(tauri_plugin_dialog::init())
        .invoke_handler(tauri::generate_handler![
            read_board,
            lan::share_addresses,
            local_api::enable_api,
            local_api::api_export,
            clips::api_clips,
            local_api::disable_api,
            local_api::api_response,
            local_api::share_api_video,
            lan::start_share,
            lan::publish_share,
            lan::stop_share,
            start_in_rhythm,
            clips::export_clips,
            clips::preview_source,
            clips::cancel_clips,
            video::pick_video,
            video::pick_folder,
            video::close_folder,
            video::select_title,
            video::video_frames,
            video::clip_audio,
            video::close_video,
            save_board,
            read_image,
            add_image,
            audio::add_audio,
            audio::read_audio,
            audio::prepare_audio,
            audio::start_audio,
            audio::stop_audio,
            audio::audio_position,
            export_file
        ])
        .run(tauri::generate_context!())
        .expect("Frameboard konnte nicht gestartet werden");
}
