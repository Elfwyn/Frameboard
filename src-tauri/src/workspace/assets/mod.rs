//! Workspace image and audio validation, imports and reads.

use super::folder;
use base64::{engine::general_purpose::STANDARD, Engine};
use std::{fs, io::Write, path::PathBuf};

/// Returns the workspace path for a safe image `name` or a validation error.
pub(crate) fn checked_image(name: &str) -> Result<PathBuf, String> {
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

/// Returns base64 for image `name` or an access error.
#[tauri::command]
pub fn read_image(name: String) -> Result<String, String> {
    let file = checked_image(&name)?;
    if file.is_symlink() {
        return Err("ERR:noLinks".into());
    }
    let bytes = fs::read(file).map_err(|e| e.to_string())?;
    Ok(STANDARD.encode(bytes))
}

/// Creates image `name` from base64 `data`, returning decode or write errors.
#[tauri::command]
pub fn add_image(name: String, data: String) -> Result<(), String> {
    let file = checked_image(&name)?;
    let bytes = STANDARD.decode(data).map_err(|e| e.to_string())?;
    let mut out = fs::File::create_new(file).map_err(|e| e.to_string())?;
    out.write_all(&bytes).map_err(|e| e.to_string())
}

/// Returns the validated audio workspace path for `name` or a file policy error.
pub(crate) fn audio_path(name: &str) -> Result<PathBuf, String> {
    let (stem, format) = name.rsplit_once('.').ok_or("ERR:unknownFormat")?;
    if !matches!(
        format,
        "mp3" | "m4a" | "aac" | "flac" | "wav" | "ogg" | "oga" | "opus" | "aif" | "aiff" | "wma"
    ) {
        return Err("ERR:unknownFormat".into());
    }
    if stem.is_empty()
        || !stem
            .bytes()
            .all(|c| c.is_ascii_alphanumeric() || b"-_".contains(&c))
    {
        return Err("ERR:badFile".into());
    }
    let dir = folder().join("audio");
    let file = dir.join(name);
    if dir.is_symlink() || file.is_symlink() {
        return Err("ERR:noLinks".into());
    }
    Ok(file)
}

/// Stores base64 `data` under audio file `name`. Returns validation or I/O errors.
#[tauri::command]
pub async fn add_audio(name: String, data: String) -> Result<(), String> {
    let file = audio_path(&name)?;
    let bytes = STANDARD.decode(data).map_err(|e| e.to_string())?;
    if bytes.is_empty() || bytes.len() > 70_000_000 {
        return Err("ERR:audioLimit".into());
    }
    fs::create_dir_all(file.parent().unwrap()).map_err(|e| e.to_string())?;
    let mut out = fs::File::create_new(file).map_err(|e| e.to_string())?;
    out.write_all(&bytes).map_err(|e| e.to_string())
}

/// Returns the base64 contents of audio file `name` or an access error.
#[tauri::command]
pub async fn read_audio(name: String) -> Result<String, String> {
    Ok(STANDARD.encode(fs::read(audio_path(&name)?).map_err(|e| e.to_string())?))
}

/// Checks supported extensions and rejects unsafe names. Returns unit.
#[test]
fn restrict_audio_paths() {
    for file in [
        "../secret.mp3",
        "/tmp/test.mp3",
        "board.json",
        "a/b.mp3",
        ".mp3",
        "../secret.m4a",
        "x.y.wav",
        "no.flac.exe",
    ] {
        assert!(audio_path(file).is_err())
    }
    for ext in [
        "mp3", "m4a", "aac", "flac", "wav", "ogg", "oga", "opus", "aiff", "aif", "wma",
    ] {
        assert!(audio_path(&format!("audio_0-a.{ext}")).is_ok())
    }
}

/// Checks allowed image suffixes and rejects paths outside the images directory. Returns unit.
#[test]
fn restrict_image_paths() {
    for name in [
        "../secret.png",
        "sub/file.jpg",
        "file.jpg.exe",
        "board.json",
        r"subile.webp",
    ] {
        assert!(checked_image(name).is_err());
    }
    for ext in ["webp", "png", "jpg", "jpeg"] {
        let name = format!("frame_01-a.{ext}");
        assert_eq!(
            checked_image(&name).unwrap(),
            folder().join("images").join(name)
        );
    }
}
