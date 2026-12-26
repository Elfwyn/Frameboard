# Desktop integration

[Up to Frameboard tests](../README.md)

Runs the built Linux application with Chromium and a temporary project.

After `npm run build`, run `npm run test:lan` with a display, a private IPv4 interface and Python 3.9+ for the skill examples. The suite opens a temporary LAN port and rebuilds the normal executable during cleanup. Allow it to finish before starting another desktop build.

## Modules

| Module | Responsibility |
| --- | --- |
| [api](api/README.md) | Checks local API permissions and visible changes in a running desktop session. |
| [lan](lan/README.md) | Exercises the real invitation, port selection, remote edits and shutdown. |
