# API contract integration

[Up to Frameboard tests](../README.md)

Runs a private desktop instance from a trusted Git tree and compares live API behavior with the catalog.

Run `python3 -m tests.api` on Linux with Xvfb, FFmpeg, jsonschema 4.18+ and the normal build dependencies. [The runner](__main__.py) defaults to `HEAD`. Pass a trusted commit or tree as the positional argument to test another snapshot. Uncommitted files are absent from the default archive.

The normal run checks [API-catalog.json](../../API-catalog.json) and the [skill examples](../../skills/frameboard/SKILL.md). Use `--write-catalog` only to generate an intentional catalog update for review.

## Modules

| Module | Responsibility |
| --- | --- |
| [contract](contract/README.md) | Checks command permissions, schemas and documented operations. |
| [fixtures](fixtures/README.md) | Builds a temporary application and isolates its display and project storage. |
| [media](media/README.md) | Verifies uploaded images and video captured through a session grant. |
