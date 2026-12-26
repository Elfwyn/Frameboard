# Workspace

[Up to Frameboard Rust backend](../README.md) · [Rust source](mod.rs)

Chooses the storyboard directory and manages board initialization, reads and writes.

`open` uses a nonempty `FRAMEBOARD_DIR` or the application’s local data directory with a `storyboard` child. `initialize` seeds the [example board](../../assets/example.json) and its images on first use. The seeding test checks that reopening preserves edits.

`save_board` acquires the workspace lock, writes a temporary file and compares the current board with the caller’s previous JSON. A mismatch returns `CONFLICT`. Successful writes replace `board.json` from the same directory.

## Submodules

| Module | Responsibility |
| --- | --- |
| [assets](assets/README.md) | Checks image and audio names and transfers file contents as base64. |

## Tauri commands

`read_board`, `save_board`
