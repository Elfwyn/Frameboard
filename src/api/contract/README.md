[Frontend guide](../../README.md) / [Local desktop API](../README.md)

# API discovery and validation

Describe the operations a client can call and the conditions under which each one is available.

[operation.ts](operation.ts) constructs descriptors. [operations.ts](operations.ts) combines the base operations with the extended commands from [commands.ts](commands.ts). [catalogue.ts](catalogue.ts) defines discovery responses and errors.

[describe.ts](describe.ts) derives current availability and validates extended requests. When changing an operation, compare live responses with the [offline catalog](../../../API-catalog.json) using the [desktop integration test](../../../tests/api/__main__.py).

## Submodules

| Module | Purpose |
| --- | --- |
| [schema](schema/README.md) | Build request and response schemas from reusable types, bounds, defaults and required keys. |
