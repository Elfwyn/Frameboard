//! File versions and bounded caching of FFprobe results.

use std::{
    collections::VecDeque,
    path::{Path, PathBuf},
    sync::Mutex,
    time::SystemTime,
};

// Reopening a large MKV on a network drive should not scan all its packets again.
// This bounded in-memory cache holds timestamps and chapter metadata only.
#[derive(Clone, PartialEq)]
pub(super) struct Version {
    pub(super) path: PathBuf,
    bytes: u64,
    modified: SystemTime,
}

impl Version {
    /// Returns the version of `path` when file metadata is available.
    pub(super) fn read(path: &Path) -> Option<Self> {
        let meta = path.metadata().ok()?;
        Some(Self {
            path: path.to_owned(),
            bytes: meta.len(),
            modified: meta.modified().ok()?,
        })
    }
}

#[derive(Default)]
pub(super) struct ProbeCache(Mutex<VecDeque<(Version, String)>>);
impl ProbeCache {
    /// Returns metadata for `path`, calling `probe` on cache misses and propagating errors.
    pub(super) fn read(
        &self,
        path: &Path,
        probe: impl FnOnce() -> Result<String, String>,
    ) -> Result<String, String> {
        let Some(version) = Version::read(path) else {
            return probe();
        };
        {
            let mut list = self.0.lock().unwrap();
            if let Some(i) = list.iter().position(|(key, _)| *key == version) {
                let hit = list.remove(i).unwrap();
                list.push_front(hit);
                return Ok(list[0].1.clone());
            }
        }
        let raw = probe()?;
        const LIMIT: usize = 48 * 1024 * 1024;
        if raw.len() <= LIMIT && Version::read(path).as_ref() == Some(&version) {
            let mut list = self.0.lock().unwrap();
            while list.len() >= 12
                || list.iter().map(|(_, data)| data.len()).sum::<usize>() + raw.len() > LIMIT
            {
                list.pop_back();
            }
            list.push_front((version, raw.clone()));
        }
        Ok(raw)
    }
}

/// Checks cache invalidation after file changes. Returns unit.
#[test]
fn probe_cache_checks_file_version() {
    let dir = tempfile::tempdir().unwrap();
    let file = dir.path().join("clip.mkv");
    let cache = ProbeCache::default();
    std::fs::write(&file, b"a").unwrap();
    assert_eq!(cache.read(&file, || Ok("first".into())).unwrap(), "first");
    assert_eq!(cache.read(&file, || panic!("cache miss")).unwrap(), "first");
    std::fs::write(&file, b"another version").unwrap();
    assert_eq!(cache.read(&file, || Ok("second".into())).unwrap(), "second");
}
