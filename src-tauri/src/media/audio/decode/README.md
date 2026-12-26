# Soundtrack decoding

[Up to Soundtrack playback](../README.md) · [Rust source](mod.rs)

Converts supported audio formats into a Rodio sample buffer and waveform peaks.

`decode_audio` selects Rodio or FFmpeg based on the container and available decoder. `read_samples` reads the FFmpeg output. `collect_samples` builds playback data and measures peaks in one pass.

For M4A files, `m4a_duration` probes the first audio stream. FFmpeg uses this duration to exclude padding in the last AAC packet. Decoding still works without the cap if the duration is unavailable.

The `audio_formats` test generates short files with a full FFmpeg installation. Run it with `--include-ignored` and FFprobe available. To test the packaged decoder, put the release media tools in a `tools` directory beside the test executable and keep the full encoder on `PATH`.
