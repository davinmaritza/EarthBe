"""Uji F-1 sampai F-7: fitur, label, dan pembagian waktu."""

import math
from datetime import UTC, datetime

import numpy as np
import pytest

from earthbe_ml.events import Events
from earthbe_ml.features import FEATURES, build_features, labels, split_times
from earthbe_ml.grid import parse_cell_id

DAY = 86_400.0
T = datetime(2010, 1, 1, tzinfo=UTC).timestamp()


def events(*rows):
    """Setiap baris: (hari relatif terhadap T, lintang, bujur, magnitudo, kedalaman)."""
    return Events.from_rows([(T + d * DAY, lat, lon, mag, dep) for d, lat, lon, mag, dep in rows])


def at(cell_id, name, catalog, t=T):
    cell = parse_cell_id(cell_id)
    return build_features(catalog, t, sigma=1.0)[cell.row, cell.col, FEATURES.index(name)]


def test_event_exactly_at_issue_time_is_not_a_feature():
    assert at("r05c12", "n45_cell_7", events((0, -6.2, 106.8, 6.0, 10))) == 0
    assert at("r05c12", "n45_cell_7", events((-0.001, -6.2, 106.8, 6.0, 10))) == 1


def test_counts_respect_window_and_neighbourhood():
    catalog = events(
        (-3, -6.2, 106.8, 4.5, 10), (-20, -6.2, 106.8, 5.0, 30), (-3, -6.2, 107.5, 4.4, 9)
    )
    assert at("r05c12", "n45_cell_7", catalog) == 1
    assert at("r05c12", "n45_cell_30", catalog) == 2
    assert at("r06c13", "n45_cell_30", catalog) == 0
    assert at("r06c13", "n45_near_30", catalog) == 2
    assert at("r05c14", "n45_near_30", catalog) == 0


def test_magnitude_depth_and_recency():
    catalog = events((-3, -6.2, 106.8, 4.5, 10), (-20, -6.2, 106.8, 6.1, 30))
    assert at("r05c12", "max_mag_near_30", catalog) == pytest.approx(6.1)
    assert at("r05c12", "mean_depth_near_365", catalog) == pytest.approx(20)
    assert at("r05c12", "days_since_m5_near", catalog) == pytest.approx(20)


def test_unknown_depth_is_left_out_of_the_mean():
    catalog = events((-3, -6.2, 106.8, 4.5, None), (-4, -6.2, 106.8, 4.5, 30))
    assert at("r05c12", "mean_depth_near_365", catalog) == pytest.approx(30)


@pytest.mark.parametrize(
    ("offset_seconds", "magnitude", "expected"),
    [(0, 5.0, True), (1, 5.0, False), (0, 4.9, False)],
)
def test_label_boundary(offset_seconds, magnitude, expected):
    catalog = events((7 + offset_seconds / DAY, -6.2, 106.8, magnitude, 10))
    cell = parse_cell_id("r05c12")
    assert bool(labels(catalog, T, 7)[cell.row, cell.col]) is expected


def test_event_at_issue_time_is_not_a_label():
    assert not labels(events((0, -6.2, 106.8, 6.0, 10)), T, 7).any()


def test_future_events_never_change_features():
    rng = np.random.default_rng(1)

    def rows(days):
        return [
            (d, rng.uniform(-12, 7), rng.uniform(94, 142), rng.uniform(4.5, 7), rng.uniform(5, 300))
            for d in days
        ]

    past = rows(-rng.uniform(0.01, 3000, 400))
    first = build_features(events(*past, *rows(rng.uniform(0, 60, 200))), T, sigma=1.0)
    second = build_features(events(*past, *rows(rng.uniform(0, 60, 200))), T, sigma=1.0)
    np.testing.assert_array_equal(first, second)


def test_split_labels_do_not_cross_boundaries():
    parts = split_times(datetime(2027, 1, 1, tzinfo=UTC))
    starts = {
        "validation": datetime(2015, 1, 1, tzinfo=UTC).timestamp(),
        "test": datetime(2019, 1, 1, tzinfo=UTC).timestamp(),
    }
    assert parts["train"].max() + 30 * DAY <= starts["validation"] <= parts["validation"].min()
    assert parts["validation"].max() + 30 * DAY <= starts["test"] <= parts["test"].min()
    assert parts["test"].max() + 30 * DAY <= datetime(2027, 1, 1, tzinfo=UTC).timestamp()
    assert (np.diff(parts["train"]) == 7 * DAY).all()


def test_cells_without_history_get_defaults():
    values = build_features(events((-9000, -6.2, 106.8, 5.0, 10)), T, sigma=0.5)
    quiet = dict(zip(FEATURES, values[18, 47], strict=True))
    assert np.isfinite(values).all()
    assert quiet.pop("clim_rate") > 0
    assert quiet.pop("days_since_m5_near") == 3650
    assert quiet.pop("mean_depth_near_365") == -1
    assert set(quiet.values()) == {0}


def test_energy_of_one_m45_event():
    catalog = events((-3, -6.2, 106.8, 4.5, 10))
    assert at("r05c12", "log_energy_near_30", catalog) == pytest.approx(math.log10(2))
