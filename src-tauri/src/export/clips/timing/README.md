# Frame timing

[Up to Clip export](../README.md) · [Rust source](mod.rs)

Converts FFprobe packet timestamps into frame ranges with head and tail handles.

`Index::parse` discards flagged packets, subtracts the container start time and sorts presentation timestamps. It rejects duplicate or empty timestamps. The [frontend decoder](../../../../../src/media/video/decode.ts) uses the same timeline.

`Index::range` checks the original one-based frame number against its timestamp before applying a split offset. It returns the available range in microseconds and flags handles or body frames that extend beyond the source.
