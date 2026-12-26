# How does Frameboard store a storyboard?

**English** · [Deutsch](Datenformat.md) · [Documentation](README.md)

Frameboard keeps the active storyboard in `board.json`. On Windows the default directory is `%LOCALAPPDATA%\de.amv.frameboard\storyboard`. On Linux it is `$XDG_DATA_HOME/de.amv.frameboard/storyboard`, falling back to `~/.local/share/de.amv.frameboard/storyboard` when `XDG_DATA_HOME` is unset.

To work with a live editor draft, use the [local API and skill](../API.md). Finish the draft and disable the API before editing the file directly.

## How can another program edit the file?

If you use a script or a tool such as Codex, point both programs at the same working directory. Frameboard has no built-in chat connection. It checks the file for changes about every 1.2 seconds and defers reloading while you edit or play back a scene.

Read the current file before every change. Check again for intervening edits before replacing it. When saving, Frameboard briefly creates a `.lock` file and replaces the project file atomically. If changes conflict, you can choose a version in the app and recover the other with **Undo** during that session.

## How do scenes refer to images and music?

The order of entries in `scenes` determines playback order. Preserve existing IDs and fields. Give each new scene a unique ID. Place new images in `images/` before updating the `image` reference. Give each version its own filename ending in .webp, .png, .jpg or .jpeg. Use only ASCII letters, digits, full stops, hyphens and underscores.

The `columns` field lists the visible optional [columns](../src/project/columns.ts). When absent, Frameboard shows action, direction and sound. Music adds the audio track and lyrics.

The `track.file` field points to the copy in `audio/`. The `track.label` field stores the original filename. The optional `track.markers` array holds beat times in seconds from the start of the song. Use strictly increasing values with at most two decimal places and no duplicates.

Each tile in the optional `gallery` array has an `id`, a `title` and an `image`. For a video still, `video` records the filename in `file`, the file size in `bytes`, the one-based frame number in `frame` and the timestamp in microseconds in `timeUs`. The fields `relative`, `chapter` and `chapterTitle` are optional.

## How do I set times and transitions?

The `offset` value sets the first scene’s start time in seconds. Each scene has a `duration`. To shift a later scene’s start, change the preceding scene’s duration. The smallest unit is one hundredth of a second. Exported projects include calculated start and end times in `timeline`. When a main video is split, `scene.videoOffset` specifies how many seconds after the original video marker the excerpt begins.

The `transition` field selects a [transition](../src/project/timeline/motion.ts). The `transitionDuration` value specifies how many seconds the transition takes at the end of the scene.

## How are drawings and layers represented?

Every drawing object in `marks` has a project-wide unique `id`. Preserve it when moving or editing an object. Assign a new ID to each genuine copy. For older files, Frameboard supplies missing IDs and resolves duplicates in memory. It saves these IDs with the next project change. Layer ordering retains its separate `layer.orderId`.

The `marks` canvas measures 1280 × 720 units with the origin at the top left. Points `a` and `b` each hold an `[x, y]` pair. The `color` format is `#rrggbb`. The `width` field holds the stroke width.

Use an `arrow` for a pan. A camera move can have a pair of 16:9 frames, `start` for the initial view and `zoom` for the destination. The `camera` field summarises the move. A freehand `pen` stroke needs a list of `points`. A `text` object stores its wording in `text`. A `note` arrow serves only as an annotation.

The types `split`, `pip` and `mask` contain a `layer` object. The source is either a scene ID in `layer.source` or a filename in `layer.image`. A mask needs at least three points in `points`. Additional closed point lists in `rings` describe holes or disconnected regions using the even-odd rule. The `layer.travel` field holds the start and end of the motion arrow. The sequence in `marks` determines layer order from back to front.

In `cameraCue` and `layer`, the fields `from` and `to` specify the start and end as fractions from 0 to 1. See the [effect definitions](../src/project/layers/effects.ts) for the remaining fields and supported easing curves.
