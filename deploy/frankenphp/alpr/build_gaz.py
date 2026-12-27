#!/usr/bin/env python3
"""Build gaz.json.gz from the US Census Bureau Gazetteer files (public domain):
2024_Gaz_place_national.txt and 2024_Gaz_counties_national.txt
(https://www2.census.gov/geo/docs/maps-data/data/gazetteer/2024_Gazetteer/).
Used only to put an agency's city or county on the map. Usage: build_gaz.py PLACE.txt COUNTY.txt OUT.json.gz
"""
import csv
import gzip
import json
import sys

sys.path.insert(0, __file__.rsplit("/", 1)[0])
from alpr_atlas import norm_place, norm_county  # noqa: E402


def rows(path):
    with open(path, encoding="utf-8-sig", newline="") as f:
        rd = csv.reader(f, delimiter="\t")
        head = [h.strip() for h in next(rd)]
        for r in rd:
            yield dict(zip(head, [x.strip() for x in r]))


def main(a):
    places, counties = {}, {}
    for r in rows(a[1]):
        k = r["USPS"] + "|" + norm_place(r["NAME"])
        places.setdefault(k, []).append([round(float(r["INTPTLAT"]), 4), round(float(r["INTPTLONG"]), 4)])
    for r in rows(a[2]):
        counties[r["USPS"] + "|" + norm_county(r["NAME"])] = [round(float(r["INTPTLAT"]), 4), round(float(r["INTPTLONG"]), 4)]
    doc = {"source": "US Census Bureau 2024 Gazetteer (public domain)", "places": places, "counties": counties}
    with gzip.open(a[3], "wt", encoding="utf-8", compresslevel=9) as f:
        json.dump(doc, f, separators=(",", ":"))
    print(len(places), "place names", len(counties), "counties")


if __name__ == "__main__":
    main(sys.argv)
