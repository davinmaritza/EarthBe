"""Fitur dan label per sel. Fitur hanya memakai gempa sebelum waktu terbit."""

from datetime import UTC, datetime

import numpy as np

from earthbe_ml.climatology import DAY, rates
from earthbe_ml.events import Events
from earthbe_ml.grid import COLS, ROWS

WINDOWS = (7, 30, 90, 365)
MAX_DAYS_SINCE = 3650
GAP_DAYS = 30

FEATURES = [
    "clim_rate",
    *(f"n45_cell_{w}" for w in WINDOWS),
    *(f"n45_near_{w}" for w in WINDOWS),
    "max_mag_near_30",
    "max_mag_near_365",
    "log_energy_near_30",
    "log_energy_near_365",
    "days_since_m5_near",
    "mean_depth_near_365",
]

TRAIN_START = datetime(1991, 1, 1, tzinfo=UTC)
VALIDATION_START = datetime(2015, 1, 1, tzinfo=UTC)
TEST_START = datetime(2019, 1, 1, tzinfo=UTC)


def _near(grid: np.ndarray, combine: np.ufunc, outside: float) -> np.ndarray:
    """Menggabungkan tiap sel dengan tetangganya dalam kotak 3 x 3."""
    padded = np.pad(grid, 1, constant_values=outside)
    shifted = [padded[r : r + ROWS, c : c + COLS] for r in range(3) for c in range(3)]
    return combine.reduce(shifted)


def _sum(events: Events, values) -> np.ndarray:
    grid = np.zeros((ROWS, COLS))
    np.add.at(grid, (events.row, events.col), values)
    return grid


def _max(events: Events, values: np.ndarray, empty: float) -> np.ndarray:
    grid = np.full((ROWS, COLS), empty, dtype=np.float64)
    np.maximum.at(grid, (events.row, events.col), values)
    return grid


def build_features(events: Events, t: float, sigma: float) -> np.ndarray:
    """Larik (baris, kolom, fitur) untuk waktu terbit `t`, urutannya sesuai FEATURES."""
    past = {}
    for window in WINDOWS:
        recent = events.between(t - window * DAY, t)
        past[window] = recent.where(recent.magnitude >= 4.5)

    cell = [_sum(past[w], 1) for w in WINDOWS]
    near = [_near(counts, np.add, 0) for counts in cell]
    largest = [_near(_max(past[w], past[w].magnitude, 0), np.maximum, 0) for w in (30, 365)]
    energy = [
        np.log10(1 + _near(_sum(past[w], 10 ** (1.5 * (past[w].magnitude - 4.5))), np.add, 0))
        for w in (30, 365)
    ]

    older = events.between(t - MAX_DAYS_SINCE * DAY, t)
    older = older.where(older.magnitude >= 5.0)
    last = _near(_max(older, older.time, -np.inf), np.maximum, -np.inf)
    days_since = np.minimum((t - last) / DAY, MAX_DAYS_SINCE)

    known = past[365].where(~np.isnan(past[365].depth))
    total = _near(_sum(known, known.depth), np.add, 0)
    number = _near(_sum(known, 1), np.add, 0)
    depth = np.divide(total, number, out=np.full_like(total, -1.0), where=number > 0)

    columns = [rates(events, t, sigma), *cell, *near, *largest, *energy, days_since, depth]
    return np.stack(columns, axis=-1).astype(np.float32)


def labels(events: Events, t: float, horizon_days: int) -> np.ndarray:
    """Benar bila sel mengalami minimal satu M5+ dalam (t, t + horizon]."""
    low, high = np.searchsorted(events.time, [t, t + horizon_days * DAY], side="right")
    future = events.where(slice(low, high))
    return _sum(future.where(future.magnitude >= 5.0), 1) > 0


def split_times(catalog_end: datetime) -> dict[str, np.ndarray]:
    """Waktu terbit mingguan tiap bagian. Label terpanjang tidak menyeberang batas."""
    bounds = {
        "train": (TRAIN_START, VALIDATION_START),
        "validation": (VALIDATION_START, TEST_START),
        "test": (TEST_START, catalog_end),
    }
    return {
        name: np.arange(start.timestamp(), end.timestamp() - GAP_DAYS * DAY + 1, 7 * DAY)
        for name, (start, end) in bounds.items()
    }
