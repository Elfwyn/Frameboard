# ProRes encoding

[Up to Clip export](../README.md) · [Rust source](mod.rs)

Renders a single validated frame range and verifies the resulting timestamps.

`render` uses FFmpeg to write a temporary movie. It checks the caller’s activity callback while the process runs and terminates the child on cancellation.

FFprobe verifies the frame count, first timestamp and position of the selected frame before the movie is published. See [timing](../timing/README.md) for the calculation of the expected range.
