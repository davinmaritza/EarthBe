# Sumber dan lisensi

## Data

| Sumber | Dipakai untuk | Ketentuan |
|---|---|---|
| [USGS Earthquake Catalog](https://earthquake.usgs.gov/fdsnws/event/1/) | Gempa terbaru, pelatihan, dan perhitungan peluang | Cantumkan USGS sebagai sumber |
| [Natural Earth](https://www.naturalearthdata.com/), lewat paket `world-atlas` | Garis pantai di `web/src/lib/data/coast.json` | Domain publik. Paketnya ISC |
| [Wikidata](https://www.wikidata.org/) | Kota dan kabupaten untuk pencarian di `web/src/lib/data/cities.json`, diambil dengan `web/scripts/cities.mjs`. Sebagian titik dikoreksi di skrip itu | CC0 |

Koordinat kota di `web/src/lib/places.ts` ditulis tangan dengan ketelitian 0,1 derajat. Koordinatnya belum dicocokkan dengan sumber resmi.

Data BMKG belum dipakai. Syaratnya dicatat di [docs/PROJECT-DESIGN.md](docs/PROJECT-DESIGN.md#7-izin-dan-atribusi).

## Huruf

| Huruf | Lisensi |
|---|---|
| Source Serif 4 | SIL Open Font License 1.1 |
| Schibsted Grotesk | SIL Open Font License 1.1 |
| JetBrains Mono | SIL Open Font License 1.1 |

Nama EarthBe di logo dibuat dari bentuk huruf Source Serif 4. Lambangnya digambar untuk proyek ini.

## Pustaka yang ikut ke situs

| Pustaka | Lisensi |
|---|---|
| Three.js | MIT |
| Svelte dan SvelteKit | MIT |

Bentuk 3D dibuat oleh kode di `web/src/lib/scene/`. Tidak ada model 3D dari luar.

Daftar lengkap paket ada di `web/pnpm-lock.yaml`, `backend/Cargo.lock`, dan `ml/uv.lock`.
