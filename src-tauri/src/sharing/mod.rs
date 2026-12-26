//! LAN editor sessions, snapshot publication and shutdown.

pub(crate) mod listener;
mod routes;
mod socket;
use axum::{routing::get, Router};
use base64::{engine::general_purpose::URL_SAFE_NO_PAD, Engine};
use listener::bind_share;
use routes::{asset, media, protect, WEB};
use socket::upgrade;
use std::{
    collections::HashSet,
    net::Ipv4Addr,
    sync::{Arc, Mutex},
};
use tauri::ipc::Channel;
use tokio::sync::{broadcast, watch, Semaphore};

// The webview owns the open draft and history. This transport never exposes
// Tauri commands, a directory listing, or a writable board endpoint.
#[derive(Default)]
pub struct Server(Mutex<Option<Session>>);
struct Session {
    state: Arc<Hub>,
    stop: watch::Sender<bool>,
}

impl Drop for Session {
    /// Signals shutdown to all LAN session listeners. Returns unit.
    fn drop(&mut self) {
        self.stop.send_replace(true);
    }
}

#[derive(Default)]
struct Snapshot {
    context: Arc<String>,
    json: String,
    images: HashSet<String>,
    audio: Option<String>,
}

struct Hub {
    origin: String,
    token: String,
    media: String,
    latest: Mutex<Arc<Snapshot>>,
    events: broadcast::Sender<Arc<Snapshot>>,
    incoming: Channel<String>,
    stopped: watch::Receiver<bool>,
    decoders: Arc<Semaphore>,
    sockets: Arc<Semaphore>,
}

/// Returns a fresh URL-safe session secret or an entropy error.
fn key() -> Result<String, String> {
    let mut random = [0; 24];
    getrandom::fill(&mut random).map_err(|e| e.to_string())?;
    Ok(URL_SAFE_NO_PAD.encode(random))
}

/// Starts `server` at `ip` and `port`, routing edits to `incoming`. Returns the invitation URL or
/// a startup error.
#[tauri::command]
pub async fn start_share(
    ip: Ipv4Addr,
    port: u32,
    server: tauri::State<'_, Server>,
    incoming: Channel<String>,
) -> Result<String, String> {
    if WEB.get_file("editor.html").is_none() {
        return Err("npm run build:editor".into());
    }
    if !ip.is_private() {
        return Err("ERR:lanAddress".into());
    }
    let listener = bind_share(ip, port).await?;
    let origin = format!(
        "http://{}",
        listener.local_addr().map_err(|e| e.to_string())?
    );
    let (stop, mut stopped) = watch::channel(false);
    let state = Arc::new(Hub {
        origin,
        token: key()?,
        media: key()?,
        incoming,
        stopped: stopped.clone(),
        latest: Mutex::default(),
        events: broadcast::channel(8).0,
        decoders: Arc::new(Semaphore::new(2)),
        sockets: Arc::new(Semaphore::new(8)),
    });
    let url = format!("{}/#{}", state.origin, state.token);
    let app = Router::new()
        .route("/ws", get(upgrade))
        .route("/media/{key}/{kind}/{name}", get(media))
        .fallback(get(asset))
        .layer(axum::middleware::from_fn_with_state(state.clone(), protect))
        .with_state(state.clone());
    *server.0.lock().unwrap() = Some(Session { state, stop });
    tauri::async_runtime::spawn(async move {
        let _ = axum::serve(listener, app)
            .with_graceful_shutdown(async move {
                let _ = stopped.changed().await;
            })
            .await;
    });
    Ok(url)
}

/// Drops the active session in `server`. Returns unit.
#[tauri::command]
pub fn stop_share(server: tauri::State<Server>) {
    server.0.lock().unwrap().take();
}

/// Updates `server` for `token` with optional `context`, draft `json` and allowed `images` and
/// `audio`. Returns unit.
#[tauri::command]
pub fn publish_share(
    server: tauri::State<Server>,
    token: String,
    context: Option<String>,
    json: String,
    images: HashSet<String>,
    audio: Option<String>,
) {
    if let Some(session) = server.0.lock().unwrap().as_ref() {
        if token == session.state.token {
            let mut latest = session.state.latest.lock().unwrap();
            let context = context
                .map(Arc::new)
                .unwrap_or_else(|| latest.context.clone());
            *latest = Arc::new(Snapshot {
                context,
                json,
                images,
                audio,
            });
            let _ = session.state.events.send(latest.clone());
        }
    }
}
