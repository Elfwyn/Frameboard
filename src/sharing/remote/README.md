[Frontend guide](../../README.md) / [LAN collaboration](../README.md)

# Browser editor

Connect a browser to the host and edit its shared draft using the same drawing components as the desktop.

[Remote.vue](Remote.vue) renders connection status, the editor, preview and conflict controls. [useRemote.ts](useRemote.ts) combines the request queue, revision checks and WebSocket lifecycle.

[usePeerQueue.ts](usePeerQueue.ts) manages outgoing edits. [usePeerSocket.ts](usePeerSocket.ts) opens and reconnects the socket. [usePeerRevisions.ts](usePeerRevisions.ts) reconciles incoming snapshots with unsent work and handles conflicts.
