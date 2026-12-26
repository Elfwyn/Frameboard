[Frontend guide](../../README.md) / [Source media](../README.md)

# Image adjustments

Crop, filter and transform artwork and compute masks from source pixels.

[ImageDialog.vue](ImageDialog.vue) previews a scene with temporary adjustments. [ImageControls.vue](ImageControls.vue) is also used for individual layers. [imageLook.ts](imageLook.ts) validates appearance settings and derives display transforms.

Use [crop.ts](crop.ts) for framing, [filters.ts](filters.ts) for pixel effects and [wand.ts](wand.ts) for connected regions and contours. The [mask editor](../../editor/masks/README.md) manages the interactive selection.
