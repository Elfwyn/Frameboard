//! Loopback API lifetime, request coordination and desktop video grants.

mod discovery;
pub(crate) mod exports;
mod http;

use crate::media::video::Video;
use axum::{routing::post, Router};
use discovery::{directory, publish, secret, Publication};
use http::dispatch;
use serde_json::Value;
use std::sync::{Arc, Mutex};
use tauri::ipc::Channel;
use tokio::{
    net::TcpListener,
    sync::{oneshot, watch},
};

// The desktop is the sole owner of the document. No URL, file path or IPC
// command supplied by an HTTP client is ever passed to the OS.
#[derive(Default)]
pub struct Server(Mutex<Option<Session>>);

struct Session {
    hub: Arc<Hub>,
    stop: watch::Sender<bool>,
    _publication: Publication,
}

impl Drop for Session {
    /// Stops the listener and releases the pending request. Returns unit.
    fn drop(&mut self) {
        self.stop.send_replace(true);
        self.hub.pending.lock().unwrap().take();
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

/// Starts loopback `server` with `write` permission and `incoming` IPC channel. Returns failure if
/// unavailable.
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
    let publication = publish(&directory()?, addr.port(), &token).map_err(|_| ())?;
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
        _publication: publication,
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

/// Stops `server` and revokes the grant in `video`. Returns unit.
#[tauri::command]
pub fn disable_api(server: tauri::State<'_, Server>, video: tauri::State<'_, Video>) {
    let mut active = server.0.lock().unwrap();
    active.take();
    video.revoke();
}

// Only the desktop scrubber can nominate a video selected by the user.
// The HTTP client never sees a native token, a library path or a file picker.
/// Binds `source` in `video` to `key` for `server`, returning failure for invalid grants.
#[tauri::command]
pub fn share_api_video(
    server: tauri::State<'_, Server>,
    video: tauri::State<'_, Video>,
    source: Option<String>,
    key: String,
) -> Result<(), ()> {
    let active = server.0.lock().unwrap();
    if !active.as_ref().is_some_and(|s| s.hub.write) {
        return Err(());
    }
    video.share(source, key)
}

/// Delivers `result` to the pending request with `id` in `server`. Returns unit.
#[tauri::command]
pub fn api_response(server: tauri::State<'_, Server>, id: String, result: Value) {
    if let Some(session) = server.0.lock().unwrap().as_ref() {
        let mut pending = session.hub.pending.lock().unwrap();
        if pending.as_ref().is_some_and(|(key, _)| key == &id) {
            let _ = pending.take().unwrap().1.send(result);
        }
    }
}

impl Server {
    /// Returns whether `ticket` identifies the pending request in a writable session.
    fn writable(&self, ticket: &str) -> bool {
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
