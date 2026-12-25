# Frameboard 0.1.6

**English** · [Deutsch](README.de.md) · [Documentation](docs/README.md)

**[Download for Windows x64 (ZIP)](https://github.com/Elfwyn/Frameboard/releases/latest/download/Frameboard-Windows-x64.zip)** · **[Download for Linux x64 (ZIP)](https://github.com/Elfwyn/Frameboard/releases/latest/download/Frameboard-Linux-x64.zip)** · [Latest release](https://github.com/Elfwyn/Frameboard/releases/latest)

Look under **Assets** for the ready-to-run packages. The **Source code** archives contain the project sources. Extract the entire ZIP for your system. Run `Frameboard.exe` on Windows or `sh Start.sh` in the extracted folder on Linux. [Startup instructions for both systems](docs/Getting-started.md)

[English user guide (PDF)](docs/Frameboard-User-Guide.pdf) · [Handbuch auf Deutsch (PDF)](docs/Frameboard-Handbuch.pdf) · [Examples (ZIP)](docs/Beispiele.zip)

**[36 AI operations by task](API.md#operations)** · [API English](API.md) · [API Deutsch](API.de.md) · [Skill](skills/frameboard/SKILL.md) · [All parameters as JSON](API-catalog.json)

**For distribution** · In 0.1.6 keep the complete `Lizenzen` folder including MPL sources with the application. Only version 0.1.4 needs the [0.1.4 licence supplement and MPL sources (ZIP)](https://github.com/Elfwyn/Frameboard/releases/download/v0.1.4/Frameboard-0.1.4-Licenses.zip). [Third-party notices](docs/Third-party.en.md)

> **AI disclosure**
>
> This application was created entirely using artificial intelligence (AI).

Plan your film in a storyboard. Sketch scenes, capture stills from video and time the cuts to music. Play the sequence to see how the shots work together, then export clips and a cut list for your video editor.

<a id="wo-bekomme-ich-frameboard-und-was-brauche-ich-dafür"></a>

## What do I need to run Frameboard?

- **Windows** requires a 64-bit PC running Windows 10 or 11 and the Microsoft WebView2 Runtime. The Windows build is unsigned.
- **Linux** requires an x86-64 computer with kernel 6.1 or later, glibc 2.35 or later, GTK 3, WebKitGTK 4.1 and ALSA.

Both packages include FFmpeg, FFprobe, fonts, icons and both PDF guides. The app and guides work offline. F1 opens German help. The package README includes an English quick start. Start with the three tutorials in chapter 8 on page 39. The [example projects and practice files](docs/Beispiele.zip) also come with both packages. The guide uses the filenames from the **Beispiele** folder.

## How can an AI client edit the open storyboard?

**0.1.6** adds an AI mode switch, reference previews, image and video frame import and discovery of 36 operations through `describe`. In 0.1.5 choose Read only or Edit directly in Settings for a smaller set of operations.

**Read only example** · Ask “Which transitions can I use for scene 1?” The skill sends `{"op":"describe"}` followed by `{"op":"describe","operation":"edit"}` over the authenticated local connection. Read `request.properties.changes.properties.transition.enum` for the allowed transitions. Use `draftRequest` in the editor. Pages 53–56 cover all operations and their limits.

In the desktop app open **Settings** and switch on **AI mode**. The local API starts immediately with **Read only**. Click **Close**. Ask an AI client with local tool access under your account to read the [skill file](skills/frameboard/SKILL.md). Its example uses Python 3.9 or later without extra packages. Ask for the first three scenes and compare the answer with the window.

To allow changes, choose **Edit** under **AI mode** in Settings. Close Settings and try adding a scene to a practice project, setting its duration to five seconds and creating a camera move. Check the preview and ask the client to undo its last step. Table changes save immediately. Apply personal drafts yourself. [Direct file editing](docs/File-format.md) remains available.

The skill uses only the local API. It needs no mouse, keyboard or screen control. Read only includes picture previews. With Edit, ask for a new scene using a PNG, JPEG or WebP. For frames, go to the concept gallery, open a title via “Import video” or “Folder” and click “Share this video with AI for this session”. Return to the table and ask “Use frame 3 in a new scene.” See page 51 of the guide.

Page 52 shows cuts, layers, beat detection and PDF export. **Edit** also permits deleting scenes and exporting to `KI-Exporte`. You decide whether to switch projects and which files to open.

Turn **AI mode** off in Settings or click the badge at the bottom. It is off at every launch and starts in **Read only** each time you switch it on. LAN sharing is independent. Other programs under the same account can use it while enabled. Cloud clients may transmit content. Frameboard has no built-in language model and requires no provider account. [Setup, examples and API](API.md) · [User guide, chapter 10](docs/Frameboard-User-Guide.pdf#page=49)

<a id="wie-zeichne-ich-mit-einem-tablet-im-lan"></a>

## How do I draw on a tablet over the local network?

1. Connect both devices to the same **trusted private network**. Open a scene image on the computer. Open the **LAN** tab on the left of the editor. If several IPv4 addresses appear, select the one for your home network. Click **Start sharing**.
2. Scan the QR code or open the full link in the tablet browser. Leave Frameboard running on the computer. The panel slides away once the browser confirms receipt of the draft. Tap **LAN active** to reopen it. It will stay open until you close it. Collapsing the panel leaves sharing on.
3. Draw with a stylus, finger or mouse. Choose tools on the ribbon and open the gallery or layers on the right. Use the controls on the left to zoom and the hand to pan. When cutting out a subject, paint into the selection or erase parts of it.
4. Under **Picture**, load a PNG, JPEG or WebP image up to 20 MB from the tablet. Frameboard adds it to the project gallery on the computer. It stays there even if you discard the drawing.
5. **Done** applies the draft to the project. **Cancel** discards it for everyone. Open another scene on the computer to continue in the same browser. To disconnect, choose **LAN active → Stop sharing** on the computer. Switching projects or quitting the app also ends the session.

See [chapter 9, pages 44–48](docs/Frameboard-User-Guide.pdf#page=44) for a walkthrough. Press F1 on the LAN tab to open the corresponding German instructions.

**Choosing a port.** Open **Frameboard → Settings**, **Project → Settings** or the gear on the LAN tab. The default TCP port is **37357**. Enter a whole number from 1024 to 65535, excluding ports that browsers block. Click **Save** to remember it in your user profile on this device. Choose **Default 37357 → Save** to reset it.

An active session keeps its port. Wait for the devices to sync, stop sharing and start sharing again to use the new port. If the port is busy or blocked, Frameboard reports the problem and leaves sharing off. Scan the new QR code every time you start sharing, even if the port stays the same.

**Connection timed out?** Check the current invitation under **LAN active**, your network connection and Wi-Fi client isolation. Compare the port in the link with your firewall rule. If the firewall blocks the connection, limit any inbound exception to your home network interface, the tablet’s IP, the computer’s destination address and the displayed TCP port. The rule remains in place after you stop sharing. Remove it when you no longer need it.

**Keep the link private.** HTTP and WebSocket traffic is unencrypted. Anyone who can reach the computer with the link can edit, save and discard the draft and access project images and audio. Keep the port closed to the internet. Each session gets a new link.

Both devices share completed edits and the undo and redo history. The browser reconnects automatically after an interruption. If edits conflict, you can choose **Use computer version** or, while the same draft is open, **Overwrite computer with my draft**. The second choice replaces the whole draft on the computer. Wait for syncing to finish before reloading. The browser keeps no separate project. Preview uses storyboard images and audio that the browser can play. External source videos stay on the computer.

<a id="wie-baue-ich-frameboard-aus-dem-quellcode"></a>

## How do I build Frameboard from source?

Frameboard uses Rust and Tauri 2 with Vue 3, TypeScript and Quasar.

Install Node.js 22.12 or later with npm and a current stable Rust toolchain with Cargo. On Linux, also install a C compiler, `pkg-config` and the development packages for GTK 3, WebKitGTK 4.1 and ALSA. For a standard MSVC build on Windows, install the Visual Studio C++ Build Tools and Windows SDK.

From the project root, install the locked JavaScript dependencies and build the frontend and executable without an installer.

```sh
npm ci
npm run tauri build -- --no-bundle
```

With the default Cargo target directory, the executable is `src-tauri/target/release/frameboard` on Linux or `src-tauri/target/release/frameboard.exe` on Windows.

Video import and clip export need `ffmpeg` and `ffprobe`. Put them in a `tools/` folder beside the executable or add their directory to `PATH`. Export requires FFmpeg with the `prores_ks` encoder.

The [release build guide](tools/release/BUILD.en.md) explains how to generate both manuals and assemble the ZIP packages with the media tools.

<a id="wie-starte-und-teste-ich-die-app-während-der-entwicklung"></a>

## How do I run and test a development build?

Run `npm run desktop` for the desktop app in development mode or `npm run dev` for the web interface on a local Vite server. The browser mode and Linux [Frameboard.sh](Frameboard.sh) launcher default to the project’s `storyboard/` directory. When launched directly, the desktop app uses your personal data directory. Set `FRAMEBOARD_DIR` to choose another working directory.

Run these checks for the frontend, built-in help and backend. To use an existing compatible Chromium, set `CHROMIUM` to its path and skip the browser installation.

```sh
npm run build
npx playwright install chromium
npm test
node tests/handbook.mjs
cargo test --manifest-path src-tauri/Cargo.toml --release
```

Media tests require FFmpeg with test sources and libx264. See [package.json](package.json) for additional tests and the [file format](docs/File-format.md) for how scenes and media are stored.

For LAN sharing, `npm run build` generates the browser editor in `dist-editor/`. Rust embeds it at compile time. Running `npm run desktop` also builds it on startup. Restart the desktop app after changing the browser editor. Vite alone does not provide LAN sharing.

On Linux, run `npm run test:lan` after `npm run build` to test the built Tauri app with Chromium. The test also runs the skill with Python 3.9+ against the local API. It needs a display and a private IPv4 address. It opens a temporary LAN port for a sample project and stops sharing at the end.
