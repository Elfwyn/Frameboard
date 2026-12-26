[Frontend guide](../../README.md) / [Source media](../README.md)

# Gallery browser

Browse project artwork, import new images and select frames from video files.

[Gallery.vue](Gallery.vue) renders the collection and lightbox. [useGalleryBrowser.ts](useGalleryBrowser.ts) manages selection, import dialogs and the lifetime of the selected clip or folder. [bindings.ts](bindings.ts) lists the events sent to the board.

The board applies gallery changes through [useConceptGallery](../../board/toolbar/useConceptGallery.ts). This keeps gallery actions in the same undo history as scene edits.
