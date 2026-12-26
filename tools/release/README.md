# Release workflow

[Up to Frameboard tools](../README.md)

Coordinates example media, screenshots, handbook content, notices and platform ZIPs.

Follow [BUILD.en.md](BUILD.en.md) or [BUILD.md](BUILD.md) for the exact commands. First generate examples and capture the browser views. The handbook uses those files for both editions, so keep each language’s captures in its own checkout.

Prepare the platform binaries and compare their notices with the reviewed inventories. Assemble the packages and run the [archive checks](../../tests/release/README.md) against the same build directory. The examples download and the two portable packages share one file list.

## Modules

| Module | Responsibility |
| --- | --- |
| [art](art/README.md) | Provides the transparent figure sheet and background for the layer example. |
| [capture](capture/README.md) | Captures the desktop interface and simulated LAN editor for the two manuals. |
| [examples](examples/README.md) | Generates practice files for the tutorials, media tests and downloadable examples. |
| [licenses](licenses/README.md) | Matches dependency notices, platform files and source archives with reviewed inventories. |
| [manual](manual/README.md) | Produces the printable manuals and German offline help from a shared manuscript. |
| [packaging](packaging/README.md) | Assembles Linux and Windows ZIPs from explicit file lists and prepared binaries. |
