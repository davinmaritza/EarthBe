//! Uji A-1 sampai A-5, A-7, A-9 sampai A-11 lewat router tanpa jaringan.

#![allow(clippy::unwrap_used)]

use std::{collections::HashSet, net::SocketAddr, path::Path, sync::Arc};

use axum::{
    Router,
    body::Body,
    extract::ConnectInfo,
    http::{HeaderMap, Request, StatusCode, header},
};
use earthbe_api::{Settings, parse_forecast, router};
use earthbe_core::{event::Event, forecast::*, grid::Cell};
use earthbe_store::{IncomingEvent, Store};
use http_body_util::BodyExt;
use serde_json::{Value, json};
use tower::ServiceExt;

/// 2027-01-01T15:00:00Z
const ISSUED: i64 = 1_798_815_600_000;
const HOUR: i64 = 3_600_000;
const ORIGIN: &str = "http://localhost:5173";

fn run(horizon: Horizon, source: ForecastSource) -> ForecastRun {
    ForecastRun {
        issued_ms: ISSUED,
        horizon,
        source,
        model_version: "uji-1".into(),
        cells: Cell::all()
            .map(|cell| CellForecast {
                cell,
                probability: 0.004,
                baseline: 0.002,
            })
            .collect(),
    }
}

fn event(id: &str, age_hours: i64, magnitude: f64) -> IncomingEvent {
    IncomingEvent {
        event: Event {
            source: "usgs".into(),
            source_id: id.into(),
            time_ms: ISSUED - age_hours * HOUR,
            updated_ms: ISSUED,
            lat: -6.2,
            lon: 106.8,
            depth_km: Some(10.0),
            magnitude,
            mag_type: Some("mww".into()),
            place: "Jawa, Indonesia".into(),
            status: "reviewed".into(),
            deleted: false,
        },
        aliases: vec![],
    }
}

fn app_with(store: Store, now: i64, requests_per_minute: u32, trust_proxy: bool) -> Router {
    let settings = Settings {
        allowed_origin: ORIGIN.into(),
        trust_proxy,
        requests_per_minute,
        model_card: Some(json!({ "version": "uji-1" })),
    };
    router(store, Arc::new(move || now), settings).unwrap()
}

async fn empty() -> Store {
    Store::open(Path::new(":memory:")).await.unwrap()
}

async fn filled() -> Store {
    let store = empty().await;
    let runs = [
        run(Horizon::Week, ForecastSource::Model),
        run(Horizon::Month, ForecastSource::Climatology),
    ];
    store.save_runs(&runs).await.unwrap();
    let events = [
        event("baru", 1, 5.4),
        event("kecil", 2, 4.1),
        event("lama", 24 * 100, 4.6),
    ];
    store.save_events("usgs", &events, ISSUED).await.unwrap();
    store
}

async fn app(now: i64) -> Router {
    app_with(filled().await, now, 1000, false)
}

async fn send(
    app: &Router,
    path: &str,
    headers: &[(&str, &str)],
) -> (StatusCode, HeaderMap, Value) {
    let mut request = Request::get(format!("/api/v1{path}"));
    for (name, value) in headers {
        request = request.header(*name, *value);
    }
    let mut request = request.body(Body::empty()).unwrap();
    let peer: SocketAddr = "10.0.0.1:1234".parse().unwrap();
    request.extensions_mut().insert(ConnectInfo(peer));
    let response = app.clone().oneshot(request).await.unwrap();
    let (parts, body) = response.into_parts();
    let bytes = body.collect().await.unwrap().to_bytes();
    (
        parts.status,
        parts.headers,
        serde_json::from_slice(&bytes).unwrap_or(Value::Null),
    )
}

async fn assert_problem(app: &Router, path: &str, status: StatusCode) {
    let (actual, headers, body) = send(app, path, &[]).await;
    assert_eq!(actual, status, "{path}");
    assert_eq!(
        headers[header::CONTENT_TYPE],
        "application/problem+json",
        "{path}"
    );
    assert_eq!(body["status"], status.as_u16(), "{path}");
    assert!(body["detail"].is_string(), "{path}");
}

#[tokio::test]
async fn responses_are_compressed_only_when_asked() {
    let app = app(ISSUED).await;
    let path = "/forecast?horizon=7";
    let (status, headers, _) = send(&app, path, &[("accept-encoding", "gzip, br")]).await;
    assert_eq!(status, StatusCode::OK);
    assert_eq!(headers[header::CONTENT_ENCODING], "gzip");
    let vary: Vec<_> = headers.get_all(header::VARY).iter().collect();
    assert!(vary.iter().any(|v| *v == "accept-encoding"), "{vary:?}");

    let etag = headers[header::ETAG].to_str().unwrap();
    let again = [("accept-encoding", "gzip"), ("if-none-match", etag)];
    assert_eq!(send(&app, path, &again).await.0, StatusCode::NOT_MODIFIED);

    let (_, plain, body) = send(&app, path, &[]).await;
    assert!(!plain.contains_key(header::CONTENT_ENCODING));
    assert_eq!(body["cells"].as_array().unwrap().len(), 912);
}

#[tokio::test]
async fn a1_forecast_has_912_unique_cells_and_its_source() {
    let app = app(ISSUED).await;
    let (status, headers, body) = send(&app, "/forecast?horizon=7", &[]).await;
    assert_eq!(status, StatusCode::OK);
    assert_eq!(headers[header::CACHE_CONTROL], "public, max-age=300");
    let cells = body["cells"].as_array().unwrap();
    let ids: HashSet<&str> = cells.iter().map(|c| c["id"].as_str().unwrap()).collect();
    assert_eq!((cells.len(), ids.len()), (912, 912));
    assert_eq!(body["source"], "model");
    assert_eq!(body["issued_at"], "2027-01-01T15:00:00Z");
    assert_eq!(body["valid_until"], "2027-01-08T15:00:00Z");
    assert_eq!(body["min_magnitude"], 5.0);
    assert_eq!(
        cells[0],
        json!({
            "id": "r00c00", "lat": -11.5, "lon": 94.5, "probability": 0.004, "baseline": 0.002
        })
    );

    let (_, _, month) = send(&app, "/forecast?horizon=30", &[]).await;
    assert_eq!(month["source"], "climatology");
}

#[tokio::test]
async fn a2_a3_a4_bad_input_is_a_problem_response() {
    let app = app(ISSUED).await;
    for path in [
        "/forecast?horizon=14",
        "/forecast?horizon=x",
        "/forecast",
        "/events?limit=0",
        "/events?limit=501",
        "/events?limit=abc",
        "/events?min_mag=NaN",
        "/events?since=kemarin",
    ] {
        assert_problem(&app, path, StatusCode::BAD_REQUEST).await;
    }
    assert_problem(&app, "/forecast/cells/r99c99", StatusCode::NOT_FOUND).await;
    assert_problem(&app, "/tidak-ada", StatusCode::NOT_FOUND).await;
}

#[tokio::test]
async fn a5_empty_database_is_503_but_health_answers() {
    let app = app_with(empty().await, ISSUED, 1000, false);
    for path in ["/forecast?horizon=7", "/forecast/cells/r05c12", "/events"] {
        assert_problem(&app, path, StatusCode::SERVICE_UNAVAILABLE).await;
    }
    let (status, _, body) = send(&app, "/health", &[]).await;
    assert_eq!(status, StatusCode::OK);
    assert_eq!(body["forecast"]["issued_at"], Value::Null);
}

#[tokio::test]
async fn a7_run_older_than_three_hours_is_stale() {
    let fresh = send(&app(ISSUED + 3 * HOUR).await, "/forecast?horizon=7", &[])
        .await
        .2;
    let old = send(
        &app(ISSUED + 3 * HOUR + 1).await,
        "/forecast?horizon=7",
        &[],
    )
    .await
    .2;
    assert_eq!(
        (&fresh["stale"], &old["stale"]),
        (&json!(false), &json!(true))
    );
}

#[tokio::test]
async fn a9_matching_etag_returns_304_without_body() {
    let app = app(ISSUED).await;
    let (_, headers, _) = send(&app, "/forecast?horizon=7", &[]).await;
    let etag = headers[header::ETAG].to_str().unwrap();
    let (status, _, body) = send(&app, "/forecast?horizon=7", &[("if-none-match", etag)]).await;
    assert_eq!((status, body), (StatusCode::NOT_MODIFIED, Value::Null));
    let (status, _, _) = send(&app, "/forecast?horizon=30", &[("if-none-match", etag)]).await;
    assert_eq!(status, StatusCode::OK);
}

#[tokio::test]
async fn a10_only_the_site_origin_gets_cors_permission() {
    let app = app(ISSUED).await;
    let allowed = send(&app, "/health", &[("origin", ORIGIN)]).await.1;
    assert_eq!(allowed[header::ACCESS_CONTROL_ALLOW_ORIGIN], ORIGIN);
    let other = send(&app, "/health", &[("origin", "https://contoh.test")])
        .await
        .1;
    assert!(!other.contains_key(header::ACCESS_CONTROL_ALLOW_ORIGIN));
}

#[tokio::test]
async fn a11_too_many_requests_is_429_per_client() {
    let app = app_with(filled().await, ISSUED, 3, true);
    let from = |ip| [("x-forwarded-for", ip)];
    for _ in 0..3 {
        assert_eq!(
            send(&app, "/health", &from("1.1.1.1")).await.0,
            StatusCode::OK
        );
    }
    let (status, headers, _) = send(&app, "/health", &from("1.1.1.1")).await;
    assert_eq!(status, StatusCode::TOO_MANY_REQUESTS);
    assert!(headers.contains_key(header::RETRY_AFTER));
    assert_eq!(
        send(&app, "/health", &from("2.2.2.2")).await.0,
        StatusCode::OK
    );
}

#[tokio::test]
async fn forwarded_address_is_ignored_without_a_trusted_proxy() {
    let app = app_with(filled().await, ISSUED, 1, false);
    send(&app, "/health", &[("x-forwarded-for", "1.1.1.1")]).await;
    let (status, _, _) = send(&app, "/health", &[("x-forwarded-for", "2.2.2.2")]).await;
    assert_eq!(status, StatusCode::TOO_MANY_REQUESTS);
}

#[tokio::test]
async fn events_default_to_m45_and_report_staleness() {
    let app = app(ISSUED + HOUR).await;
    let (_, headers, body) = send(&app, "/events", &[]).await;
    assert_eq!(headers[header::CACHE_CONTROL], "public, max-age=30");
    assert_eq!(body["stale"], true);
    let events = body["events"].as_array().unwrap();
    assert_eq!(events.len(), 2);
    assert_eq!(
        events[0],
        json!({
            "id": "usgs:baru", "source": "usgs", "time": "2027-01-01T14:00:00Z",
            "lat": -6.2, "lon": 106.8, "depth_km": 10.0, "magnitude": 5.4,
            "place": "Jawa, Indonesia", "status": "reviewed"
        })
    );
    let recent = send(
        &app,
        "/events?since=2027-01-01T00:00:00Z&min_mag=4&limit=1",
        &[],
    )
    .await
    .2;
    assert_eq!(recent["events"].as_array().unwrap().len(), 1);
}

#[tokio::test]
async fn cell_detail_has_both_horizons_bounds_and_counts() {
    let (status, _, body) = send(&app(ISSUED).await, "/forecast/cells/r05c12", &[]).await;
    assert_eq!(status, StatusCode::OK);
    assert_eq!(
        body["bounds"],
        json!({ "south": -7.0, "north": -6.0, "west": 106.0, "east": 107.0 })
    );
    assert_eq!(body["m45_last_30_days"], 1);
    assert_eq!(body["m45_last_365_days"], 2);
    assert_eq!(body["forecasts"][0]["horizon_days"], 7);
    assert_eq!(body["forecasts"][1]["source"], "climatology");
}

#[tokio::test]
async fn model_card_is_served() {
    assert_eq!(
        send(&app(ISSUED).await, "/model", &[]).await.2["version"],
        "uji-1"
    );
}

#[test]
fn forecast_file_is_read_and_bad_cells_are_rejected() {
    let file = json!({
        "issued_at": "2027-01-01T15:00:00Z",
        "horizons": [{
            "horizon_days": 7, "source": "climatology", "model_version": "clim-0.1.0",
            "cells": [{ "id": "r00c00", "probability": 0.1, "baseline": 0.2 }]
        }]
    });
    let runs = parse_forecast(&file.to_string()).unwrap();
    assert_eq!(
        (runs[0].issued_ms, runs[0].horizon),
        (ISSUED, Horizon::Week)
    );
    assert_eq!(runs[0].cells[0].baseline, 0.2);
    assert!(parse_forecast(&file.to_string().replace("r00c00", "r99c99")).is_err());
    assert!(parse_forecast(&file.to_string().replace("climatology", "ramalan")).is_err());
}

#[test]
fn probabilities_are_read_exactly_as_written() {
    for i in 1..2000_u32 {
        let value = 1.0 / (f64::from(i) + 0.37);
        let text = format!(
            r#"{{"issued_at":"2027-01-01T15:00:00Z","horizons":[{{"horizon_days":7,
            "source":"model","model_version":"x",
            "cells":[{{"id":"r00c00","probability":{value},"baseline":{value}}}]}}]}}"#
        );
        let runs = parse_forecast(&text).unwrap();
        assert_eq!(runs[0].cells[0].probability, value);
    }
}
