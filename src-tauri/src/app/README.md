# Application startup

[Up to Frameboard Rust backend](../README.md) · [Rust source](mod.rs)

Creates the Tauri application and registers commands and shared state.

`run` opens the [workspace](../workspace/README.md) during setup and registers the native dialog plugin. Search the `generate_handler!` list for a command name from a frontend `invoke` call. Its module path leads to the implementation.

The page load callback stops LAN sharing and disables the local API. Destroying a window also disables the API. `start_in_rhythm` reports whether the process received the `--rhythm` flag.

## Tauri commands

`start_in_rhythm`
