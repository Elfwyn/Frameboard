# Handbook generation

[Up to Release workflow](../README.md)

Produces the printable manuals and German offline help from a shared manuscript.

Run `python3 -m tools.release.manual` after generating the German screenshots. The runner writes `output/pdf/Frameboard-Handbuch.pdf`, [reader data](../../../src/handbook/handbook.json) and illustrations under `public/handbook`. Use `--en` with English captures for `Frameboard-User-Guide.pdf`.

[The entry point](__main__.py) arranges the pages. [blocks.py](blocks.py) measures and renders individual blocks. [layout.py](layout.py) draws text, images and links. [output.py](output.py) initializes fonts, language and output paths when rendering starts. Use the manuscript package directly for tests that only need text.

## Modules

| Module | Responsibility |
| --- | --- |
| [manuscript](manuscript/README.md) | Keeps the ordered German chapters and corresponding English text together. |
