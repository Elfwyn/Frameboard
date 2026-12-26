# Clip export

[Up to Desktop export](../README.md) · [Rust source](mod.rs)

Defines the shot and report data shared by both clip export paths.

`valid_shots` checks timeline durations and handles in microseconds. `Shot` groups clips with their roles and [source metadata](../../media/video/sources/README.md). `Report` records the output directory, counts and cancellation state.

The caller supplies source resolution, cancellation checks and progress reporting to `write_shots`. This keeps native dialogs and API permissions outside the rendering code.

## Submodules

| Module | Responsibility |
| --- | --- |
| [timing](timing/README.md) | Converts FFprobe packet timestamps into frame ranges with head and tail handles. |
| [encode](encode/README.md) | Renders a single validated frame range and verifies the resulting timestamps. |
| [report](report/README.md) | Organizes output by scene and records clip outcomes in `Schnittliste.csv`. |
| [tests](tests/README.md) | Verifies frame selection and rendered files using synthetic media. |
