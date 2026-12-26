# Video layers

[Up to Image layers](../README.md)

Verifies the timing of multiple video-derived cutouts and picture-in-picture layers.

[run.mjs](run.mjs) reads `tmp/pdfs/Beispiele/Probefilm.mkv` and extracts real frames. [checkFrameTiming.mjs](checkFrameTiming.mjs) compares the four source marks in the cut plan with the saved composition and preview. Use the [example generator](../../../tools/release/examples/README.md) to recreate the film.

## Run from the repository root

- `npm run test:frame-layers` runs [run.mjs](run.mjs)
