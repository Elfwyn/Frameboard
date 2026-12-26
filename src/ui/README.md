[Frontend guide](../README.md)

# Shared controls and rendering

Provide reusable controls, event types and visual components for multiple screens.

[HistoryButtons.vue](HistoryButtons.vue) shows undo and redo controls. [events.ts](events.ts) preserves typed Vue event signatures when a component passes its emit function to a composable.

Keep changes to project data in the owning feature. The same renderer must work for the board, editor, playback and export.

## Submodules

| Module | Purpose |
| --- | --- |
| [ribbon](ribbon/README.md) | Display tabs and actions consistently across the board, drawing editor and rhythm view. |
| [scene](scene/README.md) | Draw artwork, stacked layers, guides and annotations for a scene. |
