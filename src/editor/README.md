[Frontend guide](../README.md)

# Drawing editor

Edit a private scene draft from the desktop board or a connected LAN browser.

[Editor.vue](Editor.vue) receives the scene, related rows and event callbacks defined in [bindings.ts](bindings.ts). [useEditor.ts](useEditor.ts) creates the editor context and connects the canvas, tools and controls.

[useDrawingState.ts](useDrawingState.ts) owns selection and gesture state. [useDrawingHistory.ts](useDrawingHistory.ts) snapshots the draft and linked scenes together. [useDrawingKeys.ts](useDrawingKeys.ts) routes shortcuts and [useDrawingSession.ts](useDrawingSession.ts) handles preview, save and synchronization.

## Submodules

| Module | Purpose |
| --- | --- |
| [canvas](canvas/README.md) | Translate pointer gestures into edits in the 1280 × 720 drawing coordinate system. |
| [controls](controls/README.md) | Present the active drawing tools and adapt available commands to the selection. |
| [tools](tools/README.md) | Implement user actions that change a draft or its active tool. |
| [layers](layers/README.md) | List, select, reorder and configure local and inherited layers. |
| [masks](masks/README.md) | Turn a selection of image pixels into an editable contour. |
