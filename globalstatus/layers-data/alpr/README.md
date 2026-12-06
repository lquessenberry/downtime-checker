# ALPR and Atlas agency layer data (saved copies)

Served as plain static files. The SURVEILLANCE layers read them from this folder; the browser never calls
Overpass, the EFF Atlas or any camera map. Ported from Lee Quessenberry's PR #453.

`cameras.json.gz`: OpenStreetMap nodes and ways tagged `man_made=surveillance` + `surveillance:type=ALPR`
(US only), gzipped (the page unzips it in the browser). (c) OpenStreetMap contributors, **ODbL 1.0**: this
derived file stays open under ODbL. It holds each camera's fixed public position and equipment tags only; no
OSM editor names. `asOf` is the OpenStreetMap database time of the fetch.

`agencies.json`, `cell-site-simulators.json`, `face-recognition.json`: agencies the EFF Atlas of Surveillance lists
with automated license plate readers, cell-site simulators and face recognition. Atlas of Surveillance,
Electronic Frontier Foundation and the Reynolds School of Journalism, University of Nevada, Reno, **CC BY 4.0**.
A point is the agency's city or county centre (US Census Gazetteer, public domain), never a device or camera.

All of it is community-mapped / agency-listed and incomplete; a blank area does not mean there is nothing there.

## Stage (FrankenPHP poller)

On the stage app the server poller refreshes the plate-reader cameras at most once a day and the ALPR
agencies at most once a week (deploy/frankenphp/alpr/alpr_run.py, started by alpr-lib.php). The page reads
them from `/api/alpr/cameras` and `/api/alpr/agencies`; `data/alpr-*.json` on the volume wins, and the baked
`cameras.json` / `agencies.json` here are the first copy. Cell-site simulator and face recognition agencies are
read straight from the saved files in this folder.

## Refreshing by hand

From the repo root, with `GS_US_STATES=globalstatus/geo/us-states.json`:

    python3 deploy/frankenphp/alpr/alpr_fetch.py /tmp/cameras.json $GS_US_STATES        # about 10 minutes, polite
    gzip -9 -n -c /tmp/cameras.json > globalstatus/layers-data/alpr/cameras.json.gz
    curl -sSL -o /tmp/atlas.csv https://www.atlasofsurveillance.org/download.csv
    A=deploy/frankenphp/alpr; D=globalstatus/layers-data/alpr
    python3 $A/alpr_atlas.py $D/agencies.json $A/gaz.json.gz /tmp/atlas.csv
    python3 $A/alpr_atlas.py $D/cell-site-simulators.json $A/gaz.json.gz /tmp/atlas.csv --tech "Cell-site Simulator" --kind cellsite-agencies
    python3 $A/alpr_atlas.py $D/face-recognition.json $A/gaz.json.gz /tmp/atlas.csv --tech "Face Recognition" --kind face-agencies

Delete the `.json.gz` twins that `alpr_atlas.py` writes next to its output; only `cameras.json.gz` is served.
