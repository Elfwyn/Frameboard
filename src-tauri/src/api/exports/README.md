# API exports

[Up to Local API](../README.md) · [Rust source](mod.rs)

Writes requested artifacts to the workspace under `KI-Exporte`.

`api_export` checks the pending write ticket, selects an extension and generates a new name for a PNG, PDF or project archive. The response identifies the resulting artifact.

`api_clips` uses the [shared export slot](../../export/README.md) and checks the ticket, cancellation state and [video grant](../../media/video/README.md) while rendering. Only the pinned file can supply clips. The client receives the folder name and counts.

## Tauri commands

`api_export`, `api_clips`
