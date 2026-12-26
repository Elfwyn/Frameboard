# API transport

[Up to Local API](../README.md) · [Rust source](mod.rs)

Authenticates loopback requests and forwards accepted operations to the desktop.

`dispatch` serves `/v1` and `/v1/images`. It checks request headers, enforces body limits and read-only permissions, then sends a request ID and deadline to the [desktop dispatcher](../../../../src/api/dispatch.ts).

Only one request can be pending. The `Ticket` guard releases the slot on completion, rejection or timeout. Responses map desktop errors to HTTP status codes and include the upload limits for `describe`.

## Submodules

| Module | Responsibility |
| --- | --- |
| [uploads](uploads/README.md) | Validates uploaded image data and describes the active limits to clients. |
