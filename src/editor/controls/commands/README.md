[Frontend guide](../../../README.md) / [Editor controls](../README.md)

# Drawing commands

Group command menus by the object or property being edited.

Use [ImageCommands.vue](ImageCommands.vue) and [PictureCommands.vue](PictureCommands.vue) for picture settings, [LayerCommands.vue](LayerCommands.vue) and [MarkCommands.vue](MarkCommands.vue) for selection-specific commands, and [TransitionCommands.vue](TransitionCommands.vue) for transition type and duration.

The [ribbon](../DrawingRibbon.vue) and [canvas menu](../CanvasMenu.vue) decide when each group is visible. The commands read the current draft from the editor context.
