# Frameboard tests

[Project overview](../README.md)

Start with the unit tests, then choose a scenario for the workflow you changed.

Run commands from the repository root. [Development setup](../docs/Development.md) covers the app builds. The [release guide](../tools/release/BUILD.en.md) lists the full media and platform prerequisites.

## Fast checks

```sh
npm run test:unit
cargo test --locked --manifest-path src-tauri/Cargo.toml
```

The first command runs standard-library Python and Node.js tests without a browser. Use Python 3.11+ and Node.js 22.12+. The Rust tests need a built LAN editor and FFmpeg. Run `npm run build` first on a clean checkout. Add `-- --include-ignored` to the Cargo command for the audio codec matrix.

## Browser scenarios

Run `npm ci` and `npx playwright install chromium` or set `CHROMIUM` to a compatible executable. Start with `npm test`. Each scenario creates a temporary workspace. Some read the repository storyboard, so use a clean checkout with the bundled example for reproducible results.

Media tests use FFmpeg and FFprobe with test sources and libx264. Extract [Beispiele.zip](../docs/Beispiele.zip) into `tmp/pdfs/` for the frame and tutorial scenarios. Run screenshot and release workflows in a separate checkout because they update generated files.

## Desktop checks

Run `npm run test:lan` after `npm run build` on a private Linux network. Use `python3 -m tests.api` for API contract coverage in an isolated copy of the current commit. See the relevant module below before running either suite.

## Modules

| Module | Responsibility |
| --- | --- |
| [api](api/README.md) | Runs a private desktop instance from a trusted Git tree and compares live API behavior with the catalog. |
| [board](board/README.md) | Exercises storyboard editing and navigation through long scene lists. |
| [desktop](desktop/README.md) | Runs the built Linux application with Chromium and a temporary project. |
| [editor](editor/README.md) | Tests private drafts, image transforms, selections and editor controls. |
| [help](help/README.md) | Exercises translated controls, guided tutorials and in-app navigation. |
| [layers](layers/README.md) | Tests the layer list, visibility, stacking and timing across scenes. |
| [media](media/README.md) | Tests audio playback, video decoding, beat markers and shot timing. |
| [release](release/README.md) | Checks both portable ZIPs against the reviewed build inputs and published documentation. |
| [support](support/README.md) | Starts the Vite server and Chromium for the browser scenarios. |
| [unit](unit/README.md) | Checks data transformations, test fixtures and archive contents without running the app. |
