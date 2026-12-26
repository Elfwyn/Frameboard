# Browser support

[Up to Frameboard tests](../README.md)

Starts the Vite server and Chromium for the browser scenarios.

Call [startBrowser](browser.mjs) after setting `FRAMEBOARD_DIR` to the fixture directory. Pass the scenario’s Vite server options. The helper uses `CHROMIUM` when set and closes Vite if startup fails.

The caller owns the returned browser and server. Close both in the scenario’s cleanup block before deleting its workspace. The [desktop suite](../desktop/README.md) runs its own Tauri process.
