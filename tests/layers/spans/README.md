# Layer spans

[Up to Image layers](../README.md)

Checks image tracks that extend across scene boundaries.

[run.mjs](run.mjs) creates adjacent scenes and shared artwork. Follow [resize checks](checkResize.mjs) for span boundaries, [raster checks](checkRaster.mjs) for image content and [stacking checks](checkZOrder.mjs) for the visible ordering of overlapping tracks.

## Run from the repository root

- `npm run test:spans` runs [run.mjs](run.mjs)
