//! Local API credential generation, publication and exclusive locking.

use base64::{engine::general_purpose::URL_SAFE_NO_PAD, Engine};
use serde_json::json;
use std::{
    fs::{self, File},
    io::Write,
    path::{Path, PathBuf},
};

/// Returns a fresh bearer secret or a randomness error.
pub(super) fn secret() -> Result<String, ()> {
    let mut bytes = [0; 32];
    getrandom::fill(&mut bytes).map_err(|_| ())?;
    Ok(URL_SAFE_NO_PAD.encode(bytes))
}

/// Returns the per-user API discovery directory or a location error.
pub(super) fn directory() -> Result<PathBuf, ()> {
    #[cfg(windows)]
    let (env, suffix) = ("LOCALAPPDATA", "Frameboard");
    #[cfg(not(windows))]
    let (env, suffix) = ("HOME", ".local/state/frameboard");
    let base = PathBuf::from(std::env::var_os(env).ok_or(())?);
    if !base.is_absolute() {
        return Err(());
    }
    Ok(base.join(suffix))
}

/// Owns the credentials and their exclusive lock for one API session.
pub(super) struct Publication {
    path: PathBuf,
    lock: File,
}

impl Drop for Publication {
    /// Removes the credentials before releasing the lock. Returns unit.
    fn drop(&mut self) {
        let _ = fs::remove_file(&self.path);
        // A newly spawned child may still hold a duplicate descriptor until exec.
        let _ = self.lock.unlock();
    }
}

/// Publishes `port` and `token` under `dir`, returning a session guard or an I/O error.
pub(super) fn publish(dir: &Path, port: u16, token: &str) -> std::io::Result<Publication> {
    let mut builder = fs::DirBuilder::new();
    #[cfg(unix)]
    {
        use std::os::unix::fs::DirBuilderExt;
        builder.mode(0o700);
    }
    builder.recursive(true).create(dir)?;
    let meta = dir.symlink_metadata()?;
    if !meta.is_dir() {
        return Err(std::io::ErrorKind::PermissionDenied.into());
    }
    #[cfg(unix)]
    {
        use std::os::unix::fs::MetadataExt;
        if meta.mode() & 0o077 != 0 {
            return Err(std::io::ErrorKind::PermissionDenied.into());
        }
    }
    // A second instance must never redirect an active client. OS releases
    // this lock even after a crash. Only publish complete credentials.
    let lock = File::options()
        .create(true)
        .truncate(false)
        .write(true)
        .open(dir.join("api.lock"))?;
    lock.try_lock()
        .map_err(|_| std::io::ErrorKind::WouldBlock)?;
    let path = dir.join("api.json");
    let mut tmp = tempfile::NamedTempFile::new_in(dir)?;
    tmp.write_all(json!({"port":port,"token":token}).to_string().as_bytes())?;
    tmp.persist(&path)?;
    Ok(Publication { path, lock })
}

/// Checks that only one session can publish credentials. Returns unit.
#[test]
fn exclusive_discovery() {
    let tmp = tempfile::tempdir().unwrap();
    let dir = tmp.path().join("control");
    let first = publish(&dir, 10001, &secret().unwrap()).unwrap();
    let path = dir.join("api.json");
    assert!(publish(&dir, 10002, &secret().unwrap()).is_err());
    #[cfg(unix)]
    {
        use std::os::unix::fs::MetadataExt;
        assert_eq!(path.metadata().unwrap().mode() & 0o077, 0);
    }
    drop(first);
    assert!(!path.try_exists().unwrap());
    let second = publish(&dir, 10003, &secret().unwrap()).unwrap();
    assert!(fs::read_to_string(&path).unwrap().contains("10003"));
    drop(second);
    assert!(!path.try_exists().unwrap());
}
