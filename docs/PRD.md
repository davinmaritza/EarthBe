# PRD: EarthBe

Status: draf 1, 1 Januari 2027. Dokumen ini menjelaskan apa yang dibuat dan alasannya. Cara membuatnya ada di [TECH_SPEC.md](TECH_SPEC.md).

## 1. Ringkasan

EarthBe adalah situs 3D yang memperlihatkan peluang gempa di Indonesia. Pengunjung masuk lewat cerita tentang kerak bumi, lalu sampai di globe data yang menunjukkan gempa terbaru dan peluang gempa M5+ per wilayah untuk 7 dan 30 hari ke depan.

Tujuan utamanya portofolio dan lomba. Situs harus memikat secara visual, dan angka di dalamnya harus bisa dipertanggungjawabkan.

## 2. Batas ilmiah

Belum ada metode yang bisa memprediksi waktu, lokasi, dan magnitudo gempa besar. [USGS menyatakan hal ini secara terbuka](https://www.usgs.gov/faqs/can-you-predict-earthquakes) dan membedakannya dari prakiraan, yaitu peluang dalam rentang waktu tertentu.

EarthBe membuat prakiraan. Akibatnya bagi produk:

- Situs menampilkan "peluang 3,2% dalam 30 hari", tidak pernah "akan terjadi gempa".
- Setiap peluang disertai pembanding: peluang rata-rata jangka panjang di wilayah itu.
- Peluang rendah tidak pernah disebut "aman".
- EarthBe tidak mengirim peringatan dini. Situs mengarahkan pengunjung ke BMKG untuk informasi resmi.

## 3. Masalah

- Katalog gempa berupa tabel dan titik di peta datar. Orang awam sulit melihat kedalaman, pola, dan hubungannya dengan lempeng.
- Banyak konten "prediksi gempa" tidak menyebut metode atau rekam jejaknya.
- Situs 3D yang indah sering tidak punya data nyata di belakangnya.

## 4. Pengguna

| Pengguna | Yang dicari | Ukuran berhasil |
|---|---|---|
| Juri lomba dan perekrut | Kesan visual, kerapian teknis, ide yang jelas | Paham isi situs dalam 30 detik pertama |
| Pengunjung umum di Indonesia | Gempa terbaru dan kondisi wilayahnya | Menemukan wilayahnya dalam 3 langkah |
| Pelajar dan pengembang | Cara kerja model dan datanya | Bisa membaca metode dan skor tanpa bertanya |

## 5. Kebutuhan fungsional

P0 wajib ada di versi ringkas. P1 menyusul di versi penuh. P2 adalah ide.

| ID | Kebutuhan | Prioritas |
|---|---|---|
| FR-1 | Adegan pembuka 3D: potongan bumi melayang yang terbelah mengikuti scroll | P0 |
| FR-2 | Potongan bumi bertransisi menjadi globe data Indonesia | P0 |
| FR-3 | Gempa terbaru tampil dengan magnitudo, kedalaman, waktu, wilayah, dan sumber | P0 |
| FR-4 | Peta peluang M5+ per sel 1° untuk 7 dan 30 hari | P0 |
| FR-5 | Detail sel: peluang, pembanding jangka panjang, jumlah gempa terakhir | P0 |
| FR-6 | Halaman metode: data, cara kerja, skor, dan keterbatasan | P0 |
| FR-7 | Bahasa Indonesia dan Inggris, Indonesia sebagai bawaan | P0 |
| FR-8 | Versi tanpa 3D untuk perangkat lemah, tanpa WebGL, atau `prefers-reduced-motion` | P0 |
| FR-9 | Penanda waktu pembaruan dan status data basi | P0 |
| FR-10 | Model AI dijalankan langsung oleh backend Rust | P1 |
| FR-11 | Cari kota atau provinsi, kamera bergerak ke sana | P1 |
| FR-12 | Pembaruan gempa langsung tanpa muat ulang | P1 |
| FR-13 | Rekam jejak: peluang lama dibandingkan dengan gempa yang terjadi | P1 |
| FR-14 | Suara ambien opsional, mati sebagai bawaan | P2 |
| FR-15 | Mode peluang gempa susulan | P2 |

## 6. Kebutuhan nonfungsional

| ID | Kebutuhan | Target |
|---|---|---|
| NFR-1 | LCP di ponsel kelas menengah, jaringan 4G | ≤ 2,5 detik |
| NFR-2 | Kelancaran 3D | 60 fps di laptop, ≥ 30 fps di ponsel kelas menengah |
| NFR-3 | Respons API dari cache | p95 ≤ 50 ms di server |
| NFR-4 | Memori backend saat diam | ≤ 100 MB |
| NFR-5 | Aksesibilitas | WCAG 2.2 AA untuk semua konten di luar kanvas |
| NFR-6 | Ketahanan | Sumber data mati, situs tetap menampilkan data terakhir beserta umurnya |

Semua angka ini target dan belum diukur.

## 7. Di luar cakupan versi pertama

Akun pengguna, notifikasi, aplikasi ponsel, peringatan dini, prediksi tsunami, perkiraan kerusakan, dan wilayah di luar Indonesia.

## 8. Ukuran keberhasilan

1. Semua P0 berjalan di Chrome, Firefox, dan Safari terbaru.
2. Skor model terhadap pembanding dipublikasikan di halaman metode, termasuk bila hasilnya kalah.
3. Tidak ada kalimat di situs yang menjanjikan kepastian gempa.
4. NFR-1 sampai NFR-5 tercapai dalam pengukuran nyata.

## 9. Risiko produk

| Risiko | Dampak | Penanganan |
|---|---|---|
| Pengunjung mengira ini peringatan resmi | Salah mengambil keputusan | Kalimat penjelas tampil di dekat peluang, tautan BMKG selalu terlihat |
| Model tidak lebih baik dari rata-rata jangka panjang | Klaim AI melemah | Tampilkan pembanding statistik dan ceritakan hasilnya apa adanya |
| Izin data BMKG belum ada | Fitur BMKG tidak bisa dipublikasikan | Data USGS cukup untuk semua fitur P0 |
| 3D berat di ponsel | Pengunjung pergi | Kualitas adaptif dan versi tanpa 3D |
