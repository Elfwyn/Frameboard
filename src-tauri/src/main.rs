#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

//! Frameboard desktop entry point.

mod api;
mod app;
mod export;
mod media;
mod sharing;
mod workspace;

/// Starts the desktop application and returns unit after shutdown.
fn main() {
    app::run();
}
