# TODO: EarthBe

Kode uji seperti G-1 merujuk ke [TDD_PLAN.md](TDD_PLAN.md). Kode kebutuhan seperti FR-1 merujuk ke [PRD.md](PRD.md).

## Perlu keputusan pemilik proyek

- [ ] Pastikan tahun pelaksanaan "29 Desember sampai 1 Januari" dan tenggat lomba bila ada
- [ ] Pilih sumber model 3D: dibuat sendiri atau dibeli
- [ ] Pilih hosting dan domain
- [ ] Tanyakan izin integrasi data ke BMKG
- [ ] Tinjau usulan di [PROJECT-DESIGN.md](PROJECT-DESIGN.md#3-keputusan)

## Versi ringkas, 4 hari

### Hari 1: fondasi dan data

- [x] Buat repositori git dan `.gitignore`
- [x] Siapkan `backend/`, `ml/`, `web/`, dan `fixtures/`
- [x] Simpan contoh respons USGS dan BMKG ke `fixtures/`
- [x] Grid: G-1 sampai G-6
- [x] Unduh katalog USGS, M5+ sejak 1976 dan M4,5+ sejak 1989: I-11
- [x] Coba ekspor LightGBM ke ONNX dan jalankan di Rust dengan `tract`
- [x] Coba adegan 3D dengan bentuk prosedural di laptop dan emulasi ponsel
- [ ] Ukur adegan 3D di ponsel nyata lewat `pnpm dev --host` dan `?ukur`

**Selesai bila** katalog tersimpan, uji grid lulus, dan satu objek 3D tampil di ponsel.

### Hari 2: model dan API

- [x] Fitur dan label: F-1 sampai F-7
- [x] Klimatologi: M-1 sampai M-4
- [x] Latih LightGBM untuk 7 dan 30 hari, kalibrasi, lalu nilai: M-6
- [x] Tulis `models/forecast.json` dan `models/metadata.json`
- [x] Ingest USGS: I-1 sampai I-6 dan I-10
- [x] API: A-1 sampai A-7, A-9 sampai A-11

**Selesai bila** API menyajikan 912 sel dengan label sumber yang benar, dan skor model tercatat.

### Hari 3: cerita dan globe

- [x] Token warna, huruf, dan komponen dasar
- [x] Bagian 1 sampai 4: potongan bumi, terbelah, patahan, menyatu (FR-1, FR-2)
- [x] Bagian 5: globe, titik gempa, sel peluang (FR-3, FR-4)
- [x] Panel sel dan pilihan 7 / 30 hari: W-1, W-6 untuk angka dan legenda (FR-5)
- [x] Keadaan memuat, basi, dan gagal: W-4, W-5 (FR-9)

**Selesai bila** pengunjung bisa bergerak dari pembuka sampai detail satu sel.

### Hari 4: metode, akses, dan rilis

- [x] Halaman metode dengan skor nyata dan keterbatasannya: W-12, W-13 (FR-6)
- [x] Teks Indonesia dan Inggris: W-2, W-3 (FR-7)
- [x] Peta 2D dan tabel sel, termasuk W-6 untuk tabel: W-7 (FR-8)
- [x] Gerak dikurangi: W-8
- [x] Keyboard dan axe: W-9, W-10
- [x] Ukur LCP, ukuran JavaScript, waktu API, dan memori backend
- [x] Ukur fps di laptop
- [ ] Ukur fps di ponsel nyata
- [ ] Periksa di Firefox dan Safari
- [x] Tulis `README.md` dan `ATTRIBUTION.md`
- [ ] Rilis setelah disetujui pemilik proyek

**Selesai bila** semua P0 berjalan dan hasil pengukuran tercatat.

## Versi penuh

- [ ] Inferensi ONNX di Rust: M-5, M-7, M-8, A-8 (FR-10)
- [ ] Kesetaraan Python dan Rust: P-1, P-2
- [ ] Model 3D akhir menggantikan bentuk prosedural
- [ ] Pembanding ETAS dan pembaruan halaman metode
- [x] Pencarian kota, kabupaten, dan provinsi (FR-11)
- [ ] Gempa baru lewat Server-Sent Events (FR-12)
- [ ] Rekam jejak peluang dan pembersihan run lama (FR-13)
- [ ] Pembaca BMKG setelah izin jelas: I-7, I-8, I-9
- [x] Pelepasan sumber daya WebGL diuji otomatis: W-11

## Ide

- [ ] Suara ambien opsional (FR-14)
- [ ] Mode peluang gempa susulan (FR-15)

## Selesai

- [x] Tetapkan arah produk dan teknologi (1 Januari 2027)
- [x] Periksa situs referensi, katalog USGS, dan feed BMKG (1 Januari 2027)
- [x] Tulis dokumen perencanaan draf 1 (1 Januari 2027)
