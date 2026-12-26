[Frontend guide](../../../README.md) / [API discovery and validation](../README.md)

# API field definitions

Build request and response schemas from reusable types, bounds, defaults and required keys.

[fields.ts](fields.ts) defines primitive schema constructors. [options.ts](options.ts) groups shared timing, confirmation and appearance options. [results.ts](results.ts) describes common response shapes.

[sceneChanges.ts](sceneChanges.ts) defines scene and draft changes. [artSchema.ts](artSchema.ts) describes artwork edits, and [workSchema.ts](workSchema.ts) covers project, playback and beat operations. The [operation registry](../operations.ts) combines these definitions.
