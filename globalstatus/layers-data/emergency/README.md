# Emergency services pin layers (saved copies)

Served as plain static files. The EMERGENCY SERVICES layers read them from this folder. The browser never calls Overpass.

`emergency-sirens.json.gz`: OpenStreetMap nodes, ways and relations tagged `emergency=siren`, United States only, gzipped (the page unzips it in the browser). A way or relation is stored at its centre. (c) OpenStreetMap contributors, **ODbL 1.0**: this derived file stays open under ODbL. It holds each siren's fixed public position and only the `siren:type`, `siren:purpose` and `operator` tags. The query asks Overpass for no editor names, user ids or changesets. Pins are never grouped. `asOf` is the OpenStreetMap database time of the fetch.

Community-mapped and incomplete. A blank area does not mean there is no siren.

`ambulance-stations.json.gz`: OpenStreetMap nodes, ways and relations tagged `emergency=ambulance_station`, United States only, gzipped (the page unzips it in the browser). A way or relation is stored at its centre. (c) OpenStreetMap contributors, **ODbL 1.0**: this derived file stays open under ODbL. It holds each station's fixed public position and only the `name` and `operator` tags. The query asks Overpass for no editor names, user ids or changesets. Pins are never grouped. `asOf` is the OpenStreetMap database time of the fetch.

Community-mapped and incomplete. A blank area does not mean there is no station.

`jails-prisons.json.gz`: OpenStreetMap nodes, ways and relations tagged `amenity=prison`, United States only, gzipped (the page unzips it in the browser). A way or relation is stored at its centre. (c) OpenStreetMap contributors, **ODbL 1.0**: this derived file stays open under ODbL. It holds each facility's fixed public position and only the `name` and `operator` tags. The query asks Overpass for no editor names, user ids or changesets. Pins are never grouped. `asOf` is the OpenStreetMap database time of the fetch.

Community-mapped and incomplete. A blank area does not mean there is no facility.
