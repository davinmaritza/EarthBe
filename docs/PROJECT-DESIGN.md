# Rancangan Proyek: EarthBe

Dokumen ini merangkum konsep, keputusan, tahapan, dan risiko. Kebutuhan lengkap ada di [PRD.md](PRD.md).

## 1. Konsep

**Bumi yang dibuka.** Pengunjung melihat sepotong kerak bumi yang melayang. Saat scroll, potongan itu terbelah dan memperlihatkan lapisan serta patahannya. Pecahannya lalu menyatu menjadi globe, dan cerita berubah menjadi data.

Urutan ini punya fungsi: orang memahami penyebab gempa sebelum membaca angka peluangnya.

## 2. Referensi visual

Referensi: [kevjsx.in](https://kevjsx.in/), diperiksa 1 Januari 2027.

| Yang terlihat di referensi | Yang diambil EarthBe |
|---|---|
| Latar terang dengan banyak ruang kosong | Latar kertas hangat di bagian cerita |
| Batu berlumut melayang sebagai pusat perhatian | Potongan kerak bumi dengan lapisan yang benar secara geologi |
| Judul serif besar yang larut menjadi butiran | Judul serif besar yang retak mengikuti scroll |
| Garis tipis dan kotak anotasi yang menunjuk objek | Anotasi lapisan dan kedalaman |
| Label kecil berhuruf mono | Koordinat, magnitudo, dan waktu |
| Pilihan suara saat masuk | Suara opsional, tanpa layar penghalang |

Situs itu tidak memuat Three.js pada halaman yang diperiksa. Efeknya berasal dari gambar, canvas 2D, dan shader WebGL tulisan sendiri, dengan GSAP, ScrollTrigger, dan Lenis untuk gerak. EarthBe butuh objek yang bisa diputar dan diklik, jadi Three.js tetap diperlukan.

Aset, teks, warna, dan tata letak referensi tidak disalin.

## 3. Keputusan

### Sudah ditetapkan pemilik proyek

| Keputusan | Alasan |
|---|---|
| AI menghitung peluang gempa per wilayah | Bisa diuji, dan tidak menjanjikan hal yang belum mungkin |
| Cakupan Indonesia | Fokus cerita dan data yang cukup |
| Objek utama berupa potongan bumi melayang | Dekat dengan rasa referensi dan relevan dengan tema |
| Tujuan portofolio atau lomba | Mengutamakan tampilan dan kejelasan metode |
| Backend Rust | Ringan di server |
| Python untuk melatih, Rust untuk menjalankan | Pustaka ML matang, server tetap kecil |
| Svelte dan Three.js | Bundel kecil dengan kendali penuh atas 3D |
| Bahasa Indonesia dan Inggris | Menjangkau pengguna lokal dan juri internasional |

### Usulan yang masih bisa diubah

| Usulan | Alternatif | Alasan |
|---|---|---|
| SQLite | PostgreSQL | Katalog hanya puluhan ribu baris dan ditulis satu proses |
| Axum | Actix Web | Terintegrasi baik dengan Tokio dan Tower |
| LightGBM | Jaringan saraf | Lihat bagian 4 |
| SvelteKit dengan keluaran statis | SSR | Halaman bisa disajikan CDN tanpa server Node |
| GSAP dan Lenis | CSS scroll-driven animation | Kontrol urutan adegan lebih presisi |

### Belum diputuskan

1. Tanggal pasti pengerjaan (lihat bagian 5).
2. Nama domain dan penyedia hosting.
3. Permohonan izin data BMKG.
4. Model 3D potongan bumi: dibuat sendiri di Blender atau dibeli dengan lisensi yang sesuai.
5. Lisensi kode.

## 4. Mengapa tidak langsung jaringan saraf

Studi [EarthquakeNPP](https://arxiv.org/abs/2410.08226) menguji lima model point process berbasis jaringan saraf pada katalog California. Tidak satu pun mengungguli ETAS, model statistik gempa yang sudah lama dipakai.

Karena itu EarthBe memakai tiga tingkat pembanding:

1. **Klimatologi:** rata-rata jangka panjang per wilayah.
2. **LightGBM:** AI yang menambahkan aktivitas gempa terbaru.
3. **ETAS:** pembanding kuat dari seismologi, masuk di versi penuh.

AI baru menjadi sumber utama bila terbukti mengungguli klimatologi pada data uji. Aturan lengkapnya ada di [TECH_SPEC.md](TECH_SPEC.md#5-model).

## 5. Tahapan

Target yang disebut pemilik proyek adalah 29 Desember sampai 1 Januari. Dokumen ini membacanya sebagai **jendela kerja 4 hari**. Dokumen ditulis pada 1 Januari 2027, jadi tahun pelaksanaannya perlu dipastikan.

| Tahap | Isi | Bukti selesai |
|---|---|---|
| Versi ringkas, 4 hari | Semua P0. Peluang dihitung Python lalu disajikan Rust sebagai berkas | Situs bisa dibuka dan dijelajahi dari awal sampai akhir |
| Versi penuh | P1: inferensi ONNX di Rust, ETAS, pencarian, pembaruan langsung, rekam jejak | Uji kesetaraan Python dan Rust lulus |
| Pengembangan | P2 sesuai minat | Diputuskan nanti |

Jika waktu versi ringkas menipis, pangkas dengan urutan ini: efek retak pada judul, anotasi lapisan, lalu transisi ke globe (ganti dengan crossfade). Halaman metode, label sumber, dan versi tanpa 3D tidak dipangkas.

## 6. Risiko pelaksanaan

| Risiko | Kemungkinan | Penanganan |
|---|---|---|
| Aset 3D makan waktu | Tinggi | Mulai dengan bentuk prosedural dan ganti aset belakangan |
| Hitungan fitur Python dan Rust berbeda | Sedang | Data uji bersama yang harus menghasilkan angka sama |
| Model bocor data masa depan | Sedang | Pembagian menurut waktu dan uji khusus kebocoran |
| Kontrak API berubah di tengah jalan | Sedang | Bentuk respons ditetapkan sebelum frontend dimulai |
| Format BMKG berubah | Rendah | Pembaca data terpisah dengan contoh respons sebagai uji |

## 7. Izin dan atribusi

- **BMKG:** [halaman data gempa](https://www.bmkg.go.id/data/gempabumi) mewajibkan pencantuman BMKG sebagai sumber dan membatasi 60 permintaan per menit per IP. [Ketentuan penggunaannya](https://www.bmkg.go.id/ketentuan-penggunaan), diperiksa 1 Januari 2027, membolehkan akses otomatis lewat Laman Data Terbuka, tetapi juga mewajibkan izin tertulis untuk integrasi ke aplikasi pihak ketiga. Batas antara keduanya perlu ditanyakan ke BMKG, jadi fiturnya mati di versi publik sampai ada jawaban. Saat aktif, tampilkan "Sumber: BMKG", tautan ke halaman asli, dan isi data secara utuh.
- **USGS:** dicantumkan sebagai sumber katalog.
- **Garis pantai, font, dan aset 3D:** lisensinya dicatat di `ATTRIBUTION.md` saat aset masuk repositori.
