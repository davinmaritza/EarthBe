# Panduan logo EarthBe

Lambangnya huruf E dari tiga lapisan batu yang bergeser di sepanjang patahan. Lapisan tengah berwarna, seperti lapisan terang yang terputus di cerita situs.

![Logo EarthBe](earthbe-horizontal-color.svg)

## Berkas

Nama berkas mengikuti pola `earthbe-<susunan>-<warna>.svg`.

| Susunan | Dipakai untuk |
|---|---|
| `horizontal` | Pilihan utama: dokumen, poster, slide |
| `stacked` | Ruang sempit atau hampir persegi |
| `symbol` | Foto profil, ikon, tempat yang sudah menyebut EarthBe |
| `wordmark` | Saat lambangnya sudah tampil di dekatnya |
| `symbol-small` | Ukuran 16 sampai 32 px saja |

| Warna | Latar |
|---|---|
| `color` | Terang |
| `reversed` | Gelap |
| `black` | Cetak satu warna di latar terang |
| `white` | Satu warna di latar gelap atau oranye |

Ikon situs ada di `web/static/` dan dibuat ulang dengan `node scripts/icons.mjs` dari folder `web`. Lambang di menu situs ada di `web/src/lib/components/Logo.svelte`.

## Warna

| Nama | HEX | RGB | Peran |
|---|---|---|---|
| Ink | `#17140F` | 23, 20, 15 | Logo di latar terang |
| Paper | `#F4F1EA` | 244, 241, 234 | Logo di latar gelap, atau latar terang |
| Magma | `#B23A0E` | 178, 58, 14 | Lapisan tengah di latar terang |
| Ember | `#F0803C` | 240, 128, 60 | Lapisan tengah di latar gelap |
| Basalt | `#211D18` | 33, 29, 24 | Latar gelap |

Untuk cetak, cocokkan warnanya dengan contoh cetak dari percetakan. Nilai CMYK dan Pantone belum ditetapkan.

## Ruang dan ukuran

- Sisakan ruang kosong di semua sisi, minimal setebal satu lapisan lambang. Ukurannya ikut membesar bersama logo.
- Lebar terkecil susunan `horizontal`: 96 px di layar, 25 mm di cetakan.
- Di bawah 32 px, pakai `symbol-small`.

## Jangan

- Mengubah proporsi, memutar, atau meluruskan patahannya.
- Mewarnai lapisan lain, atau memakai warna di luar tabel.
- Menambah bayangan, garis tepi, atau gradasi.
- Menaruh logo di atas foto yang ramai tanpa bidang polos di belakangnya.
- Mengetik ulang nama EarthBe sebagai pengganti `wordmark`.

## Huruf

Nama EarthBe dibuat dari Source Serif 4 SemiBold (SIL Open Font License 1.1) dan sudah menjadi bentuk, jadi hurufnya tidak perlu dipasang.

## Status

Kemiripan dengan merek terdaftar belum diperiksa. Periksa dulu sebelum logo didaftarkan atau dipakai untuk usaha.
