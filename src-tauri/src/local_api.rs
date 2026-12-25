// The desktop is the sole owner of the document. No URL, file path or IPC
// command supplied by an HTTP client is ever passed to the OS.
use axum::{
    extract::{Request, State},
    http::{header, StatusCode},
    response::{IntoResponse, Response},
    routing::post,
    Json, Router,
};
use base64::{engine::general_purpose::URL_SAFE_NO_PAD, Engine};
use serde_json::{json, Value};
use std::{
    fs::{self, File},
    io::Write,
    path::{Path, PathBuf},
    sync::{Arc, Mutex},
    time::{Duration, SystemTime, UNIX_EPOCH},
};
use tauri::ipc::Channel;
use tokio::{
    net::TcpListener,
    sync::{oneshot, watch},
    time::timeout,
};

#[derive(Default)]
pub struct Server(Mutex<Option<Session>>);

struct Session {
    hub: Arc<Hub>,
    stop: watch::Sender<bool>,
    path: PathBuf,
    _lock: File,
}
impl Drop for Session {
    fn drop(&mut self) {
        self.stop.send_replace(true);
        self.hub.pending.lock().unwrap().take();
        let _ = fs::remove_file(&self.path);
    }
}
struct Hub {
    incoming: Channel<Value>,
    host: String,
    authorization: String,
    write: bool,
    stopped: watch::Receiver<bool>,
    pending: Mutex<Option<(String, oneshot::Sender<Value>)>>,
}
fn secret() -> Result<String, ()> {
    let mut bytes = [0; 32];
    getrandom::fill(&mut bytes).map_err(|_| ())?;
    Ok(URL_SAFE_NO_PAD.encode(bytes))
}

fn directory() -> Result<PathBuf, ()> {
    #[cfg(windows)]
    let (env, suffix) = ("LOCALAPPDATA", "Frameboard");
    #[cfg(not(windows))]
    let (env, suffix) = ("HOME", ".local/state/frameboard");
    let base = PathBuf::from(std::env::var_os(env).ok_or(())?);
    if !base.is_absolute() {
        return Err(());
    }
    Ok(base.join(suffix))
}

fn publish(dir: &Path, port: u16, token: &str) -> std::io::Result<(PathBuf, File)> {
    let mut builder = fs::DirBuilder::new();
    #[cfg(unix)]
    {
        use std::os::unix::fs::DirBuilderExt;
        builder.mode(0o700);
    }
    builder.recursive(true).create(dir)?;
    let meta = dir.symlink_metadata()?;
    if !meta.is_dir() {
        return Err(std::io::ErrorKind::PermissionDenied.into());
    }
    #[cfg(unix)]
    {
        use std::os::unix::fs::MetadataExt;
        if meta.mode() & 0o077 != 0 {
            return Err(std::io::ErrorKind::PermissionDenied.into());
        }
    }
    // A second instance must never redirect an active client. OS releases
    // this lock even after a crash. Only publish complete credentials.
    let lock = File::options()
        .create(true)
        .truncate(false)
        .write(true)
        .open(dir.join("api.lock"))?;
    lock.try_lock()
        .map_err(|_| std::io::ErrorKind::WouldBlock)?;
    let path = dir.join("api.json");
    let mut tmp = tempfile::NamedTempFile::new_in(dir)?;
    tmp.write_all(json!({"port":port,"token":token}).to_string().as_bytes())?;
    tmp.persist(&path)?;
    Ok((path, lock))
}

#[tauri::command]
pub async fn enable_api(
    server: tauri::State<'_, Server>,
    incoming: Channel<Value>,
    write: bool,
) -> Result<(), ()> {
    let listener = TcpListener::bind(("127.0.0.1", 0)).await.map_err(|_| ())?;
    let addr = listener.local_addr().map_err(|_| ())?;
    let mut session = server.0.lock().unwrap();
    if session.is_some() {
        return Err(());
    }
    let token = secret()?;
    let (path, lock) = publish(&directory()?, addr.port(), &token).map_err(|_| ())?;
    let (stop, mut shutdown) = watch::channel(false);
    let hub = Arc::new(Hub {
        incoming,
        host: addr.to_string(),
        authorization: format!("Bearer {token}"),
        write,
        stopped: shutdown.clone(),
        pending: Mutex::default(),
    });
    let router = Router::new()
        .route("/v1", post(dispatch))
        .route("/v1/images", post(dispatch))
        .with_state(hub.clone());
    *session = Some(Session {
        hub,
        stop,
        path,
        _lock: lock,
    });
    tauri::async_runtime::spawn(async move {
        let _ = axum::serve(listener, router)
            .with_graceful_shutdown(async move {
                let _ = shutdown.changed().await;
            })
            .await;
    });
    Ok(())
}

#[tauri::command]
pub fn disable_api(server: tauri::State<'_, Server>, video: tauri::State<'_, crate::video::Video>) {
    let mut active = server.0.lock().unwrap();
    active.take();
    video.revoke();
}

// Only the desktop scrubber can nominate a video selected by the user.
// The HTTP client never sees a native token, a library path or a file picker.
#[tauri::command]
pub fn share_api_video(
    server: tauri::State<'_, Server>,
    video: tauri::State<'_, crate::video::Video>,
    source: Option<String>,
    key: String,
) -> Result<(), ()> {
    let active = server.0.lock().unwrap();
    if !active.as_ref().is_some_and(|s| s.hub.write) {
        return Err(());
    }
    video.share(source, key)
}
#[tauri::command]
pub fn api_response(server: tauri::State<'_, Server>, id: String, result: Value) {
    if let Some(session) = server.0.lock().unwrap().as_ref() {
        let mut pending = session.hub.pending.lock().unwrap();
        if pending.as_ref().is_some_and(|(key, _)| key == &id) {
            let _ = pending.take().unwrap().1.send(result);
        }
    }
}

fn reply(status: StatusCode, data: Value) -> Response {
    (status, [(header::CACHE_CONTROL, "no-store")], Json(data)).into_response()
}
fn failure(status: StatusCode, message: &str) -> Response {
    reply(status, json!({"error":message}))
}

const JSON_LIMIT: usize = 128 * 1024;
const MAX_IMAGE: usize = 8 * 1024 * 1024;
const MAX_EDGE: u32 = 8192;
const MAX_PIXELS: u32 = 16_777_216;
const MAX_ALLOC: u64 = 192 * 1024 * 1024;
const UPLOAD_LIMIT: usize = 4 * MAX_IMAGE.div_ceil(3) + JSON_LIMIT;

fn validate_upload(mut request: Value) -> Option<Value> {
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

struct Ticket(Arc<Hub>);
impl Drop for Ticket {
    fn drop(&mut self) {
        self.0.pending.lock().unwrap().take();
    }
}
async fn dispatch(State(hub): State<Arc<Hub>>, req: Request) -> Response {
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
                transport["imageLimits"] = json!({
                    "maxBodyBytes":UPLOAD_LIMIT,"maxMetadataBytes":JSON_LIMIT,
                    "maxFileBytes":MAX_IMAGE,"maxWidth":MAX_EDGE,"maxHeight":MAX_EDGE,
                    "maxPixels":MAX_PIXELS,"maxDecoderAllocationBytes":MAX_ALLOC,
                });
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

// Export names are application-generated. The HTTP client never supplies
// filenames or destinations, and cannot retrieve files through this command.
pub(super) fn export_dir() -> Result<PathBuf, ()> {
    let dir = crate::folder().join("KI-Exporte");
    match fs::create_dir(&dir) {
        Ok(()) => (),
        Err(e) if e.kind() == std::io::ErrorKind::AlreadyExists => (),
        _ => return Err(()),
    }
    if !dir.symlink_metadata().map_err(|_| ())?.is_dir() {
        return Err(());
    }
    Ok(dir)
}

impl Server {
    pub(super) fn writable(&self, ticket: &str) -> bool {
        self.0.lock().unwrap().as_ref().is_some_and(|s| {
            s.hub.write
                && s.hub
                    .pending
                    .lock()
                    .unwrap()
                    .as_ref()
                    .is_some_and(|(id, _)| id == ticket)
        })
    }
}
#[tauri::command]
pub async fn api_export(
    server: tauri::State<'_, Server>,
    ticket: String,
    format: String,
    data: String,
) -> Result<String, ()> {
    if !server.writable(&ticket) {
        return Err(());
    }
    let suffix = match format.as_str() {
        "png" => "png",
        "pdf" => "pdf",
        "project" => "frameboard.json",
        _ => return Err(()),
    };
    let bytes = base64::engine::general_purpose::STANDARD
        .decode(data)
        .map_err(|_| ())?;
    if !server.writable(&ticket) {
        return Err(());
    }
    let name = format!("Frameboard-{}.{}", &secret()?[..16], suffix);
    let dir = export_dir()?;
    let mut tmp = tempfile::NamedTempFile::new_in(&dir).map_err(|_| ())?;
    tmp.write_all(&bytes).map_err(|_| ())?;
    tmp.persist_noclobber(dir.join(&name)).map_err(|_| ())?;
    Ok(name)
}

#[cfg(test)]
mod tests {
    use super::*;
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
    #[test]
    fn exclusive_discovery() {
        let tmp = tempfile::tempdir().unwrap();
        let dir = tmp.path().join("control");
        let (path, lock) = publish(&dir, 10001, &secret().unwrap()).unwrap();
        assert!(publish(&dir, 10002, &secret().unwrap()).is_err());
        #[cfg(unix)]
        {
            use std::os::unix::fs::MetadataExt;
            assert_eq!(path.metadata().unwrap().mode() & 0o077, 0);
        }
        drop(lock);
        publish(&dir, 10003, &secret().unwrap()).unwrap();
        assert!(fs::read_to_string(path).unwrap().contains("10003"));
    }
}
