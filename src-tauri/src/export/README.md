# Desktop export

[Up to Frameboard Rust backend](../README.md) · [Rust source](mod.rs)

Runs desktop save dialogs and coordinates clip exports across the desktop and API.

`export_file` saves a base64 payload to a user-selected file. `export_clips` validates the shots, prompts for a destination and resolves [approved sources](../media/video/sources/README.md) as the export runs. Progress travels back through the Tauri channel.

`Export` reserves a single job slot for the desktop and [API](../api/exports/README.md). `cancel_clips` signals the worker. The slot stays occupied until the worker finishes, even after cancellation.

[preview.rs](preview.rs) streams JPEG frames to FFmpeg through a pipe. The destination comes from the native save dialog. Only a complete movie replaces the destination. Cancelling the job, closing the window or reloading the page discards the temporary file.

## Submodules

| Module | Responsibility |
| --- | --- |
| [clips](clips/README.md) | Defines the shot and report data shared by both clip export paths. |

## Tauri commands

`export_file`, `cancel_clips`, `export_clips`, `begin_preview`, `preview_frame`, `end_preview`
