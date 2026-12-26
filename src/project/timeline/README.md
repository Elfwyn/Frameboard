[Frontend guide](../../README.md) / [Storyboard data](../README.md)

# Scene timing and composition

Turn ordered scenes into timed frames, shared image spans and source-video cuts.

[time.ts](time.ts) accumulates durations in hundredths of a second. [rhythm.ts](rhythm.ts) aligns and splits scenes at markers. [motion.ts](motion.ts) computes camera movement and transition timing.

[spans.ts](spans.ts) projects artwork from its owning scene into later frames. [cutPlan.ts](cutPlan.ts) converts source ranges and transition handles to microseconds for clip export. A projected frame must never replace its owner in a saved project.
