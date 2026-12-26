# Frameboard frontend

Start with the screen that owns the interaction. The desktop and LAN browser use separate entry points and share the drawing editor, rendering code and playback controls.

| Entry point | Root component | Role |
| --- | --- | --- |
| [main.ts](main.ts) | [App.vue](board/App.vue) | Open the storyboard, manage project files and host editing sessions. |
| [remote.ts](remote.ts) | [Remote.vue](sharing/remote/Remote.vue) | Edit the draft shared by the desktop and send changes back to the host. |

## Module map

| Module | Purpose |
| --- | --- |
| [app](app/README.md) | Set up the Vue environment shared by the desktop window and the LAN browser. |
| [project](project/README.md) | Define what a project stores and how edits preserve scene identities, artwork references and timing. |
| [board](board/README.md) | Connect the open workspace to the scene sheet, editing dialogs, playback and project commands. |
| [editor](editor/README.md) | Edit a private scene draft from the desktop board or a connected LAN browser. |
| [media](media/README.md) | Import images and soundtracks, browse the gallery and capture frames from approved video sources. |
| [playback](playback/README.md) | Keep preview images and sound aligned to a common clock. |
| [export](export/README.md) | Produce portable project files, rendered frames and printable storyboards for both the board and local API. |
| [ui](ui/README.md) | Provide reusable controls, event types and visual components for multiple screens. |
| [handbook](handbook/README.md) | Resolve contextual help topics and present the searchable handbook in both applications. |
| [sharing](sharing/README.md) | Synchronize a drawing draft between the desktop host and a browser on the local network. |
| [api](api/README.md) | Connect authorized local clients to the current desktop workspace and editor. |

## Trace a change

- **Edit a scene** — [row](board/sheet/SceneRow.vue) → [scene actions](board/scenes/useSceneActions.ts) → [drawing session](editor/useDrawingSession.ts) → [workspace](project/storage/workspace.ts).
- **Capture a film frame** — [gallery](media/gallery/Gallery.vue) → [scrubber](media/video/scrubber/VideoScrubber.vue) → [capture](media/video/scrubber/useFrameCapture.ts) → [image storage](project/storage/images.ts).
- **Show a layer across a cut** — [span projection](project/timeline/spans.ts) → [layer order](project/layers/layerOrder.ts) → [scene renderer](ui/scene/LayerStack.vue).

## Reading the code

The import prefix `@/` starts at this directory. A relative path usually connects neighboring files. Vue components describe the interface. Functions named `use…` connect reactive state, actions and lifecycle hooks. A local `bindings.ts` defines the inputs and events for its feature.

Each module has its own guide with links to its entry points and nested modules. For the Rust backend, coding conventions and test commands, see the [development guide](../docs/Development.md).
