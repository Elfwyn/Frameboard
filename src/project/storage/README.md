[Frontend guide](../../README.md) / [Storyboard data](../README.md)

# Workspace and files

Synchronize the open document with disk and load the assets used by its scenes.

[workspace.ts](workspace.ts) tracks the saved version, pending writes, external changes and board-level undo. Keep its saved snapshot intact until the write succeeds so concurrent changes remain detectable.

[files.ts](files.ts) routes commands through Tauri or the development server and handles downloads. [images.ts](images.ts) holds the image and filter caches and resolves thumbnails for remote sessions.
