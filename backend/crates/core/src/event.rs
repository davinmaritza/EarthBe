/// Satu gempa dari katalog. Waktu dalam milidetik UTC.
#[derive(Clone, Debug, PartialEq)]
pub struct Event {
    pub source: String,
    pub source_id: String,
    pub time_ms: i64,
    pub updated_ms: i64,
    pub lat: f64,
    pub lon: f64,
    pub depth_km: Option<f64>,
    pub magnitude: f64,
    pub mag_type: Option<String>,
    pub place: String,
    pub status: String,
    pub deleted: bool,
}
