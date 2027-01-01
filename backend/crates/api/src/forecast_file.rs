use earthbe_core::forecast::{CellForecast, ForecastRun, ForecastSource, Horizon};
use earthbe_store::Error;
use jiff::Timestamp;
use serde::Deserialize;

#[derive(Deserialize)]
struct File {
    issued_at: Timestamp,
    horizons: Vec<HorizonEntry>,
}

#[derive(Deserialize)]
struct HorizonEntry {
    horizon_days: i64,
    source: String,
    model_version: String,
    cells: Vec<CellEntry>,
}

#[derive(Deserialize)]
struct CellEntry {
    id: String,
    probability: f64,
    baseline: f64,
}

/// Membaca `models/forecast.json` yang ditulis `earthbe_ml.forecast`.
pub fn parse_forecast(text: &str) -> Result<Vec<ForecastRun>, Error> {
    let file: File = serde_json::from_str(text)?;
    file.horizons
        .into_iter()
        .map(|entry| {
            let cells = entry.cells.into_iter().map(|cell| {
                Ok(CellForecast {
                    cell: cell.id.parse()?,
                    probability: cell.probability,
                    baseline: cell.baseline,
                })
            });
            Ok(ForecastRun {
                issued_ms: file.issued_at.as_millisecond(),
                horizon: Horizon::from_days(entry.horizon_days)
                    .ok_or("rentang waktu harus 7 atau 30")?,
                source: ForecastSource::parse(&entry.source).ok_or("sumber tidak dikenal")?,
                model_version: entry.model_version,
                cells: cells.collect::<Result<_, Error>>()?,
            })
        })
        .collect()
}
