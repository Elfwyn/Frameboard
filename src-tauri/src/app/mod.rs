//! Tauri startup, shared state and the complete desktop command registry.

use crate::{
    api, export,
    media::{audio, video},
    sharing, workspace,
};
use tauri::Manager;

/// Returns whether the command line requests the rhythm view.
#[tauri::command]
fn start_in_rhythm() -> bool {
    std::env::args_os().skip(1).any(|arg| arg == "--rhythm")
}

/// Runs the desktop event loop and returns unit when the app exits.
pub(crate) fn run() {
    tauri::Builder::default()
        .setup(|app| workspace::open(app.handle()))
        .manage(sharing::Server::default())
        .manage(api::Server::default())
        .on_window_event(|window, event| {
            if matches!(event, tauri::WindowEvent::Destroyed) {
                window.state::<export::preview::Preview>().reset();
                api::disable_api(window.state(), window.state());
            }
        })
        .on_page_load(|view, _| {
            view.state::<export::preview::Preview>().reset();
            sharing::stop_share(view.state());
            api::disable_api(view.state(), view.state());
        })
        .manage(export::preview::Preview::default())
        .manage(export::Export::default())
        .manage(video::Video::default())
        .manage(video::library::Folder::default())
        .manage(std::sync::Mutex::new(audio::Audio::default()))
        .plugin(tauri_plugin_dialog::init())
        .invoke_handler(tauri::generate_handler![
            start_in_rhythm,
            workspace::read_board,
            workspace::save_board,
            workspace::assets::read_image,
            workspace::assets::add_image,
            workspace::assets::add_audio,
            workspace::assets::read_audio,
            audio::prepare_audio,
            audio::start_audio,
            audio::stop_audio,
            audio::audio_position,
            video::pick_video,
            video::close_video,
            video::library::pick_folder,
            video::library::close_folder,
            video::library::select_title,
            video::sources::preview_source,
            video::decode::video_frames,
            video::playback::clip_audio,
            export::export_file,
            export::preview::begin_preview,
            export::preview::preview_frame,
            export::preview::end_preview,
            export::export_clips,
            export::cancel_clips,
            sharing::listener::share_addresses,
            sharing::start_share,
            sharing::publish_share,
            sharing::stop_share,
            api::enable_api,
            api::disable_api,
            api::api_response,
            api::share_api_video,
            api::exports::api_export,
            api::exports::api_clips,
        ])
        .run(tauri::generate_context!())
        .expect("Frameboard konnte nicht gestartet werden");
}
