# Getting started with Frameboard 0.1.8

**English** · [Deutsch](Start.md) · [Documentation](README.md)

**For distribution** · In 0.1.8 keep the complete `Lizenzen` folder including MPL sources with the application. Only version 0.1.4 needs the [0.1.4 licence supplement and MPL sources (ZIP)](https://github.com/Elfwyn/Frameboard/releases/download/v0.1.4/Frameboard-0.1.4-Licenses.zip). [Third-party notices](Third-party.en.md)

Sketch scenes, time cuts to music and export an MP4 preview, a storyboard PDF or clips for editing. This guide covers the startup instructions in both editions of the German [package README](../tools/release/packaging/README.txt).

Download the [Windows x64 ZIP](https://github.com/Elfwyn/Frameboard/releases/latest/download/Frameboard-Windows-x64.zip) or [Linux x64 ZIP](https://github.com/Elfwyn/Frameboard/releases/latest/download/Frameboard-Linux-x64.zip) from [Assets](https://github.com/Elfwyn/Frameboard/releases/latest). Extract the entire archive. Keep the `tools` folder containing FFmpeg and FFprobe beside the program. You can run it without Node.js or Rust.

## Windows

Use a 64-bit PC running Windows 10 or 11 with the WebView2 Runtime. Double-click `Frameboard.exe`. Leave `WebView2Loader.dll` in the same folder. If the runtime is missing, install Microsoft’s [Evergreen Runtime](https://developer.microsoft.com/en-us/microsoft-edge/webview2/) and restart Frameboard. The Windows build is unsigned. Follow your IT department’s guidance on managed devices.

## Linux

Use an x86-64 computer with kernel 6.1 or later, glibc 2.35 or later, GTK 3, WebKitGTK 4.1 and ALSA. Choose a location that allows executables. Open a terminal in the extracted `Frameboard` folder and run `sh Start.sh`. This restores execute permissions. After that you can also run `./frameboard`.

If libraries are missing, use the command for your distribution.

| System | Command |
| --- | --- |
| Debian 12 | `sudo apt install libwebkit2gtk-4.1-0 libgtk-3-0 libasound2` |
| Ubuntu 24.04 | `sudo apt install libwebkit2gtk-4.1-0 libgtk-3-0t64 libasound2t64` |
| Arch / CachyOS | `sudo pacman -S --needed webkit2gtk-4.1 gtk3 alsa-lib` |
| Fedora | `sudo dnf install webkit2gtk4.1 gtk3 alsa-lib` |

## Where is the guide?

Both packages include the [English PDF](Frameboard-User-Guide.pdf) for offline use. The extracted `Frameboard-Handbuch.pdf` and the built-in help are in German. Press F1 for the current tool. Both PDFs use the same page numbers.

## How do I save the preview as an MP4?

Choose **Preview as MP4** in the **Frameboard** menu or on the **Project** tab. Select a file name and location. You can follow the progress and cancel the export. The movie includes the entire sequence with the lead-in, stills, drawings, layers, camera moves, transitions and any soundtrack. **Source videos** only affects playback in the app.

The MP4 uses 1280 × 720 pixels and 30 frames per second. To save an editable copy, choose **Export project**. [User guide, page 35](Frameboard-User-Guide.pdf#page=35)

## Can I draw on a tablet?

Open a scene image on your computer, open **LAN** on the left and click **Start sharing**. Scan the QR code on the tablet. Keep the desktop app running. The panel closes after the first confirmed sync. **LAN active** reopens it. Choose **Stop sharing** to end access.

Use a trusted private network. Traffic is unencrypted. Keep the link secret. Anyone with access can retrieve project images and audio and change, save or discard the draft.

If the connection times out, check the current link and TCP port. The default is **37357**. Open **Settings** from the **Frameboard** menu, the **Project** tab or the gear on the LAN panel. Choose the LAN port and click **Save**. This device remembers it in your profile for the next sharing session. Every session has a new key. Frameboard reports an error if the port is busy. Firewall exceptions remain in place when you stop sharing. See [chapter 9, pages 44–48](Frameboard-User-Guide.pdf#page=44), especially pages 47 and 48.

Changes and undo history are shared. If edits conflict, select **Use computer version** to restore the desktop draft. **Overwrite computer with my draft** replaces the whole draft while the same scene is open. Wait for synchronization before reloading the browser. The browser has no separate project copy.

## How can I try it out?

The [three tutorials on pages 39–43](Frameboard-User-Guide.pdf#page=39) tell a short story using two images and music. Find `Bahnsteig.webp`, `Zug.webp` and `Taktspur.mp3` in **Beispiele** or the [examples ZIP](Beispiele.zip).

**Opening an example replaces your current storyboard.** Back it up first with **Export project** from **Frameboard** or **Project**. Then choose **Open project** and select a `.frameboard.json` file from **Beispiele**.

## Where is my work saved?

Frameboard saves automatically on this computer.

- Windows uses `%LOCALAPPDATA%\de.amv.frameboard\storyboard`.
- Linux uses `~/.local/share/de.amv.frameboard/storyboard` or `$XDG_DATA_HOME/de.amv.frameboard/storyboard` when you set `XDG_DATA_HOME`.

Choose **Export project** to keep a copy. The `.frameboard.json` file includes images and music. Take source videos separately when moving to another computer. See [page 34](Frameboard-User-Guide.pdf#page=34).

## Which media tools are included?

The [FFmpeg](https://ffmpeg.org/) 8.1.4 tools use zlib and handle selected local formats. Network streams are disabled. The `Lizenzen/FFmpeg` folder contains the sources, build instructions and licence terms (LGPL 2.1 or later). See `Lizenzen` for other notices.

## How can an AI client edit the open storyboard?

**0.1.6** adds an AI mode switch, reference previews, image and video frame import and discovery of 36 operations through `describe`. In 0.1.5 choose Read only or Edit directly in Settings for a smaller set of operations.

**Read only example** · Ask “Which transitions can I use for scene 1?” The skill sends `{"op":"describe"}` followed by `{"op":"describe","operation":"edit"}` over the authenticated local connection. Read `request.properties.changes.properties.transition.enum` for the allowed transitions. Use `draftRequest` in the editor. Pages 53–56 cover all operations and their limits.

In the desktop app open **Settings** and switch on **AI mode**. The local API starts immediately with **Read only**. Click **Close**. Ask an AI client with local tool access under your account to read the [skill file](../skills/frameboard/SKILL.md). Its example uses Python 3.9 or later without extra packages. Ask for the first three scenes and compare the answer with the window.

To allow changes, choose **Edit** under **AI mode** in Settings. Close Settings and try adding a scene to a practice project, setting its duration to five seconds and creating a camera move. Check the preview and ask the client to undo its last step. Table changes save immediately. Apply personal drafts yourself. [Direct file editing](File-format.md) remains available.

The skill uses only the local API. It needs no mouse, keyboard or screen control. Read only includes picture previews. With Edit, ask for a new scene using a PNG, JPEG or WebP. For frames, go to the concept gallery, open a title via “Import video” or “Folder” and click “Share this video with AI for this session”. Return to the table and ask “Use frame 3 in a new scene.” See page 51 of the guide.

Page 52 shows cuts, layers, beat detection and PDF export. **Edit** also permits deleting scenes and exporting to `KI-Exporte`. You decide whether to switch projects and which files to open.

Turn **AI mode** off in Settings or click the badge at the bottom. It is off at every launch and starts in **Read only** each time you switch it on. LAN sharing is independent. Other programs under the same account can use it while enabled. Cloud clients may transmit content. Frameboard has no built-in language model and requires no provider account. [Setup, examples and API](../API.md) · [User guide, chapter 10](Frameboard-User-Guide.pdf#page=49)
