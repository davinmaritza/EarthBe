use std::hash::{DefaultHasher, Hash, Hasher};

use axum::{
    Json,
    extract::{Path, Query, State},
    http::{HeaderMap, StatusCode, header},
    response::{IntoResponse, Response},
};
use earthbe_core::{
    DAY_MS,
    forecast::{ForecastRun, Horizon},
    grid::Cell,
};
use earthbe_ingest::SOURCE;
use earthbe_store::Error;
use jiff::Timestamp;
use serde::Deserialize;
use serde_json::{Value, json};

use crate::{AppState, problem::Problem};

const MIN_MAGNITUDE: f64 = 5.0;
const EVENTS_STALE_MS: i64 = 15 * 60 * 1000;
const FORECAST_STALE_MS: i64 = 3 * 60 * 60 * 1000;

pub async fn health(State(app): State<AppState>) -> Result<Response, Problem> {
    let now = (app.clock)();
    let fetched = app.store.last_fetch(SOURCE).await?;
    let issued = app.store.latest_run(Horizon::Week).await?;
    let issued = issued.map(|run| run.issued_ms);
    let age = |since: Option<i64>| since.map(|ms| (now - ms) / 1000);
    let body = json!({
        "events": {
            "updated_at": fetched.map(time).transpose()?,
            "age_seconds": age(fetched),
            "stale": fetched.is_none_or(|ms| now - ms > EVENTS_STALE_MS),
        },
        "forecast": {
            "issued_at": issued.map(time).transpose()?,
            "age_seconds": age(issued),
            "stale": issued.is_none_or(|ms| now - ms > FORECAST_STALE_MS),
        },
    });
    Ok(([(header::CACHE_CONTROL, "no-store")], Json(body)).into_response())
}

#[derive(Deserialize)]
pub struct EventsQuery {
    since: Option<String>,
    min_mag: Option<String>,
    limit: Option<String>,
}

pub async fn events(
    State(app): State<AppState>,
    Query(query): Query<EventsQuery>,
    headers: HeaderMap,
) -> Result<Response, Problem> {
    let since = query
        .since
        .map(|text| text.parse::<Timestamp>())
        .transpose();
    let since = since
        .map_err(|_| Problem::bad_request("since harus waktu ISO 8601."))?
        .map(Timestamp::as_millisecond);
    let min_magnitude = match query.min_mag.as_deref().map(str::parse::<f64>) {
        None => 4.5,
        Some(Ok(value)) if (0.0..=10.0).contains(&value) => value,
        _ => return Err(Problem::bad_request("min_mag harus angka 0 sampai 10.")),
    };
    let limit = match query.limit.as_deref().map(str::parse::<i64>) {
        None => 100,
        Some(Ok(value)) if (1..=500).contains(&value) => value,
        _ => return Err(Problem::bad_request("limit harus angka 1 sampai 500.")),
    };

    let Some(fetched) = app.store.last_fetch(SOURCE).await? else {
        return Err(Problem::unavailable("Data gempa belum pernah diambil."));
    };
    let events = app.store.events(since, min_magnitude, limit).await?;
    let events = events.into_iter().map(|e| {
        Ok(json!({
            "id": format!("{}:{}", e.source, e.source_id),
            "source": e.source,
            "time": time(e.time_ms)?,
            "lat": e.lat,
            "lon": e.lon,
            "depth_km": e.depth_km,
            "magnitude": e.magnitude,
            "place": e.place,
            "status": e.status,
        }))
    });
    let body = json!({
        "stale": (app.clock)() - fetched > EVENTS_STALE_MS,
        "events": events.collect::<Result<Vec<_>, Error>>()?,
    });
    Ok(cached(&headers, 30, &body))
}

#[derive(Deserialize)]
pub struct ForecastQuery {
    horizon: Option<String>,
}

pub async fn forecast(
    State(app): State<AppState>,
    Query(query): Query<ForecastQuery>,
    headers: HeaderMap,
) -> Result<Response, Problem> {
    let horizon = query
        .horizon
        .and_then(|text| Horizon::from_days(text.parse().ok()?))
        .ok_or_else(|| Problem::bad_request("horizon harus 7 atau 30."))?;
    let run = latest(&app, horizon).await?;
    let mut body = summary(&run, (app.clock)())?;
    body["min_magnitude"] = json!(MIN_MAGNITUDE);
    body["cells"] = run
        .cells
        .iter()
        .map(|c| {
            json!({
                "id": c.cell.to_string(),
                "lat": c.cell.south() + 0.5,
                "lon": c.cell.west() + 0.5,
                "probability": c.probability,
                "baseline": c.baseline,
            })
        })
        .collect();
    Ok(cached(&headers, 300, &body))
}

pub async fn cell(
    State(app): State<AppState>,
    Path(id): Path<String>,
    headers: HeaderMap,
) -> Result<Response, Problem> {
    let cell: Cell = id
        .parse()
        .map_err(|_| Problem::not_found("Sel ini tidak ada di grid."))?;
    let now = (app.clock)();
    let mut forecasts = Vec::new();
    for horizon in Horizon::ALL {
        let run = latest(&app, horizon).await?;
        let mut entry = summary(&run, now)?;
        let found = run.cells.iter().find(|c| c.cell == cell);
        let found = found.ok_or_else(|| Error::from("sel hilang dari run"))?;
        entry["probability"] = json!(found.probability);
        entry["baseline"] = json!(found.baseline);
        forecasts.push(entry);
    }
    let count = async |days: i64| {
        app.store
            .count_in_cell(cell, 4.5, now - days * DAY_MS)
            .await
    };
    let body = json!({
        "id": cell.to_string(),
        "bounds": {
            "south": cell.south(),
            "north": cell.south() + 1.0,
            "west": cell.west(),
            "east": cell.west() + 1.0,
        },
        "min_magnitude": MIN_MAGNITUDE,
        "m45_last_30_days": count(30).await?,
        "m45_last_365_days": count(365).await?,
        "forecasts": forecasts,
    });
    Ok(cached(&headers, 300, &body))
}

pub async fn model(State(app): State<AppState>, headers: HeaderMap) -> Result<Response, Problem> {
    let card = app
        .model_card
        .ok_or_else(|| Problem::unavailable("Keterangan model belum tersedia."))?;
    Ok(cached(&headers, 300, &card))
}

async fn latest(app: &AppState, horizon: Horizon) -> Result<ForecastRun, Problem> {
    app.store
        .latest_run(horizon)
        .await?
        .ok_or_else(|| Problem::unavailable("Peluang belum pernah dihitung."))
}

fn summary(run: &ForecastRun, now: i64) -> Result<Value, Error> {
    Ok(json!({
        "issued_at": time(run.issued_ms)?,
        "valid_until": time(run.issued_ms + run.horizon.millis())?,
        "horizon_days": run.horizon.days(),
        "source": run.source.as_str(),
        "model_version": run.model_version,
        "stale": now - run.issued_ms > FORECAST_STALE_MS,
    }))
}

fn time(ms: i64) -> Result<String, Error> {
    Ok(Timestamp::from_millisecond(ms)?.to_string())
}

/// Respons dengan ETag, atau 304 bila klien sudah punya isi yang sama.
fn cached(request: &HeaderMap, max_age: u32, body: &Value) -> Response {
    let body = body.to_string();
    let mut hasher = DefaultHasher::new();
    body.hash(&mut hasher);
    let etag = format!("W/\"{:016x}\"", hasher.finish());
    let headers = [
        (header::CACHE_CONTROL, format!("public, max-age={max_age}")),
        (header::ETAG, etag.clone()),
    ];
    let known = request
        .get(header::IF_NONE_MATCH)
        .and_then(|value| value.to_str().ok())
        .is_some_and(|value| value.split(',').any(|tag| tag.trim() == etag));
    if known {
        return (StatusCode::NOT_MODIFIED, headers).into_response();
    }
    let json = [(header::CONTENT_TYPE, "application/json")];
    (headers, json, body).into_response()
}
