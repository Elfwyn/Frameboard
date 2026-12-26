[Frontend guide](../README.md)

# Desktop storyboard

Connect the open workspace to the scene sheet, editing dialogs, playback and project commands.

[App.vue](App.vue) mounts the main window. [useApp.ts](useApp.ts) combines the state from [useBoardState.ts](useBoardState.ts) with scene and toolbar actions and provides AppContext to the views.

[useBoardCommands.ts](useBoardCommands.ts) routes shortcuts according to focus. [useProjectFiles.ts](useProjectFiles.ts) handles file dialogs and exports. [useApiControls.ts](useApiControls.ts) adapts the same workspace to the [local API](../api/README.md).

## Submodules

| Module | Purpose |
| --- | --- |
| [toolbar](toolbar/README.md) | Present project commands, column choices, gallery actions and soundtrack controls. |
| [sheet](sheet/README.md) | Render the ordered scene rows, their editable fields and the soundtrack alongside them. |
| [scenes](scenes/README.md) | Apply board-level edits to scenes, timing and artwork that extends across rows. |
| [rail](rail/README.md) | Let the user jump between scenes from a compact set of thumbnails. |
