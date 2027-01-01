# Web EarthBe

SvelteKit statis dengan Three.js. Jalankan semua perintah dari folder `web/`.

| Perintah | Guna |
|---|---|
| `pnpm install` | Memasang paket |
| `pnpm dev` | Server pengembangan di `http://localhost:5173` |
| `pnpm dev --host` | Sama, dan bisa dibuka dari ponsel di Wi-Fi yang sama |
| `pnpm test` | Uji unit |
| `pnpm check` | Periksa tipe |
| `pnpm build` | Situs statis ke `build/` |
| `pnpm test:e2e` | Uji di Chrome terhadap hasil `pnpm build`, dengan API tiruan |
| `node scripts/measure.mjs` | Mengukur LCP dan waktu API. Syaratnya tertulis di berkas itu |
| `node scripts/fps.mjs` | Mengukur kelancaran cerita dan globe |

Globe membutuhkan API. Cara menjalankannya ada di `docs/TECH_SPEC.md` bagian 7. Alamat API lain bisa diatur lewat `PUBLIC_API_URL`.

Semua teks ada di `src/lib/i18n/`. Halaman metode membaca `models/metadata.json` saat situs dibangun, jadi bangun ulang situs setelah melatih model.

Garis pantai di `src/lib/data/coast.json` dibuat dengan `node scripts/coast.mjs`.

Tambahkan `?ukur` pada alamat untuk menampilkan fps dan jumlah segitiga.

Gambar di README utama diambil dengan `node scripts/screenshots.mjs`. Gambar pratinjau tautan dan gambar batu di `static/` dibuat dengan `node scripts/previews.mjs`.

Sel dan rentang waktu tersimpan di alamat, misalnya `/peta?cell=r05c12&days=7`, jadi tautannya bisa dibagikan. Server hosting perlu menyajikan `404.html` untuk alamat yang tidak ada.
