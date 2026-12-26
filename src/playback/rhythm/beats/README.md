[Frontend guide](../../../README.md) / [Rhythm view](../README.md)

# Beat editing

Preview beat suggestions and use selected markers to adjust scene timing.

[BeatControls.vue](BeatControls.vue) presents the commands. [useBeatGrid.ts](useBeatGrid.ts) derives candidates from audio analysis, and [useBeatMarkers.ts](useBeatMarkers.ts) handles marker selection, dragging and keyboard nudges.

[useBeatSuggestions.ts](useBeatSuggestions.ts) applies proposals through the [timeline operations](../../../project/timeline/rhythm.ts). Change the underlying tempo estimator in [audio analysis](../../../media/audio/beats.ts).
