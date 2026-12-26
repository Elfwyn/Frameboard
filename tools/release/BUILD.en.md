# Building the desktop packages and user guides

**English** · [Deutsch](BUILD.md) · [Documentation](../../docs/README.md)

Run these commands from the project root on x86-64 Linux. The scripts write results to `output/` and intermediate files to `tmp/pdfs/`. Both directories stay local. The bundled example uses the four images referenced by `src-tauri/assets/example.json`. Your active storyboard is never the template.

## What do I need?

Set up the [development environment](../../README.md). Install JavaScript packages with `npm ci` and the test browser with `npx playwright install chromium`. Alternatively, set `CHROMIUM` to an existing Chromium executable.

Install the Rust targets `x86_64-unknown-linux-gnu` and `x86_64-pc-windows-gnullvm`. The media tools also need GCC, LLVM-MinGW, NASM and GNU Make. Use a full FFmpeg build with the libx264 encoder to create the sample film.

## How do I prepare the media tools?

Create `$HOME/.cache/frameboard-build`, referred to below as `B`. Put the original `ffmpeg-8.1.4.tar.xz` and `zlib-1.3.1.tar.gz` archives there. The build script checks their SHA-256 digests before extraction.

Extract LLVM-MinGW into the `mingw` subdirectory. Its licence must be at `mingw/LICENSE.TXT`. Save the Microsoft.Web.WebView2 NuGet package as `webview.nupkg` in the build directory. Match its version to `webview2-com-sys`. This edition uses 1.0.3800.47.

Build against the oldest glibc you intend to support. Check the actual library requirements with `readelf -V` afterwards.

```bash
export B="$HOME/.cache/frameboard-build"
export CARGO_TARGET_DIR="$B/target"
export RUSTFLAGS="--remap-path-prefix=$HOME=/build"
export CARGO_TARGET_X86_64_PC_WINDOWS_GNULLVM_LINKER=x86_64-w64-mingw32-clang
export CC_x86_64_pc_windows_gnullvm=x86_64-w64-mingw32-clang
export PATH="$B/mingw/bin:$PATH"
media="$PWD/tools/release/packaging/build-media.sh"
(cd "$B" && bash "$media" linux && bash "$media" windows)
```

## How do I maintain the handbook and in-app help?

Edit the German chapters in `tools/release/manual/manuscript/`. The list in `content.py` determines their order. Make each heading clear enough to stand on its own in the contents. Use complete sentences. Explain how to back up work before any step that replaces a project. Copy command names from the German interface.

Update screenshots and the index when the workflow changes. Keep the internal page keys stable. The components and `src/handbook/help.ts` use them to open the right page with F1.

By default, `python3 -m tools.release.manual` generates the German PDF and built-in help from the same manuscript and checks whether the text fits. The generated `src/handbook/handbook.json` and `public/handbook/` files are versioned, so building the app with its existing help requires no Python installation.

To regenerate the documents, install Python with ReportLab, Pillow and fontTools. Install Fira Sans Regular, SemiBold and Bold, plus DejaVu Sans Mono. Set `MANUAL_FONTS` to select the font directory. The packaging script expects licences at `/usr/share/licenses/ttf-fira-sans/OFL.txt` and `/usr/share/licenses/ttf-dejavu/LICENSE`.

## How do I generate the English guide?

Edit `tools/release/manual/manuscript/manual_en.txt`. Run `python3 -m tools.release.manual.manuscript.english` to print the German template. Match each [page key], line and field separated by a vertical bar. The adapter checks the structure, reuses the page targets and alphabetises the translated index. Use command names from `src/app/i18n/en.json`. Keep the original example filenames.

Run the following block in a separate clean copy of the source with its own `npm ci`. Both languages use the same screenshot filenames. The LAN example simulates a connection locally and creates no usable invitation. The English PDF leaves the German in-app help untouched.

```bash
(
  set -e
  export MANUAL_LANG=en SHOTS=tmp/pdfs
  node tools/release/examples/ensemble.mjs
  node tools/release/examples/examples.mjs
  PATH="$B/linux/tools:$PATH" node tools/release/capture/screens.mjs
  node tools/release/capture/lan-screens.mjs
  node tests/layers/layers.mjs
  node tests/layers/overlap/run.mjs
  node tests/editor/ribbon/run.mjs
  node tests/layers/frame-layers/run.mjs
  node tests/editor/wand.mjs
  node tests/help/tutorials.mjs
  python3 -m tools.release.manual --en
  cp output/pdf/Frameboard-User-Guide.pdf docs/
)
```

## How do I review third-party notices?

Use Python 3.11 or later and the original Cargo registry cache with the .crate archives. The generator looks for the Rust standard library documentation under `$(rustc --print sysroot)/share/doc/rust`. Set `RUST_DOCS` to that directory from the matching toolchain if necessary. Version 0.1.4 uses the official Rust 1.100.1 distribution’s documentation.

After an update, once both `cargo metadata` commands have run, generate two candidate inventories with `python3 -m tools.release.licenses.notices "$B" --candidate tmp/notice-review`. Compare both TSVs against `tools/release/licenses/`. Review versions, licence alternatives, copyright, additional notices, font and runtime terms and source requirements. Record missing upstream texts under `originals/` with provenance, versions and SHA-256 in `supplements.json`. Adopt the TSVs only after review. Normal builds never update them. Modified MPL sources require an updated source distribution matching the build.

To reproduce the [0.1.4 supplement](../../docs/Third-party.en.md), place the original unchanged ZIPs in `tmp/originals`. Use the reviewed licence update commit and run `python3 -m tools.release.licenses.supplement_014 "$B" tmp/originals output/supplement`. This creates only the supplement and its checksum.

## How do I build the packages for both systems?

Return to the original build directory. Use the same shell you used for the media tools. The scripts first create examples and screenshots. Generate the German handbook before building the app so both ZIPs contain the same text as the bundled PDF.

The package builder takes the English PDF from `docs/`. Copy the regenerated English edition back from the separate checkout before packaging. The LAN test also checks the local API and executes the first two Python blocks from `skills/frameboard/SKILL.md` in a temporary user profile. This requires Python 3.9 or later.

Generate the offline catalog from authenticated responses in the isolated test app. After version or contract changes run `python3 -m tests.api --write-catalog` from the reviewed source commit. Inspect and commit `API-catalog.json`. The regular test compares all 36 live operations against the file and executes all five skill examples. No user instance is required.

```bash
unset MANUAL_LANG
node tools/release/examples/ensemble.mjs
node tools/release/examples/examples.mjs
PATH="$B/linux/tools:$PATH" node tools/release/capture/screens.mjs
node tools/release/capture/lan-screens.mjs  # Example with a simulated connection and no usable invitation
SHOTS=tmp/pdfs node tests/layers/layers.mjs
SHOTS=tmp/pdfs node tests/layers/overlap/run.mjs
SHOTS=tmp/pdfs node tests/editor/ribbon/run.mjs
SHOTS=tmp/pdfs node tests/layers/frame-layers/run.mjs
SHOTS=tmp/pdfs node tests/editor/wand.mjs
SHOTS=tmp/pdfs node tests/help/tutorials.mjs
node tests/media/footage.mjs  # Requires a system FFmpeg with test sources
python3 -m tools.release.manual
cp output/pdf/Frameboard-Handbuch.pdf docs/Frameboard-Handbuch.pdf
node tests/help/handbook/run.mjs
node tests/layers/spans/run.mjs
node tests/media/rhythm/run.mjs
npm run build
# Linux with a display and private IPv4. Uses a temporary project.
env -u CARGO_TARGET_DIR npm run test:lan
# API, skill and JSON Schemas in an isolated Linux instance without simulated input.
# Requires Xvfb and Python with jsonschema 4.18 or later. Tests the current commit.
python3 -m tests.api
for target in x86_64-unknown-linux-gnu x86_64-pc-windows-gnullvm; do
  cargo metadata --format-version 1 --manifest-path src-tauri/Cargo.toml --locked --filter-platform "$target" > "$B/$target.json"
done
cargo build --manifest-path src-tauri/Cargo.toml --locked --release --features tauri/custom-protocol
cargo build --manifest-path src-tauri/Cargo.toml --locked --release --features tauri/custom-protocol --target x86_64-pc-windows-gnullvm
python3 -m tools.release.packaging "$B"
python3 -m tests.release.archives "$B"
python3 -m tools.release.examples.archive
(cd output/release && sha256sum -c SHA256SUMS)
```

## How do I check the finished packages?

Compare the page references in the accompanying documents against both guides. Inspect every PDF page in print preview. Test that F1 opens the relevant topic in the app.

Extract each ZIP into a new folder on its target operating system. Use a separate test profile. Check first launch, saving and loading, the ten-layer example, video import and clip export. Find FFmpeg and FFprobe under `tools/`. The packages include their sources, licence notices and build instructions. The Windows build is unsigned.
