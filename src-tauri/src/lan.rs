// The webview owns the open draft and history. This transport never exposes
// Tauri commands, a directory listing, or a writable board endpoint.
use axum::{
    extract::{
        ws::{Message, WebSocket, WebSocketUpgrade},
        Path, State,
    },
    http::{header, HeaderMap, StatusCode},
    response::{IntoResponse, Response},
    routing::get,
    Router,
};
use base64::{engine::general_purpose::URL_SAFE_NO_PAD, Engine};
use include_dir::{include_dir, Dir};
use std::{
    collections::HashSet,
    io::Cursor,
    net::{IpAddr, Ipv4Addr},
    sync::{Arc, Mutex},
    time::Duration,
};
use tauri::ipc::Channel;
use tokio::{
    net::TcpListener,
    sync::{broadcast, watch, Semaphore},
    time::timeout,
};

static WEB: Dir = include_dir!("$CARGO_MANIFEST_DIR/../dist-editor");

#[derive(Default)]
pub struct Server(Mutex<Option<Session>>);
struct Session {
    state: Arc<Hub>,
    stop: watch::Sender<bool>,
}
impl Drop for Session {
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

fn key() -> Result<String, String> {
    let mut random = [0; 24];
    getrandom::fill(&mut random).map_err(|e| e.to_string())?;
    Ok(URL_SAFE_NO_PAD.encode(random))
}

#[tauri::command]
pub fn share_addresses() -> Result<Vec<Ipv4Addr>, String> {
    let mut addresses: Vec<_> = if_addrs::get_if_addrs()
        .map_err(|e| e.to_string())?
        .into_iter()
        .filter_map(|i| match i.ip() {
            IpAddr::V4(ip) if ip.is_private() => Some(ip),
            _ => None,
        })
        .collect();
    addresses.sort_unstable_by_key(|ip| (ip.octets()[0] != 192, *ip));
    addresses.dedup();
    if addresses.is_empty() {
        return Err("ERR:lanAddress".into());
    }
    Ok(addresses)
}

#[tauri::command]
pub async fn start_share(
    ip: Ipv4Addr,
    server: tauri::State<'_, Server>,
    incoming: Channel<String>,
) -> Result<String, String> {
    if WEB.get_file("editor.html").is_none() {
        return Err("npm run build:editor".into());
    }
    if !ip.is_private() {
        return Err("ERR:lanAddress".into());
    }
    let listener = TcpListener::bind((ip, 0))
        .await
        .map_err(|e| e.to_string())?;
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

#[tauri::command]
pub fn stop_share(server: tauri::State<Server>) {
    server.0.lock().unwrap().take();
}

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

async fn protect(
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

async fn asset(uri: axum::http::Uri) -> Result<Response, StatusCode> {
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

async fn upgrade(
    State(h): State<Arc<Hub>>,
    headers: HeaderMap,
    ws: WebSocketUpgrade,
) -> Result<Response, StatusCode> {
    if !headers.contains_key(header::ORIGIN) {
        return Err(StatusCode::FORBIDDEN);
    }
    let permit = h
        .sockets
        .clone()
        .try_acquire_owned()
        .map_err(|_| StatusCode::TOO_MANY_REQUESTS)?;
    Ok(ws
        .max_message_size(28_000_000)
        .max_frame_size(28_000_000)
        .on_upgrade(move |socket| async move {
            let _permit = permit;
            let mut stop = h.stopped.clone();
            tokio::select! { _=stop.changed()=>{}, _=relay(socket,h)=>{} }
        }))
}
async fn relay(mut ws: WebSocket, h: Arc<Hub>) {
    let Ok(Some(Ok(Message::Text(auth)))) = timeout(Duration::from_secs(5), ws.recv()).await else {
        return;
    };
    if auth.as_str() != h.token {
        return;
    }
    if ws
        .send(Message::Text(
            format!(r#"{{"media":"/media/{}/"}}"#, h.media).into(),
        ))
        .await
        .is_err()
    {
        return;
    }
    // Subscribe and take the first snapshot under one lock. Keep replies ordered
    // even if an undo or a second browser immediately follows an accepted edit.
    let (mut current, mut updates) = {
        let last = h.latest.lock().unwrap();
        (last.clone(), h.events.subscribe())
    };
    let mut context = Arc::<String>::default();
    let mut ping = tokio::time::interval(Duration::from_secs(10));
    loop {
        if !Arc::ptr_eq(&context, &current.context) {
            context = current.context.clone();
            if !context.is_empty()
                && ws
                    .send(Message::Text((*context).clone().into()))
                    .await
                    .is_err()
            {
                break;
            }
        }
        if !current.json.is_empty()
            && ws
                .send(Message::Text(current.json.clone().into()))
                .await
                .is_err()
        {
            break;
        }
        loop {
            tokio::select! {
                result=updates.recv()=> match result {
                  Ok(next)=>{current=next;break},
                  Err(_)=>return, // slow peer reconnects with the latest revision
                },
                msg=ws.recv()=>match msg{
                    Some(Ok(Message::Text(s)))=>if h.incoming.send(s.to_string()).is_err(){return},
                    Some(Ok(Message::Pong(_)|Message::Ping(_)))=>{},
                    _=>return,
                },
                _=ping.tick()=>if ws.send(Message::Text("{}".into())).await.is_err(){return}
            }
        }
    }
}

async fn media(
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
            super::audio::audio_path(&name).map_err(|_| missing)?,
            "application/octet-stream",
        ),
        "image" | "thumb" if current.images.contains(&name) => {
            let path = super::checked_image(&name).map_err(|_| missing)?;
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
        _=stopped.changed()=>Err(missing),
        result=tokio::task::spawn_blocking(move||{
            let _permit=permit;
            let data=std::fs::read(path).map_err(|_|missing)?;
            if kind=="thumb"{
                let img=image::load_from_memory(&data).map_err(|_|missing)?;
                let mut out=Cursor::new(Vec::new());
                img.thumbnail(256,144).write_to(&mut out,image::ImageFormat::Png).map_err(|_|missing)?;
                return Ok(([(header::CONTENT_TYPE,"image/png")],out.into_inner()).into_response())
            }
            Ok(([(header::CONTENT_TYPE,mime)],data).into_response())
        })=>result.map_err(|_|missing)?
    }
}
