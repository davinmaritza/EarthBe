"""Grid 1° x 1° untuk wilayah Indonesia. Batas bawah termasuk, batas atas tidak.

`backend/crates/core/src/grid.rs` memuat aturan yang sama dan diuji dengan
`fixtures/grid_cases.json` yang sama.
"""

import math
import re
from collections.abc import Iterator
from typing import NamedTuple

LAT_MIN, LON_MIN = -12, 94
ROWS, COLS = 19, 48
LAT_MAX, LON_MAX = LAT_MIN + ROWS, LON_MIN + COLS

_CELL_ID = re.compile(r"r([0-9]{2})c([0-9]{2})")


class Cell(NamedTuple):
    row: int
    col: int

    def __str__(self) -> str:
        return f"r{self.row:02d}c{self.col:02d}"


def cell_containing(lat: float, lon: float) -> Cell | None:
    """Sel yang memuat koordinat, atau None bila di luar grid."""
    if not (LAT_MIN <= lat < LAT_MAX and LON_MIN <= lon < LON_MAX):
        return None
    return Cell(math.floor(lat - LAT_MIN), math.floor(lon - LON_MIN))


def all_cells() -> Iterator[Cell]:
    """Semua 912 sel, berurutan per baris dari selatan."""
    return (Cell(row, col) for row in range(ROWS) for col in range(COLS))


def neighbourhood(cell: Cell) -> Iterator[Cell]:
    """Sel ini beserta tetangganya dalam kotak 3 x 3."""
    for row in range(max(cell.row - 1, 0), min(cell.row + 2, ROWS)):
        for col in range(max(cell.col - 1, 0), min(cell.col + 2, COLS)):
            yield Cell(row, col)


def parse_cell_id(text: str) -> Cell:
    match = _CELL_ID.fullmatch(text)
    if match:
        cell = Cell(int(match[1]), int(match[2]))
        if cell.row < ROWS and cell.col < COLS:
            return cell
    raise ValueError(f"ID sel harus berbentuk r00c00 sampai r18c47, bukan {text!r}")
