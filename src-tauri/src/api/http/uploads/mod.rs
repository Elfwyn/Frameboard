//! Image upload validation and transport limits advertised to clients.

use base64::Engine;
use serde_json::{json, Value};

pub(super) const JSON_LIMIT: usize = 128 * 1024;
const MAX_IMAGE: usize = 8 * 1024 * 1024;
const MAX_EDGE: u32 = 8192;
const MAX_PIXELS: u32 = 16_777_216;
const MAX_ALLOC: u64 = 192 * 1024 * 1024;
pub(super) const UPLOAD_LIMIT: usize = 4 * MAX_IMAGE.div_ceil(3) + JSON_LIMIT;

/// Returns the image limits reported by the API description.
pub(super) fn image_limits() -> Value {
    json!({
        "maxBodyBytes": UPLOAD_LIMIT,
        "maxMetadataBytes": JSON_LIMIT,
        "maxFileBytes": MAX_IMAGE,
        "maxWidth": MAX_EDGE,
        "maxHeight": MAX_EDGE,
        "maxPixels": MAX_PIXELS,
        "maxDecoderAllocationBytes": MAX_ALLOC,
    })
}

/// Returns a checked image `request` or None for invalid or oversized media.
pub(super) fn validate_upload(mut request: Value) -> Option<Value> {
    use image::{ImageFormat, ImageReader, Limits};
    use std::io::Cursor;
    let encoded = request.as_object_mut()?.remove("data")?;
    if serde_json::to_vec(&request).ok()?.len() > JSON_LIMIT {
        return None;
    }
    let bytes = base64::engine::general_purpose::STANDARD
        .decode(encoded.as_str()?)
        .ok()?;
    if bytes.len() > MAX_IMAGE {
        return None;
    }
    let format = match request["mime"].as_str()? {
        "image/png" => ImageFormat::Png,
        "image/jpeg" => ImageFormat::Jpeg,
        "image/webp" => ImageFormat::WebP,
        _ => return None,
    };
    if image::guess_format(&bytes).ok()? != format {
        return None;
    }
    let reader = || {
        let mut r = ImageReader::with_format(Cursor::new(&bytes), format);
        let mut limits = Limits::default();
        limits.max_image_width = Some(MAX_EDGE);
        limits.max_image_height = Some(MAX_EDGE);
        limits.max_alloc = Some(MAX_ALLOC);
        r.limits(limits);
        r
    };
    let (w, h) = reader().into_dimensions().ok()?;
    if w == 0 || h == 0 || w > MAX_EDGE || h > MAX_EDGE || w * h > MAX_PIXELS {
        return None;
    }
    reader().decode().ok()?;
    request["data"] = encoded;
    Some(request)
}

/// Checks accepted image formats and upload bounds. Returns unit.
#[test]
fn upload_formats_and_limits() {
    use image::{ImageFormat, RgbImage};
    for (format, mime) in [
        (ImageFormat::Png, "image/png"),
        (ImageFormat::Jpeg, "image/jpeg"),
        (ImageFormat::WebP, "image/webp"),
    ] {
        for (w, valid) in [(4, true), (8193, false)] {
            let mut out = std::io::Cursor::new(Vec::new());
            RgbImage::new(w, 3).write_to(&mut out, format).unwrap();
            let data = base64::engine::general_purpose::STANDARD.encode(out.into_inner());
            assert_eq!(
                validate_upload(json!({"data":data,"mime":mime})).is_some(),
                valid
            );
            assert!(validate_upload(json!({"data":data,"mime":"image/gif"})).is_none());
        }
    }
    assert!(validate_upload(json!({"data":"iVBORw0KGgo=","mime":"image/png"})).is_none());
}
