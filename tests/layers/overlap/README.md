# Overlapping artwork

[Up to Image layers](../README.md)

Tests picking and moving an individual subject among overlapping layers.

[fixture.mjs](fixture.mjs) creates an editable workspace from the ten-layer example. [run.mjs](run.mjs) shares it with [picking checks](checkPicking.mjs) and [inheritance checks](checkInheritance.mjs). Inspect these when an edit affects the wrong visible layer or scene.

## Run from the repository root

- `npm run test:overlap` runs [run.mjs](run.mjs)
