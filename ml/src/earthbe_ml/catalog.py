"""Mengunduh katalog gempa USGS untuk pelatihan.

Jalankan: uv run python -m earthbe_ml.catalog
"""

import argparse
import csv
import io
import os
import time
import urllib.error
import urllib.parse
import urllib.request
from collections.abc import Callable
from datetime import UTC, datetime
from pathlib import Path

from earthbe_ml.grid import LAT_MAX, LAT_MIN, LON_MAX, LON_MIN

URL = "https://earthquake.usgs.gov/fdsnws/event/1/query"
LIMIT = 20_000
FIELDS = ["id", "time", "lat", "lon", "depth_km", "magnitude", "mag_type", "place", "status"]

# M5+ stabil sejak 1976. M4,5+ baru dipakai untuk fitur, mulai 1989.
M5_START = datetime(1976, 1, 1, tzinfo=UTC)
M45_START = datetime(1989, 1, 1, tzinfo=UTC)

type Event = dict[str, object]
type FetchText = Callable[[datetime, datetime], str]


def collect[Row: dict](
    start: datetime,
    end: datetime,
    fetch: Callable[[datetime, datetime], list[Row]],
    limit: int = LIMIT,
) -> list[Row]:
    """Mengambil semua gempa. Rentang yang hasilnya menyentuh batas dibagi dua."""
    events = fetch(start, end)
    if len(events) < limit:
        return events
    middle = start + (end - start) / 2
    if middle in (start, end):
        raise RuntimeError(f"rentang {start} sampai {end} tidak bisa dipecah lagi")
    halves = collect(start, middle, fetch, limit) + collect(middle, end, fetch, limit)
    # Kedua ujung rentang USGS termasuk, jadi gempa tepat di tengah muncul dua kali.
    return list({event["id"]: event for event in halves}.values())


def parse_csv(text: str) -> list[Event]:
    return _parse(_read(text))


def _read(text: str) -> list[dict[str, str]]:
    return list(csv.DictReader(io.StringIO(text)))


def _parse(rows: list[dict[str, str]]) -> list[Event]:
    return [
        {
            "id": row["id"],
            "time": datetime.fromisoformat(row["time"]),
            "lat": float(row["latitude"]),
            "lon": float(row["longitude"]),
            "depth_km": float(row["depth"]) if row["depth"] else None,
            "magnitude": float(row["mag"]),
            "mag_type": row["magType"],
            "place": row["place"],
            "status": row["status"],
        }
        for row in rows
        if row["mag"] and row["type"] == "earthquake"
    ]


def collect_events(
    start: datetime, end: datetime, fetch_text: FetchText, limit: int = LIMIT
) -> list[Event]:
    """Seperti `collect`, untuk sumber CSV.

    Batas diperiksa pada baris mentah. Bila penyaringan dilakukan lebih dulu, respons
    yang terpotong bisa tampak lengkap.
    """
    return _parse(collect(start, end, lambda a, b: _read(fetch_text(a, b)), limit))


def _download(url: str, attempts: int = 4) -> str:
    for attempt in range(attempts):
        try:
            with urllib.request.urlopen(url, timeout=120) as response:
                return response.read().decode("utf-8")
        except (urllib.error.URLError, TimeoutError) as error:
            permanent = isinstance(error, urllib.error.HTTPError) and error.code < 429
            if permanent or attempt == attempts - 1:
                raise
            time.sleep(2**attempt)
    raise AssertionError("tidak tercapai")


def usgs_fetch(min_magnitude: float) -> FetchText:
    def fetch(start: datetime, end: datetime) -> str:
        query = {
            "format": "csv",
            "starttime": start.strftime("%Y-%m-%dT%H:%M:%S.%f"),
            "endtime": end.strftime("%Y-%m-%dT%H:%M:%S.%f"),
            "minmagnitude": min_magnitude,
            "eventtype": "earthquake",
            "minlatitude": LAT_MIN,
            "maxlatitude": LAT_MAX,
            "minlongitude": LON_MIN,
            "maxlongitude": LON_MAX,
            "orderby": "time-asc",
            "limit": LIMIT,
        }
        return _download(f"{URL}?{urllib.parse.urlencode(query)}")

    return fetch


def save(events: list[Event], path: Path) -> None:
    """Menulis lewat berkas sementara supaya unduhan yang gagal tidak merusak data lama."""
    path.parent.mkdir(parents=True, exist_ok=True)
    temporary = path.with_suffix(".tmp")
    with temporary.open("w", encoding="utf-8", newline="") as file:
        writer = csv.DictWriter(file, FIELDS)
        writer.writeheader()
        writer.writerows({**e, "time": e["time"].isoformat()} for e in events)
    os.replace(temporary, path)


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--until", default="2027-01-01", help="tanggal akhir UTC")
    parser.add_argument("--out", type=Path, default=Path(__file__).parents[3] / "data/catalog.csv")
    args = parser.parse_args()
    until = datetime.fromisoformat(args.until).replace(tzinfo=UTC)

    events = collect_events(M5_START, M45_START, usgs_fetch(5.0)) + collect_events(
        M45_START, until, usgs_fetch(4.5)
    )
    unique = {event["id"]: event for event in events}
    save(sorted(unique.values(), key=lambda e: (e["time"], e["id"])), args.out)
    print(f"{len(unique)} gempa disimpan di {args.out}")


if __name__ == "__main__":
    main()
