//! Uji I-4, I-5, I-6, dan A-6 pada SQLite sementara di memori.

#![allow(clippy::unwrap_used)]

use std::path::Path;

use earthbe_core::{event::Event, forecast::*, grid::Cell};
use earthbe_store::{IncomingEvent, Store};

async fn store() -> Store {
    Store::open(Path::new(":memory:")).await.unwrap()
}

fn event(id: &str, time_ms: i64, updated_ms: i64, magnitude: f64) -> IncomingEvent {
    IncomingEvent {
        event: Event {
            source: "usgs".into(),
            source_id: id.into(),
            time_ms,
            updated_ms,
            lat: -6.2,
            lon: 106.8,
            depth_km: None,
            magnitude,
            mag_type: None,
            place: "Jawa".into(),
            status: "reviewed".into(),
            deleted: false,
        },
        aliases: vec![id.into()],
    }
}

async fn all(store: &Store) -> Vec<Event> {
    store.events(None, 0.0, 500).await.unwrap()
}

fn run(issued_ms: i64, probability: f64) -> ForecastRun {
    ForecastRun {
        issued_ms,
        horizon: Horizon::Week,
        source: ForecastSource::Climatology,
        model_version: "uji".into(),
        cells: Cell::all()
            .map(|cell| CellForecast {
                cell,
                probability,
                baseline: 0.1,
            })
            .collect(),
    }
}

#[tokio::test]
async fn i4_same_event_twice_is_stored_once() {
    let store = store().await;
    store
        .save_events("usgs", &[event("a", 1, 1, 5.0)], 10)
        .await
        .unwrap();
    store
        .save_events("usgs", &[event("a", 1, 1, 5.0)], 20)
        .await
        .unwrap();
    assert_eq!(all(&store).await.len(), 1);
    assert_eq!(store.last_fetch("usgs").await.unwrap(), Some(20));
}

#[tokio::test]
async fn i5_newer_revision_wins_and_older_is_ignored() {
    let store = store().await;
    store
        .save_events("usgs", &[event("a", 1, 5, 5.0)], 10)
        .await
        .unwrap();
    store
        .save_events("usgs", &[event("a", 1, 9, 5.4)], 20)
        .await
        .unwrap();
    store
        .save_events("usgs", &[event("a", 1, 7, 4.9)], 30)
        .await
        .unwrap();
    assert_eq!(all(&store).await[0].magnitude, 5.4);
}

#[tokio::test]
async fn i6_deleted_event_disappears() {
    let store = store().await;
    store
        .save_events("usgs", &[event("a", 1, 5, 5.0)], 10)
        .await
        .unwrap();
    let mut gone = event("a", 1, 9, 5.0);
    gone.event.deleted = true;
    store.save_events("usgs", &[gone], 20).await.unwrap();
    assert!(all(&store).await.is_empty());
}

#[tokio::test]
async fn event_that_changes_id_is_not_listed_twice() {
    let store = store().await;
    store
        .save_events("usgs", &[event("lama", 1, 5, 5.0)], 10)
        .await
        .unwrap();
    let mut renamed = event("baru", 1, 9, 5.1);
    renamed.aliases = vec!["lama".into(), "baru".into()];
    store.save_events("usgs", &[renamed], 20).await.unwrap();
    let events = all(&store).await;
    assert_eq!(events.len(), 1);
    assert_eq!(events[0].source_id, "baru");
}

#[tokio::test]
async fn events_are_filtered_and_newest_first() {
    let store = store().await;
    let batch = [
        event("a", 1, 1, 5.0),
        event("b", 3, 1, 4.4),
        event("c", 2, 1, 6.0),
    ];
    store.save_events("usgs", &batch, 10).await.unwrap();
    let ids = |events: Vec<Event>| events.into_iter().map(|e| e.source_id).collect::<Vec<_>>();
    assert_eq!(ids(store.events(None, 0.0, 2).await.unwrap()), ["b", "c"]);
    assert_eq!(ids(store.events(None, 4.5, 9).await.unwrap()), ["c", "a"]);
    assert_eq!(
        ids(store.events(Some(2), 0.0, 9).await.unwrap()),
        ["b", "c"]
    );
}

#[tokio::test]
async fn cell_count_uses_grid_bounds() {
    let store = store().await;
    let mut edge = event("tepi", 5, 1, 5.0);
    edge.event.lat = -6.0;
    store
        .save_events("usgs", &[event("a", 5, 1, 4.5), edge], 10)
        .await
        .unwrap();
    let count = async |id: &str, since| {
        store
            .count_in_cell(id.parse().unwrap(), 4.5, since)
            .await
            .unwrap()
    };
    assert_eq!(count("r05c12", 0).await, 1);
    assert_eq!(count("r06c12", 0).await, 1);
    assert_eq!(count("r05c12", 6).await, 0);
}

#[tokio::test]
async fn latest_run_is_returned_whole() {
    let store = store().await;
    store.save_runs(&[run(1, 0.2), run(2, 0.3)]).await.unwrap();
    assert_eq!(
        store.latest_run(Horizon::Week).await.unwrap(),
        Some(run(2, 0.3))
    );
    assert_eq!(store.latest_run(Horizon::Month).await.unwrap(), None);
}

#[tokio::test]
async fn a6_failed_run_is_never_visible() {
    let store = store().await;
    store.save_runs(&[run(1, 0.2)]).await.unwrap();

    let mut incomplete = run(2, 0.3);
    incomplete.cells.pop();
    assert!(store.save_runs(&[incomplete]).await.is_err());

    let mut broken = run(3, 0.3);
    broken.cells[500].probability = 1.5;
    assert!(store.save_runs(&[run(4, 0.3), broken]).await.is_err());

    let mut repeated = run(5, 0.3);
    repeated.cells[1] = repeated.cells[0];
    assert!(store.save_runs(&[repeated]).await.is_err());

    assert_eq!(
        store.latest_run(Horizon::Week).await.unwrap(),
        Some(run(1, 0.2))
    );
}
