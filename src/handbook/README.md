[Frontend guide](../README.md)

# Offline help

Resolve contextual help topics and present the searchable handbook in both applications.

[help.ts](help.ts) identifies the active tool or panel. [Handbook.vue](Handbook.vue) displays the dialog, and [useBookReader.ts](useBookReader.ts) manages F1, search, topic links, keyboard navigation and focus.

The [manual generator](../../tools/release/manual/__main__.py) writes [handbook.json](handbook.json) and the built-in illustrations. Edit the [source chapters](../../tools/release/manual/manuscript/) and preserve topic keys referenced by the UI. See the [build guide](../../tools/release/BUILD.en.md) for regeneration.
