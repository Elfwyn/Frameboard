# API media operations

[Up to API contract integration](../README.md)

Verifies uploaded images and video captured through a session grant.

[upload.py](upload.py) checks valid and rejected media requests. [capture.py](capture.py) uses the generated film and [FFmpeg helper](../fixtures/project.py) to compare frame data and references. The parent runner supplies the authenticated connection and reference files.
