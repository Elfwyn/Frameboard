# Video metadata cache

[Up to Video sessions](../README.md) · [Rust source](mod.rs)

Caches FFprobe results by path, file size and modification time.

`Version::read` captures the file identity used by both the cache and API grants. `ProbeCache::read` invokes the supplied probe on a miss and rechecks the file before caching the result.

The cache keeps up to 12 entries and 48 MiB of probe output. `probe_cache_checks_file_version` exercises a hit and a subsequent change to the same file.
