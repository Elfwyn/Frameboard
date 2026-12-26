[Frontend guide](../../README.md) / [Storyboard data](../README.md)

# Layer rules

Describe valid layers and calculate how cutouts, split images and picture-in-picture elements appear.

[effects.ts](effects.ts) defines cue and layer fields and their validators. [geometry.ts](geometry.ts) calculates clip shapes, bounds and scale limits. [animation.ts](animation.ts) evaluates transforms and visibility over time.

[layerOrder.ts](layerOrder.ts) resolves stacking for the current scene, including layers inherited across cuts. The [layer panel](../../editor/layers/README.md) edits that order and the [scene renderer](../../ui/scene/README.md) draws it.
