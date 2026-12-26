# LAN listener

[Up to LAN sharing](../README.md) · [Rust source](mod.rs)

Lists private IPv4 addresses and checks the requested TCP port.

`share_addresses` enumerates and deduplicates private addresses. `checked_port` accepts ports from 1024 through 65535 except entries in the [shared browser block list](../../../../src/sharing/blockedPorts.json).

`bind_share` binds exactly the address and port passed by the session. The tests cover browser restrictions, occupied ports and reuse after the original listener closes.

## Tauri commands

`share_addresses`
