[Frontend guide](../../README.md) / [Desktop storyboard](../README.md)

# Board toolbar and menus

Present project commands, column choices, gallery actions and soundtrack controls.

[BoardHeader.vue](BoardHeader.vue) and [BoardRibbon.vue](BoardRibbon.vue) expose commands through the header and ribbon. [BoardSummary.vue](BoardSummary.vue) connects the project title, track controls and gallery. [Options.vue](Options.vue) and [ColumnMenu.vue](ColumnMenu.vue) expose preferences.

For an action that appears in several menus, check [SceneCommands.vue](SceneCommands.vue) or [GalleryCommands.vue](GalleryCommands.vue) first. Gallery edits live in [useConceptGallery.ts](useConceptGallery.ts) and track imports in [useBoardMusic.ts](useBoardMusic.ts).
