[Frontend guide](../../README.md) / [Drawing editor](../README.md)

# Canvas input

Translate pointer gestures into edits in the 1280 × 720 drawing coordinate system.

[viewport.ts](viewport.ts) maps screen and canvas coordinates. [useCanvasLayers.ts](useCanvasLayers.ts) resolves visible projections back to their owners. [useWindowOverlays.ts](useWindowOverlays.ts) tracks overlapping controls.

Trace a gesture through [usePointerStart.ts](usePointerStart.ts), [usePointerMove.ts](usePointerMove.ts) and [usePointerFinish.ts](usePointerFinish.ts). Keep the initial geometry available until the gesture is committed or cancelled.
