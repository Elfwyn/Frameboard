# Manual screenshots

[Up to Release workflow](../README.md)

Captures the desktop interface and simulated LAN editor for the two manuals.

[screens.mjs](screens.mjs) uses the [practice files](../examples/README.md) and delegates drawing views to [editor-screens.mjs](editor-screens.mjs). [lan-screens.mjs](lan-screens.mjs) simulates a connection locally without creating a usable invitation.

[capture-locale.mjs](capture-locale.mjs) selects German by default or English with `MANUAL_LANG=en`. The browser scenarios that contribute illustrations share this setting. Follow the [capture sequence](../BUILD.en.md) to populate `tmp/pdfs`.
