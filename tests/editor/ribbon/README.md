# Editor ribbon

[Up to Image editor](../README.md)

Tests contextual controls across viewport sizes and layer selections.

[run.mjs](run.mjs) creates the drawing session. [Layout](checkRibbonLayout.mjs) verifies control placement. [Commands](checkRibbonCommands.mjs) checks tool actions. [Layer tools](checkLayerTools.mjs) exercises transforms on the selected layer. The screenshot mode uses the [capture locale](../../../tools/release/capture/capture-locale.mjs).

## Run from the repository root

- `npm run test:ribbon` runs [run.mjs](run.mjs)
