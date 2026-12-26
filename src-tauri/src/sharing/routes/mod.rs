//! Embedded LAN editor assets, response headers and permitted snapshot media.

use super::Hub;
use crate::workspace::assets::{audio_path, checked_image};
use axum::{
    extract::{Path, State},
    http::{header, StatusCode},
    response::{IntoResponse, Response},
};
use include_dir::{include_dir, Dir};
use std::{io::Cursor, sync::Arc};

pub(super) static WEB: Dir = include_dir!("$CARGO_MANIFEST_DIR/../dist-editor");

/// Validates `req` for hub `h` and returns the secured response from `next` or a rejection status.
pub(super) async fn protect(
    State(h): State<Arc<Hub>>,
    req: axum::extract::Request,
    next: axum::middleware::Next,
) -> Result<Response, StatusCode> {
    let headers = req.headers();
    if *h.stopped.borrow()
        || headers.get(header::HOST).and_then(|v| v.to_str().ok()) != Some(&h.origin[7..])
        || headers
            .get(header::ORIGIN)
            .is_some_and(|o| o != h.origin.as_str())
    {
        return Err(StatusCode::FORBIDDEN);
    }
    let mut res = next.run(req).await;
    let headers = res.headers_mut();
    headers.insert(header::CACHE_CONTROL, "no-store".parse().unwrap());
    headers.insert(header::REFERRER_POLICY, "no-referrer".parse().unwrap());
    headers.insert(
        "cross-origin-resource-policy",
        "same-origin".parse().unwrap(),
    );
    headers.insert(header::X_CONTENT_TYPE_OPTIONS, "nosniff".parse().unwrap());
    let policy = format!(
        "default-src 'self'; connect-src 'self' ws://{}; img-src 'self' blob: data:; \
         style-src 'self' 'unsafe-inline'; font-src 'self' data:; frame-ancestors 'none'; \
         base-uri 'none'; object-src 'none'",
        &h.origin[7..]
    );
    headers.insert(header::CONTENT_SECURITY_POLICY, policy.parse().unwrap());
    Ok(res)
}

/// Returns the embedded editor asset at `uri` or an HTTP error status.
pub(super) async fn asset(uri: axum::http::Uri) -> Result<Response, StatusCode> {
    let path = match uri.path() {
        "/" => "editor.html",
        s => &s[1..],
    };
    let file = WEB.get_file(path).ok_or(StatusCode::NOT_FOUND)?;
    let mime = match path.rsplit('.').next().unwrap() {
        "html" => "text/html; charset=utf-8",
        "css" => "text/css",
        "js" => "text/javascript",
        "svg" => "image/svg+xml",
        "webp" => "image/webp",
        "woff2" => "font/woff2",
        "woff" => "font/woff",
        "ttf" => "font/ttf",
        _ => return Err(StatusCode::NOT_FOUND),
    };
    Ok(([(header::CONTENT_TYPE, mime)], file.contents()).into_response())
}

/// Checks `key` against hub `h` and returns permitted media of `kind` and `name` or an HTTP
/// status.
pub(super) async fn media(
    State(h): State<Arc<Hub>>,
    Path((key, kind, name)): Path<(String, String, String)>,
) -> Result<Response, StatusCode> {
    let missing = StatusCode::NOT_FOUND;
    if key != h.media {
        return Err(StatusCode::FORBIDDEN);
    }
    let current = h.latest.lock().unwrap().clone();
    let (path, mime) = match kind.as_str() {
        "audio" if current.audio.as_ref() == Some(&name) => (
            audio_path(&name).map_err(|_| missing)?,
            "application/octet-stream",
        ),
        "image" | "thumb" if current.images.contains(&name) => {
            let path = checked_image(&name).map_err(|_| missing)?;
            let mime = match path.extension().and_then(|s| s.to_str()) {
                Some("webp") => "image/webp",
                Some("png") => "image/png",
                _ => "image/jpeg",
            };
            (path, mime)
        }
        _ => return Err(missing),
    };
    if path.parent().unwrap().is_symlink() || path.is_symlink() || !path.is_file() {
        return Err(missing);
    }
    let permit = h
        .decoders
        .clone()
        .acquire_owned()
        .await
        .map_err(|_| missing)?;
    let mut stopped = h.stopped.clone();
    if *stopped.borrow() {
        return Err(missing);
    }
    tokio::select! {
        _ = stopped.changed() => Err(missing),
        result = tokio::task::spawn_blocking(move || {
            let _permit = permit;
            read_media(&path, mime, kind == "thumb")
        }) => result.map_err(|_| missing)?
    }
}

/// Reads the approved `path` as `mime` or a PNG when `thumbnail` is set.
/// Returns a media response or a missing resource status.
fn read_media(path: &std::path::Path, mime: &str, thumbnail: bool) -> Result<Response, StatusCode> {
    let missing = StatusCode::NOT_FOUND;
    let data = std::fs::read(path).map_err(|_| missing)?;
    if thumbnail {
        let img = image::load_from_memory(&data).map_err(|_| missing)?;
        let mut out = Cursor::new(Vec::new());
        img.thumbnail(256, 144)
            .write_to(&mut out, image::ImageFormat::Png)
            .map_err(|_| missing)?;
        return Ok(([(header::CONTENT_TYPE, "image/png")], out.into_inner()).into_response());
    }
    Ok(([(header::CONTENT_TYPE, mime)], data).into_response())
}
