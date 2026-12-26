# Image editor

[Up to Frameboard tests](../README.md)

Tests private drafts, image transforms, selections and editor controls.

[editorHistory.mjs](editorHistory.mjs) checks branching undo history, preview, discard and explicit save. [crop.mjs](crop.mjs) checks crop gestures and [wand.mjs](wand.mjs) exercises selection masks. When capturing wand screenshots, generate the [layer example](../../tools/release/examples/README.md) first.

## Run from the repository root

- `npm run test:editor` runs [editorHistory.mjs](editorHistory.mjs)
- `npm run test:crop` runs [crop.mjs](crop.mjs)
- `npm run test:wand` runs [wand.mjs](wand.mjs)

## Modules

| Module | Responsibility |
| --- | --- |
| [composition](composition/README.md) | Checks how gallery images, masks and snapshots move between scenes and projects. |
| [ribbon](ribbon/README.md) | Tests contextual controls across viewport sizes and layer selections. |
