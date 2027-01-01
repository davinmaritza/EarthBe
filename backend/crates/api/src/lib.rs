//! API HTTP EarthBe. Hanya membaca hasil yang sudah tersimpan.

mod forecast_file;
mod limit;
mod problem;
mod routes;

use std::sync::Arc;

use axum::{
    Router,
    http::{HeaderValue, Method, header},
    middleware,
    routing::get,
};
use earthbe_store::{Error, Store};
use tower_http::{
    compression::CompressionLayer,
    cors::{AllowOrigin, CorsLayer},
};

pub use forecast_file::parse_forecast;
use limit::Limiter;
use problem::Problem;

/// Waktu sekarang dalam milidetik UTC, diberikan dari luar supaya bisa diuji.
pub type Clock = Arc<dyn Fn() -> i64 + Send + Sync>;

pub struct Settings {
    /// Satu-satunya domain yang boleh membaca API dari browser.
    pub allowed_origin: String,
    /// Benar hanya bila server berada di belakang proxy milik sendiri.
    pub trust_proxy: bool,
    pub requests_per_minute: u32,
    /// Isi `models/metadata.json`.
    pub model_card: Option<serde_json::Value>,
}

#[derive(Clone)]
struct AppState {
    store: Store,
    clock: Clock,
    model_card: Option<Arc<serde_json::Value>>,
}

pub fn router(store: Store, clock: Clock, settings: Settings) -> Result<Router, Error> {
    let origin: HeaderValue = settings.allowed_origin.parse()?;
    let cors = CorsLayer::new()
        .allow_origin(AllowOrigin::list([origin]))
        .allow_methods([Method::GET])
        .expose_headers([header::ETAG, header::RETRY_AFTER]);
    let limiter = Arc::new(Limiter::new(
        settings.requests_per_minute,
        settings.trust_proxy,
        clock.clone(),
    ));
    let api = Router::new()
        .route("/health", get(routes::health))
        .route("/events", get(routes::events))
        .route("/forecast", get(routes::forecast))
        .route("/forecast/cells/{id}", get(routes::cell))
        .route("/model", get(routes::model))
        .with_state(AppState {
            store,
            clock,
            model_card: settings.model_card.map(Arc::new),
        });
    Ok(Router::new()
        .nest("/api/v1", api)
        .fallback(async || Problem::not_found("Alamat ini tidak ada."))
        .layer(middleware::from_fn_with_state(limiter, limit::enforce))
        .layer(CompressionLayer::new())
        .layer(cors))
}
