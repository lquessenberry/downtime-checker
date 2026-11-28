#!/bin/bash
# Run from the clone. If Gatekeeper blocks the file, right-click it and choose Open once.
HERE="$(cd "$(dirname "$0")" && pwd)"
ROOT="$HERE"
while [ ! -f "$ROOT/globalstatus/data-sim/catalog.json" ] && [ "$ROOT" != "/" ]; do
  ROOT="$(dirname "$ROOT")"
done
export PYTHONPATH="$ROOT/tools/sim-data-launcher${PYTHONPATH:+:$PYTHONPATH}"
exec python3 -m sim_data_launcher gui
