# Design System: EarthBe

Susunan layar dan gerak adegan ada di [UI_DESIGN.md](UI_DESIGN.md).

## 1. Karakter

EarthBe terasa seperti buku lapangan ahli geologi: kertas hangat, batu, anotasi tipis, dan angka yang rapi. Bagian cerita terang. Bagian data gelap, seperti masuk ke bawah tanah.

Tiga aturan:

1. Tenang. Gempa adalah topik serius, jadi tidak ada layar berkedip merah atau hitung mundur.
2. Angka selalu bersama konteks: satuan, rentang waktu, pembanding.
3. Hiasan menjelaskan sesuatu. Garis menunjuk lapisan, retakan mengikuti patahan.

## 2. Warna

### Dasar

| Token | Nilai | Pemakaian |
|---|---|---|
| `--paper` | `#F4F1EA` | Latar bagian cerita |
| `--ink` | `#17140F` | Teks di atas kertas |
| `--ink-muted` | `#5E574C` | Teks pendukung di atas kertas |
| `--line-strong` | `#8A8171` | Batas kontrol |
| `--line` | `#D8D2C6` | Garis hias |
| `--basalt` | `#211D18` | Latar bagian data |
| `--basalt-muted` | `#B8AE9E` | Teks pendukung di atas basalt |
| `--magma` | `#B23A0E` | Aksi utama di atas kertas |
| `--ember` | `#F0803C` | Aksi utama dan fokus di atas basalt |
| `--ocean` | `#1F5F6B` | Tautan dan info di atas kertas |

Kontras yang sudah dihitung:

| Pasangan | Rasio |
|---|---|
| `--ink` di `--paper` | 16,28 |
| `--ink-muted` di `--paper` | 6,32 |
| `--magma` di `--paper` | 5,31 |
| `--ocean` di `--paper` | 6,40 |
| `--line-strong` di `--paper` | 3,41, untuk batas kontrol saja |
| `--paper` di `--basalt` | 14,85 |
| `--basalt-muted` di `--basalt` | 7,65 |
| `--ember` di `--basalt` | 6,27 |

### Skala peluang

Satu rona dari gelap ke terang, dipakai di atas `--basalt`.

| Token | Nilai | 7 hari | 30 hari | Kontras |
|---|---|---|---|---|
| `--p1` | `#4A3A2C` | < 0,1% | < 0,5% | 1,54 |
| `--p2` | `#7E4A25` | 0,1–0,5% | 0,5–2% | 2,31 |
| `--p3` | `#B8642A` | 0,5–1% | 2–5% | 3,90 |
| `--p4` | `#E8944A` | 1–5% | 5–15% | 6,99 |
| `--p5` | `#FFD9A0` | ≥ 5% | ≥ 15% | 12,51 |

Batas kelas ini titik awal. Sesuaikan dengan sebaran hasil model, lalu kunci supaya warna tidak berubah arti dari hari ke hari.

- Tidak ada hijau. Hijau terbaca sebagai "aman".
- `--p1` dan `--p2` sulit dibedakan dari latar, jadi sel terpilih memakai garis tepi `--paper` dan nilainya ditulis.
- Legenda selalu mencantumkan angka.

### Kedalaman gempa

Kedalaman ditunjukkan posisi di bawah permukaan dan teks: dangkal (< 70 km), menengah (70–300 km), dalam (> 300 km). Warna tidak dipakai untuk kedalaman supaya tidak tertukar dengan peluang.

## 3. Tipografi

| Peran | Font | Cadangan |
|---|---|---|
| Judul | Source Serif 4, ukuran optik display | Georgia, serif |
| Isi dan kontrol | Schibsted Grotesk | system-ui, sans-serif |
| Angka dan anotasi | JetBrains Mono | ui-monospace, monospace |

| Token | Ukuran | Tinggi baris | Pemakaian |
|---|---|---|---|
| `--text-hero` | `clamp(3rem, 10vw, 9rem)` | 0,95 | Judul pembuka |
| `--text-title` | `clamp(2rem, 5vw, 4rem)` | 1,05 | Judul bagian |
| `--text-heading` | `1.5rem` | 1,25 | Judul panel |
| `--text-body` | `1.0625rem` | 1,6 | Isi |
| `--text-small` | `0.875rem` | 1,5 | Keterangan |
| `--text-label` | `0.75rem` | 1,4 | Anotasi mono |

Font disimpan di server sendiri sebagai WOFF2 dengan subset latin. Paragraf maksimal 65 karakter per baris. Angka memakai `tabular-nums`. Jangan memakai huruf kapital semua untuk kalimat.

## 4. Jarak dan bentuk

- Jarak: 4, 8, 12, 16, 24, 32, 48, 64, 96, 160 px.
- Grid: 12 kolom di laptop, 4 kolom di ponsel. Tepi `clamp(1rem, 4vw, 4rem)`.
- Sudut: 2 px untuk panel dan kontrol. Lingkaran hanya untuk titik gempa.
- Kedalaman panel berasal dari garis 1 px dan perbedaan latar, tanpa bayangan kabur.
- Target sentuh minimal 44 × 44 px.

## 5. Gerak

| Token | Nilai | Pemakaian |
|---|---|---|
| `--dur-fast` | 120 ms | Hover, tekan |
| `--dur-base` | 220 ms | Panel, tab |
| `--dur-slow` | 600 ms | Kamera ke sel |
| `--ease-out` | `cubic-bezier(0.16, 1, 0.3, 1)` | Masuk |
| `--ease-in-out` | `cubic-bezier(0.65, 0, 0.35, 1)` | Kamera |

- Gerak cerita mengikuti scroll, jadi pengunjung bisa berhenti dan mundur.
- Teks masuk memakai `--ease-out` selama 700 sampai 1100 ms, dengan jeda 45 sampai 70 ms antar kata.
- Objek melayang bergerak pelan, maksimal 6 px dengan periode 6 detik.
- Tidak ada getaran layar untuk menirukan gempa.
- `prefers-reduced-motion`: gambar diam per bagian, tanpa Lenis, tanpa gerak ambien.

## 6. Komponen

| Komponen | Keadaan yang wajib ada |
|---|---|
| Tombol | bawaan, hover, fokus, ditekan, nonaktif, memuat |
| Pilihan 7 / 30 hari | terpilih, tidak terpilih, fokus. Memakai radio group |
| Panel sel | memuat, berisi, basi, gagal |
| Baris gempa | bawaan, terpilih, baru |
| Legenda peluang | 7 hari, 30 hari |
| Anotasi 3D | tampil, tersembunyi, versi teks |
| Label sumber | USGS, BMKG, statistik, AI |
| Pita data basi | dengan umur data |
| Ganti bahasa | ID, EN |

Fokus keyboard memakai garis 2 px `--magma` di kertas dan `--ember` di basalt, dengan jarak 2 px.

## 7. Bahasa antarmuka

| Pakai | Hindari |
|---|---|
| Peluang M5+ dalam 30 hari: 3,2% | Akan terjadi gempa |
| 2 kali rata-rata jangka panjang | Bahaya tinggi |
| Peluang rendah bukan berarti nol | Aman |
| Dihitung 24 menit lalu | Langsung, real-time |
| Data gempa tidak bisa dimuat. Coba lagi. | Ups, ada yang salah |

Peluang di bawah 0,1% ditulis "< 0,1%", tidak pernah "0%". Bahasa Indonesia memakai koma desimal dan bahasa Inggris memakai titik, lewat `Intl.NumberFormat`.
