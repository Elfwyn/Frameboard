[Frontend guide](../README.md)

# Project and image export

Produce portable project files, rendered frames and printable storyboards for both the board and local API.

[archive.ts](archive.ts) packages the board, timeline and referenced assets. [renderFrame.ts](renderFrame.ts) renders a snapshot with the same [scene components](../ui/scene/README.md) as the screen. [pdf.ts](pdf.ts) places these images and scene text on pages.

[preview.ts](preview.ts) samples the storyboard clock, camera and transition geometry for MP4 export. Each frame goes directly to the [desktop encoder](../../src-tauri/src/export/preview.rs). Static stretches are sent as short runs of identical frames.

Keep the PDF renderer behind the dynamic imports in [board file commands](../board/useProjectFiles.ts) and [API outputs](../api/handlers/outputs.ts). Video clip ranges come from the [cut plan](../project/timeline/cutPlan.ts).
