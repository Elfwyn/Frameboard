[Frontend guide](../../README.md) / [Source media](../README.md)

# Soundtrack data

Validate, store and decode the soundtrack and estimate beats from its waveform.

[audioFormats.ts](audioFormats.ts) lists supported formats for the app and development server. [tracks.ts](tracks.ts) imports the file and exposes decoded audio, duration and peaks. [beats.ts](beats.ts) estimates tempo and suggests markers.

Playback position belongs to the [transport](../../playback/transport.ts). The [rhythm view](../../playback/rhythm/README.md) lets the user review and edit suggestions.
