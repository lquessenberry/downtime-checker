# Tornado Simulator calibration

Rebuilds `globalstatus/sims/tornado.json`. Run from this folder.

1. Download `1950-2025_actual_tornadoes.csv` from the NOAA Storm Prediction Center (Severe Weather
   Database files) and save it here as `spc_1950_2025.csv`. Do not commit it.
2. `python3 exposure.py 2007` → `exposure_2007.json` (people in each tornado's path from NASA SEDAC GPW v4;
   about 7,300 lookups, 4 at a time, ~45 min; re-run failed lookups if any).
3. `python3 calib.py exposure_2007.json` → `calib_raw.json` and printed rates per EF.
4. `python3 build_json.py ../../../globalstatus/sims/tornado.json` (uses `tune.json`).
5. `python3 cases.py ../../../globalstatus/sims/tornado.json` → Joplin, Moore and Mayfield checks.
