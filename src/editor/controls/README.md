[Frontend guide](../../README.md) / [Drawing editor](../README.md)

# Editor controls

Present the active drawing tools and adapt available commands to the selection.

[DrawingRibbon.vue](DrawingRibbon.vue) chooses tabs and actions for the current editing mode. [CanvasMenu.vue](CanvasMenu.vue) exposes contextual actions, [DrawingSidebar.vue](DrawingSidebar.vue) controls tool panels and [DrawingFooter.vue](DrawingFooter.vue) shows session controls.

Read the editor context from [useEditor.ts](../useEditor.ts). Delegate changes to [tool actions](../tools/README.md) so different controls share the same history behavior.

## Submodules

| Module | Purpose |
| --- | --- |
| [commands](commands/README.md) | Group command menus by the object or property being edited. |
