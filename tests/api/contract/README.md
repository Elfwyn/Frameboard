# API coverage

[Up to API contract integration](../README.md)

Checks command permissions, schemas and documented operations.

[catalog.py](catalog.py) combines the [edit checks](edits.py) and [workflow checks](workflows.py) with the live client. [operations.py](operations.py) defines the expected read and write sets. When changing a command, compare the [API guide](../../../API.md), discovery response and offline catalog together.
