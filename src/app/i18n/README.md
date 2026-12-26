[Frontend guide](../../README.md) / [Application startup](../README.md)

# Interface languages

Translate interface text and keep Quasar, the document title and the active locale in sync.

[index.ts](index.ts) selects the stored or browser language and exposes the translation helpers. The German dictionary defines the message keys. Add the same keys to [de.json](de.json), [en.json](en.json), [fr.json](fr.json) and [ja.json](ja.json).

Use the display helpers for existing shot, transition and camera terms. The saved project keeps its original values when the interface language changes.
