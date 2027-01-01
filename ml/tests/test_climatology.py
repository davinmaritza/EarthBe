"""Uji M-1 sampai M-4, M-6, dan M-8: klimatologi, skor, dan syarat rilis."""

import math

import numpy as np
import pytest

from earthbe_ml.climatology import fit_scale, probability, smooth
from earthbe_ml.evaluate import align_horizons, bootstrap_skill, brier_skill, passes_gate


def test_probability_follows_poisson():
    assert probability(0.01, 30) == pytest.approx(1 - math.exp(-0.3))


def test_probability_stays_strictly_between_zero_and_one():
    p = probability(np.array([0.0, 1e-9, 1.0, 1e6]), 30)
    assert (p > 0).all()
    assert (p < 1).all()


def test_longer_horizon_has_higher_probability():
    rate = np.array([1e-6, 1e-3, 0.1])
    assert (probability(rate, 30) > probability(rate, 7)).all()


def test_smoothing_keeps_the_total_and_spreads_to_neighbours():
    counts = np.zeros((19, 48))
    counts[0, 0] = 12
    smoothed = smooth(counts, sigma=1.0)
    assert smoothed.sum() == pytest.approx(12)
    assert smoothed[0, 0] > smoothed[0, 1] > smoothed[0, 2] > 0


def test_scale_corrects_clustering():
    """Bila kejadian nyata separuh perkiraan, skala turun sampai totalnya sama."""
    rate = np.full(20_000, 0.01)
    happened = np.zeros(20_000)
    happened[: int(20_000 * probability(0.01, 30) / 2)] = 1
    scale = fit_scale(rate, happened, 30)
    assert probability(rate * scale, 30).sum() == pytest.approx(happened.sum(), rel=1e-3)


def test_climatology_has_no_skill_against_itself():
    p = np.array([0.1, 0.2, 0.05])
    assert brier_skill(p, p, np.array([0, 1, 0])) == 0


def test_bootstrap_interval_contains_the_estimate():
    rng = np.random.default_rng(3)
    truth = rng.uniform(0, 0.3, 5000)
    happened = rng.random(5000) < truth
    blocks = np.repeat(np.arange(20), 250)
    low, high = bootstrap_skill(truth, np.full(5000, 0.15), happened, blocks)
    assert low < brier_skill(truth, np.full(5000, 0.15), happened) < high
    assert low > 0


@pytest.mark.parametrize(
    ("low", "ratio", "expected"),
    [
        (0.01, 1.0, True),
        (0.0, 1.0, False),
        (-0.02, 1.0, False),
        (0.05, 1.21, False),
        (0.05, 0.79, False),
    ],
)
def test_release_gate(low, ratio, expected):
    assert passes_gate(low, ratio) is expected


def test_thirty_day_probability_is_never_below_seven_day():
    week, month, raised = align_horizons(np.array([0.1, 0.3]), np.array([0.2, 0.25]))
    assert month.tolist() == [0.2, 0.3]
    assert week.tolist() == [0.1, 0.3]
    assert raised == 1
