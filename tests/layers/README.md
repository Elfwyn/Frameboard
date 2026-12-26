# Image layers

[Up to Frameboard tests](../README.md)

Tests the layer list, visibility, stacking and timing across scenes.

[layers.mjs](layers.mjs) uses the [ten-layer example](../../tools/release/examples/ensemble.mjs) to check renaming, locks, drag operations, undo and reopening a saved project. The specialized scenarios below cover interactions between multiple layers.

## Run from the repository root

- `npm run test:layers` runs [layers.mjs](layers.mjs)

## Modules

| Module | Responsibility |
| --- | --- |
| [frame-layers](frame-layers/README.md) | Verifies the timing of multiple video-derived cutouts and picture-in-picture layers. |
| [overlap](overlap/README.md) | Tests picking and moving an individual subject among overlapping layers. |
| [spans](spans/README.md) | Checks image tracks that extend across scene boundaries. |
