# Desain UI: EarthBe

Token warna, huruf, dan komponen ada di [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md).

## 1. Peta situs

| Jalur | Isi |
|---|---|
| `/` | Cerita 3D yang berakhir di globe data |
| `/peta` | Langsung ke data, tanpa cerita |
| `/metode` | Data, model, skor, keterbatasan |
| `/en`, `/en/map`, `/en/method` | Versi Inggris |

Navigasi atas: logo, Peta, Metode, ganti bahasa. Di halaman utama, Peta diganti tautan "Lompat ke peta". Tautan "Lompat ke peta" selalu terlihat di bagian cerita.

## 2. Cerita di halaman utama

Satu kanvas 3D menetap di belakang konten. Scroll menggerakkan kamera dan bentuk objek.

| # | Bagian | Yang terlihat | Teks utama |
|---|---|---|---|
| 1 | Pembuka | Potongan bumi melayang: hutan, tanah, batu, akar magma tipis di dasar | "Di bawah kita, bumi tidak pernah diam." |
| 2 | Terbelah | Potongan membuka menjadi tiga lapisan dengan garis anotasi | Kerak, mantel atas, kedalaman |
| 3 | Patahan | Dua blok saling tertahan, lalu bergeser satu kali mengikuti scroll | Mengapa gempa terjadi |
| 4 | Menyatu | Pecahan terangkat dan membentuk globe, latar berubah dari kertas ke basalt | Jumlah gempa M5+ tercatat sejak 1976 |
| 5 | Data | Globe berhenti di Indonesia, titik gempa dan sel peluang muncul | Kontrol peta aktif |
| 6 | Metode | Globe mengecil ke samping | Ringkasan cara kerja dan skor |
| 7 | Siaga | Kanvas berhenti | Langkah kesiapan dan tautan BMKG |

Judul pembuka larut menjadi butiran tanah yang terbang ke arah batu saat pengunjung mulai menggulir, dan utuh lagi saat digulir balik. Teks aslinya tetap ada di HTML dan bisa dibaca pembaca layar.

Gerak lain di cerita:

- Saat halaman dibuka, kata-kata judul naik dari balik garis dan tiga lapisan batu menyatu.
- Judul tiap bagian naik kata demi kata, lalu paragrafnya menyusul. Gerak ini berjalan satu kali.
- Garis anotasi menjalar dari batu sebelum teksnya muncul.
- Kerikil melayang di celah lapisan yang terbuka.
- Batu menoleh sedikit ke arah tetikus.

Bagian 1 sampai 5 sudah dibuat. Bagian 6 dan 7 baru berupa teks tanpa gerak globe.

Angka di bagian 4 diambil dari API, bukan ditulis tetap. Katalog USGS per 1 Januari 2027 berisi 13.217 gempa M5+ di wilayah ini.

## 3. Layar pembuka

```text
┌────────────────────────────────────────────────────────┐
│ EarthBe                     Peta   Metode   ID / EN    │
│                                                        │
│   Di bawah kita,                                       │
│   bumi tidak pernah diam.      ╱▔▔▔▔▔▔▔╲              │
│                               ╱ hutan   ╲── 0 km       │
│   Peluang gempa di Indonesia,│  kerak    │             │
│   dihitung dari data          ╲ mantel  ╱── 35 km      │
│   sejak 1976.                  ╲▁▁▁▁▁▁╱               │
│                                                        │
│   [ Lompat ke peta ]                      gulir ↓      │
└────────────────────────────────────────────────────────┘
```

Tidak ada layar pemuatan yang menahan pengunjung. Judul dan tombol langsung tampil dengan gambar diam, lalu kanvas 3D menggantikannya setelah siap.

## 4. Layar peta

```text
┌────────────────────────────────────────────────────────┐
│ EarthBe                     Peta   Metode   ID / EN    │
├──────────────────┬─────────────────────────────────────┤
│ Gempa terbaru    │                                     │
│ M5,4  10 km      │            globe / peta             │
│ Papua            │                                     │
│ 31 Des 18.37 WIB │                          ┌──────────┤
│ ───────────────  │                          │ Sel      │
│ M6,8  10 km      │                          │ 6–7° LS  │
│ ...              │                          │ 3,2%     │
│                  │                          │ 30 hari  │
├──────────────────┴──────────────────────────┴──────────┤
│ ( 7 hari ) (•30 hari)   legenda   Dihitung 24 mnt lalu │
└────────────────────────────────────────────────────────┘
```

### Panel sel

1. Nama wilayah terdekat dan batas koordinat.
2. Peluang, misalnya "3,2% peluang minimal satu gempa M5+ dalam 30 hari".
3. Pembanding, misalnya "1,4 kali rata-rata jangka panjang di sel ini".
4. Jumlah gempa M4,5+ dalam 30 dan 365 hari terakhir.
5. Label sumber: "Model AI" atau "Statistik jangka panjang", dengan tautan ke metode.
6. Kalimat tetap: "Ini peluang, bukan peringatan. Ikuti informasi resmi BMKG."

Angka pada contoh di atas hanya ilustrasi.

### Interaksi

| Aksi | Tetikus | Sentuh | Keyboard |
|---|---|---|---|
| Putar globe | Tarik | Geser satu jari | Tombol panah saat globe fokus |
| Perbesar | Ctrl + roda, tombol + / − | Cubit | `+` dan `-` |
| Pilih sel | Klik | Ketuk | Lewat tabel sel |
| Tutup panel | Tombol tutup | Tombol tutup | `Esc` |

Daftar di kiri punya dua isi: gempa terbaru dan tabel semua sel. Tombol "Peta 2D" mengganti globe dengan peta datar. Tanpa WebGL, peta 2D dan tabel tampil dengan sendirinya.

Di layar sentuh, geser tegak menggulir halaman dan geser mendatar memutar globe. Saat globe fokus, `Enter` memilih sel di tengah.

Kedalaman gempa baru tampil sebagai teks. Permukaan globe tidak tembus pandang, jadi titik di bawahnya tidak akan terlihat.

Roda tetikus biasa tetap menggulir halaman supaya pengunjung tidak terjebak di globe.

## 5. Halaman metode

1. Apa yang dihitung dan yang tidak bisa dihitung.
2. Sumber data dan rentang tahunnya.
3. Cara kerja model dalam tiga langkah.
4. Skor terhadap klimatologi dengan diagram reliabilitas.
5. Alasan akurasi tidak ditampilkan.
6. Keterbatasan dan tanggal pembaruan model.

Halaman ini berupa teks dan grafik tanpa 3D.

## 6. Ponsel

- Kanvas mengambil 55% tinggi layar dan konten bergulir di bawahnya.
- Panel sel dan daftar gempa menjadi lembar bawah dengan tombol tutup.
- Kontrol 7 / 30 hari menempel di bawah layar.
- Partikel dikurangi separuh, tanpa bayangan waktu nyata.
- Lebar terkecil yang didukung 320 px.

## 7. Semua keadaan

| Keadaan | Tampilan |
|---|---|
| Memuat 3D | Gambar diam dari sudut kamera yang sama |
| Memuat data | Kerangka daftar, globe tetap bisa diputar |
| Data basi | Pita "Data terakhir 3 jam lalu" |
| Gagal memuat | Pesan, tombol coba lagi, tautan BMKG |
| Tidak ada gempa sesuai filter | "Tidak ada gempa M5+ dalam 24 jam terakhir" |
| AI belum lolos syarat | Label "Statistik jangka panjang" |
| WebGL tidak ada | Peta 2D SVG dan tabel |
| Gerak dikurangi | Gambar diam per bagian |
| Kelancaran < 30 fps selama 3 detik | Turunkan resolusi, lalu partikel, lalu bayangan |

## 8. Aksesibilitas

- Semua data di globe tersedia di tabel yang bisa diurutkan: wilayah, peluang, pembanding.
- Kanvas diberi `aria-hidden` bila tabel tampil, dan penjelasan singkat bila menjadi fokus.
- Judul, cerita, dan anotasi ada di HTML.
- Urutan fokus mengikuti urutan baca. Panel mengembalikan fokus ke pemicunya saat ditutup.
- Gempa baru diumumkan lewat `aria-live="polite"`, paling sering sekali per menit.
- Halaman tetap bisa dipakai pada zoom 400%.

## 9. Aset yang dibutuhkan

| Aset | Cara membuat | Cadangan |
|---|---|---|
| Potongan bumi, tiga lapisan dan dua blok patahan | Blender, ekspor GLB dengan kompresi Meshopt | Bentuk prosedural dengan noise |
| Garis pantai | Natural Earth, disederhanakan | Resolusi lebih rendah |
| Batas lempeng | Dataset berlisensi jelas, diperiksa dulu | Ditiadakan |
| Gambar diam per bagian | Diambil dari adegan jadi, AVIF | WebP |
| Gambar berbagi 1200 × 630 | Diambil dari bagian 1 | |
