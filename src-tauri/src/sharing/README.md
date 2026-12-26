# LAN sharing

[Up to Frameboard Rust backend](../README.md) · [Rust source](mod.rs)

Publishes an editor session and the current desktop draft to invited browsers.

`start_share` opens a private listener, creates distinct invitation and media keys and registers the routes. `publish_share` replaces the snapshot and broadcasts it. The snapshot contains context, draft JSON and the allowed image and audio names.

The [frontend sharing module](../../../src/sharing/README.md) handles edits and revisions. `stop_share` drops the session and signals shutdown to the active handlers.

## Submodules

| Module | Responsibility |
| --- | --- |
| [listener](listener/README.md) | Lists private IPv4 addresses and checks the requested TCP port. |
| [routes](routes/README.md) | Serves the embedded editor and media authorized by the current snapshot. |
| [socket](socket/README.md) | Relays draft snapshots and browser edits through authenticated connections. |

## Tauri commands

`start_share`, `stop_share`, `publish_share`
