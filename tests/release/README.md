# Release archive verification

[Up to Frameboard tests](../README.md)

Checks both portable ZIPs against the reviewed build inputs and published documentation.

Run `python3 -m tests.release.archives "$B"` from the repository root after [packaging](../../tools/release/packaging/README.md). [archives.py](archives.py) checks the Linux and Windows packages, notices, source archives, skill links and API documents. It also exercises missing or modified inputs.

The build directory must contain the matching Cargo metadata, toolchains and media sources. See the [build guide](../../tools/release/BUILD.en.md) for the full input list.
