# API discovery

[Up to Local API](../README.md) · [Rust source](mod.rs)

Publishes the port and bearer token for one local API session.

`directory` resolves the per-user state directory. `publish` takes the exclusive `api.lock` and writes `api.json` through a temporary file. On Unix it also verifies directory permissions.

The session owns a `Publication`. Dropping it removes the credentials before explicitly releasing the lock. `exclusive_discovery` tests competing publishers, cleanup and immediate reuse.
