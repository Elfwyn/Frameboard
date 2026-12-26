# Native media

[Up to Frameboard Rust backend](../README.md) · [Rust source](mod.rs)

Provides shared media tools, soundtrack playback and video sessions.

`media_command` looks for an executable under `tools` beside the application, then falls back to the program name. On Windows it suppresses extra console windows during frame stepping.

Decoders and the [clip encoder](../export/clips/encode/README.md) use this helper for FFmpeg and FFprobe. Put arguments and output parsing in the module that owns the operation.

## Submodules

| Module | Responsibility |
| --- | --- |
| [audio](audio/README.md) | Maintains the decoded soundtrack and its playback position. |
| [video](video/README.md) | Keeps the selected video, storyboard previews and API grants separate. |
