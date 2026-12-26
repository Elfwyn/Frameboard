# Storyboard smoke test

[Up to Board workflows](../README.md)

Covers a complete edit, save, preview and export cycle.

[run.mjs](run.mjs) copies the storyboard and images to a temporary directory, starts the app and simulates an external file change. [Artwork](checkArtwork.mjs), [rows](checkRows.mjs) and [timing](checkTiming.mjs) cover selection, table actions, playback and export in the same session.

## Run from the repository root

- `npm test` runs [run.mjs](run.mjs)
