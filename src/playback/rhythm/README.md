[Frontend guide](../../README.md) / [Storyboard playback](../README.md)

# Rhythm view

Show the soundtrack waveform, scene boundaries and editable beat markers together.

[RhythmView.vue](RhythmView.vue) and [useRhythmView.ts](useRhythmView.ts) assemble the view. [Waveform.vue](Waveform.vue) draws peaks. [useWaveNavigation.ts](useWaveNavigation.ts) converts between viewport positions and track time and handles panning and zoom.

[RhythmHeader.vue](RhythmHeader.vue) exposes commands and [useRhythmKeys.ts](useRhythmKeys.ts) manages keyboard navigation while the view is open. Timing changes return to the board through [bindings.ts](bindings.ts).

## Submodules

| Module | Purpose |
| --- | --- |
| [beats](beats/README.md) | Preview beat suggestions and use selected markers to adjust scene timing. |
