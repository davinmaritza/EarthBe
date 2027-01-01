# Rencana TDD: EarthBe

Dokumen ini menentukan uji yang ditulis sebelum kodenya. Kode kebutuhan (FR, NFR) merujuk ke [PRD.md](PRD.md).

## 1. Cara kerja

1. Tulis satu uji untuk satu perilaku dan pastikan gagal karena alasan yang benar.
2. Tulis kode paling sedikit yang membuatnya lulus.
3. Rapikan selagi semua uji hijau.

Bug selalu dimulai dengan uji yang mereproduksinya. Uji memeriksa perilaku lewat antarmuka publik, bukan isi fungsi.

Yang tidak dikerjakan dengan TDD: bentuk adegan 3D, rasa gerak, dan eksplorasi data. Ketiganya dinilai lewat tangkapan layar dan pengukuran.

## 2. Jenis uji

| Jenis | Alat | Cakupan |
|---|---|---|
| Unit Rust | `cargo test` | Grid, pembaca data, fitur, klimatologi |
| Integrasi Rust | `cargo test`, SQLite sementara, server HTTP tiruan | Ingest sampai respons API |
| Unit dan data Python | pytest | Fitur, label, pembagian waktu, ekspor |
| Kesetaraan | Data di `fixtures/` | Python dan Rust menghasilkan angka sama |
| Unit web | Vitest | Format angka, klien API, logika adegan |
| Ujung ke ujung | Playwright dan axe | Alur pengguna dan aksesibilitas |

Uji otomatis tidak menghubungi USGS atau BMKG. Respons asli disimpan di `fixtures/`, dan pemeriksaan ke server asli dijalankan manual.

Waktu selalu diberikan sebagai parameter, jadi tidak ada uji yang bergantung pada jam komputer.

## 3. Urutan uji

### Langkah 1: grid (`core`)

| ID | Uji |
|---|---|
| G-1 | Lintang -12 dan bujur 94 masuk sel `r00c00` |
| G-2 | Lintang 6,999 dan bujur 141,999 masuk `r18c47` |
| G-3 | Lintang 7 atau bujur 142 ditolak |
| G-4 | Koordinat negatif di tengah sel dibulatkan ke bawah: -6,2 masuk baris 5 |
| G-5 | Tetangga sel pojok berjumlah 4, tepi 6, tengah 9, termasuk dirinya |
| G-6 | ID sel yang dibaca kembali menghasilkan sel yang sama, untuk semua 912 sel |

### Langkah 2: pembaca data (`ingest`), FR-3

| ID | Uji |
|---|---|
| I-1 | Respons USGS menghasilkan gempa dengan waktu UTC yang benar |
| I-2 | Koordinat USGS dibaca bujur dulu, BMKG lintang dulu |
| I-3 | Gempa tanpa magnitudo dilewati dan dicatat, sisanya tetap masuk |
| I-4 | Gempa yang sama masuk dua kali tersimpan satu |
| I-5 | Revisi dengan `updated` lebih baru menimpa, yang lebih lama diabaikan |
| I-6 | Gempa yang dihapus USGS hilang dari hasil |
| I-7 | `"10 km"` dan `"5.4"` dari BMKG dibaca sebagai angka |
| I-8 | `autogempa` dengan satu objek dan `gempaterkini` dengan larik sama-sama terbaca |
| I-9 | Dengan `BMKG_ENABLED=false`, tidak ada permintaan ke BMKG |
| I-10 | Jawaban 500 atau waktu habis tidak menghapus data lama |
| I-11 | Unduhan yang menyentuh batas 20.000 dipecah dan tidak kehilangan gempa |

### Langkah 3: fitur dan label (`ml`), FR-4

| ID | Uji |
|---|---|
| F-1 | Gempa tepat pada waktu `t` tidak masuk fitur |
| F-2 | Label positif bila ada M5,0 pada `t + H`, negatif bila satu detik setelahnya |
| F-3 | M4,9 tidak membuat label positif |
| F-4 | **Kebocoran:** mengubah semua gempa setelah `t` tidak mengubah satu fitur pun |
| F-5 | Tidak ada label latih yang menyeberang ke validasi, atau validasi ke uji |
| F-6 | Sel tanpa riwayat menghasilkan nilai bawaan, tanpa NaN |
| F-7 | Energi satu gempa M4,5 menghasilkan `log10(2)` |

### Langkah 4: klimatologi dan model

| ID | Uji |
|---|---|
| M-1 | Laju 0,01 per hari selama 30 hari menghasilkan `1 − exp(−0,3)` |
| M-2 | Peluang selalu di antara 0 dan 1 dan tidak pernah tepat 0 |
| M-3 | Klimatologi 30 hari selalu lebih besar dari 7 hari |
| M-4 | Brier Skill Score klimatologi terhadap dirinya adalah 0 |
| M-5 | Hasil ONNX sama dengan LightGBM, selisih maksimal 1e-5 |
| M-6 | Model yang kalah dari klimatologi ditolak oleh pemeriksaan rilis |
| M-7 | Urutan fitur di metadata berbeda dari kode membuat model ditolak |

Peluang 7 hari dan 30 hari dilatih terpisah. Bila peluang 7 hari melebihi 30 hari, nilai 30 hari dinaikkan menjadi sama dan kejadiannya dicatat (M-8).

### Langkah 5: kesetaraan Python dan Rust, FR-10

| ID | Uji |
|---|---|
| P-1 | Fitur 50 pasangan sel dan waktu dari `fixtures/` sama, selisih maksimal 1e-6 |
| P-2 | Peluang akhir untuk data yang sama berbeda maksimal 1e-5 |

Pasangan itu mencakup sel sepi, sel aktif, pojok grid, dan masa setelah gempa besar.

### Langkah 6: API

| ID | Uji |
|---|---|
| A-1 | `/forecast?horizon=7` mengembalikan 912 sel unik |
| A-2 | `horizon=14` menghasilkan 400 dengan `application/problem+json` |
| A-3 | Sel `r99c99` menghasilkan 404 |
| A-4 | `limit=0`, `limit=501`, dan `limit=abc` menghasilkan 400 |
| A-5 | Basis data kosong menghasilkan 503, bukan daftar kosong |
| A-6 | Run yang gagal di tengah tidak pernah terlihat |
| A-7 | Run berumur lebih dari 3 jam membawa `stale: true` |
| A-8 | Model rusak membuat `source` menjadi `climatology` |
| A-9 | `If-None-Match` yang cocok menghasilkan 304 |
| A-10 | Domain lain tidak mendapat izin CORS |
| A-11 | Permintaan berlebih menghasilkan 429 |

### Langkah 7: web

| ID | Uji | Kebutuhan |
|---|---|---|
| W-1 | 0,0004 tampil sebagai "< 0,1%" | FR-5 |
| W-2 | 0,032 tampil "3,2%" di Indonesia dan "3.2%" di Inggris | FR-7 |
| W-3 | Kunci teks Indonesia dan Inggris lengkap dan sama | FR-7 |
| W-4 | API mati menampilkan pesan dan tombol coba lagi | NFR-6 |
| W-5 | `stale: true` menampilkan pita data basi | FR-9 |
| W-6 | Mengganti 7 ke 30 hari memperbarui angka, legenda, dan tabel | FR-4 |
| W-7 | Tanpa WebGL, peta 2D dan tabel tampil | FR-8 |
| W-8 | `prefers-reduced-motion` tidak menjalankan animasi scroll | FR-8 |
| W-9 | Seluruh alur peta bisa diselesaikan dengan keyboard | NFR-5 |
| W-10 | axe tidak menemukan pelanggaran serius di tiga halaman | NFR-5 |
| W-11 | Keluar dari halaman utama melepas semua sumber daya WebGL | NFR-2 |
| W-12 | Judul larut saat digulir, tetap terbaca pembaca layar, dan diam bila gerak dikurangi | FR-8 |
| W-12 | `source: "climatology"` tidak pernah tampil berlabel AI | FR-6 |
| W-14 | Pencarian menemukan kota, kabupaten, dan provinsi, lalu panel menyebut kota yang dipilih | FR-11 |
| W-13 | Teks situs tidak memuat frasa terlarang dari design system | FR-6 |

## 4. Pengukuran

| Yang diukur | Cara | Batas |
|---|---|---|
| LCP | Lighthouse mode ponsel, median 5 kali | 2,5 detik |
| Ukuran JavaScript | Pemeriksaan hasil build | 100 KB awal, 300 KB modul 3D |
| Kelancaran | Rekaman performa di laptop dan satu ponsel nyata | 60 dan 30 fps |
| Waktu API | Uji beban lokal pada respons cache | p95 50 ms |
| Memori backend | Setelah 10 menit diam | 100 MB |

## 5. Syarat selesai

Satu fitur selesai bila ujinya lulus, `cargo clippy -- -D warnings` dan pemeriksa tipe web bersih, keadaan gagalnya sudah dicoba, serta dokumennya sesuai dengan kode.
