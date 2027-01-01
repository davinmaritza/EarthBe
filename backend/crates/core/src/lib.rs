//! Tipe dan aturan domain EarthBe, tanpa akses jaringan atau basis data.

pub mod event;
pub mod forecast;
pub mod grid;

/// Lama satu hari dalam milidetik.
pub const DAY_MS: i64 = 86_400_000;
