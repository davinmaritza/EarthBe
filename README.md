# EarthBe

Situs 3D yang memperlihatkan **peluang** gempa M5+ di Indonesia untuk 7 dan 30 hari. Pengunjung mengikuti cerita tentang kerak bumi, lalu menjelajahi peluang di 912 sel dan gempa terbaru dari USGS.

EarthBe tidak memprediksi gempa dan tidak mengirim peringatan. Informasi resmi ada di [BMKG](https://www.bmkg.go.id).

## Seberapa baik modelnya

Pada data uji 2019–2026, model LightGBM hanya sedikit lebih baik daripada rata-rata jangka panjang: Brier score membaik 1,3% untuk 7 hari dan 0,9% untuk 30 hari. Peluang di atas 40% cenderung terlalu tinggi. Rinciannya ada di halaman `/metode`.

## Isi repositori

| Folder | Isi |
|---|---|
| `web/` | Situs SvelteKit dan Three.js, Indonesia dan Inggris |
| `backend/` | API Rust dan pengambil data USGS |
| `ml/` | Pelatihan model dan perhitungan peluang, Python |
| `models/` | Model dan skornya |
| `fixtures/` | Contoh data untuk uji |
| `docs/` | Kebutuhan, rancangan, dan rencana uji |

## Menjalankan

Dibutuhkan Rust, Node dengan pnpm, dan Python dengan uv. Jalankan tiap perintah di terminal sendiri.

| Folder | Perintah | Guna |
|---|---|---|
| akar proyek | `cargo run --manifest-path backend/Cargo.toml -p earthbe-api` | API di port 8080 |
| `ml/` | `uv run python -m earthbe_ml.forecast --every-hour` | Menghitung peluang tiap jam |
| `web/` | `pnpm install`, lalu `pnpm dev` | Situs di `http://localhost:5173` |

Pengaturan dan rincian lain ada di [docs/TECH_SPEC.md](docs/TECH_SPEC.md).

## Menguji

| Folder | Perintah |
|---|---|
| `backend/` | `cargo test` |
| `ml/` | `uv run pytest` |
| `web/` | `pnpm test`, `pnpm check` |
| `web/` | `pnpm build`, lalu `pnpm test:e2e`. Membutuhkan Chrome |

## Sumber dan lisensi

Sumber data dan aset tercatat di [ATTRIBUTION.md](ATTRIBUTION.md). Lisensi kode belum dipilih.
