"""Uji I-11: unduhan yang menyentuh batas dipecah dan tidak kehilangan gempa."""

from datetime import UTC, datetime, timedelta

import pytest

from earthbe_ml.catalog import collect, collect_events, parse_csv

START = datetime(2000, 1, 1, tzinfo=UTC)
END = START + timedelta(days=100)


class FakeUsgs:
    """Meniru USGS: kedua ujung waktu termasuk, hasil dipotong di `limit`."""

    def __init__(self, times, limit):
        self.events = [{"id": f"e{i}", "time": t} for i, t in enumerate(times)]
        self.limit = limit
        self.calls = 0

    def __call__(self, start, end):
        self.calls += 1
        return [e for e in self.events if start <= e["time"] <= end][: self.limit]


def ids(events):
    return [e["id"] for e in events]


def test_small_result_uses_one_request():
    server = FakeUsgs([START + timedelta(days=d) for d in range(5)], limit=10)
    assert ids(collect(START, END, server, limit=10)) == ["e0", "e1", "e2", "e3", "e4"]
    assert server.calls == 1


def test_result_at_the_limit_is_split_without_losing_events():
    times = [START + timedelta(days=90, minutes=m) for m in range(57)]
    server = FakeUsgs(times, limit=10)
    assert ids(collect(START, END, server, limit=10)) == [f"e{i}" for i in range(57)]


def test_event_on_a_split_boundary_appears_once():
    middle = START + (END - START) / 2
    times = [START, START + timedelta(days=1), middle, END]
    server = FakeUsgs(times, limit=4)
    assert ids(collect(START, END, server, limit=4)) == ["e0", "e1", "e2", "e3"]


def test_window_that_cannot_be_split_raises_instead_of_dropping_events():
    server = FakeUsgs([START] * 5, limit=5)
    with pytest.raises(RuntimeError, match="tidak bisa dipecah"):
        collect(START, END, server, limit=5)


def test_skipped_rows_still_count_toward_the_limit():
    header = "time,latitude,longitude,depth,mag,magType,id,updated,place,type,status\n"
    times = [START + timedelta(days=day) for day in range(6)]

    def line(i):
        magnitude = "" if i == 0 else "4.6"
        return f"{times[i].isoformat()},-2,138,10,{magnitude},mb,e{i},,Papua,earthquake,reviewed\n"

    def server(start, end):
        return header + "".join([line(i) for i, t in enumerate(times) if start <= t <= end][:5])

    assert ids(collect_events(START, END, server, limit=5)) == ["e1", "e2", "e3", "e4", "e5"]


def test_csv_is_parsed_and_events_without_magnitude_are_skipped():
    text = (
        "time,latitude,longitude,depth,mag,magType,id,updated,place,type,status\n"
        '2026-12-31T11:37:02.123Z,-1.9,138.18,10,5.4,mww,us1,2027-01-01T00:00:00.000Z,"Papua, Indonesia",earthquake,reviewed\n'
        "2026-12-31T12:00:00.000Z,-2,138,,,mb,us2,2027-01-01T00:00:00.000Z,Papua,earthquake,automatic\n"
    )
    events = parse_csv(text)
    assert ids(events) == ["us1"]
    assert events[0]["time"] == datetime(2026, 12, 31, 11, 37, 2, 123000, tzinfo=UTC)
    assert (events[0]["lat"], events[0]["lon"]) == (-1.9, 138.18)
    assert events[0]["place"] == "Papua, Indonesia"


def test_missing_depth_is_kept_as_none():
    text = (
        "time,latitude,longitude,depth,mag,magType,id,updated,place,type,status\n"
        "2026-12-31T12:00:00.000Z,-2,138,,4.6,mb,us2,2027-01-01T00:00:00.000Z,Papua,earthquake,automatic\n"
    )
    assert parse_csv(text)[0]["depth_km"] is None


def test_non_earthquakes_are_skipped():
    text = (
        "time,latitude,longitude,depth,mag,magType,id,updated,place,type,status\n"
        "2026-12-31T12:00:00.000Z,-2,138,0,4.6,mb,us2,2027-01-01T00:00:00.000Z,Papua,mining explosion,reviewed\n"
    )
    assert parse_csv(text) == []
