[Frontend guide](../README.md)

# LAN collaboration

Synchronize a drawing draft between the desktop host and a browser on the local network.

[sharedDraft.ts](sharedDraft.ts) defines requests, acknowledgements, revisions and allowed edits. [lanPort.ts](lanPort.ts) validates port settings against [blockedPorts.json](blockedPorts.json), which the [Rust listener](../../src-tauri/src/sharing/listener/README.md) also reads.

The desktop owns the project and its history. The browser sends edits for the active session. For programmatic access on the same machine, see the [local API](../api/README.md).

## Submodules

| Module | Purpose |
| --- | --- |
| [host](host/README.md) | Start a LAN session, show its invitation and apply incoming changes through the desktop editor. |
| [remote](remote/README.md) | Connect a browser to the host and edit its shared draft using the same drawing components as the desktop. |
