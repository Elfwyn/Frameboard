# Media and timing

[Up to Frameboard tests](../README.md)

Tests audio playback, video decoding, beat markers and shot timing.

[music.mjs](music.mjs) covers soundtrack import, playback and board switching. [footage.mjs](footage.mjs) generates video fixtures and checks the resulting composition. Use a full system FFmpeg build for fixture generation.

## Run from the repository root

- `npm run test:music` runs [music.mjs](music.mjs)
- `npm run test:footage` runs [footage.mjs](footage.mjs)
- `npm run test:preview` checks the MP4 frame sequence in [preview.mjs](preview.mjs). The [Rust tests](../../src-tauri/src/export/preview.rs) cover encoding and cancellation.

## Modules

| Module | Responsibility |
| --- | --- |
| [rhythm](rhythm/README.md) | Checks waveform interaction and edits driven by beat markers. |
| [video](video/README.md) | Compares decoded frames and playback with FFmpeg reference data. |
