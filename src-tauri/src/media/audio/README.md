# Soundtrack playback

[Up to Native media](../README.md) · [Rust source](mod.rs)

Maintains the decoded soundtrack and its playback position.

`prepare_audio` resolves a [workspace asset](../../workspace/assets/README.md) and stores the decoded samples in the managed `Audio` state. The returned duration and waveform peaks describe the same samples that the player uses.

`start_audio` starts the requested interval in seconds. `audio_position` supplies the playhead and `stop_audio` can also unload samples. The video scrubber has a [separate sink](../video/playback/README.md).

## Submodules

| Module | Responsibility |
| --- | --- |
| [decode](decode/README.md) | Converts supported audio formats into a Rodio sample buffer and waveform peaks. |

## Tauri commands

`prepare_audio`, `start_audio`, `audio_position`, `stop_audio`
