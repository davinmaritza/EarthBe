"""Menyesuaikan peluang model dengan frekuensi kejadian. Hasilnya bisa disimpan sebagai JSON."""

import numpy as np
from sklearn.isotonic import IsotonicRegression
from sklearn.linear_model import LogisticRegression

METHODS = ("none", "platt", "isotonic")
EPSILON = 1e-7


def _logit(p: np.ndarray) -> np.ndarray:
    p = np.clip(p, EPSILON, 1 - EPSILON)
    return np.log(p / (1 - p))


def fit_calibration(method: str, raw: np.ndarray, happened: np.ndarray) -> dict:
    if method == "platt":
        # alpha kecil: praktis tanpa regularisasi.
        fit = LogisticRegression(alpha=1e-6).fit(_logit(raw)[:, None], happened)
        return {
            "method": method,
            "slope": float(fit.coef_[0, 0]),
            "intercept": float(fit.intercept_[0]),
        }
    if method == "isotonic":
        fit = IsotonicRegression(out_of_bounds="clip").fit(raw, happened)
        return {"method": method, "x": fit.X_thresholds_.tolist(), "y": fit.y_thresholds_.tolist()}
    return {"method": "none"}


def calibrate(raw: np.ndarray, fitted: dict) -> np.ndarray:
    if fitted["method"] == "platt":
        raw = 1 / (1 + np.exp(-(fitted["slope"] * _logit(raw) + fitted["intercept"])))
    elif fitted["method"] == "isotonic":
        raw = np.interp(raw, fitted["x"], fitted["y"])
    return np.clip(raw, EPSILON, 1 - EPSILON)
