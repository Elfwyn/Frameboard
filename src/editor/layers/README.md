[Frontend guide](../../README.md) / [Drawing editor](../README.md)

# Layer panel

List, select, reorder and configure local and inherited layers.

[LayerPanel.vue](LayerPanel.vue) uses [useLayerPanel.ts](useLayerPanel.ts) to combine [useLayerList.ts](useLayerList.ts) with drag ordering in [useLayerSorting.ts](useLayerSorting.ts). The rows may include the scene background and artwork owned by an earlier scene.

[LayerFields.vue](LayerFields.vue) edits appearance, [CueFields.vue](CueFields.vue) edits animation timing and [CutoutPicker.vue](CutoutPicker.vue) selects source artwork. Shared geometry and ordering rules live in [project layers](../../project/layers/README.md).
