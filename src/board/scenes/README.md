[Frontend guide](../../README.md) / [Desktop storyboard](../README.md)

# Scene editing

Apply board-level edits to scenes, timing and artwork that extends across rows.

Start in [useSceneActions.ts](useSceneActions.ts) to follow add, edit and remove commands. [useSceneTiming.ts](useSceneTiming.ts) validates time inputs, [useRowDrag.ts](useRowDrag.ts) reorders rows and [useBoardPreview.ts](useBoardPreview.ts) selects preview material.

[useImageStrips.ts](useImageStrips.ts) resolves the scene that owns a strip. [stripDrag.ts](stripDrag.ts) previews a resize before commit. [StripMenu.vue](StripMenu.vue) and [AssetDialog.vue](AssetDialog.vue) provide actions for the selected strip.
