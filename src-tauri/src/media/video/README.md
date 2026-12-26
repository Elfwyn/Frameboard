# Video sessions

[Up to Native media](../README.md) · [Rust source](mod.rs)

Keeps the selected video, storyboard previews and API grants separate.

`pick_video` and [library selection](library/README.md) both call `select` to associate a token with a native path and file version. `session_path` resolves the tokens used by the decoder. `close_video` releases a preview or the matching selection.

`share` pins a specific selected version for the [local API](../../api/README.md). Closing the picker selection leaves the pin intact. `granted_path` checks the version on each lookup and `revoke` removes the pin. The selection test covers stale and changed files.

## Submodules

| Module | Responsibility |
| --- | --- |
| [library](library/README.md) | Scans a directory chosen in the native dialog and selects titles by index. |
| [sources](sources/README.md) | Matches project source metadata to files approved by the user. |
| [probe](probe/README.md) | Caches FFprobe results by path, file size and modification time. |
| [decode](decode/README.md) | Probes metadata and decodes frames or audio with fixed FFmpeg profiles. |
| [playback](playback/README.md) | Plays decoded video sound through a dedicated Rodio sink. |

## Tauri commands

`pick_video`, `close_video`
