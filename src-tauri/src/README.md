# Frameboard Rust backend

The desktop process owns workspace files, native playback, rendering and network sessions.

Start at [main.rs](main.rs), then follow [app::run](app/mod.rs) to the Tauri command registry. Each directory represents a Rust module. Its `mod.rs` defines the interface and declares any children. The links below follow the same hierarchy.

## Trace a request

- **Save a board.** The [frontend workspace](../../src/project/storage/workspace.ts) sends the previous and proposed JSON to [save_board](workspace/mod.rs). The workspace checks for conflicts before replacing the file.
- **Export a clip.** The [desktop exporter](export/README.md) can ask for a file. The [API exporter](api/exports/README.md) requires an active video grant. Both use the same [timing, rendering and reporting code](export/clips/README.md).
- **Share a draft.** [LAN sharing](sharing/README.md) publishes a snapshot to browsers. The [local API](api/README.md) has its own loopback listener, permissions and lifetime. Both send edit requests to the desktop.

## Make a change

Place a command beside the state it uses and register its full module path in [app](app/mod.rs). Keep argument names and serialized fields consistent with the frontend. Document each function in English Rustdoc with its parameters, result and possible errors. See the [development guide](../../docs/Development.md) for project conventions.

Run these checks from the repository root. Build the editor assets before compiling Rust. The extended media tests use FFmpeg and FFprobe.

```sh
npm run build
cargo fmt --manifest-path src-tauri/Cargo.toml -- --check
cargo clippy --locked --manifest-path src-tauri/Cargo.toml --tests -- -D warnings
cargo test --locked --manifest-path src-tauri/Cargo.toml -- --include-ignored
```

## Modules

| Module | Responsibility |
| --- | --- |
| [app](app/README.md) | Creates the Tauri application and registers commands and shared state. |
| [workspace](workspace/README.md) | Chooses the storyboard directory and manages board initialization, reads and writes. |
| [media](media/README.md) | Provides shared media tools, soundtrack playback and video sessions. |
| [export](export/README.md) | Runs desktop save dialogs and coordinates clip exports across the desktop and API. |
| [sharing](sharing/README.md) | Publishes an editor session and the current desktop draft to invited browsers. |
| [api](api/README.md) | Runs the loopback service and manages access to the open desktop document. |
