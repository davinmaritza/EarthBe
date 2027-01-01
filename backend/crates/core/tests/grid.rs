//! Uji G-1 sampai G-6. Kasusnya dipakai bersama dengan `ml/tests/test_grid.py`.

use std::collections::HashSet;

use earthbe_core::grid::Cell;
use serde::Deserialize;

#[derive(Deserialize)]
struct Cases {
    inside: Vec<Inside>,
    outside: Vec<Outside>,
    neighbour_counts: Vec<Neighbours>,
    invalid_ids: Vec<String>,
}

#[derive(Deserialize)]
struct Inside {
    test: String,
    lat: f64,
    lon: f64,
    id: String,
}

#[derive(Deserialize)]
struct Outside {
    lat: f64,
    lon: f64,
}

#[derive(Deserialize)]
struct Neighbours {
    id: String,
    count: usize,
}

fn cases() -> Cases {
    serde_json::from_str(include_str!("../../../../fixtures/grid_cases.json"))
        .expect("fixtures/grid_cases.json harus sah")
}

#[test]
fn g1_g2_g4_coordinates_map_to_expected_cell() {
    for case in cases().inside {
        let cell = Cell::containing(case.lat, case.lon).expect("di dalam grid");
        assert_eq!(cell.to_string(), case.id, "{}", case.test);
    }
}

#[test]
fn g3_coordinates_outside_the_grid_are_rejected() {
    for case in cases().outside {
        assert_eq!(
            Cell::containing(case.lat, case.lon),
            None,
            "{}, {}",
            case.lat,
            case.lon
        );
    }
}

#[test]
fn g3_non_finite_coordinates_are_rejected() {
    assert_eq!(Cell::containing(f64::NAN, 100.0), None);
    assert_eq!(Cell::containing(0.0, f64::INFINITY), None);
}

#[test]
fn g5_neighbourhood_includes_the_cell_and_stops_at_the_edge() {
    for case in cases().neighbour_counts {
        let cell: Cell = case.id.parse().unwrap();
        let near: HashSet<Cell> = cell.neighbourhood().collect();
        assert_eq!(near.len(), case.count, "{}", case.id);
        assert!(near.contains(&cell), "{}", case.id);
    }
}

#[test]
fn g6_every_cell_id_round_trips() {
    let ids: HashSet<String> = Cell::all().map(|cell| cell.to_string()).collect();
    assert_eq!(ids.len(), 912);
    for cell in Cell::all() {
        assert_eq!(cell.to_string().parse(), Ok(cell));
    }
}

#[test]
fn g6_malformed_ids_are_rejected() {
    for id in cases().invalid_ids {
        assert!(id.parse::<Cell>().is_err(), "{id:?}");
    }
}
