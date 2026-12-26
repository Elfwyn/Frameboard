[Frontend guide](../../README.md) / [Desktop storyboard](../README.md)

# Storyboard sheet

Render the ordered scene rows, their editable fields and the soundtrack alongside them.

[SceneSheet.vue](SceneSheet.vue) chooses where to insert the drawing editor. [SceneRow.vue](SceneRow.vue) draws each preview, [SceneCells.vue](SceneCells.vue) lays out the fields and [Field.vue](Field.vue) handles an individual entry. The context menu lives in [SceneMenu.vue](SceneMenu.vue).

[TrackBar.vue](TrackBar.vue) and [TrackCell.vue](TrackCell.vue) share the [playback clock](../../playback/transport.ts). Route changes through the [scene actions](../scenes/README.md) so undo and selection stay consistent.
