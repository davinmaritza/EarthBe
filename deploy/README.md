# Memasang EarthBe

| Bagian | Tempat | Alamat |
|---|---|---|
| Situs | Vercel, folder `web` | `https://earthbe.seinsui.cv` |
| API dan peramal | Docker di server | `https://earthbe-api.seinsui.cv`, lewat Cloudflare Tunnel |

Browser meminta data ke `https://earthbe.seinsui.cv/api/v1`, lalu Vercel meneruskannya ke API. Alamat API tidak dibuka langsung oleh browser, karena sebagian penyedia internet memblokir IP Cloudflare yang dipakainya.

Server tidak membuka port baru. Kalau alamatnya berubah, ubah `web/vercel.json` dan `EARTHBE_ALLOWED_ORIGIN` di `compose.yml`.

## Pertama kali

Di server dengan Docker Compose:

```sh
git clone https://github.com/davinmaritza/EarthBe.git /opt/earthbe
cd /opt/earthbe
mkdir -p data
chown -R 10001:10001 data models
docker compose -f deploy/compose.yml build
docker compose -f deploy/compose.yml run --rm forecast python -m earthbe_ml.catalog
docker compose -f deploy/compose.yml up -d
```

Lalu hubungkan alamat publiknya:

1. Buat tunnel baru di dasbor Cloudflare. Arahkan `earthbe-api.seinsui.cv` ke `http://api:8080`.
2. Simpan tokennya di `deploy/.env` sebagai `TUNNEL_TOKEN=<token>`, lalu jalankan `chmod 600 deploy/.env`. Berkas ini tidak masuk git.
3. Jalankan `docker compose -f deploy/compose.yml --profile tunnel up -d`.

Di Vercel, impor repositori dengan Root Directory `web`. Pengaturan lainnya dibaca dari `web/vercel.json`.

## Memperbarui

Vercel menayangkan ulang situs setiap `main` berubah. Di server:

```sh
cd /opt/earthbe
git pull
docker compose -f deploy/compose.yml --profile tunnel up -d --build
```

## Memeriksa

```sh
docker compose -f deploy/compose.yml ps
docker compose -f deploy/compose.yml logs --tail 20 api forecast
curl https://earthbe-api.seinsui.cv/api/v1/health
```

`stale` bernilai `true` berarti datanya terlambat: lebih dari 15 menit untuk gempa, atau 3 jam untuk peluang.
