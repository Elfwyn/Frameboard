# Example projects

[Up to Release workflow](../README.md)

Generates practice files for the tutorials, media tests and downloadable examples.

Run `node tools/release/examples/ensemble.mjs` for the ten-layer project. [ensemble.mjs](ensemble.mjs) extracts the [artwork](../art/README.en.md) with Chromium. [layers.mjs](layers.mjs) assigns each figure a position, timing and gallery entry.

Run `node tools/release/examples/examples.mjs` with a full FFmpeg build for the images, soundtrack and demonstration film. [chapters.mjs](chapters.mjs) turns scene durations into chapter boundaries.

After the remaining examples from the [build guide](../BUILD.en.md) exist, `python3 -m tools.release.examples.archive` writes `docs/Beispiele.zip` from the explicit [file list](archive.py).
