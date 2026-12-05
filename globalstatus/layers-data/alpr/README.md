# ALPR layer data (baked first copy)

`cameras.json`: OpenStreetMap nodes and ways tagged `man_made=surveillance` + `surveillance:type=ALPR`
(US only). (c) OpenStreetMap contributors, **ODbL 1.0**: this derived file stays open under ODbL.
It holds each camera's fixed public position and equipment tags only; no OSM editor names.
`asOf` is the OpenStreetMap database time of the fetch. The server poller replaces it at most once a day
(data/alpr-cameras.json on the volume wins when present).

`agencies.json`: agencies the EFF Atlas of Surveillance lists with automated license plate readers.
Atlas of Surveillance, Electronic Frontier Foundation and the Reynolds School of Journalism, University of
Nevada, Reno, **CC BY 4.0**. A point is the agency's city or county centre (US Census Gazetteer, public domain),
never a camera. Refreshed weekly.

Both are community-mapped / agency-listed and incomplete; a blank area does not mean there are no cameras.
