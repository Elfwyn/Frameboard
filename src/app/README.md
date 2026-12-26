[Frontend guide](../README.md)

# Application startup

Set up the Vue environment shared by the desktop window and the LAN browser.

Both entry points pass a root component to [mount.ts](mount.ts). It installs the same Quasar plugins, fonts, icons and language preferences before the user interacts with either interface.

For a desktop-only change, start in [App.vue](../board/App.vue). For browser connections, start in [Remote.vue](../sharing/remote/Remote.vue).

## Submodules

| Module | Purpose |
| --- | --- |
| [i18n](i18n/README.md) | Translate interface text and keep Quasar, the document title and the active locale in sync. |
| [styles](styles/README.md) | Define shared fonts, theme colors and the responsive layout of the storyboard. |
