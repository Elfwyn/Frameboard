# Portable packages

[Up to Release workflow](../README.md)

Assembles Linux and Windows ZIPs from explicit file lists and prepared binaries.

[build-media.sh](build-media.sh) builds FFmpeg and FFprobe in the external build directory. [Start.sh](Start.sh) starts the extracted Linux application. [README.txt](README.txt) provides the platform-specific instructions included in each ZIP.

Run `python3 -m tools.release.packaging "$B"` after the [build prerequisites](../BUILD.en.md) are ready. [The packager](__main__.py) collects the examples and notices. [files.py](files.py) sets file modes and rejects embedded local paths. Run the [archive tests](../../../tests/release/README.md) after assembly.
