[Frontend guide](../README.md)

# Storyboard playback

Keep preview images and sound aligned to a common clock.

[transport.ts](transport.ts) provides the playback position, seek controls and soundtrack state to descendants. [Player.vue](Player.vue) draws the current scene and transitions. [footage.ts](footage.ts) resolves source frames for each visible video slot.

For playback inside a single source file, see the [video scrubber](../media/video/scrubber/README.md). For edits to scene boundaries, see the [timeline](../project/timeline/README.md).

## Submodules

| Module | Purpose |
| --- | --- |
| [rhythm](rhythm/README.md) | Show the soundtrack waveform, scene boundaries and editable beat markers together. |
