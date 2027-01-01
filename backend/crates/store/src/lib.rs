//! Penyimpanan gempa dan peluang di SQLite.

use std::{collections::HashSet, path::Path, time::Duration};

use earthbe_core::{
    event::Event,
    forecast::{CellForecast, ForecastRun, ForecastSource, Horizon},
    grid::Cell,
};
use sqlx::{
    Row, SqlitePool,
    sqlite::{SqliteConnectOptions, SqliteJournalMode, SqlitePoolOptions, SqliteRow},
};

pub type Error = Box<dyn std::error::Error + Send + Sync>;

#[derive(Clone)]
pub struct Store {
    pool: SqlitePool,
}

pub struct IncomingEvent {
    pub event: Event,
    /// ID lain yang dipakai USGS untuk gempa yang sama.
    pub aliases: Vec<String>,
}

impl Store {
    /// Membuka basis data dan menjalankan migrasi. `:memory:` membuat basis data sementara.
    pub async fn open(path: &Path) -> Result<Self, Error> {
        let in_memory = path == Path::new(":memory:");
        let options = if in_memory {
            SqliteConnectOptions::new().in_memory(true)
        } else {
            SqliteConnectOptions::new()
                .filename(path)
                .create_if_missing(true)
                .journal_mode(SqliteJournalMode::Wal)
        };
        let mut pool = SqlitePoolOptions::new().max_connections(5);
        if in_memory {
            // Basis data di memori hanya hidup selama koneksinya, jadi pakai satu saja.
            pool = pool
                .max_connections(1)
                .idle_timeout(None)
                .max_lifetime(None);
        }
        let pool = pool
            .connect_with(
                options
                    .foreign_keys(true)
                    .busy_timeout(Duration::from_secs(5)),
            )
            .await?;
        sqlx::migrate!("../../migrations").run(&pool).await?;
        Ok(Self { pool })
    }

    /// Menyimpan hasil satu pengambilan sebagai satu kesatuan.
    pub async fn save_events(
        &self,
        source: &str,
        incoming: &[IncomingEvent],
        fetched_ms: i64,
    ) -> Result<(), Error> {
        let mut tx = self.pool.begin().await?;
        for IncomingEvent { event: e, aliases } in incoming {
            sqlx::query(
                "INSERT INTO events (source, source_id, time_ms, updated_ms, lat, lon, depth_km,
                                     magnitude, mag_type, place, status, deleted)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                 ON CONFLICT (source, source_id) DO UPDATE SET
                   time_ms = excluded.time_ms, updated_ms = excluded.updated_ms,
                   lat = excluded.lat, lon = excluded.lon, depth_km = excluded.depth_km,
                   magnitude = excluded.magnitude, mag_type = excluded.mag_type,
                   place = excluded.place, status = excluded.status, deleted = excluded.deleted
                 WHERE excluded.updated_ms >= events.updated_ms",
            )
            .bind(source)
            .bind(&e.source_id)
            .bind(e.time_ms)
            .bind(e.updated_ms)
            .bind(e.lat)
            .bind(e.lon)
            .bind(e.depth_km)
            .bind(e.magnitude)
            .bind(&e.mag_type)
            .bind(&e.place)
            .bind(&e.status)
            .bind(e.deleted)
            .execute(&mut *tx)
            .await?;
            for alias in aliases.iter().filter(|alias| **alias != e.source_id) {
                sqlx::query(
                    "UPDATE events SET deleted = 1
                     WHERE source = ? AND source_id = ? AND updated_ms <= ?",
                )
                .bind(source)
                .bind(alias)
                .bind(e.updated_ms)
                .execute(&mut *tx)
                .await?;
            }
        }
        sqlx::query(
            "INSERT INTO fetches (source, success_ms) VALUES (?, ?)
             ON CONFLICT (source) DO UPDATE SET success_ms = excluded.success_ms",
        )
        .bind(source)
        .bind(fetched_ms)
        .execute(&mut *tx)
        .await?;
        tx.commit().await?;
        Ok(())
    }

    /// Waktu pengambilan terakhir yang berhasil.
    pub async fn last_fetch(&self, source: &str) -> Result<Option<i64>, Error> {
        Ok(
            sqlx::query_scalar("SELECT success_ms FROM fetches WHERE source = ?")
                .bind(source)
                .fetch_optional(&self.pool)
                .await?,
        )
    }

    /// Gempa terbaru lebih dulu. `since_ms` termasuk.
    pub async fn events(
        &self,
        since_ms: Option<i64>,
        min_magnitude: f64,
        limit: i64,
    ) -> Result<Vec<Event>, Error> {
        let rows = sqlx::query(
            "SELECT * FROM events
             WHERE deleted = 0 AND time_ms >= ? AND magnitude >= ?
             ORDER BY time_ms DESC, source_id LIMIT ?",
        )
        .bind(since_ms.unwrap_or(i64::MIN))
        .bind(min_magnitude)
        .bind(limit)
        .fetch_all(&self.pool)
        .await?;
        rows.iter().map(read_event).collect()
    }

    /// Jumlah gempa di satu sel sejak `since_ms`.
    pub async fn count_in_cell(
        &self,
        cell: Cell,
        min_magnitude: f64,
        since_ms: i64,
    ) -> Result<i64, Error> {
        Ok(sqlx::query_scalar(
            "SELECT count(*) FROM events
             WHERE deleted = 0 AND source = 'usgs' AND magnitude >= ? AND time_ms >= ?
               AND lat >= ? AND lat < ? AND lon >= ? AND lon < ?",
        )
        .bind(min_magnitude)
        .bind(since_ms)
        .bind(cell.south())
        .bind(cell.south() + 1.0)
        .bind(cell.west())
        .bind(cell.west() + 1.0)
        .fetch_one(&self.pool)
        .await?)
    }

    /// Menyimpan semua run atau tidak sama sekali. Setiap run harus memuat seluruh sel.
    pub async fn save_runs(&self, runs: &[ForecastRun]) -> Result<(), Error> {
        let mut tx = self.pool.begin().await?;
        for run in runs {
            let unique: HashSet<Cell> = run.cells.iter().map(|c| c.cell).collect();
            let expected = Cell::all().count();
            if unique.len() != expected || run.cells.len() != expected {
                return Err(format!("run memuat {} dari {expected} sel", unique.len()).into());
            }
            let id = sqlx::query(
                "INSERT INTO forecast_runs (issued_ms, horizon_days, source, model_version)
                 VALUES (?, ?, ?, ?)",
            )
            .bind(run.issued_ms)
            .bind(run.horizon.days())
            .bind(run.source.as_str())
            .bind(&run.model_version)
            .execute(&mut *tx)
            .await?
            .last_insert_rowid();
            for c in &run.cells {
                sqlx::query(
                    "INSERT INTO forecast_cells (run_id, cell_id, probability, baseline)
                     VALUES (?, ?, ?, ?)",
                )
                .bind(id)
                .bind(c.cell.to_string())
                .bind(c.probability)
                .bind(c.baseline)
                .execute(&mut *tx)
                .await?;
            }
        }
        tx.commit().await?;
        Ok(())
    }

    /// Run terbaru untuk satu rentang waktu, sel berurutan dari `r00c00`.
    pub async fn latest_run(&self, horizon: Horizon) -> Result<Option<ForecastRun>, Error> {
        let Some(run) = sqlx::query(
            "SELECT * FROM forecast_runs WHERE horizon_days = ? ORDER BY issued_ms DESC LIMIT 1",
        )
        .bind(horizon.days())
        .fetch_optional(&self.pool)
        .await?
        else {
            return Ok(None);
        };
        let cells = sqlx::query("SELECT * FROM forecast_cells WHERE run_id = ? ORDER BY cell_id")
            .bind(run.try_get::<i64, _>("id")?)
            .fetch_all(&self.pool)
            .await?
            .iter()
            .map(|row| {
                Ok(CellForecast {
                    cell: row.try_get::<&str, _>("cell_id")?.parse()?,
                    probability: row.try_get("probability")?,
                    baseline: row.try_get("baseline")?,
                })
            })
            .collect::<Result<_, Error>>()?;
        Ok(Some(ForecastRun {
            issued_ms: run.try_get("issued_ms")?,
            horizon,
            source: ForecastSource::parse(run.try_get("source")?).ok_or("sumber tidak dikenal")?,
            model_version: run.try_get("model_version")?,
            cells,
        }))
    }
}

fn read_event(row: &SqliteRow) -> Result<Event, Error> {
    Ok(Event {
        source: row.try_get("source")?,
        source_id: row.try_get("source_id")?,
        time_ms: row.try_get("time_ms")?,
        updated_ms: row.try_get("updated_ms")?,
        lat: row.try_get("lat")?,
        lon: row.try_get("lon")?,
        depth_km: row.try_get("depth_km")?,
        magnitude: row.try_get("magnitude")?,
        mag_type: row.try_get("mag_type")?,
        place: row.try_get("place")?,
        status: row.try_get("status")?,
        deleted: row.try_get("deleted")?,
    })
}
