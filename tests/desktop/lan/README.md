# LAN editor

[Up to Desktop integration](../README.md)

Exercises the real invitation, port selection, remote edits and shutdown.

[run.mjs](run.mjs) installs the [test driver](driver.mjs) in a temporary frontend build. [Remote interaction](checkRemote.mjs) checks two-way pen input, [concurrent edits](checkConcurrentEdits.mjs) covers reconnects and conflicts, and [shared media](checkSharedMedia.mjs) verifies file access and session cleanup.

## Run from the repository root

- `npm run test:lan` runs [run.mjs](run.mjs)
