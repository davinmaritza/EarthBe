# Arsitektur: EarthBe

Status: semua bagian versi ringkas sudah dibuat dan belum dirilis. Fitur dan peluang masih dihitung Python, belum oleh crate `forecast`. Perbarui dokumen ini bila implementasinya berbeda.

## 1. Gambaran sistem

```mermaid
flowchart LR
  USGS[USGS FDSN] --> ING
  BMKG[BMKG JSON, opsional] --> ING
  subgraph Server[Backend Rust]
    ING[ingest] --> DB[(SQLite)]
    DB --> FC[forecast]
    MODEL[model ONNX] --> FC
    FC --> DB
    DB --> API[api Axum]
  end
  subgraph Lokal[Komputer pengembang]
    TRAIN[Python: latih dan uji] --> MODEL
  end
  USGS --> TRAIN
  API --> WEB[SvelteKit statis + Three.js]
```

Backend berjalan sebagai satu proses. Pengambilan data dan perhitungan peluang berjalan di latar belakang, sehingga permintaan pengunjung hanya membaca hasil yang sudah jadi.

## 2. Komponen

| Komponen | Tanggung jawab | Tidak melakukan |
|---|---|---|
| `ingest` | Mengambil, memvalidasi, dan menyimpan gempa | Menghitung peluang |
| `store` | Menyimpan dan membaca gempa serta peluang di SQLite | Menghubungi sumber luar |
| `forecast` | Menghitung fitur dan peluang per sel | Mengambil data dari luar |
| `api` | Menyajikan data, cache, batas laju | Menjalankan model saat ada permintaan |
| `core` | Tipe data, grid, aturan domain | Akses jaringan atau basis data |
| `ml` | Melatih, menguji, mengekspor model | Berjalan di server |
| `web` | Cerita, globe, peta peluang, halaman metode | Menghitung ulang peluang |

## 3. Struktur folder

```text
EarthBe/
├── backend/
│   ├── Cargo.toml            workspace
│   ├── crates/
│   │   ├── core/             tipe, grid, aturan domain
│   │   ├── store/            SQLite
│   │   ├── ingest/           pembaca USGS, BMKG menyusul
│   │   ├── forecast/         fitur, klimatologi, ONNX
│   │   └── api/              server Axum dan main
│   └── migrations/
├── ml/
│   ├── src/earthbe_ml/       data, fitur, latih, evaluasi, ekspor
│   └── tests/
├── web/
│   ├── src/lib/scene/        Three.js, tanpa ketergantungan pada Svelte
│   ├── src/lib/api/          klien dan tipe respons
│   ├── src/lib/i18n/         teks id dan en
│   └── src/routes/
├── fixtures/                 contoh respons dan data uji bersama
├── models/                   model dan metadatanya
└── docs/
```

`fixtures/` dipakai bersama oleh Python, Rust, dan web supaya ketiganya diuji terhadap data yang sama.

## 4. Alur data

### Gempa terbaru

1. Setiap 60 detik `ingest` meminta perubahan dari USGS sejak pembaruan terakhir.
2. Data divalidasi, lalu disimpan dengan ID USGS sebagai kunci. Revisi menimpa versi lama dan penghapusan ditandai.
3. Bila BMKG aktif, datanya disimpan dengan sumber `bmkg` dan hanya dipakai untuk tampilan.
4. Cache respons diperbarui.

### Peluang gempa

1. `forecast` berjalan tiap jam, dan segera setelah ada gempa M5+ baru.
2. Fitur dihitung dari gempa USGS sebelum waktu penerbitan.
3. Model menghasilkan peluang untuk 912 sel dan dua rentang waktu.
4. Hasil disimpan sebagai satu run yang utuh. Run baru tampil hanya bila seluruh sel berhasil dihitung.

Pada versi ringkas, langkah 2 dan 3 dikerjakan Python dan hasilnya dimuat Rust dari `models/forecast.json`. Bentuk respons API tetap sama, jadi frontend tidak berubah saat ONNX masuk.

### Halaman web

1. HTML dan teks tampil lebih dulu tanpa menunggu 3D.
2. Modul 3D dimuat setelah konten utama terlihat.
3. Data gempa dan peluang diambil saat pengunjung mendekati bagian globe.
4. Bila 3D gagal atau tidak diinginkan, peta 2D dan tabel menampilkan data yang sama.

## 5. Keputusan arsitektur

### A1. Satu proses, bukan layanan terpisah
Bebannya kecil dan hosting harus murah. Batas antarcrate menjaga kode tetap bisa dipisah nanti.

### A2. Peluang dihitung terjadwal
Respons menjadi cepat dan semua pengunjung melihat angka yang sama. Konsekuensinya, peluang bisa berumur sampai satu jam, sehingga waktu penerbitan selalu ditampilkan.

### A3. SQLite
Penulis hanya satu proses dan datanya kecil. Konsekuensinya, backend berjalan di satu instans. Pindah ke PostgreSQL bila butuh lebih dari satu.

### A4. Model hanya memakai katalog USGS
Magnitudo dan lokasi BMKG bisa berbeda dari USGS untuk gempa yang sama. Mencampurnya membuat data saat berjalan berbeda dari data latihan.

### A5. Adegan 3D terpisah dari Svelte
`scene/` menerima data dan perintah, lalu mengirim kejadian seperti "sel dipilih". Modul ini bisa diuji dan diganti tanpa menyentuh halaman.

### A6. Web statis
Situs tetap terbuka walau backend mati, dengan penanda bahwa data tidak tersedia.

## 6. Kegagalan dan pemulihan

| Kejadian | Perilaku |
|---|---|
| USGS tidak menjawab | Coba lagi dengan jeda yang makin panjang, sajikan data terakhir, tandai basi setelah 15 menit |
| BMKG tidak menjawab | Tampilkan USGS saja |
| Model gagal dimuat atau dihitung | Pakai klimatologi dan isi `source: "climatology"` |
| Run peluang lebih tua dari 3 jam | Respons menandai `stale: true`, web menampilkan peringatan |
| Backend mati | Web menampilkan cerita, metode, dan pesan data tidak tersedia |
| WebGL gagal | Pindah ke tampilan 2D |

## 7. Keamanan

- API publik hanya bisa dibaca. Tidak ada akun atau data pribadi.
- Semua parameter divalidasi dengan batas atas dan SQL selalu memakai parameter terikat.
- Batas laju per IP. Di belakang proxy, alamat klien hanya dipercaya dari proxy yang dikenal.
- CORS dibatasi ke domain situs.
- Teks dari sumber luar ditampilkan sebagai teks biasa, tidak pernah sebagai HTML.
- Backend hanya menghubungi host yang terdaftar di konfigurasi.
- Hash berkas model diperiksa saat dimuat.

## 8. Pemantauan

Log terstruktur mencatat waktu ambil data, jumlah data baru, durasi run, dan versi model. `/api/v1/health` melaporkan umur data dan umur peluang, jadi masalah data basi terlihat walau server masih hidup.
