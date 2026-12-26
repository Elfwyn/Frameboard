# Image uploads

[Up to API transport](../README.md) · [Rust source](mod.rs)

Validates uploaded image data and describes the active limits to clients.

`validate_upload` separates base64 data from metadata before checking their sizes. It verifies the declared PNG, JPEG or WebP format, dimensions, pixel count and image decoding under an allocation limit.

`image_limits` exposes the same constants through the API description. The upload test checks supported formats, invalid payloads, MIME mismatches and oversized images.
