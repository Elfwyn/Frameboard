[Frontend guide](../../README.md) / [Drawing editor](../README.md)

# Cutout selection

Turn a selection of image pixels into an editable contour.

[Wand.vue](Wand.vue) draws the selection interface. [useWandSelection.ts](useWandSelection.ts) manages the brush, tolerance, selection history and contour confirmation. [bindings.ts](bindings.ts) describes the data exchanged with the editor.

Change region detection or outline extraction in the [pixel algorithms](../../media/images/wand.ts) so interactive and API selections use the same rules.
