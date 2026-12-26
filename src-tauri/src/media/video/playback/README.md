# Scrubber audio

[Up to Video sessions](../README.md) · [Rust source](mod.rs)

Plays decoded video sound through a dedicated Rodio sink.

`clip_audio` associates each playback request with a session ID and the selected video token. A request without a seek position stops the matching playback.

The [decoder](../decode/README.md) runs outside the playback lock. The session ID is checked before queuing samples so a late decode cannot restart playback after a pause.

## Tauri commands

`clip_audio`
