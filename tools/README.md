# Frameboard tools

[Project overview](../README.md)

The release tools generate the teaching material, verify third-party inputs and assemble the desktop packages.

Start with the [build guide](release/BUILD.en.md) or its [German edition](release/BUILD.md) for a complete build. Run commands from the repository root with Python 3.11+ and the npm dependencies installed. The [unit tests](../tests/unit/README.md) check the transformations without creating a release.

Use an isolated checkout for a full run. Captures and example projects share `tmp/pdfs`. The German manual also updates tracked in-app help. Assembling archives replaces files under `output/release`.

## Modules

| Module | Responsibility |
| --- | --- |
| [release](release/README.md) | Coordinates example media, screenshots, handbook content, notices and platform ZIPs. |
