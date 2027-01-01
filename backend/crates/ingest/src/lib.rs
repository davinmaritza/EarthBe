//! Mengambil gempa dari USGS dan menyimpannya.

use std::time::Duration;

use earthbe_core::{DAY_MS, event::Event};
use earthbe_store::{Error, IncomingEvent, Store};
use jiff::Timestamp;
use serde::Deserialize;

pub const USGS_URL: &str = "https://earthquake.usgs.gov/fdsnws/event/1/query";
pub const SOURCE: &str = "usgs";

/// Cukup untuk jumlah gempa 365 hari di panel sel.
const HISTORY_MS: i64 = 366 * DAY_MS;
/// Tumpang tindih supaya perubahan yang terlambat masuk tidak terlewat.
const OVERLAP_MS: i64 = 10 * 60 * 1000;

pub struct Parsed {
    pub events: Vec<IncomingEvent>,
    /// Gempa yang dilewati karena tidak punya magnitudo.
    pub skipped: usize,
}

#[derive(Deserialize)]
struct Collection {
    features: Vec<Feature>,
}

#[derive(Deserialize)]
struct Feature {
    id: String,
    properties: Properties,
    geometry: Geometry,
}

#[derive(Deserialize)]
struct Properties {
    mag: Option<f64>,
    place: Option<String>,
    time: i64,
    updated: i64,
    status: String,
    ids: Option<String>,
    #[serde(rename = "magType")]
    mag_type: Option<String>,
    #[serde(rename = "type")]
    kind: Option<String>,
}

#[derive(Deserialize)]
struct Geometry {
    /// Bujur, lintang, kedalaman.
    coordinates: (f64, f64, Option<f64>),
}

/// Membaca GeoJSON USGS. Selain gempa, misalnya ledakan, dibuang.
pub fn parse(text: &str) -> Result<Parsed, Error> {
    let collection: Collection = serde_json::from_str(text)?;
    let mut parsed = Parsed {
        events: Vec::new(),
        skipped: 0,
    };
    for Feature {
        id,
        properties: p,
        geometry,
    } in collection.features
    {
        if p.kind.is_some_and(|kind| kind != "earthquake") {
            continue;
        }
        let Some(magnitude) = p.mag else {
            parsed.skipped += 1;
            continue;
        };
        let (lon, lat, depth_km) = geometry.coordinates;
        let aliases = p.ids.unwrap_or_default();
        parsed.events.push(IncomingEvent {
            aliases: aliases
                .split(',')
                .filter(|alias| !alias.is_empty())
                .map(str::to_owned)
                .collect(),
            event: Event {
                source: SOURCE.into(),
                source_id: id,
                time_ms: p.time,
                updated_ms: p.updated,
                lat,
                lon,
                depth_km,
                magnitude,
                mag_type: p.mag_type,
                place: p.place.unwrap_or_default(),
                deleted: p.status == "deleted",
                status: p.status,
            },
        });
    }
    Ok(parsed)
}

pub struct Usgs {
    client: reqwest::Client,
    url: String,
}

impl Usgs {
    pub fn new(url: &str) -> Result<Self, Error> {
        let client = reqwest::Client::builder()
            .timeout(Duration::from_secs(30))
            .user_agent("EarthBe/0.1")
            .build()?;
        Ok(Self {
            client,
            url: url.into(),
        })
    }

    /// Mengambil setahun terakhir saat pertama kali, lalu hanya perubahannya.
    /// Bila gagal, data lama tidak disentuh.
    pub async fn sync(&self, store: &Store, now_ms: i64) -> Result<usize, Error> {
        let mut query = vec![
            ("format", "geojson".to_owned()),
            // M4 supaya gempa yang direvisi turun dari M4,5 tetap terbarui.
            ("minmagnitude", "4".into()),
            ("minlatitude", "-12".into()),
            ("maxlatitude", "7".into()),
            ("minlongitude", "94".into()),
            ("maxlongitude", "142".into()),
            ("starttime", iso(now_ms - HISTORY_MS)?),
        ];
        if let Some(last) = store.last_fetch(SOURCE).await? {
            query.push(("updatedafter", iso(last - OVERLAP_MS)?));
            query.push(("includedeleted", "true".into()));
        }
        let text = self
            .client
            .get(&self.url)
            .query(&query)
            .send()
            .await?
            .error_for_status()?
            .text()
            .await?;
        let parsed = parse(&text)?;
        if parsed.skipped > 0 {
            tracing::warn!(jumlah = parsed.skipped, "gempa tanpa magnitudo dilewati");
        }
        store.save_events(SOURCE, &parsed.events, now_ms).await?;
        Ok(parsed.events.len())
    }
}

fn iso(ms: i64) -> Result<String, Error> {
    Ok(Timestamp::from_millisecond(ms)?.to_string())
}
