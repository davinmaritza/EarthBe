"""Katalog gempa sebagai larik yang terurut waktu."""

import csv
import math
from collections.abc import Iterable
from dataclasses import dataclass
from datetime import datetime
from pathlib import Path
from typing import Self

import numpy as np

from earthbe_ml.grid import cell_containing


@dataclass(frozen=True)
class Events:
    time: np.ndarray  # detik sejak 1970, UTC
    row: np.ndarray
    col: np.ndarray
    magnitude: np.ndarray
    depth: np.ndarray  # km, NaN bila tidak diketahui

    @classmethod
    def from_rows(cls, rows: Iterable[tuple[float, float, float, float, float | None]]) -> Self:
        """Baris berisi (waktu, lintang, bujur, magnitudo, kedalaman). Di luar grid dibuang."""
        kept = []
        for time, lat, lon, magnitude, depth in rows:
            cell = cell_containing(lat, lon)
            if cell:
                kept.append((time, *cell, magnitude, math.nan if depth is None else depth))
        kept.sort(key=lambda row: row[0])
        table = np.array(kept, dtype=np.float64).reshape(-1, 5).T
        return cls(table[0], table[1].astype(int), table[2].astype(int), table[3], table[4])

    @classmethod
    def load(cls, path: Path) -> Self:
        with path.open(encoding="utf-8", newline="") as file:
            return cls.from_rows(
                (
                    datetime.fromisoformat(row["time"]).timestamp(),
                    float(row["lat"]),
                    float(row["lon"]),
                    float(row["magnitude"]),
                    float(row["depth_km"]) if row["depth_km"] else None,
                )
                for row in csv.DictReader(file)
            )

    def where(self, keep: np.ndarray | slice) -> Self:
        return type(self)(
            self.time[keep],
            self.row[keep],
            self.col[keep],
            self.magnitude[keep],
            self.depth[keep],
        )

    def between(self, start: float, end: float) -> Self:
        """Gempa dengan start <= waktu < end."""
        low, high = np.searchsorted(self.time, [start, end], side="left")
        return self.where(slice(low, high))
