//! Private IPv4 addresses and browser-compatible port selection.

use std::net::{IpAddr, Ipv4Addr};
use tokio::net::TcpListener;

/// Returns private IPv4 addresses available for sharing or a lookup error.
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

// Shared with the settings form. Never pass port 0 to bind, even via direct IPC.
/// Returns `port` as a browser-compatible TCP port or a validation error.
fn checked_port(port: u32) -> Result<u16, String> {
    if !(1024..=65535).contains(&port) {
        return Err("ERR:lanPortInvalid".into());
    }
    let blocked: Vec<u16> = serde_json::from_str(include_str!(concat!(
        env!("CARGO_MANIFEST_DIR"),
        "/../src/sharing/blockedPorts.json"
    )))
    .expect("static Fetch blocked port list");
    if blocked.contains(&(port as u16)) {
        return Err("ERR:lanPortBlocked".into());
    }
    Ok(port as u16)
}

/// Returns a listener bound to `ip` and `port` or an error without changing ports.
pub(super) async fn bind_share(ip: Ipv4Addr, port: u32) -> Result<TcpListener, String> {
    TcpListener::bind((ip, checked_port(port)?))
        .await
        .map_err(|e| match e.kind() {
            std::io::ErrorKind::AddrNotAvailable => "ERR:lanAddress".into(),
            _ => "ERR:lanPortUnavailable".into(),
        })
}

/// Checks privileged, blocked and out-of-range ports. Returns unit.
#[test]
fn port_limits_and_browser_restrictions() {
    for p in [0, 1, 1023, 65536, u32::MAX] {
        assert_eq!(checked_port(p).unwrap_err(), "ERR:lanPortInvalid");
    }
    for p in [2049, 6000, 6667, 10080] {
        assert_eq!(checked_port(p).unwrap_err(), "ERR:lanPortBlocked");
    }
    for p in [1024, 37357, 65535] {
        assert_eq!(checked_port(p).unwrap(), p as u16);
    }
}

/// Checks that an occupied port is rejected and the same port can be reused. Returns unit.
#[tokio::test]
async fn port_in_use_is_not_replaced() {
    use tokio::time::{sleep, timeout, Duration};

    let ip = Ipv4Addr::LOCALHOST;
    let occupied = TcpListener::bind((ip, 0)).await.unwrap();
    let port = occupied.local_addr().unwrap().port() as u32;
    assert_eq!(
        bind_share(ip, port).await.unwrap_err(),
        "ERR:lanPortUnavailable"
    );
    drop(occupied);
    // A concurrent FFmpeg test can briefly inherit the socket between fork and exec.
    let listener = timeout(Duration::from_secs(2), async {
        loop {
            match bind_share(ip, port).await {
                Ok(listener) => break listener,
                Err(error) if error == "ERR:lanPortUnavailable" => {
                    sleep(Duration::from_millis(10)).await;
                }
                Err(error) => panic!("Unexpected bind failure: {error}"),
            }
        }
    })
    .await
    .expect("The original port should become available again");
    assert_eq!(listener.local_addr().unwrap().port() as u32, port);
}
