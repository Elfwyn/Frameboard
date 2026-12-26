# Clip export tests

[Up to Clip export](../README.md) · [Rust source](mod.rs)

Verifies frame selection and rendered files using synthetic media.

`scene` builds a minimal shot with a known source frame. The timestamp test covers presentation order, discarded packets, offsets and short handles. The media tests generate temporary files to check shifted variable timestamps, cancellation and ProRes output.

Run `cargo test --locked --manifest-path src-tauri/Cargo.toml export::clips::tests` from the repository root with FFmpeg and FFprobe installed.
