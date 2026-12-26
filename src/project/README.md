[Frontend guide](../README.md)

# Storyboard data

Define what a project stores and how edits preserve scene identities, artwork references and timing.

Start with [model.ts](model.ts) for Board, Scene, Mark and Concept. [parse.ts](parse.ts) validates incoming documents and fills defaults for older files. See the [file format](../../docs/File-format.md) before changing serialized fields.

[boardActions.ts](boardActions.ts) handles duplication, removal and replacement. [artwork.ts](artwork.ts) tracks referenced images, [columns.ts](columns.ts) defines optional fields and [identity.ts](identity.ts) creates IDs. Dialogs and the drawing editor use [editHistory.ts](editHistory.ts) for local undo.

## Submodules

| Module | Purpose |
| --- | --- |
| [storage](storage/README.md) | Synchronize the open document with disk and load the assets used by its scenes. |
| [layers](layers/README.md) | Describe valid layers and calculate how cutouts, split images and picture-in-picture elements appear. |
| [timeline](timeline/README.md) | Turn ordered scenes into timed frames, shared image spans and source-video cuts. |
