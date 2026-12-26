[Frontend guide](../../README.md) / [Shared controls and rendering](../README.md)

# Command ribbon

Display tabs and actions consistently across the board, drawing editor and rhythm view.

[Ribbon.vue](Ribbon.vue) handles tab selection and layout. [RibbonButton.vue](RibbonButton.vue) renders one command and an optional popup. [RibbonToggle.vue](RibbonToggle.vue) uses [visibility.ts](visibility.ts) to remember the visibility preference.

Feature-specific commands belong in the [board toolbar](../../board/toolbar/README.md), [drawing controls](../../editor/controls/README.md) or [rhythm header](../../playback/rhythm/RhythmHeader.vue).
