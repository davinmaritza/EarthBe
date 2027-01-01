"""Membuat model kecil dari data acak untuk membuktikan jalur LightGBM -> ONNX -> Rust.

Ini bukan model gempa. Hasilnya dipakai backend/crates/forecast/tests/onnx.rs.
Jalankan: uv run python scripts/make_onnx_smoke.py
"""

import json
from pathlib import Path

import lightgbm as lgb
import numpy as np
import onnxruntime as ort
from onnxmltools import convert_lightgbm
from onnxmltools.convert.common.data_types import FloatTensorType

OUT = Path(__file__).parents[2] / "fixtures" / "onnx_smoke"
FEATURES = 15  # jumlah fitur di docs/TECH_SPEC.md bagian 5

rng = np.random.default_rng(20270101)
x = rng.gamma(1.0, 2.0, size=(40_000, FEATURES)).astype(np.float32)
# Kejadian jarang, mendekati ketimpangan data gempa.
p = 1 / (1 + np.exp(6.5 - 0.35 * x[:, 0] - 0.25 * x[:, 1]))
y = (rng.random(len(x)) < p).astype(int)

model = lgb.LGBMClassifier(n_estimators=120, num_leaves=15, random_state=1, n_jobs=2, verbose=-1)
model.fit(x, y)

onnx = convert_lightgbm(
    model, initial_types=[("input", FloatTensorType([None, FEATURES]))], zipmap=False
)
OUT.mkdir(parents=True, exist_ok=True)
(OUT / "model.onnx").write_bytes(onnx.SerializeToString())

sample = np.vstack([x[:60], np.zeros((1, FEATURES)), np.full((1, FEATURES), 3650.0)])
sample = sample.astype(np.float32)
expected = model.predict_proba(sample)[:, 1]
runtime = ort.InferenceSession(OUT / "model.onnx").run(None, {"input": sample})[1][:, 1]

(OUT / "cases.json").write_text(
    json.dumps({"features": sample.tolist(), "expected": expected.tolist()}), encoding="utf-8"
)
print(f"kejadian positif: {y.mean():.3%}")
print(f"selisih terbesar LightGBM dan ONNX Runtime: {np.abs(expected - runtime).max():.2e}")
print(f"operator: {sorted({node.op_type for node in onnx.graph.node})}")
print(f"ukuran model: {(OUT / 'model.onnx').stat().st_size / 1024:.0f} KB")
