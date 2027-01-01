"""Uji G-1 sampai G-6. Kasusnya dipakai bersama dengan backend/crates/core/tests/grid.rs."""

import json
import math
from pathlib import Path

import pytest

from earthbe_ml.grid import all_cells, cell_containing, neighbourhood, parse_cell_id

CASES = json.loads(
    (Path(__file__).parents[2] / "fixtures" / "grid_cases.json").read_text(encoding="utf-8")
)


@pytest.mark.parametrize("case", CASES["inside"])
def test_coordinates_map_to_expected_cell(case):
    assert str(cell_containing(case["lat"], case["lon"])) == case["id"]


@pytest.mark.parametrize("case", CASES["outside"])
def test_coordinates_outside_the_grid_are_rejected(case):
    assert cell_containing(case["lat"], case["lon"]) is None


def test_non_finite_coordinates_are_rejected():
    assert cell_containing(math.nan, 100.0) is None
    assert cell_containing(0.0, math.inf) is None


@pytest.mark.parametrize("case", CASES["neighbour_counts"])
def test_neighbourhood_includes_the_cell_and_stops_at_the_edge(case):
    cell = parse_cell_id(case["id"])
    near = set(neighbourhood(cell))
    assert len(near) == case["count"]
    assert cell in near


def test_every_cell_id_round_trips():
    cells = list(all_cells())
    assert len({str(c) for c in cells}) == 912
    assert all(parse_cell_id(str(c)) == c for c in cells)


@pytest.mark.parametrize("text", CASES["invalid_ids"])
def test_malformed_ids_are_rejected(text):
    with pytest.raises(ValueError, match="ID sel"):
        parse_cell_id(text)
