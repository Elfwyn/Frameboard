[Frontend guide](../../README.md) / [Local desktop API](../README.md)

# API operation handlers

Translate validated client requests into domain operations, previews and export results.

[inspection.ts](inspection.ts) reads project state and renders compositions. [sceneDescription.ts](sceneDescription.ts) serializes a scene for clients. [boardEdit.ts](boardEdit.ts) stages project operations, and [edits.ts](edits.ts) validates changes to an individual scene.

[artwork.ts](artwork.ts) and [tracing.ts](tracing.ts) prepare layer changes and contours. [media.ts](media.ts) handles references and frame selection. [outputs.ts](outputs.ts) handles playback, video previews and approved exports. Return changes to [mutation handling](../mutation.ts) for commit.
