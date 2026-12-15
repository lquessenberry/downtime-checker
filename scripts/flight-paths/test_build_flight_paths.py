#!/usr/bin/env python3
"""Fixture tests for the flight-paths builder. Does not read the 49,090-row file."""

import json
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import build_flight_paths as b


class ParseMergeTests(unittest.TestCase):
    def test_merge_directions_and_drop_bad_rows(self):
        airports = {
            "AAA": _ap("AAA", "Alpha", "A City", "US", 40.0, -74.0, 500),
            "BBB": _ap("BBB", "Bravo", "B City", "GB", 51.5, -0.5, 100),
            "CCC": _ap("CCC", "Charlie", "C City", "JP", 35.0, 140.0, 10),
        }
        rows = [
            {"a": "AAA", "b": "BBB", "lat1": 40, "lon1": -74, "lat2": 51.5, "lon2": -0.5, "km": 5500},
            {"a": "BBB", "b": "AAA", "lat1": 51.5, "lon1": -0.5, "lat2": 40, "lon2": -74, "km": 5500},
            {"a": "AAA", "b": "CCC", "lat1": 40, "lon1": -74, "lat2": 35, "lon2": 140, "km": 10000},
            {"a": "AAA", "b": "AAA", "lat1": 40, "lon1": -74, "lat2": 40, "lon2": -74, "km": 0},
        ]
        # Same-airport rows are dropped by the CSV loader. merge_routes assumes
        # they are already gone, so this list has only the three kept rows.
        routes, unknown, degenerate = b.merge_routes(rows[:3], airports)
        self.assertEqual(unknown, [])
        self.assertEqual(degenerate, 0)
        self.assertEqual(len(routes), 2)
        both = next(r for r in routes if r["a"] in ("AAA", "BBB") and r["b"] in ("AAA", "BBB"))
        self.assertEqual(both["flags"] & b.FLAG_ONEWAY, 0)
        self.assertEqual((both["a"], both["b"]), ("AAA", "BBB"))
        one = next(r for r in routes if "CCC" in (r["a"], r["b"]))
        self.assertEqual(one["flags"] & b.FLAG_ONEWAY, b.FLAG_ONEWAY)
        self.assertEqual((one["a"], one["b"]), ("AAA", "CCC"))
        self.assertGreater(one["km"], 8000)

    def test_csv_loader_drops_bad_and_same(self):
        text = (
            "from_iata,to_iata,from_latitude,from_longitude,to_latitude,to_longitude,distance_km,as_of\n"
            "AAA,BBB,40.0,-74.0,51.5,-0.45,5500,2026-11-27\n"
            "BBB,AAA,51.5,-0.45,40.0,-74.0,5500,2026-11-27\n"
            "AAA,AAA,40.0,-74.0,40.0,-74.0,0,2026-11-27\n"
            ",BBB,40.0,-74.0,51.5,-0.45,1,2026-11-27\n"
            "AAA,BBB,999,-74.0,51.5,-0.45,1,2026-11-27\n"
            "AA,BBB,40,-74,51.5,-0.45,1,2026-11-27\n"
        )
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "routes.csv"
            path.write_text(text, encoding="utf-8")
            rows, dropped, as_of = b.load_routes_csv(path)
        self.assertEqual(as_of, "2026-11-27")
        self.assertEqual(dropped["rows"], 6)
        self.assertEqual(dropped["same"], 1)
        self.assertEqual(dropped["bad"], 3)
        self.assertEqual(len(rows), 2)


class TierTests(unittest.TestCase):
    def test_tier_boundaries(self):
        self.assertEqual(b.tier_for(0, 80), 1)
        self.assertEqual(b.tier_for(49, 400), 1)
        self.assertEqual(b.tier_for(50, 90), 2)
        self.assertEqual(b.tier_for(100, 150), 3)
        self.assertEqual(b.tier_for(200, 400), 4)
        self.assertEqual(b.tier_for(500, 900), 5)
        self.assertEqual(b.tier_for(10 ** 6, 3), 1)

    def test_hub_flag_is_both_ends_in_top_50(self):
        busy = {
            "AAA": _ap("AAA", "AAA", "", "US", 10.0, 20.0, 5000),
            "BBB": _ap("BBB", "BBB", "", "US", 11.0, 20.0, 4900),
            "CCC": _ap("CCC", "CCC", "", "US", 30.0, 40.0, 1),
        }
        # Fill the top-50 list so CCC, with the smallest weekly count, ranks past it.
        for i in range(55):
            code = "Q%02d" % i
            busy[code] = _ap(code, code, "", "US", -20.0, float(i) - 30.0, 100)
        rows = [
            {"a": "AAA", "b": "BBB", "lat1": 10, "lon1": 20, "lat2": 11, "lon2": 20, "km": 100},
            {"a": "BBB", "b": "AAA", "lat1": 11, "lon1": 20, "lat2": 10, "lon2": 20, "km": 100},
            {"a": "AAA", "b": "CCC", "lat1": 10, "lon1": 20, "lat2": 30, "lon2": 40, "km": 3000},
            {"a": "CCC", "b": "AAA", "lat1": 30, "lon1": 40, "lat2": 10, "lon2": 20, "km": 3000},
        ]
        routes, _u, _d = b.merge_routes(rows, busy)
        hub = next(r for r in routes if set((r["a"], r["b"])) == {"AAA", "BBB"})
        spoke = next(r for r in routes if "CCC" in (r["a"], r["b"]))
        self.assertTrue(hub["flags"] & b.FLAG_HUB)
        self.assertFalse(spoke["flags"] & b.FLAG_HUB)
        self.assertEqual(spoke["tier"], 1)


class GreatCircleTests(unittest.TestCase):
    def test_short_route_is_endpoints_only(self):
        pts, dist = b.great_circle_points(40.0, -74.0, 40.5, -73.5)
        self.assertLess(dist, 200)
        self.assertEqual(len(pts), 2)

    def test_midpoint_lies_on_the_great_circle(self):
        lat1, lon1 = 51.47, -0.4543
        lat2, lon2 = 40.6398, -73.7789
        pts, dist = b.great_circle_points(lat1, lon1, lat2, lon2)
        self.assertGreater(dist, 5400)
        self.assertLess(dist, 5700)
        self.assertGreater(len(pts), 10)
        mid = pts[len(pts) // 2]
        # The great circle bows north of either endpoint.
        self.assertGreater(mid[1], 52.0)
        for lon, lat in pts:
            self.assertLess(_cross_track_km(lat, lon, lat1, lon1, lat2, lon2), 20.0)
        gaps = [
            b.haversine_km(pts[i][1], pts[i][0], pts[i + 1][1], pts[i + 1][0])
            for i in range(len(pts) - 1)
        ]
        self.assertLess(max(gaps), 200.0)
        self.assertGreater(max(gaps), 100.0)

    def test_over_the_pole_is_not_the_parallel(self):
        pts, dist = b.great_circle_points(89.0, 0.0, 89.0, 180.0)
        self.assertLess(dist, 400)
        mid_lat = max(lat for _lon, lat in pts)
        self.assertGreater(mid_lat, 89.5)

    def test_antimeridian_split(self):
        pts, _dist = b.great_circle_points(0.0, 170.0, 0.0, -170.0)
        segs = b.split_antimeridian(pts)
        self.assertGreaterEqual(len(segs), 2)
        flat = b.encode_segments(segs)
        self.assertGreaterEqual(len(flat), 2)
        # The two sides meet on the ±180 meridian, not by jumping across the map.
        joined = []
        for seg in flat:
            for i in range(0, len(seg), 2):
                joined.append(seg[i])
        self.assertIn(180000, joined)
        self.assertIn(-180000, joined)
        for seg in flat:
            for i in range(0, len(seg) - 2, 2):
                self.assertLessEqual(abs(seg[i + 2] - seg[i]), 180000)

    def test_ordinary_route_is_one_segment(self):
        pts, _dist = b.great_circle_points(51.47, -0.45, 40.64, -73.78)
        segs = b.split_antimeridian(pts)
        self.assertEqual(len(segs), 1)

    def test_coordinates_round_to_3_decimals(self):
        pts, _dist = b.great_circle_points(51.4704, -0.4543, 40.6398, -73.7789)
        flat = b.encode_segments(b.split_antimeridian(pts))
        for seg in flat:
            for value in seg:
                self.assertEqual(value, int(value))
                self.assertLessEqual(abs(value), 180000)


class OpenFlightsAndPackTests(unittest.TestCase):
    def test_airline_join_caps_at_eight(self):
        with tempfile.TemporaryDirectory() as tmp:
            tmp = Path(tmp)
            airports = tmp / "airports.dat"
            airlines = tmp / "airlines.dat"
            routes = tmp / "routes.dat"
            airports.write_text(
                '1,"A","A City","United States","AAA","AAAA",40,-74,1,1,"U","Z","airport","x"\n'
                '2,"B","B City","United Kingdom","BBB","BBBB",51,-0.5,1,1,"U","Z","airport","x"\n',
                encoding="utf-8",
            )
            airline_rows = []
            route_rows = []
            for i in range(1, 12):
                airline_rows.append('%d,"Airline %02d",\\N,"%02d","X","C","US","Y"' % (i, i, i))
                route_rows.append("%02d,%d,AAA,1,BBB,2,,0,320" % (i, i))
            # A stopover row and a bad row must not appear.
            route_rows.append("01,1,AAA,1,BBB,2,,1,320")
            route_rows.append("01,1,\\N,99,BBB,2,,0,320")
            airlines.write_text("\n".join(airline_rows) + "\n", encoding="utf-8")
            routes.write_text("\n".join(route_rows) + "\n", encoding="utf-8")
            found, skipped = b.load_openflights(routes, airlines, airports)
        shown, extra = found[("AAA", "BBB")]
        self.assertEqual(len(shown), 8)
        self.assertEqual(extra, 3)
        self.assertEqual(shown, sorted(shown))
        self.assertGreaterEqual(skipped, 1)

    def test_pack_schema_and_license(self):
        with tempfile.TemporaryDirectory() as tmp:
            tmp = Path(tmp)
            src = tmp / "src"
            out = tmp / "out"
            src.mkdir()
            (src / "airports.csv").write_text(
                "iata,icao,name,city,country_code,latitude,longitude,nonstop_destinations,"
                "through_only_destinations,countries_served,airlines,weekly_departures,"
                "seasonal_destinations,longest_route_km,as_of,page\n"
                "AAA,AAAA,Alpha Field,A City,US,40.0,-74.0,1,0,1,1,500,0,5500,2026-11-27,x\n"
                "BBB,BBBB,Bravo Field,B City,GB,51.5,-0.45,1,0,1,1,100,0,5500,2026-11-27,x\n",
                encoding="utf-8",
            )
            (src / "routes.csv").write_text(
                "from_iata,to_iata,from_latitude,from_longitude,to_latitude,to_longitude,distance_km,as_of\n"
                "AAA,BBB,40.0,-74.0,51.5,-0.45,5500,2026-11-27\n"
                "BBB,AAA,51.5,-0.45,40.0,-74.0,5500,2026-11-27\n"
                "AAA,AAA,40.0,-74.0,40.0,-74.0,0,2026-11-27\n",
                encoding="utf-8",
            )
            (src / "airlines.dat").write_text(
                '9,"Example Air",\\N,"EX","EXA","EX","US","Y"\n',
                encoding="utf-8",
            )
            (src / "airports.dat").write_text(
                '1,"Alpha","A City","United States","AAA","AAAA",40,-74,1,1,"U","Z","airport","x"\n'
                '2,"Bravo","B City","United Kingdom","BBB","BBBB",51.5,-0.45,1,1,"U","Z","airport","x"\n',
                encoding="utf-8",
            )
            (src / "routes.dat").write_text("EX,9,AAA,1,BBB,2,,0,320\n", encoding="utf-8")
            stats = b.build(src, out, download=False)
            meta = json.loads((out / "meta.json").read_text(encoding="utf-8"))
            self.assertIn("CC BY 4.0", meta["license_text"])
            self.assertIn("ODbL", meta["openflights"]["license_text"])
            self.assertIn("Open Database License", meta["openflights"]["license_text"])
            self.assertEqual(meta["as_of"], "2026-11-27")
            self.assertEqual(meta["counts"]["routes"], 1)
            self.assertEqual(meta["counts"]["dropped_same_airport"], 1)
            self.assertTrue((out / "NOTICE.txt").is_file())
            import gzip
            pack = b.decode_binary(gzip.decompress((out / "routes.bin.gz").read_bytes()))
            self.assertLessEqual((out / "routes.bin.gz").stat().st_size, int(1.5 * 1024 * 1024))
        self.assertEqual(pack["v"], 1)
        self.assertEqual(len(pack["routes"]), 1)
        route = pack["routes"][0]
        self.assertEqual(pack["airports"][route[0]][0], "AAA")
        self.assertEqual(pack["airports"][route[1]][0], "BBB")
        self.assertGreater(route[2], 5000)
        self.assertEqual(route[6], [0])
        self.assertEqual(pack["airlines"][0], "Example Air")
        self.assertEqual(stats["routes"], 1)
        for seg in route[7]:
            self.assertGreaterEqual(len(seg), 4)
            for value in seg:
                self.assertEqual(value, int(round(value)))

    def test_binary_roundtrip_keeps_extended_deltas_and_names(self):
        pack = {
            "v": 1,
            "stepKm": 160,
            "airports": [
                ["AAA", "İstanbul Field", "A City", "US", "NA", 40000, -74000],
                ["BBB", "Bravo", "", "JP", "AS", 35000, 140000],
            ],
            "airlines": ["Example Air"],
            "routes": [[0, 1, 1000, 1, 0, 2, [0], [[170000, 0, -140000, 1000]]]],
        }
        back = b.decode_binary(b.encode_binary(pack))
        self.assertEqual(back["routes"], pack["routes"])
        self.assertEqual(back["airports"][0][1], "İstanbul Field")
        self.assertEqual(back["airports"][1][2], "")
        self.assertEqual(back["stepKm"], 160)


def _ap(iata, name, city, cc, lat, lon, weekly):
    return {
        "iata": iata,
        "name": name,
        "city": city,
        "cc": cc,
        "cont": b.CONTINENT.get(cc, "??"),
        "lat": lat,
        "lon": lon,
        "weekly": weekly,
    }


def _cross_track_km(lat, lon, lat1, lon1, lat2, lon2):
    def ang(a_lat, a_lon, b_lat, b_lon):
        return b.haversine_km(a_lat, a_lon, b_lat, b_lon) / b.EARTH_KM

    def bearing(a_lat, a_lon, b_lat, b_lon):
        p1, p2 = math_rad(a_lat), math_rad(b_lat)
        dl = math_rad(b_lon - a_lon)
        y = math_sin(dl) * math_cos(p2)
        x = math_cos(p1) * math_sin(p2) - math_sin(p1) * math_cos(p2) * math_cos(dl)
        return math_atan2(y, x)

    import math
    math_rad = math.radians
    math_sin = math.sin
    math_cos = math.cos
    math_atan2 = math.atan2
    d13 = ang(lat1, lon1, lat, lon)
    xt = math.asin(max(-1.0, min(1.0, math.sin(d13) * math.sin(bearing(lat1, lon1, lat, lon) - bearing(lat1, lon1, lat2, lon2)))))
    return abs(xt) * b.EARTH_KM


if __name__ == "__main__":
    unittest.main()
