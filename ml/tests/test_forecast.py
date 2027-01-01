"""Berkas peluang: sumber yang jujur, 912 sel, dan model yang diperiksa (M-7, M-8)."""

import hashlib
from datetime import UTC, datetime

import numpy as np
import pytest

from earthbe_ml.events import Events
from earthbe_ml.features import FEATURES
from earthbe_ml.forecast import build_forecast, check_model

NOW = datetime(2026, 6, 1, 3, 0, tzinfo=UTC)
CATALOG = Events.from_rows([(NOW.timestamp() - 86_400, -6.2, 106.8, 5.5, 10)])


def metadata(week_passes=True, month_passes=True):
    def horizon(passes):
        return {
            "calibration": {"method": "none"},
            "climatology_scale": 0.8,
            "test": {"passes_gate": passes},
        }

    return {
        "version": "0.1.0",
        "features": FEATURES,
        "sigma": 0.5,
        "horizons": {"7": horizon(week_passes), "30": horizon(month_passes)},
    }


def constant(week, month):
    return lambda horizon, x: np.full(len(x), {7: week, 30: month}[horizon])


def test_each_horizon_has_912_unique_cells():
    result = build_forecast(CATALOG, NOW, metadata(), constant(0.1, 0.2))
    assert result["issued_at"] == "2026-06-01T03:00:00Z"
    assert [h["horizon_days"] for h in result["horizons"]] == [7, 30]
    for horizon in result["horizons"]:
        assert len({c["id"] for c in horizon["cells"]}) == 912
        assert horizon["source"] == "model"


def test_model_that_failed_the_gate_is_replaced_by_climatology():
    week, month = build_forecast(CATALOG, NOW, metadata(week_passes=False), constant(0.1, 0.2))[
        "horizons"
    ]
    assert (week["source"], month["source"]) == ("climatology", "model")
    assert all(c["probability"] == c["baseline"] for c in week["cells"])
    assert week["model_version"] == "clim-0.1.0"


def test_month_is_raised_to_week():
    _, month = build_forecast(CATALOG, NOW, metadata(), constant(0.3, 0.2))["horizons"]
    assert {c["probability"] for c in month["cells"]} == {0.3}


def test_model_with_different_feature_order_is_rejected():
    wrong = {"features": FEATURES[::-1]}
    with pytest.raises(ValueError, match="fitur"):
        check_model(wrong, {}, b"")


def test_changed_model_file_is_rejected():
    content = b"model"
    entry = {"sha256": hashlib.sha256(content).hexdigest()}
    check_model({"features": FEATURES}, entry, content)
    with pytest.raises(ValueError, match="hash"):
        check_model({"features": FEATURES}, entry, b"rusak")
