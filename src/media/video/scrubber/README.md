[Frontend guide](../../../README.md) / [Video sources](../README.md)

# Frame selection

Navigate a source clip by frame, chapter or time and save a still to the gallery.

[VideoScrubber.vue](VideoScrubber.vue) creates its context with [useVideoScrubber.ts](useVideoScrubber.ts). [useScrubPlayback.ts](useScrubPlayback.ts) tracks the selected frame, [useChapters.ts](useChapters.ts) provides jumps and [clipPlayback.ts](clipPlayback.ts) advances the source preview.

[useFrameCapture.ts](useFrameCapture.ts) fetches the selected frame at capture quality and emits the result. It also handles explicit sharing of this clip with the local API. [ClipTitle.vue](ClipTitle.vue) shows source information.
