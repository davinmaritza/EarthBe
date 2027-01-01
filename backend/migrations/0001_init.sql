CREATE TABLE events (
  source      TEXT    NOT NULL CHECK (source IN ('usgs', 'bmkg')),
  source_id   TEXT    NOT NULL,
  time_ms     INTEGER NOT NULL,
  updated_ms  INTEGER NOT NULL,
  lat         REAL    NOT NULL CHECK (lat BETWEEN -90 AND 90),
  lon         REAL    NOT NULL CHECK (lon BETWEEN -180 AND 180),
  depth_km    REAL,
  magnitude   REAL    NOT NULL,
  mag_type    TEXT,
  place       TEXT    NOT NULL,
  status      TEXT    NOT NULL,
  deleted     INTEGER NOT NULL DEFAULT 0 CHECK (deleted IN (0, 1)),
  PRIMARY KEY (source, source_id)
) STRICT;
CREATE INDEX events_time ON events (time_ms DESC);

-- Satu baris per sumber data: kapan terakhir berhasil diambil.
CREATE TABLE fetches (
  source     TEXT    PRIMARY KEY,
  success_ms INTEGER NOT NULL
) STRICT;

-- Sumber ditentukan per rentang waktu, karena tiap model dinilai sendiri.
CREATE TABLE forecast_runs (
  id            INTEGER PRIMARY KEY,
  issued_ms     INTEGER NOT NULL,
  horizon_days  INTEGER NOT NULL CHECK (horizon_days IN (7, 30)),
  source        TEXT    NOT NULL CHECK (source IN ('model', 'climatology')),
  model_version TEXT    NOT NULL,
  UNIQUE (issued_ms, horizon_days)
) STRICT;

CREATE TABLE forecast_cells (
  run_id       INTEGER NOT NULL REFERENCES forecast_runs (id) ON DELETE CASCADE,
  cell_id      TEXT    NOT NULL,
  probability  REAL    NOT NULL CHECK (probability > 0 AND probability < 1),
  baseline     REAL    NOT NULL CHECK (baseline > 0 AND baseline < 1),
  PRIMARY KEY (run_id, cell_id)
) STRICT;
