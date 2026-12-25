// The desktop is the sole owner of the document. No URL, file path or IPC
// command supplied by an HTTP client is ever passed to the OS.
use axum::{
    extract::{DefaultBodyLimit, State},
    http::{header, HeaderMap, StatusCode},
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
        .layer(DefaultBodyLimit::max(128 * 1024))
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
pub fn disable_api(server: tauri::State<'_, Server>) {
    server.0.lock().unwrap().take();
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

struct Ticket(Arc<Hub>);
impl Drop for Ticket {
    fn drop(&mut self) {
        self.0.pending.lock().unwrap().take();
    }
}
async fn dispatch(
    State(hub): State<Arc<Hub>>,
    headers: HeaderMap,
    body: axum::body::Bytes,
) -> Response {
    use StatusCode as Code;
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
    let Ok(request @ Value::Object(_)) = serde_json::from_slice::<Value>(&body) else {
        return failure(Code::BAD_REQUEST, "invalid_json");
    };
    if !hub.write && !matches!(request["op"].as_str(), Some("status" | "scene")) {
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
    let expires = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .unwrap_or_default()
        .as_millis()
        + 5000;
    if hub
        .incoming
        .send(json!({"id":id,"request":request,"expires":expires}))
        .is_err()
    {
        return failure(Code::SERVICE_UNAVAILABLE, "unavailable");
    }
    match timeout(Duration::from_secs(10), rx).await {
        Ok(Ok(data)) if !*hub.stopped.borrow() => {
            let status = match data["error"].as_str() {
                None => Code::OK,
                Some("invalid") => Code::BAD_REQUEST,
                Some("not_found") => Code::NOT_FOUND,
                Some("read_only") => Code::FORBIDDEN,
                Some(_) => Code::CONFLICT,
            };
            reply(status, data)
        }
        _ => failure(Code::SERVICE_UNAVAILABLE, "check_state"),
    }
}

#[cfg(test)]
mod tests {
    use super::*;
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
