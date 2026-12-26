# Local API

[Up to Frameboard Rust backend](../README.md) · [Rust source](mod.rs)

Runs the loopback service and manages access to the open desktop document.

`enable_api` creates the listener, bearer token, write permission and desktop request channel. `api_response` delivers replies only to the matching pending request. The [frontend API](../../../src/api/README.md) owns document operations.

`share_api_video` delegates an explicit selection to [video sessions](../media/video/README.md). `disable_api` drops the session and revokes that grant. See the [API guide](../../../API.md) for the external contract.

## Submodules

| Module | Responsibility |
| --- | --- |
| [discovery](discovery/README.md) | Publishes the port and bearer token for one local API session. |
| [http](http/README.md) | Authenticates loopback requests and forwards accepted operations to the desktop. |
| [exports](exports/README.md) | Writes requested artifacts to the workspace under `KI-Exporte`. |

## Tauri commands

`enable_api`, `disable_api`, `share_api_video`, `api_response`
