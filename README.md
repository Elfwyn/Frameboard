# Frameboard

**English** · [Deutsch](README.de.md) · [User guide (PDF)](docs/Frameboard-User-Guide.pdf) · [Examples (ZIP)](docs/Beispiele.zip) · [Version history](changes.md)

Frameboard is an offline storyboard editor for Windows and Linux. Plan a film, animation or music video shot by shot. Sketch an idea, combine it with stills from your footage and play the sequence against a soundtrack. Once the timing works, export a storyboard for review or take the clips and cut list into your video editor.

## What you can do

| Task | How Frameboard helps |
| --- | --- |
| Plan a sequence | Arrange scenes, describe the action and camera direction, and set durations and transitions. |
| Build a shot | Draw over an image, cut out a subject, stack layers and move artwork across several scenes. |
| Find a frame | Browse a video folder, jump to a chapter and step through individual frames to pick the right moment. |
| Cut to music | Listen to the soundtrack, inspect its waveform and use beat suggestions or your own markers to place cuts. |
| Review the storyboard | Play the sequence with sound, camera moves, transitions and timed layers. Adjust a shot and replay it. |
| Hand off the work | Export the preview as MP4, a PDF, PNG images or ProRes clips with extra frames for trimming and a CSV cut list. |

<a id="wo-bekomme-ich-frameboard-und-was-brauche-ich-dafür"></a>

## Installation and system requirements

Download the ZIP for your system from the [release assets](https://github.com/Elfwyn/Frameboard/releases/latest) and extract **the entire folder**. Both packages include FFmpeg, FFprobe, fonts, icons, example projects and both PDF manuals. You can run them without installing Node.js or Rust.

| Download | Requirements | Start |
| --- | --- | --- |
| [Windows x64](https://github.com/Elfwyn/Frameboard/releases/latest/download/Frameboard-Windows-x64.zip) | Windows 10 or 11 and [Microsoft WebView2 Runtime](https://developer.microsoft.com/en-us/microsoft-edge/webview2/) | Open `Frameboard.exe`. Keep `WebView2Loader.dll` next to it. The build is unsigned. |
| [Linux x64](https://github.com/Elfwyn/Frameboard/releases/latest/download/Frameboard-Linux-x64.zip) | x86-64, kernel 6.1+, glibc 2.35+, GTK 3, WebKitGTK 4.1 and ALSA | Open a terminal in the extracted `Frameboard` folder and run `sh Start.sh`. |

Keep the `tools` folder beside the application. See [Getting started](docs/Getting-started.md) for Linux package commands, startup help and storage locations.

## Try your first sequence

1. Open the example storyboard that appears on first launch. Play the four shots and watch the cut from the wide shot to the close-up.
2. Open a scene image, draw a new element and apply the edit. Change the scene duration and replay the cut.
3. Try the [three guided exercises](docs/Frameboard-User-Guide.pdf#page=39) with the images and music in `Beispiele`. Press **F1** for contextual help in German.

Frameboard saves the active project locally. **Export your project before opening another one.** The `.frameboard.json` file includes pictures and music. Copy the original videos separately when moving to another computer.

Choose **Project → Preview as MP4** to save the complete storyboard with lead-in, soundtrack, camera moves, layers and transitions at 1280 × 720 and 30 frames per second. The movie uses the stills and drawings from the standard preview. Original video playback stays off.

## Optional ways to work

<a id="wie-zeichne-ich-mit-einem-tablet-im-lan"></a>

- **Draw on a tablet.** Open **LAN** in the image editor, start sharing and scan the QR code. Both devices share the draft and undo history. Use a trusted private network and keep the invitation private. Traffic is unencrypted. [Tablet setup and troubleshooting](docs/Frameboard-User-Guide.pdf#page=44)
- **Connect an AI client.** Enable **AI mode** in Settings to let a local client inspect the storyboard. It starts read-only each time. Grant **Edit** separately for changes. A cloud client may transmit project content. Frameboard works without an AI account. [Local API](API.md) · [Skill](skills/frameboard/SKILL.md) · [Operation catalog](API-catalog.json)

<a id="wie-baue-ich-frameboard-aus-dem-quellcode"></a>

## Build from source

Use Node.js 22.12 or later with npm and stable Rust with Cargo. Linux builds also need a C compiler, `pkg-config` and development packages for GTK 3, WebKitGTK 4.1 and ALSA. Standard Windows MSVC builds need Visual Studio C++ Build Tools and the Windows SDK.

```sh
npm ci
npm run tauri build -- --no-bundle
```

The default executable is in `src-tauri/target/release/`. Supply `ffmpeg` and `ffprobe` in a sibling `tools/` directory or on `PATH`. MP4 export uses `libx264` or `mpeg4` and `aac` for the soundtrack. Clip export uses the `prores_ks` encoder.

<a id="wie-starte-und-teste-ich-die-app-während-der-entwicklung"></a>

For development, run `npm run desktop`. See the [source guide](docs/Development.md), [tests](tests/README.md) and [release tools](tools/README.md).

## Documentation and distribution

[All documentation](docs/README.md) · [Project format](docs/File-format.md) · [Changes by version](changes.md) · [Third-party notices](docs/Third-party.en.md)

When redistributing Frameboard, keep the full `Lizenzen` directory and its MPL sources with the application.

> **AI disclosure**
> This application was created entirely using artificial intelligence (AI).
