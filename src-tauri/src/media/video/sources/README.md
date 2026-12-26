# Storyboard video sources

[Up to Video sessions](../README.md) · [Rust source](mod.rs)

Matches project source metadata to files approved by the user.

`Source` carries the file name, byte count, optional relative name and frame timing. `remember` stores approved paths in `video-links.json` under the application data directory. Imported project data can identify a source but cannot authorize a native path.

`locate_source` checks remembered links and can open a file picker. `preview_source` binds the result to a preview token. [API exports](../../../api/exports/README.md) use `matches_source` on the already granted path.

## Tauri commands

`preview_source`
