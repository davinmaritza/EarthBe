# Spesifikasi Teknis: EarthBe

Status: versi ringkas (Hari 1 sampai 4) sudah dibuat dan belum dirilis. Struktur komponen ada di [ARCHITECTURE.md](ARCHITECTURE.md).

## 1. Teknologi

| Bagian | Pilihan |
|---|---|
| Backend | Rust, Tokio, Axum, reqwest, sqlx, serde, tracing |
| Basis data | SQLite mode WAL |
| Inferensi | ONNX lewat crate `tract-onnx`, murni Rust |
| Latih model | Python, pandas, scikit-learn, LightGBM, onnxmltools |
| Web | SvelteKit, TypeScript, adapter statis, Three.js |
| Uji | `cargo test`, pytest, Vitest, Playwright |

Versi dikunci lewat `Cargo.lock`, lockfile Python, dan lockfile web saat proyek dibuat. Mesin pengembang saat ini memakai Rust 1.100.1, Node 26.13.1, dan Python 3.13. Docker tidak terpasang.

Jalur LightGBM ke ONNX ke Rust sudah dibuktikan di Windows pada 1 Januari 2027 dengan model kecil dari data acak (`backend/crates/forecast/tests/onnx.rs`). `tract` dipilih, bukan `ort`, karena tidak membutuhkan pustaka ONNX Runtime di luar program. Konsekuensinya, kompilasi pertama lama.

## 2. Sumber data

### USGS, sumber utama

- Katalog: `https://earthquake.usgs.gov/fdsnws/event/1/query`
- Wilayah: lintang -12 sampai 7, bujur 94 sampai 142
- Satu permintaan dibatasi 20.000 gempa. Unduhan M4+ harus dipecah per rentang waktu.
- Perubahan diambil dengan `updatedafter` dan tumpang tindih 10 menit.

Hasil pemeriksaan katalog pada 1 Januari 2027, rata-rata gempa per tahun di wilayah ini:

| Periode | M4+ | M4,5+ | M5+ |
|---|---|---|---|
| 1976–1989 | 659 | 539 | 267 |
| 1990–1999 | 1.095 | 711 | 251 |
| 2000–2009 | 2.063 | 1.196 | 313 |
| 2010–2019 | 1.966 | 928 | 226 |
| 2020–2026 | 2.277 | 1.015 | 226 |

Jumlah M4+ naik lebih dari tiga kali lipat sementara M5+ relatif stabil. Penjelasan yang paling mungkin adalah deteksi yang membaik, bukan bumi yang makin aktif. Model yang memakai M4+ mentah akan belajar dari perubahan sensor. Karena itu target memakai M5+, fitur memakai M4,5+, dan kelengkapan katalog diperiksa per periode sebelum pelatihan.

### BMKG, opsional

- `https://data.bmkg.go.id/DataMKG/TEWS/autogempa.json`
- `https://data.bmkg.go.id/DataMKG/TEWS/gempaterkini.json`
- `https://data.bmkg.go.id/DataMKG/TEWS/gempadirasakan.json`

Ketiganya menjawab 200 saat diperiksa. Catatan untuk pembaca data:

- `Magnitude` berupa teks dan `Kedalaman` berisi satuan, misalnya `"10 km"`.
- `Coordinates` berurutan lintang lalu bujur.
- Tidak ada ID. Kunci dibuat dari `DateTime` dan `Coordinates`.
- `autogempa` berisi satu objek, dua lainnya berisi larik.
- Teks `Potensi` ditampilkan apa adanya tanpa tafsiran.
- Ambil paling sering sekali per menit. Batas resminya 60 permintaan per menit per IP.
- `BMKG_ENABLED` bernilai `false` sebagai bawaan. Lihat bagian izin di [PROJECT-DESIGN.md](PROJECT-DESIGN.md#7-izin-dan-atribusi).

Bila BMKG aktif, gempa dari dua sumber dianggap sama jika selisihnya ≤ 60 detik dan ≤ 100 km. Tampilan memilih BMKG dan tetap menyimpan keduanya. Ambang ini titik awal yang perlu diuji dengan data nyata.

## 3. Grid

- Ukuran sel 1° × 1°, 19 baris × 48 kolom, total 912 sel.
- `row = floor(lat + 12)` dan `col = floor(lon - 94)`.
- Batas bawah termasuk, batas atas tidak. Gempa di lintang 7 atau bujur 142 berada di luar grid.
- ID sel: `r05c13`, selalu dua digit.

## 4. Skema basis data

```sql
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
```

Skema ini sama dengan `backend/migrations/0001_init.sql`. Setiap rentang waktu punya run sendiri karena tiap model dinilai sendiri, jadi 7 hari bisa memakai model sementara 30 hari memakai klimatologi. Kedua run ditulis dalam satu transaksi.

Waktu disimpan dalam milidetik UTC. Konversi ke WIB, WITA, atau WIT hanya terjadi di tampilan. Pembersihan run lama belum dibuat. Rencananya run per jam disimpan 30 hari, lalu disisakan satu per hari untuk rekam jejak.

## 5. Model

### Pertanyaan yang dijawab

Untuk tiap sel dan waktu terbit `t`: berapa peluang terjadi minimal satu gempa M5+ di sel itu dalam rentang `(t, t + H]`, dengan `H` 7 atau 30 hari?

### Ketimpangan data

Dihitung dari katalog USGS dengan jendela yang tidak tumpang tindih:

| Periode | H | Sel-jendela positif |
|---|---|---|
| 1990–2026 | 7 hari | 0,419% |
| 1990–2026 | 30 hari | 1,636% |
| 2020–2026 | 7 hari | 0,376% |
| 2020–2026 | 30 hari | 1,474% |

Model yang selalu menjawab "tidak ada gempa" akan benar lebih dari 98% dan tidak berguna. **Akurasi tidak dipakai sebagai ukuran dan tidak ditampilkan di situs.** Sejak 1990, 437 dari 912 sel pernah mengalami M5+.

### Fitur

Semua dihitung dari gempa dengan waktu `< t`:

| Fitur | Keterangan |
|---|---|
| `clim_rate` | Laju M5+ jangka panjang, dihaluskan kernel Gauss |
| `n45_cell_{7,30,90,365}` | Jumlah M4,5+ di sel |
| `n45_near_{7,30,90,365}` | Jumlah M4,5+ di 3 × 3 sel |
| `max_mag_near_{30,365}` | Magnitudo terbesar, 0 bila tidak ada |
| `log_energy_near_{30,365}` | `log10(1 + Σ 10^(1,5·(M − 4,5)))` |
| `days_since_m5_near` | Hari sejak M5+ terakhir, dibatasi 3.650 |
| `mean_depth_near_365` | Kedalaman rata-rata, −1 bila tidak ada |

### Klimatologi

`p = 1 − exp(−s · λ · H)`. Nilai `λ` adalah laju M5+ harian per sel dari gempa sejak 1976 sampai sebelum `t`, dihaluskan kernel Gauss. Tahun 1976 bisa dipakai karena jumlah M5+ stabil di semua periode. Lebar kernel dipilih pada data validasi dan hasilnya 0,5°. Faktor `s` dihitung pada data latih, yaitu 0,779 untuk 7 hari dan 0,731 untuk 30 hari. Faktor ini diperlukan karena gempa datang bergerombol, sehingga rumus Poisson mentah memberi peluang terlalu tinggi. Model harus mengalahkan pembanding yang sudah dikoreksi ini, yang lebih sulit dikalahkan daripada versi mentah. Setiap sel diberi laju minimum kecil supaya peluang tidak pernah nol.

### Pembagian data

| Bagian | Waktu terbit | Kegunaan |
|---|---|---|
| Latih | 1991 – 2014 | Melatih |
| Validasi | 2015 – 2018 | Memilih parameter dan kalibrasi |
| Uji | 2019 – 2026 | Dinilai satu kali di akhir |

Waktu terbit mingguan. Antarbagian diberi jeda minimal 30 hari supaya label tidak menyeberang. Pembagian acak dilarang karena gempa susulan akan membocorkan jawaban.

### Pelatihan

Satu model LightGBM biner per rentang waktu dengan log loss. Tidak memakai pembobotan kelas karena merusak skala peluang. Kalibrasi isotonik atau Platt dipilih pada data validasi.

### Penilaian

- **Brier Skill Score** terhadap klimatologi, ukuran utama.
- Log loss dan diagram reliabilitas.
- PR-AUC sebagai pelengkap.
- Jumlah kejadian perkiraan dibandingkan kejadian nyata per tahun.
- Selang 95% lewat block bootstrap per triwulan karena gempa saling berkaitan. Blok bulanan terlalu pendek untuk label 30 hari.

### Syarat model dipakai

Untuk tiap rentang waktu, model dipakai bila pada data uji batas bawah selang 95% Brier Skill Score lebih dari 0 dan total perkiraan berada dalam ±20% kejadian nyata. Bila tidak, situs memakai klimatologi dan menulisnya dengan jelas. Syarat ini ditetapkan sebelum hasil uji dilihat.

### Hasil

Model versi 0.1.0 dilatih dengan data sampai 2014. Data uji 2019–2026 dinilai satu kali, setelah semua pilihan ditetapkan. Kedua model memenuhi syarat, tetapi keunggulannya kecil.

| Ukuran pada data uji | 7 hari | 30 hari |
|---|---|---|
| Brier Skill Score terhadap klimatologi | 0,0135 | 0,0086 |
| Selang 95% | 0,0008 – 0,0289 | 0,0016 – 0,0170 |
| Log loss model / klimatologi | 0,01950 / 0,01997 | 0,05726 / 0,05822 |
| PR-AUC model / klimatologi | 0,067 / 0,039 | 0,155 / 0,137 |
| Perkiraan dibagi kejadian nyata | 1,08 | 1,06 |

Cara membacanya:

- Model memperbaiki Brier score sekitar 1% dibandingkan pola sejarah. Ini bukan kemampuan meramal gempa tertentu.
- Batas bawah untuk 7 hari hampir nol, jadi buktinya lemah.
- Model memberi angka terlalu tinggi pada sel yang peluangnya besar. Untuk peluang 30 hari di atas 40%, rata-rata perkiraan 55% sedangkan kejadiannya 43%, dari 291 contoh. Situs perlu menampilkan keterbatasan ini.
- Pada 2020 dan 2024 kejadian nyata jauh di bawah perkiraan: 151 dan 146 sel-minggu positif, dibandingkan perkiraan 190 dan 186.
- Kalibrasi isotonik dan Platt tidak memperbaiki log loss validasi, jadi tidak dipakai.

Data uji sudah terpakai. Perubahan model berikutnya perlu data baru atau pembagian waktu baru supaya penilaiannya tetap jujur.

### Berkas model

`models/` berisi `forecast_7d.onnx`, `forecast_30d.onnx`, dan `metadata.json`. Metadata memuat versi, tanggal latih, urutan fitur, rentang data, skor, parameter kalibrasi, dan hash SHA-256. Hash dan urutan fitur diperiksa sebelum model dipakai. `forecast.json` berisi peluang terbaru dan tidak disimpan di git.

## 6. API

Awalan `/api/v1`. Semua respons JSON, waktu ISO 8601 UTC.

| Metode dan jalur | Fungsi | Tahap |
|---|---|---|
| `GET /health` | Umur data dan peluang | Ringkas |
| `GET /events?since=&min_mag=&limit=` | Daftar gempa, `limit` 1–500, bawaan 100 | Ringkas |
| `GET /forecast?horizon=7` | Peluang semua sel, `horizon` 7 atau 30 | Ringkas |
| `GET /forecast/cells/{id}` | Detail satu sel | Ringkas |
| `GET /model` | Versi, skor, dan keterbatasan | Ringkas |
| `GET /stream` | Gempa baru lewat Server-Sent Events | Penuh |
| `GET /track-record` | Peluang lama dibandingkan kejadian | Penuh |

Contoh `GET /forecast?horizon=7`. Nilainya ilustrasi:

```json
{
  "issued_at": "2027-01-01T15:00:00Z",
  "valid_until": "2027-01-08T15:00:00Z",
  "horizon_days": 7,
  "min_magnitude": 5.0,
  "source": "climatology",
  "model_version": "clim-0.1.0",
  "stale": false,
  "cells": [
    { "id": "r05c13", "lat": -6.5, "lon": 107.5, "probability": 0.0042, "baseline": 0.0038 }
  ]
}
```

Contoh satu gempa di `GET /events`:

```json
{
  "id": "usgs:us7000abcd",
  "source": "usgs",
  "time": "2027-01-01T11:37:02Z",
  "lat": -1.9,
  "lon": 138.18,
  "depth_km": 10.0,
  "magnitude": 5.4,
  "place": "Papua, Indonesia",
  "status": "reviewed"
}
```

Kesalahan memakai `application/problem+json` dengan `type`, `title`, `status`, dan `detail`. Parameter salah menghasilkan 400, sel tidak dikenal 404, batas laju 429, dan data yang belum pernah terisi 503. Detail kesalahan internal hanya masuk log.

Respons membawa `ETag` dan `Cache-Control`: gempa 30 detik, peluang 5 menit.

## 7. Konfigurasi

| Variabel | Bawaan | Fungsi |
|---|---|---|
| `EARTHBE_ADDR` | `127.0.0.1:8080` | Alamat server |
| `EARTHBE_DB` | `data/earthbe.db` | Berkas basis data |
| `EARTHBE_MODEL_DIR` | `models` | Folder model |
| `EARTHBE_ALLOWED_ORIGIN` | `http://localhost:5173` | Domain web |
| `EARTHBE_TRUST_PROXY` | `false` | Membaca alamat klien dari `X-Forwarded-For`. Aktifkan hanya di belakang proxy sendiri |
| `BMKG_ENABLED` | `false` | Belum didukung. Nilai `true` menghentikan server |
| `PUBLIC_API_URL` | `http://127.0.0.1:8080` | Alamat API untuk web |
| `PUBLIC_SITE_URL` | kosong | Alamat situs saat build, misalnya `https://contoh.id`. Wajib diisi saat rilis supaya tautan yang dibagikan punya gambar pratinjau |

Nilai yang tidak sah menghentikan server saat mulai dengan pesan yang jelas. Tidak ada rahasia yang dibutuhkan versi pertama.

Menjalankan dari komputer pengembang:

| Folder | Perintah | Fungsi |
|---|---|---|
| `ml/` | `uv run python -m earthbe_ml.train` | Melatih dan menilai model, sekitar 3 menit di CPU |
| `ml/` | `uv run python -m earthbe_ml.forecast --every-hour` | Memperbarui peluang tiap jam |
| akar proyek | `cargo run --manifest-path backend/Cargo.toml -p earthbe-api` | Menjalankan API |

Tanpa perintah kedua, API tetap berjalan tetapi menandai peluang `stale` setelah 3 jam. Batas laju API adalah 120 permintaan per menit per alamat.

## 8. Anggaran performa web

| Bagian | Batas |
|---|---|
| JavaScript awal tanpa 3D | 100 KB gzip |
| Modul 3D | 300 KB gzip, dimuat belakangan |
| Model potongan bumi | 1,5 MB setelah kompresi |
| Tekstur | Maksimal 2048 px, format KTX2 |
| Draw call per frame | 100 |
| Rasio piksel | Maksimal 2 di laptop, 1,5 di ponsel |

Titik gempa dan sel memakai `InstancedMesh`. Render berhenti saat kanvas tidak terlihat atau tab tidak aktif. Geometri, material, dan tekstur dilepas saat adegan ditutup.

Diukur 2 Januari 2027 di laptop pengembang dari build produksi:

| Yang diukur | Hasil | Batas |
|---|---|---|
| LCP `/`, median 5 kali | 1,0 detik | 2,5 detik |
| LCP `/metode`, median 5 kali | 1,0 detik | 2,5 detik |
| JavaScript awal | 59 KB gzip | 100 KB |
| Modul 3D dan garis pantai | 196 KB gzip | 300 KB |
| Cerita dan globe, 1440 × 900 | 57 dan 60 fps | 60 fps |
| API, p95 dari 100 permintaan | 10 ms | 50 ms |
| Memori API setelah 6 menit | 26 MB | 100 MB |

LCP diukur di Chrome dengan jaringan dan CPU yang diperlambat seperti ponsel, bukan dengan Lighthouse, dan tanpa data API. Ponsel nyata, Firefox, dan Safari belum diukur. Skripnya `web/scripts/measure.mjs` dan `web/scripts/fps.mjs`.

Garis pantai dibuat oleh `web/scripts/coast.mjs` dari Natural Earth, domain publik.

## 9. Pertanyaan teknis terbuka

1. Apakah kecepatan `tract` cukup untuk model akhir di server tujuan?
2. Berapa magnitudo kelengkapan katalog per periode?
3. Apakah sel 1° cukup halus untuk tampilan tanpa memberi kesan presisi palsu?
