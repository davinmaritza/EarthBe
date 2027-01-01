use std::{
    collections::HashMap,
    net::{IpAddr, SocketAddr},
    sync::{Arc, Mutex, PoisonError},
};

use axum::{
    extract::{ConnectInfo, Request, State},
    http::{HeaderValue, StatusCode, header},
    middleware::Next,
    response::{IntoResponse, Response},
};

use crate::{Clock, problem::Problem};

const WINDOW_MS: i64 = 60_000;
const MAX_CLIENTS: usize = 10_000;

/// Batas permintaan per alamat dalam jendela satu menit.
pub struct Limiter {
    max: u32,
    trust_proxy: bool,
    clock: Clock,
    clients: Mutex<HashMap<Option<IpAddr>, (i64, u32)>>,
}

impl Limiter {
    pub fn new(max: u32, trust_proxy: bool, clock: Clock) -> Self {
        Self {
            max,
            trust_proxy,
            clock,
            clients: Mutex::default(),
        }
    }

    fn client(&self, request: &Request) -> Option<IpAddr> {
        if self.trust_proxy {
            // Entri terakhir ditambahkan oleh proxy kita. Sisanya bisa dipalsukan klien.
            let forwarded = request
                .headers()
                .get_all("x-forwarded-for")
                .iter()
                .next_back();
            let last = forwarded.and_then(|value| value.to_str().ok()?.rsplit(',').next());
            if let Some(ip) = last.and_then(|text| text.trim().parse().ok()) {
                return Some(ip);
            }
        }
        let peer = request.extensions().get::<ConnectInfo<SocketAddr>>();
        peer.map(|ConnectInfo(address)| address.ip())
    }

    /// `Err` berisi detik sampai boleh mencoba lagi.
    fn check(&self, client: Option<IpAddr>) -> Result<(), i64> {
        let now = (self.clock)();
        let mut clients = self.clients.lock().unwrap_or_else(PoisonError::into_inner);
        if clients.len() >= MAX_CLIENTS {
            clients.retain(|_, (start, _)| now - *start < WINDOW_MS);
        }
        let (start, count) = clients.entry(client).or_insert((now, 0));
        if now - *start >= WINDOW_MS {
            (*start, *count) = (now, 0);
        }
        if *count >= self.max {
            return Err((*start + WINDOW_MS - now + 999) / 1000);
        }
        *count += 1;
        Ok(())
    }
}

pub async fn enforce(
    State(limiter): State<Arc<Limiter>>,
    request: Request,
    next: Next,
) -> Response {
    match limiter.check(limiter.client(&request)) {
        Ok(()) => next.run(request).await,
        Err(seconds) => {
            let detail = format!("Terlalu banyak permintaan. Coba lagi dalam {seconds} detik.");
            let mut response = Problem::new(StatusCode::TOO_MANY_REQUESTS, detail).into_response();
            let headers = response.headers_mut();
            headers.insert(header::RETRY_AFTER, HeaderValue::from(seconds));
            response
        }
    }
}
