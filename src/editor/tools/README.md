[Frontend guide](../../README.md) / [Drawing editor](../README.md)

# Drawing tool actions

Implement user actions that change a draft or its active tool.

[useToolSelection.ts](useToolSelection.ts) selects marks and cancels gestures. [useTextEditing.ts](useTextEditing.ts) handles text input and [useImageEditing.ts](useImageEditing.ts) handles image imports, crops and adjustments.

[useLayerActions.ts](useLayerActions.ts) updates selected layers. [useMaskTools.ts](useMaskTools.ts) connects source selection and tracing to the [mask editor](../masks/README.md). Record the original state before changing linked artwork.
