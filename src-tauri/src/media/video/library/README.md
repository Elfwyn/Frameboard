# Video library

[Up to Video sessions](../README.md) · [Rust source](mod.rs)

Scans a directory chosen in the native dialog and selects titles by index.

`pick_folder` keeps the root and paths in `Folder` and returns relative names to the webview. `scan` filters video extensions and skips symbolic links, hidden directories and NAS metadata folders.

`select_title` checks the folder token and requested entry, records a [source link](../sources/README.md) and updates the video selection. `close_folder` releases the matching library session.

## Tauri commands

`pick_folder`, `close_folder`, `select_title`
