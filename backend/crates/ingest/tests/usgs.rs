//! Uji I-1, I-2, I-3, I-6, dan I-10 dengan server USGS tiruan.

#![allow(clippy::unwrap_used)]

use std::{
    collections::HashMap,
    path::Path,
    sync::{Arc, Mutex},
};

use axum::{Router, extract::Query, http::StatusCode, routing::get};
use earthbe_ingest::{Usgs, parse};
use earthbe_store::Store;

const RESPONSE: &str = include_str!("../../../../fixtures/usgs/query.geojson");
/// 2027-01-01T15:50:38Z
const NOW: i64 = 1_798_818_638_000;

type Queries = Arc<Mutex<Vec<HashMap<String, String>>>>;

async fn server(status: StatusCode, body: &'static str) -> (Usgs, Queries) {
    let queries = Queries::default();
    let seen = queries.clone();
    let app = Router::new().route(
        "/",
        get(
            move |Query(query): Query<HashMap<String, String>>| async move {
                seen.lock().unwrap().push(query);
                (status, body)
            },
        ),
    );
    let listener = tokio::net::TcpListener::bind("127.0.0.1:0").await.unwrap();
    let url = format!("http://{}/", listener.local_addr().unwrap());
    tokio::spawn(async move { axum::serve(listener, app).await });
    (Usgs::new(&url).unwrap(), queries)
}

async fn store() -> Store {
    Store::open(Path::new(":memory:")).await.unwrap()
}

#[test]
fn i1_i2_event_has_utc_time_and_longitude_first() {
    let parsed = parse(RESPONSE).unwrap();
    assert_eq!(parsed.events.len(), 2);
    let event = &parsed.events[0].event;
    assert_eq!(event.source_id, "us7000u9kz");
    assert_eq!(event.time_ms, 1_798_717_024_620);
    assert_eq!((event.lat, event.lon), (-2.1748, 138.0829));
    assert_eq!(event.depth_km, Some(25.572));
    assert_eq!(event.magnitude, 5.1);
    assert_eq!(
        parsed.events[1].aliases,
        ["us7000u9hv", "usauto7000u9hv", "attqw10b"]
    );
}

#[test]
fn i3_event_without_magnitude_is_skipped_and_counted() {
    let parsed = parse(&RESPONSE.replace(r#""mag":5.1"#, r#""mag":null"#)).unwrap();
    assert_eq!(parsed.events.len(), 1);
    assert_eq!(parsed.skipped, 1);
}

#[test]
fn explosions_are_skipped() {
    let text = RESPONSE.replacen(r#""type":"earthquake""#, r#""type":"explosion""#, 1);
    assert_eq!(parse(&text).unwrap().events.len(), 1);
}

#[test]
fn i6_deleted_event_without_place_is_kept_as_deleted() {
    let text = RESPONSE
        .replacen(r#""status":"reviewed""#, r#""status":"deleted""#, 1)
        .replace(
            r#""place":"248 km ESE of Biak, Indonesia""#,
            r#""place":null"#,
        );
    let parsed = parse(&text).unwrap();
    assert_eq!(parsed.events.len(), 2);
    assert!(parsed.events[0].event.deleted);
}

#[tokio::test]
async fn first_sync_backfills_a_year_then_asks_only_for_changes() {
    let (usgs, queries) = server(StatusCode::OK, RESPONSE).await;
    let store = store().await;
    assert_eq!(usgs.sync(&store, NOW).await.unwrap(), 2);
    usgs.sync(&store, NOW + 60_000).await.unwrap();

    let queries = queries.lock().unwrap();
    assert!(!queries[0].contains_key("updatedafter"));
    assert_eq!(queries[0]["starttime"], "2025-12-31T15:50:38Z");
    assert_eq!(queries[1]["updatedafter"], "2027-01-01T15:40:38Z");
    assert_eq!(queries[1]["includedeleted"], "true");
}

#[tokio::test]
async fn i10_server_error_keeps_old_data() {
    let store = store().await;
    let (good, _) = server(StatusCode::OK, RESPONSE).await;
    good.sync(&store, NOW).await.unwrap();

    for (status, body) in [
        (StatusCode::INTERNAL_SERVER_ERROR, RESPONSE),
        (StatusCode::OK, "<html>pemeliharaan</html>"),
    ] {
        let (bad, _) = server(status, body).await;
        assert!(bad.sync(&store, NOW + 60_000).await.is_err());
    }
    assert_eq!(store.events(None, 0.0, 9).await.unwrap().len(), 2);
    assert_eq!(store.last_fetch("usgs").await.unwrap(), Some(NOW));
}
