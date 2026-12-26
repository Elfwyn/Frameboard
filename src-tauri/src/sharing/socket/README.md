# LAN WebSocket

[Up to LAN sharing](../README.md) · [Rust source](mod.rs)

Relays draft snapshots and browser edits through authenticated connections.

`upgrade` checks the browser origin and acquires a connection slot. `relay` checks the first message against the invitation token before sharing the media URL.

The relay sends context changes before draft updates and forwards incoming edits through the desktop channel. A client that falls behind the broadcast queue can reconnect to receive the latest snapshot.
