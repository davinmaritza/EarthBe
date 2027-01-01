"""Menghitung peluang dari gempa terbaru dan menulis `models/forecast.json`.

Jalankan: uv run python -m earthbe_ml.forecast
"""

import argparse
import hashlib
import json
import os
import time
from collections.abc import Callable
from datetime import UTC, datetime, timedelta
from pathlib import Path

import numpy as np
import onnxruntime

from earthbe_ml.calibration import calibrate
from earthbe_ml.catalog import collect_events, usgs_fetch
from earthbe_ml.climatology import DAY, probability
from earthbe_ml.evaluate import align_horizons
from earthbe_ml.events import Events
from earthbe_ml.features import FEATURES, build_features
from earthbe_ml.grid import all_cells

ROOT = Path(__file__).parents[3]
CLIMATOLOGY_VERSION = "clim-0.1.0"
HORIZONS = (7, 30)

type Predict = Callable[[int, np.ndarray], np.ndarray]


def check_model(metadata: dict, entry: dict, content: bytes) -> None:
    """Menolak model yang fiturnya berbeda dari kode atau berkasnya berubah."""
    if metadata["features"] != FEATURES:
        raise ValueError("urutan fitur di metadata berbeda dari kode")
    if hashlib.sha256(content).hexdigest() != entry["sha256"]:
        raise ValueError("hash berkas model tidak cocok dengan metadata")


def load_predictor(folder: Path, metadata: dict) -> Predict:
    sessions = {}
    for horizon in HORIZONS:
        entry = metadata["horizons"][str(horizon)]
        content = (folder / entry["file"]).read_bytes()
        check_model(metadata, entry, content)
        sessions[horizon] = onnxruntime.InferenceSession(content)
    return lambda horizon, x: sessions[horizon].run(["probabilities"], {"input": x})[0][:, 1]


def build_forecast(events: Events, now: datetime, metadata: dict, predict: Predict) -> dict:
    """Model dipakai hanya bila lolos syarat rilis. Bila tidak, peluangnya klimatologi."""
    x = build_features(events, now.timestamp(), metadata["sigma"]).reshape(-1, len(FEATURES))
    baselines, chosen, sources = {}, {}, {}
    for horizon in HORIZONS:
        entry = metadata["horizons"][str(horizon)]
        baselines[horizon] = probability(x[:, 0] * entry["climatology_scale"], horizon)
        passed = entry["test"]["passes_gate"]
        sources[horizon] = "model" if passed else "climatology"
        chosen[horizon] = (
            calibrate(predict(horizon, x), entry["calibration"]) if passed else baselines[horizon]
        )
    chosen[7], chosen[30], raised = align_horizons(chosen[7], chosen[30])
    if raised:
        print(f"{raised} sel: peluang 30 hari dinaikkan menjadi sama dengan 7 hari")

    versions = {"model": f"lgbm-{metadata['version']}", "climatology": CLIMATOLOGY_VERSION}
    return {
        "issued_at": now.astimezone(UTC).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "horizons": [
            {
                "horizon_days": horizon,
                "source": sources[horizon],
                "model_version": versions[sources[horizon]],
                "cells": [
                    {"id": str(cell), "probability": float(p), "baseline": float(b)}
                    for cell, p, b in zip(
                        all_cells(), chosen[horizon], baselines[horizon], strict=True
                    )
                ],
            }
            for horizon in HORIZONS
        ],
    }


def current_events(now: datetime) -> Events:
    """Katalog tersimpan ditambah unduhan baru untuk setahun terakhir."""
    stored = Events.load(ROOT / "data/catalog.csv")
    end_of_stored = datetime.fromtimestamp(stored.time[-1], UTC)
    start = min(now - timedelta(days=400), end_of_stored)
    recent = Events.from_rows(
        (e["time"].timestamp(), e["lat"], e["lon"], e["magnitude"], e["depth_km"])
        for e in collect_events(start, now, usgs_fetch(4.5))
    )
    old = stored.between(stored.time[0], start.timestamp())
    return Events(
        *(
            np.concatenate([getattr(old, name), getattr(recent, name)])
            for name in ("time", "row", "col", "magnitude", "depth")
        )
    )


def write_forecast(metadata: dict, predict: Predict, folder: Path) -> None:
    now = datetime.now(UTC).replace(microsecond=0)
    events = current_events(now)
    result = build_forecast(events, now, metadata, predict)
    temporary = folder / "forecast.json.tmp"
    temporary.write_text(json.dumps(result), encoding="utf-8")
    os.replace(temporary, folder / "forecast.json")
    newest = (now.timestamp() - events.time[-1]) / DAY
    sources = {h["horizon_days"]: h["source"] for h in result["horizons"]}
    print(
        f"{result['issued_at']} sumber {sources}, gempa terakhir {newest:.1f} hari lalu", flush=True
    )


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--every-hour", action="store_true", help="ulangi tiap jam")
    args = parser.parse_args()

    folder = ROOT / "models"
    metadata = json.loads((folder / "metadata.json").read_text(encoding="utf-8"))
    predict = load_predictor(folder, metadata)
    while True:
        try:
            write_forecast(metadata, predict, folder)
        except OSError as error:
            if not args.every_hour:
                raise
            print(f"gagal, peluang lama tetap dipakai: {error}", flush=True)
        if not args.every_hour:
            return
        time.sleep(3600)


if __name__ == "__main__":
    main()
