# Workspace assets

[Up to Workspace](../README.md) · [Rust source](mod.rs)

Checks image and audio names and transfers file contents as base64.

`checked_image` and `audio_path` apply the workspace rules for each media type. The [LAN routes](../../sharing/routes/README.md) reuse these checks after verifying that a file belongs to the published snapshot.

Use `add_image` and `add_audio` to create assets, then `read_image` and `read_audio` to retrieve them. [Soundtrack playback](../../media/audio/README.md) reads the validated path directly. The path tests cover extensions, directory traversal and absolute names.

## Tauri commands

`read_image`, `add_image`, `add_audio`, `read_audio`
