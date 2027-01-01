//! Grid 1° × 1° untuk wilayah Indonesia. Batas bawah termasuk, batas atas tidak.
//!
//! `ml/src/earthbe_ml/grid.py` memuat aturan yang sama dan diuji dengan
//! `fixtures/grid_cases.json` yang sama.

use std::{error::Error, fmt, str::FromStr};

const LAT_MIN: f64 = -12.0;
const LON_MIN: f64 = 94.0;
const ROWS: u8 = 19;
const COLS: u8 = 48;

/// Satu sel grid. Hanya bisa dibuat dengan posisi yang sah.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Hash)]
pub struct Cell {
    row: u8,
    col: u8,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct InvalidCellId;

impl fmt::Display for InvalidCellId {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.write_str("ID sel harus berbentuk r00c00 sampai r18c47")
    }
}

impl Error for InvalidCellId {}

impl Cell {
    fn new(row: u8, col: u8) -> Option<Self> {
        (row < ROWS && col < COLS).then_some(Self { row, col })
    }

    /// Sel yang memuat koordinat, atau `None` bila di luar grid.
    pub fn containing(lat: f64, lon: f64) -> Option<Self> {
        Self::new(index(lat - LAT_MIN, ROWS)?, index(lon - LON_MIN, COLS)?)
    }

    /// Lintang batas selatan.
    pub fn south(self) -> f64 {
        LAT_MIN + f64::from(self.row)
    }

    /// Bujur batas barat.
    pub fn west(self) -> f64 {
        LON_MIN + f64::from(self.col)
    }

    /// Semua 912 sel, berurutan per baris dari selatan.
    pub fn all() -> impl Iterator<Item = Self> {
        (0..ROWS).flat_map(|row| (0..COLS).map(move |col| Self { row, col }))
    }

    /// Sel ini beserta tetangganya dalam kotak 3 × 3.
    pub fn neighbourhood(self) -> impl Iterator<Item = Self> {
        let cols = self.col.saturating_sub(1)..=self.col + 1;
        (self.row.saturating_sub(1)..=self.row + 1)
            .flat_map(move |row| cols.clone().filter_map(move |col| Self::new(row, col)))
    }
}

fn index(offset: f64, len: u8) -> Option<u8> {
    // NaN gagal pada perbandingan ini, jadi ikut ditolak.
    (offset >= 0.0 && offset < f64::from(len)).then(|| offset.floor() as u8)
}

impl fmt::Display for Cell {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        write!(f, "r{:02}c{:02}", self.row, self.col)
    }
}

impl FromStr for Cell {
    type Err = InvalidCellId;

    fn from_str(text: &str) -> Result<Self, Self::Err> {
        let &[b'r', r1, r0, b'c', c1, c0] = text.as_bytes() else {
            return Err(InvalidCellId);
        };
        two_digits(r1, r0)
            .zip(two_digits(c1, c0))
            .and_then(|(row, col)| Self::new(row, col))
            .ok_or(InvalidCellId)
    }
}

fn two_digits(tens: u8, ones: u8) -> Option<u8> {
    (tens.is_ascii_digit() && ones.is_ascii_digit()).then(|| (tens - b'0') * 10 + (ones - b'0'))
}
