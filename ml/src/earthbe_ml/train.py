"""Melatih, menilai, dan mengekspor model peluang gempa.

Jalankan: uv run python -m earthbe_ml.train

Urutan kerjanya disengaja: semua pilihan dibuat dari data latih dan validasi.
Data uji dinilai satu kali setelah tidak ada lagi yang bisa diubah.
"""

import hashlib
import json
import time
from datetime import UTC, datetime
from pathlib import Path

import lightgbm as lgb
import numpy as np
import onnxruntime
from onnxmltools import convert_lightgbm
from onnxmltools.convert.common.data_types import FloatTensorType
from sklearn.metrics import average_precision_score, log_loss

from earthbe_ml.calibration import METHODS, calibrate, fit_calibration
from earthbe_ml.climatology import fit_scale, probability, rates
from earthbe_ml.evaluate import bootstrap_skill, brier_skill, passes_gate
from earthbe_ml.events import Events
from earthbe_ml.features import FEATURES, build_features, labels, split_times

ROOT = Path(__file__).parents[3]
CATALOG_END = datetime(2027, 1, 1, tzinfo=UTC)
HORIZONS = (7, 30)
SIGMAS = (0.3, 0.5, 0.75, 1.0, 1.5)
VERSION = "0.1.0"
GRID = [
    {"num_leaves": leaves, "min_child_samples": size}
    for leaves in (7, 15, 31)
    for size in (200, 1000)
]


def choose_sigma(events: Events, times: dict[str, np.ndarray]) -> float:
    """Lebar kernel dengan log loss validasi terkecil, dijumlahkan untuk dua rentang waktu."""
    train, validation = times["train"][::4], times["validation"]
    happened = {
        (name, h): np.stack([labels(events, t, h) for t in part]).ravel()
        for name, part in (("train", train), ("validation", validation))
        for h in HORIZONS
    }
    losses = {}
    for sigma in SIGMAS:
        known = np.stack([rates(events, t, sigma) for t in train]).ravel()
        unseen = np.stack([rates(events, t, sigma) for t in validation]).ravel()
        losses[sigma] = sum(
            log_loss(
                happened["validation", h],
                probability(unseen * fit_scale(known, happened["train", h], h), h),
            )
            for h in HORIZONS
        )
    print("log loss klimatologi per sigma:", {s: round(v, 5) for s, v in losses.items()})
    return min(losses, key=losses.get)


def fit_booster(x, y, x_val, y_val) -> tuple[lgb.Booster, dict]:
    best = None
    data = lgb.Dataset(x, y, feature_name=FEATURES, free_raw_data=False)
    for options in GRID:
        # min_child_samples memengaruhi penyaringan saat Dataset dibuat.
        params = {
            "objective": "binary",
            "learning_rate": 0.03,
            "feature_fraction": 0.8,
            "bagging_fraction": 0.8,
            "bagging_freq": 1,
            "feature_pre_filter": False,
            "num_threads": 4,
            "seed": 2027,
            "deterministic": True,
            "force_row_wise": True,
            "verbose": -1,
            **options,
        }
        booster = lgb.train(
            params,
            data,
            num_boost_round=800,
            valid_sets=[lgb.Dataset(x_val, y_val, reference=data)],
            callbacks=[lgb.early_stopping(50, verbose=False)],
        )
        loss = booster.best_score["valid_0"]["binary_logloss"]
        print(f"  {options} pohon={booster.best_iteration} log loss={loss:.5f}", flush=True)
        if best is None or loss < best[0]:
            best = (loss, booster, {**options, "trees": booster.best_iteration})
    return best[1], best[2]


def choose_calibration(raw: np.ndarray, happened: np.ndarray) -> dict:
    """Metode dipilih dengan belajar di paruh pertama validasi dan diuji di paruh kedua."""
    half = len(raw) // 2
    losses = {
        method: log_loss(
            happened[half:],
            calibrate(raw[half:], fit_calibration(method, raw[:half], happened[:half])),
        )
        for method in METHODS
    }
    print("  log loss kalibrasi:", {m: round(v, 5) for m, v in losses.items()})
    return fit_calibration(min(losses, key=losses.get), raw, happened)


def reliability(p: np.ndarray, happened: np.ndarray) -> list[dict]:
    edges = [0, 0.001, 0.005, 0.01, 0.02, 0.05, 0.1, 0.2, 0.4, 1]
    groups = np.digitize(p, edges[1:-1])
    return [
        {
            "from": edges[g],
            "to": edges[g + 1],
            "count": int((groups == g).sum()),
            "forecast": float(p[groups == g].mean()),
            "observed": float(happened[groups == g].mean()),
        }
        for g in np.unique(groups)
    ]


def score(p, baseline, poisson, happened, times) -> dict:
    """`baseline` adalah klimatologi terkalibrasi, pembanding yang lebih ketat dari Poisson."""
    stamps = [datetime.fromtimestamp(t, UTC) for t in times]
    quarters = np.repeat(
        [s.year * 4 + (s.month - 1) // 3 for s in stamps], happened.size // len(times)
    )
    years = np.repeat([s.year for s in stamps], happened.size // len(times))
    low, high = bootstrap_skill(p, baseline, happened, quarters)
    ratio = float(p.sum() / happened.sum())
    return {
        "brier_skill": brier_skill(p, baseline, happened),
        "brier_skill_95": [low, high],
        "brier_skill_vs_uncalibrated": brier_skill(p, poisson, happened),
        "log_loss": {"model": log_loss(happened, p), "climatology": log_loss(happened, baseline)},
        "pr_auc": {
            "model": average_precision_score(happened, p),
            "climatology": average_precision_score(happened, baseline),
        },
        "forecast_to_observed": ratio,
        "climatology_to_observed": float(baseline.sum() / happened.sum()),
        "positive_rate": float(happened.mean()),
        "per_year": {
            str(y): {
                "forecast": float(p[years == y].sum()),
                "observed": int(happened[years == y].sum()),
            }
            for y in np.unique(years)
        },
        "reliability": reliability(p, happened),
        "passes_gate": passes_gate(low, ratio),
    }


def export(booster: lgb.Booster, path: Path, sample: np.ndarray) -> str:
    """Menyimpan ONNX dan memastikan hasilnya sama dengan LightGBM."""
    model = convert_lightgbm(
        booster, initial_types=[("input", FloatTensorType([None, len(FEATURES)]))], zipmap=False
    )
    content = model.SerializeToString()
    session = onnxruntime.InferenceSession(content)
    ours = session.run(["probabilities"], {"input": sample})[0][:, 1]
    gap = float(np.abs(ours - booster.predict(sample)).max())
    if gap > 1e-5:
        raise RuntimeError(f"ONNX berbeda dari LightGBM sebesar {gap:.2e}")
    path.write_bytes(content)
    return hashlib.sha256(content).hexdigest()


def main() -> None:
    started = time.perf_counter()
    events = Events.load(ROOT / "data/catalog.csv")
    times = split_times(CATALOG_END)
    sigma = choose_sigma(events, times)
    print(f"sigma terpilih: {sigma}")

    x, y = {}, {}
    for name, part in times.items():
        x[name] = np.concatenate(
            [build_features(events, t, sigma).reshape(-1, len(FEATURES)) for t in part]
        )
        for h in HORIZONS:
            y[name, h] = np.concatenate([labels(events, t, h).ravel() for t in part])
        print(f"{name}: {len(part)} minggu, {len(x[name])} baris")

    out = ROOT / "models"
    out.mkdir(exist_ok=True)
    horizons = {}
    for h in HORIZONS:
        print(f"{h} hari", flush=True)
        booster, chosen = fit_booster(
            x["train"], y["train", h], x["validation"], y["validation", h]
        )
        calibration = choose_calibration(booster.predict(x["validation"]), y["validation", h])
        scale = fit_scale(x["train"][:, 0], y["train", h], h)

        p = calibrate(booster.predict(x["test"]), calibration)
        rate = x["test"][:, 0]
        result = score(
            p, probability(rate * scale, h), probability(rate, h), y["test", h], times["test"]
        )
        gain = booster.feature_importance("gain")
        file = f"forecast_{h}d.onnx"
        horizons[str(h)] = {
            "file": file,
            "sha256": export(booster, out / file, x["test"][::97]),
            "parameters": chosen,
            "calibration": calibration,
            "climatology_scale": scale,
            "importance": dict(zip(FEATURES, (gain / gain.sum()).round(4).tolist(), strict=True)),
            "test": result,
        }
        print(f"  skala klimatologi {scale:.3f}, kalibrasi {calibration['method']}")
        print(f"  {json.dumps({k: v for k, v in result.items() if k != 'reliability'})}")

    metadata = {
        "version": VERSION,
        "trained_at": datetime.now(UTC).isoformat(timespec="seconds"),
        "features": FEATURES,
        "sigma": sigma,
        "catalog": {
            "source": "USGS",
            "events": len(events.time),
            "m5_since_1976": int((events.magnitude >= 5).sum()),
            "end": CATALOG_END.isoformat(),
        },
        "split": {
            name: [datetime.fromtimestamp(t, UTC).date().isoformat() for t in (part[0], part[-1])]
            for name, part in times.items()
        },
        "horizons": horizons,
    }
    (out / "metadata.json").write_text(json.dumps(metadata, indent=2) + "\n", encoding="utf-8")
    print(f"selesai dalam {time.perf_counter() - started:.0f} detik")


if __name__ == "__main__":
    main()
