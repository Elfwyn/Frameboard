[Frontend guide](../../README.md) / [Source media](../README.md)

# Video sources

Open approved video files, index presentation timestamps and decode frames for capture or playback.

[VideoLibrary.vue](VideoLibrary.vue) lists titles. [library.ts](library.ts) opens and releases clip and directory selections. [decode.ts](decode.ts) requests frames and short audio segments from Tauri or the development server.

[credits.ts](credits.ts) records the precise frame and chapter for a captured image. [frameCache.ts](frameCache.ts) batches source requests during storyboard playback. Use presentation timestamps for variable frame rates.

## Submodules

| Module | Purpose |
| --- | --- |
| [scrubber](scrubber/README.md) | Navigate a source clip by frame, chapter or time and save a still to the gallery. |
