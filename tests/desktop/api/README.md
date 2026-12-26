# Desktop API interaction

[Up to Desktop integration](../README.md)

Checks local API permissions and visible changes in a running desktop session.

The [LAN runner](../lan/run.mjs) calls [localApi.mjs](localApi.mjs) with the isolated project and desktop controls. [checkSkill.mjs](checkSkill.mjs) runs skill examples and simulates an external file update. The separate [Python suite](../../api/README.md) checks the complete operation catalog.
