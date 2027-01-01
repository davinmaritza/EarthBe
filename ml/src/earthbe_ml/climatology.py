"""Peluang dari laju gempa jangka panjang, pembanding untuk model AI."""

from datetime import UTC, datetime

import numpy as np

from earthbe_ml.events import Events
from earthbe_ml.grid import COLS, ROWS

START = datetime(1976, 1, 1, tzinfo=UTC).timestamp()
DAY = 86_400.0
MIN_RATE = 1e-7  # gempa per hari per sel, supaya peluang tidak pernah nol
EPSILON = 1e-7


def _kernel(size: int, sigma: float) -> np.ndarray:
    offsets = np.arange(size)
    weights = np.exp(-((offsets[:, None] - offsets[None, :]) ** 2) / (2 * sigma**2))
    # Dinormalkan per sumber supaya gempa di tepi grid tidak hilang sebagian.
    return weights / weights.sum(axis=0)


def smooth(counts: np.ndarray, sigma: float) -> np.ndarray:
    """Menghaluskan dengan kernel Gauss tanpa mengubah jumlah total."""
    return _kernel(ROWS, sigma) @ counts @ _kernel(COLS, sigma).T


def rates(events: Events, t: float, sigma: float) -> np.ndarray:
    """Laju M5+ harian per sel dari gempa sejak 1976 sampai sebelum `t`."""
    past = events.between(START, t)
    past = past.where(past.magnitude >= 5.0)
    counts = np.zeros((ROWS, COLS))
    np.add.at(counts, (past.row, past.col), 1)
    return np.maximum(smooth(counts, sigma) / ((t - START) / DAY), MIN_RATE)


def probability(rate, horizon_days: int):
    """Peluang minimal satu gempa dalam `horizon_days` hari menurut proses Poisson."""
    return np.clip(-np.expm1(-np.asarray(rate) * horizon_days), EPSILON, 1 - EPSILON)


def fit_scale(rate: np.ndarray, happened: np.ndarray, horizon_days: int) -> float:
    """Pengali laju supaya jumlah perkiraan sama dengan jumlah kejadian.

    Gempa sering beruntun, sehingga rumus Poisson tanpa koreksi melebihkan peluang.
    """
    low, high = 0.01, 10.0
    for _ in range(60):
        middle = (low + high) / 2
        if probability(rate * middle, horizon_days).sum() > happened.sum():
            high = middle
        else:
            low = middle
    return (low + high) / 2
