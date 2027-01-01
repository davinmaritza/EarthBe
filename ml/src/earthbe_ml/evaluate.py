"""Skor peluang dan syarat model boleh dipakai."""

import numpy as np


def brier_skill(p: np.ndarray, reference: np.ndarray, happened: np.ndarray) -> float:
    """1 sempurna, 0 sama dengan pembanding, negatif lebih buruk."""
    return float(1 - np.sum((p - happened) ** 2) / np.sum((reference - happened) ** 2))


def bootstrap_skill(
    p: np.ndarray,
    reference: np.ndarray,
    happened: np.ndarray,
    blocks: np.ndarray,
    samples: int = 4000,
    seed: int = 2027,
) -> tuple[float, float]:
    """Selang 95% Brier Skill Score. Blok waktu diacak utuh karena gempa saling berkaitan."""
    _, block = np.unique(blocks, return_inverse=True)
    ours = np.bincount(block, (p - happened) ** 2)
    theirs = np.bincount(block, (reference - happened) ** 2)
    picks = np.random.default_rng(seed).integers(0, len(ours), (samples, len(ours)))
    skill = 1 - ours[picks].sum(axis=1) / theirs[picks].sum(axis=1)
    low, high = np.quantile(skill, [0.025, 0.975])
    return float(low), float(high)


def passes_gate(skill_low: float, forecast_ratio: float) -> bool:
    """Syarat rilis di docs/TECH_SPEC.md bagian 5."""
    return bool(skill_low > 0 and 0.8 <= forecast_ratio <= 1.2)


def align_horizons(week: np.ndarray, month: np.ndarray) -> tuple[np.ndarray, np.ndarray, int]:
    """Peluang 30 hari tidak boleh di bawah 7 hari. Juga mengembalikan jumlah yang dinaikkan."""
    return week, np.maximum(week, month), int((week > month).sum())
