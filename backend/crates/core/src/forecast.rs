use crate::{DAY_MS, grid::Cell};

/// Rentang waktu yang dilayani.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Horizon {
    Week,
    Month,
}

impl Horizon {
    pub const ALL: [Self; 2] = [Self::Week, Self::Month];

    pub fn from_days(days: i64) -> Option<Self> {
        Self::ALL.into_iter().find(|horizon| horizon.days() == days)
    }

    pub fn days(self) -> i64 {
        match self {
            Self::Week => 7,
            Self::Month => 30,
        }
    }

    pub fn millis(self) -> i64 {
        self.days() * DAY_MS
    }
}

/// Dari mana peluang berasal. Klimatologi tidak boleh disajikan sebagai AI.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum ForecastSource {
    Model,
    Climatology,
}

impl ForecastSource {
    pub fn parse(text: &str) -> Option<Self> {
        match text {
            "model" => Some(Self::Model),
            "climatology" => Some(Self::Climatology),
            _ => None,
        }
    }

    pub fn as_str(self) -> &'static str {
        match self {
            Self::Model => "model",
            Self::Climatology => "climatology",
        }
    }
}

#[derive(Clone, Copy, Debug, PartialEq)]
pub struct CellForecast {
    pub cell: Cell,
    pub probability: f64,
    pub baseline: f64,
}

/// Peluang semua sel untuk satu rentang waktu.
#[derive(Clone, Debug, PartialEq)]
pub struct ForecastRun {
    pub issued_ms: i64,
    pub horizon: Horizon,
    pub source: ForecastSource,
    pub model_version: String,
    pub cells: Vec<CellForecast>,
}
