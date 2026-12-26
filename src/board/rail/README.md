[Frontend guide](../../README.md) / [Desktop storyboard](../README.md)

# Scene navigation rail

Let the user jump between scenes from a compact set of thumbnails.

[SceneRail.vue](SceneRail.vue) renders the rail. [useSceneRail.ts](useSceneRail.ts) connects viewport state from [useRailWindow.ts](useRailWindow.ts) to keyboard, wheel and drag handling in [useRailInput.ts](useRailInput.ts).

Check both the centered thumbnail and the selected scene after a resize. The rail can show a sampled subset when the project has more scenes than fit on screen.
