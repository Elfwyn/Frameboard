# LAN HTTP routes

[Up to LAN sharing](../README.md) · [Rust source](mod.rs)

Serves the embedded editor and media authorized by the current snapshot.

`protect` checks the host, origin and session state and sets response headers. `asset` maps the root to `editor.html` in the embedded `dist-editor` bundle. Rebuild that bundle before compiling changes to the browser editor.

`media` checks the media key and snapshot membership before using the [workspace checks](../../workspace/assets/README.md). `read_media` loads the approved file and can generate a PNG thumbnail on a blocking worker.
