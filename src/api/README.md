[Frontend guide](../README.md)

# Local desktop API

Connect authorized local clients to the current desktop workspace and editor.

[localApi.ts](localApi.ts) manages access, media grants and revisions. [session.ts](session.ts) specifies the workspace adapter and shared controls. The desktop supplies these through [useApiControls](../board/useApiControls.ts).

[dispatch.ts](dispatch.ts) selects a handler and checks the request against the current state. [mutation.ts](mutation.ts) applies edits and coordinates undo and draft ownership. The [Rust service](../../src-tauri/src/api/README.md) handles HTTP transport and discovery.

## Submodules

| Module | Purpose |
| --- | --- |
| [contract](contract/README.md) | Describe the operations a client can call and the conditions under which each one is available. |
| [handlers](handlers/README.md) | Translate validated client requests into domain operations, previews and export results. |
