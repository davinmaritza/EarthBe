"""Kalibrasi memperbaiki peluang yang terlalu tinggi dan bisa disimpan sebagai JSON."""

import json

import numpy as np
import pytest

from earthbe_ml.calibration import METHODS, calibrate, fit_calibration

RNG = np.random.default_rng(5)
TRUTH = RNG.uniform(0.001, 0.3, 40_000)
HAPPENED = RNG.random(40_000) < TRUTH
TOO_HIGH = np.sqrt(TRUTH)


@pytest.mark.parametrize("method", ["platt", "isotonic"])
def test_corrects_overconfident_probabilities(method):
    fixed = calibrate(TOO_HIGH, fit_calibration(method, TOO_HIGH, HAPPENED))
    assert fixed.sum() == pytest.approx(HAPPENED.sum(), rel=0.01)
    assert np.abs(fixed - TRUTH).mean() < 0.02


def test_none_keeps_probabilities():
    np.testing.assert_allclose(calibrate(TRUTH, fit_calibration("none", TRUTH, HAPPENED)), TRUTH)


@pytest.mark.parametrize("method", METHODS)
def test_result_survives_json_and_is_never_zero_or_one(method):
    fitted = json.loads(json.dumps(fit_calibration(method, TOO_HIGH, HAPPENED)))
    p = calibrate(np.array([0.0, 1e-9, 0.5, 1.0]), fitted)
    assert ((p > 0) & (p < 1)).all()
    assert (np.diff(p) >= 0).all()
