//! Authenticated HTTP transport between local clients and the desktop.

mod uploads;
use super::{discovery::secret, Hub};
use axum::{
    extract::{Request, State},
    http::{header, StatusCode},
    response::{IntoResponse, Response},
    Json,
};
use serde_json::{json, Value};
use std::{
    sync::Arc,
    time::{Duration, SystemTime, UNIX_EPOCH},
};
use tokio::{sync::oneshot, time::timeout};
use uploads::{validate_upload, JSON_LIMIT, UPLOAD_LIMIT};

/// Returns a JSON response with HTTP `status` and `data`.
fn reply(status: StatusCode, data: Value) -> Response {
    (status, [(header::CACHE_CONTROL, "no-store")], Json(data)).into_response()
}

/// Returns the API error response for `status` and `message`.
fn failure(status: StatusCode, message: &str) -> Response {
    reply(status, json!({"error":message}))
}

struct Ticket(Arc<Hub>);
impl Drop for Ticket {
    /// Releases the pending request slot. Returns unit.
    fn drop(&mut self) {
        self.0.pending.lock().unwrap().take();
    }
}

/// Authenticates `req` against `hub` and returns a desktop reply or HTTP error response.
pub(super) async fn dispatch(State(hub): State<Arc<Hub>>, req: Request) -> Response {
    use StatusCode as Code;
    let headers = req.headers();
    if *hub.stopped.borrow()
        || headers.contains_key(header::ORIGIN)
        || headers.keys().any(|k| k.as_str().starts_with("sec-fetch-"))
        || headers
            .get(header::HOST)
            .is_none_or(|v| v != hub.host.as_str())
        || headers
            .get(header::AUTHORIZATION)
            .is_none_or(|v| v != hub.authorization.as_str())
    {
        return failure(Code::FORBIDDEN, "forbidden");
    }
    if headers
        .get(header::CONTENT_TYPE)
        .is_none_or(|v| v != "application/json")
    {
        return failure(Code::UNSUPPORTED_MEDIA_TYPE, "expected_json");
    }
    let upload = req.uri().path() == "/v1/images";
    if upload && !hub.write {
        return failure(Code::FORBIDDEN, "read_only");
    }
    let Ok(id) = secret() else {
        return failure(Code::SERVICE_UNAVAILABLE, "unavailable");
    };
    let (tx, rx) = oneshot::channel();
    {
        let mut pending = hub.pending.lock().unwrap();
        if pending.is_some() {
            return failure(Code::CONFLICT, "busy");
        }
        *pending = Some((id.clone(), tx));
    }
    let _ticket = Ticket(hub.clone());
    // Authenticate and reserve the single request slot before buffering media.
    let limit = if upload { UPLOAD_LIMIT } else { JSON_LIMIT };
    let Ok(Ok(body)) = timeout(
        Duration::from_secs(12),
        axum::body::to_bytes(req.into_body(), limit),
    )
    .await
    else {
        return failure(Code::PAYLOAD_TOO_LARGE, "body_limit");
    };
    let Ok(request @ Value::Object(_)) = serde_json::from_slice::<Value>(&body) else {
        return failure(Code::BAD_REQUEST, "invalid_json");
    };
    drop(body);
    if upload != (request["op"] == "import_image") {
        return failure(Code::BAD_REQUEST, "invalid");
    }
    if !hub.write
        && !matches!(
            request["op"].as_str(),
            Some(
                "status" | "scene" | "reference" | "describe" | "inspect" | "beats" | "composition"
            )
        )
    {
        return failure(Code::FORBIDDEN, "read_only");
    }
    let request = if upload {
        let Ok(Some(value)) = tokio::task::spawn_blocking(move || validate_upload(request)).await
        else {
            return failure(Code::BAD_REQUEST, "invalid_image");
        };
        value
    } else {
        request
    };
    if *hub.stopped.borrow() {
        return failure(Code::FORBIDDEN, "forbidden");
    }
    let describe = request["op"] == "describe";
    let seconds = if request["op"] == "export" {
        600
    } else if request["op"] == "capture" || request["op"] == "frame_preview" {
        55
    } else if upload {
        20
    } else {
        5
    };
    let expires = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .unwrap_or_default()
        .as_millis()
        + u128::from(seconds) * 1000;
    if hub
        .incoming
        .send(json!({"id":id,"request":request,"expires":expires}))
        .is_err()
    {
        return failure(Code::SERVICE_UNAVAILABLE, "unavailable");
    }
    match timeout(Duration::from_secs(seconds + 5), rx).await {
        Ok(Ok(mut data)) if !*hub.stopped.borrow() => {
            if describe && data.get("transport").is_some() {
                let transport = &mut data["transport"];
                transport["maxJsonBytes"] = json!(JSON_LIMIT);
                transport["imageLimits"] = uploads::image_limits();
            }
            let status = match data["error"].as_str() {
                None => Code::OK,
                Some("invalid" | "out_of_range") => Code::BAD_REQUEST,
                Some("not_found") => Code::NOT_FOUND,
                Some("read_only") => Code::FORBIDDEN,
                Some(_) => Code::CONFLICT,
            };
            reply(status, data)
        }
        _ => failure(Code::SERVICE_UNAVAILABLE, "check_state"),
    }
}
