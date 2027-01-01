//! Server EarthBe: mengambil gempa, memuat peluang, dan menyajikan API.

use std::{
    env, fs,
    net::SocketAddr,
    path::{Path, PathBuf},
    sync::Arc,
    time::Duration,
};

use earthbe_api::{Settings, parse_forecast, router};
use earthbe_core::forecast::Horizon;
use earthbe_ingest::{USGS_URL, Usgs};
use earthbe_store::{Error, Store};
use jiff::Timestamp;
use tokio::{net::TcpListener, time::sleep};

const POLL: Duration = Duration::from_secs(60);
const MAX_BACKOFF: Duration = Duration::from_secs(15 * 60);

fn setting(name: &str, default: &str) -> String {
    env::var(name).unwrap_or_else(|_| default.into())
}

fn flag(name: &str) -> Result<bool, Error> {
    setting(name, "false")
        .parse()
        .map_err(|_| format!("{name} harus true atau false").into())
}

fn now() -> i64 {
    Timestamp::now().as_millisecond()
}

#[tokio::main]
async fn main() -> Result<(), Error> {
    tracing_subscriber::fmt()
        .with_env_filter(setting("RUST_LOG", "info"))
        .init();

    let address: SocketAddr = setting("EARTHBE_ADDR", "127.0.0.1:8080")
        .parse()
        .map_err(|_| "EARTHBE_ADDR harus berbentuk alamat:port")?;
    if flag("BMKG_ENABLED")? {
        return Err("BMKG_ENABLED belum didukung. Pembaca BMKG menunggu izin.".into());
    }
    let trust_proxy = flag("EARTHBE_TRUST_PROXY")?;
    let database = PathBuf::from(setting("EARTHBE_DB", "data/earthbe.db"));
    let models = PathBuf::from(setting("EARTHBE_MODEL_DIR", "models"));

    if let Some(folder) = database.parent() {
        fs::create_dir_all(folder)?;
    }
    let store = Store::open(&database).await?;
    let model_card = match fs::read_to_string(models.join("metadata.json")) {
        Ok(text) => Some(serde_json::from_str(&text)?),
        Err(error) => {
            tracing::warn!(%error, "metadata model tidak terbaca");
            None
        }
    };
    let app = router(
        store.clone(),
        Arc::new(now),
        Settings {
            allowed_origin: setting("EARTHBE_ALLOWED_ORIGIN", "http://localhost:5173"),
            trust_proxy,
            requests_per_minute: 120,
            model_card,
        },
    )?;

    tokio::spawn(follow_usgs(Usgs::new(USGS_URL)?, store.clone()));
    tokio::spawn(follow_forecast(models.join("forecast.json"), store));

    let listener = TcpListener::bind(address).await?;
    tracing::info!(%address, "server siap");
    axum::serve(
        listener,
        app.into_make_service_with_connect_info::<SocketAddr>(),
    )
    .with_graceful_shutdown(async {
        if let Err(error) = tokio::signal::ctrl_c().await {
            tracing::error!(%error, "sinyal berhenti tidak bisa dipantau");
            std::future::pending::<()>().await;
        }
    })
    .await?;
    Ok(())
}

async fn follow_usgs(usgs: Usgs, store: Store) {
    let mut wait = POLL;
    loop {
        match usgs.sync(&store, now()).await {
            Ok(count) => {
                tracing::info!(count, "gempa diperbarui");
                wait = POLL;
            }
            Err(error) => {
                wait = (wait * 2).min(MAX_BACKOFF);
                tracing::warn!(%error, ?wait, "USGS gagal, data lama tetap dipakai");
            }
        }
        sleep(wait).await;
    }
}

/// Memuat berkas peluang setiap kali ada terbitan baru.
async fn follow_forecast(path: PathBuf, store: Store) {
    loop {
        match load_forecast(&path, &store).await {
            Ok(true) => tracing::info!("peluang baru dimuat"),
            Ok(false) => {}
            Err(error) => tracing::warn!(%error, "berkas peluang tidak dimuat"),
        }
        sleep(POLL).await;
    }
}

async fn load_forecast(path: &Path, store: &Store) -> Result<bool, Error> {
    let runs = parse_forecast(&fs::read_to_string(path)?)?;
    let latest = store.latest_run(Horizon::Week).await?;
    let issued = runs.iter().map(|run| run.issued_ms).max();
    if issued <= latest.map(|run| run.issued_ms) {
        return Ok(false);
    }
    store.save_runs(&runs).await?;
    Ok(true)
}
