# API fixtures

[Up to API contract integration](../README.md)

Builds a temporary application and isolates its display and project storage.

[desktop.py](desktop.py) archives a Git tree and instruments the copy with consent and selection controls. It also starts a private X display. [project.py](project.py) prepares local media, discovery paths and a temporary home. Run these through the [API runner](../__main__.py) so their working directory and environment stay isolated.
