# ALPR and Atlas agency layer data (saved copies)

Served as plain static files. The SURVEILLANCE layers read them from this folder; the browser never calls
Overpass, the EFF Atlas or any camera map. Ported from Lee Quessenberry's PR #453.

`cameras.json.gz`: OpenStreetMap nodes and ways tagged `man_made=surveillance` + `surveillance:type=ALPR`
(US only), gzipped (the page unzips it in the browser). (c) OpenStreetMap contributors, **ODbL 1.0**: this
derived file stays open under ODbL. It holds each camera's fixed public position and equipment tags only; no
OSM editor names. `asOf` is the OpenStreetMap database time of the fetch.

`cctv-cameras.json.gz`: OpenStreetMap nodes and ways tagged `man_made=surveillance`, **leaving out**
`surveillance:type=ALPR` (those are in `cameras.json.gz`), US only, gzipped. (c) OpenStreetMap contributors,
**ODbL 1.0**: this derived file stays open under ODbL. It holds each camera's fixed public position and its
equipment tags only (`surveillance`, `surveillance:type`, `surveillance:zone`, `camera:type`, `operator`); the
query asks Overpass for no editor names, user ids or changesets. Camera pins are never grouped; zoomed in, only
the pins in view are drawn. `asOf` is the OpenStreetMap database time of the fetch.

`speed-cameras.json.gz`: OpenStreetMap nodes tagged `highway=speed_camera`, plus nodes and relations tagged
`enforcement=maxspeed` or `enforcement=traffic_signals`, US only, gzipped. Ways are not included. (c) OpenStreetMap
contributors, **ODbL 1.0**: this derived file stays open under ODbL. It holds each camera's fixed public position
and only the type (speed or red-light), `maxspeed` and `direction` tags. A relation is stored at its centre.
The query asks Overpass for no editor names, user ids or changesets. Pins are never grouped. `asOf` is the
OpenStreetMap database time of the fetch.

`agencies.json`, `cell-site-simulators.json`, `face-recognition.json` and nine more: agencies the EFF Atlas of
Surveillance lists with automated license plate readers, cell-site simulators, face recognition and the technologies
below. Atlas of Surveillance, Electronic Frontier Foundation and the Reynolds School of Journalism, University of
Nevada, Reno, **CC BY 4.0**. A point is the agency's city or county centre (US Census Gazetteer, public domain),
never a device, camera or facility. Each file holds agency name, kind, vendor names (if any), place and the
centre point only: no summaries, no news links, no people.

| Layer in the SURVEILLANCE category | File | Atlas "Technology" value |
| --- | --- | --- |
| ALPR Agencies | `agencies.json` | Automated License Plate Readers |
| Cell-Site Simulator Agencies | `cell-site-simulators.json` | Cell-site Simulator |
| Face Recognition Agencies | `face-recognition.json` | Face Recognition |
| Body-worn Cameras | `body-worn-cameras.json` | Body-worn Cameras |
| Police Drones | `drones.json` | Drones |
| Investigative Platforms | `investigative-platforms.json` | Third-party Investigative Platforms |
| Camera Registries | `camera-registries.json` | Camera Registry |
| Real-Time Crime Centers | `real-time-crime-centers.json` | Real-Time Crime Center |
| Gunshot Detection | `gunshot-detection.json` | Gunshot Detection |
| Predictive Policing | `predictive-policing.json` | Software-Directed Policing |
| Video Analytics | `video-analytics.json` | Video Analytics |
| Fusion Centers | `fusion-centers.json` | Fusion Center |

Counts are agencies (one per agency and state), not Atlas rows: an agency the Atlas lists twice counts once, and a few
rows whose city or county is not in the Census Gazetteer are left off the map.

All of it is community-mapped / agency-listed and incomplete; a blank area does not mean there is nothing there.

## Stage (FrankenPHP poller)

On the stage app the server poller refreshes the plate-reader cameras at most once a day and the ALPR
agencies at most once a week (deploy/frankenphp/alpr/alpr_run.py, started by alpr-lib.php). The page reads
them from `/api/alpr/cameras` and `/api/alpr/agencies`; `data/alpr-*.json` on the volume wins, and the baked
`cameras.json` / `agencies.json` here are the first copy. Cell-site simulator and face recognition agencies are
read straight from the saved files in this folder.

## Refreshing

A weekly GitHub Actions job ("Refresh SURVEILLANCE data") runs every Sunday at 4:17 AM CT
in winter (5:17 AM CT in summer). It uses the same fetchers as below (ALPR, CCTV, and speed and red-light cameras from Overpass, one request at a time), refuses to commit if a
fetch fails or any layer's count drops more than 20%, does nothing when the data is unchanged, opens a pull request for the data (production requires one), merges it, and then
dispatches the usual "Deploy production FTP" workflow so the files go live. You can also run
it by hand from the Actions tab.

To refresh locally from the repo root:

    python3 scripts/alpr/refresh_prod_data.py
    # python3 scripts/alpr/refresh_prod_data.py --force   # write files even if only timestamps changed

That script is polite to Overpass, pulls the public Atlas CSV once, writes only the files the
live site reads (the ALPR, CCTV, and speed and red-light camera files, and the twelve agency files), and deletes the extra `.json.gz` twins that `alpr_atlas.py` would otherwise leave
next to the agency files.
