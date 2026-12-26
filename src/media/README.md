[Frontend guide](../README.md)

# Source media

Import images and soundtracks, browse the gallery and capture frames from approved video sources.

Start in [Gallery.vue](gallery/Gallery.vue) for an import initiated in the UI. A captured frame becomes a gallery item with source metadata. The [workspace](../project/storage/README.md) persists the asset, and [playback](../playback/README.md) coordinates the resulting tracks.

## Submodules

| Module | Purpose |
| --- | --- |
| [audio](audio/README.md) | Validate, store and decode the soundtrack and estimate beats from its waveform. |
| [gallery](gallery/README.md) | Browse project artwork, import new images and select frames from video files. |
| [images](images/README.md) | Crop, filter and transform artwork and compute masks from source pixels. |
| [video](video/README.md) | Open approved video files, index presentation timestamps and decode frames for capture or playback. |
