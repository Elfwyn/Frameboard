[Frontend guide](../../README.md) / [LAN collaboration](../README.md)

# Desktop sharing host

Start a LAN session, show its invitation and apply incoming changes through the desktop editor.

[Share.vue](Share.vue) and [LanSettings.vue](LanSettings.vue) display session controls. [useShare.ts](useShare.ts) combines invitation state from [useInvitation.ts](useInvitation.ts) with [useDraftPublisher.ts](useDraftPublisher.ts) and [usePeerRequests.ts](usePeerRequests.ts).

The publisher sends the current draft and context. The request handler starts sharing, loads the QR encoder on demand and processes peer edits in order. Validate each request against the current session and revision.
