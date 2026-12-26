[Frontend guide](../../README.md) / [Shared controls and rendering](../README.md)

# Scene rendering

Draw artwork, stacked layers, guides and annotations for a scene.

[LayerStack.vue](LayerStack.vue) renders the background and ordered layers. [Overlay.vue](Overlay.vue) draws SVG annotations and selection guides using [useMarkGeometry.ts](useMarkGeometry.ts). [SceneThumb.vue](SceneThumb.vue) combines them for compact previews.

A visual change can affect several outputs. Compare a thumbnail, the drawing canvas, playback and a [rendered export](../../export/renderFrame.ts) when adjusting coordinates or stacking.
