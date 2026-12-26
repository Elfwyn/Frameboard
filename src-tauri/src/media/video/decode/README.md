# Video decoding

[Up to Video sessions](../README.md) · [Rust source](mod.rs)

Probes metadata and decodes frames or audio with fixed FFmpeg profiles.

`video_frames` resolves a session token and runs the work off the UI thread. A request without a seek position uses the [probe cache](../probe/README.md). Frame requests check the session again after decoding.

`run` builds commands from [video-args.json](video-args.json). The [Vite video server](../../../../../videoServer.ts) reads the same profiles. Check both desktop and development playback when changing a profile.

## Tauri commands

`video_frames`
