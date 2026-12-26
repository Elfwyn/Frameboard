//! Authenticated WebSocket connections for live draft updates.

use super::Hub;
use axum::{
    extract::{
        ws::{Message, WebSocket, WebSocketUpgrade},
        State,
    },
    http::{header, HeaderMap, StatusCode},
    response::Response,
};
use std::{sync::Arc, time::Duration};
use tokio::time::timeout;

/// Checks `headers` for hub `h` and returns the `ws` upgrade response or a rejection status.
pub(super) async fn upgrade(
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
/// Exchanges drafts and edits between socket `ws` and hub `h` until disconnect. Returns unit.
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
                result = updates.recv() => match result {
                    Ok(next) => {
                        current = next;
                        break;
                    }
                    // A slow peer reconnects with the latest revision.
                    Err(_) => return,
                },
                msg = ws.recv() => match msg {
                    Some(Ok(Message::Text(s))) => {
                        if h.incoming.send(s.to_string()).is_err() {
                            return;
                        }
                    }
                    Some(Ok(Message::Pong(_) | Message::Ping(_))) => {},
                    _ => return,
                },
                _ = ping.tick() => {
                    if ws.send(Message::Text("{}".into())).await.is_err() {
                        return;
                    }
                }
            }
        }
    }
}
