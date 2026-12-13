#!/usr/bin/env bash
# Throwaway install test: fresh SQLite site, enable gs_core, run the seed migrations,
# then hit JSON:API. Nothing here touches globalstatus/** or any deployed service.
# Usage (from cms/):  composer install && scripts/install-test.sh
set -euo pipefail
cd "$(dirname "$0")/.."
DRUSH=vendor/bin/drush
chmod -R u+w web/sites/default 2>/dev/null || true
rm -f web/sites/default/settings.php private/gs-test.sqlite
rm -rf web/sites/default/files
mkdir -p private
$DRUSH site:install minimal --db-url="sqlite://localhost/$PWD/private/gs-test.sqlite" \
  --site-name="Global Status CMS (test)" --account-pass="$(openssl rand -hex 16)" -y >/dev/null 2>&1
echo "site:install ok"
$DRUSH en gs_core -y >/dev/null 2>&1
echo "gs_core enabled"
# Admin UX: gs_admin theme as admin theme, gestures, media library widgets.
$DRUSH en gs_admin_ux -y >/dev/null 2>&1
echo "gs_admin_ux enabled, admin theme: $($DRUSH config:get system.theme admin --format=string 2>/dev/null)"
# Search API fills /admin/config/search (core Search stays off; simple_oauth stays off).
$DRUSH en search_api search_api_db -y >/dev/null 2>&1
echo "search_api + search_api_db enabled"
$DRUSH en gs_tours -y >/dev/null 2>&1
echo "gs_tours enabled"
$DRUSH migrate:import --group=gs_seed --execute-dependencies 2>&1 | grep -v -i password | tail -20
$DRUSH migrate:status --group=gs_seed --fields=id,total,imported,unprocessed
# Wiring: endpoints, jobs, streams, playlists, basemaps, flags, UI text, grid targets, resources, feeds.
$DRUSH en gs_wiring -y >/dev/null 2>&1
$DRUSH migrate:import --group=gs_wiring --execute-dependencies 2>&1 | grep -E "Processed" | sed "s/.*Processed/Processed/"
$DRUSH php:script scripts/drush/link-licenses.php
# Wiki, help articles, private tickets (gs_privacy node grants).
$DRUSH en gs_support -y >/dev/null 2>&1
$DRUSH php:eval 'if (node_access_needs_rebuild()) { node_access_rebuild(); }' >/dev/null 2>&1
$DRUSH migrate:import --group=gs_support 2>&1 | grep -E "Processed" | sed "s/.*Processed/Processed/"
# CRM, inbound funnel, ABM (no seed: personal data is never committed).
$DRUSH en gs_crm -y >/dev/null 2>&1
$DRUSH php:eval 'if (node_access_needs_rebuild()) { node_access_rebuild(); }' >/dev/null 2>&1
echo "gs_crm enabled"
# Billing: test/manual/Stripe (test-mode) payment methods; seed test pricing plans (no --update).
$DRUSH en gs_billing -y >/dev/null 2>&1
$DRUSH php:eval 'if (node_access_needs_rebuild()) { node_access_rebuild(); }' >/dev/null 2>&1
$DRUSH migrate:import --group=gs_billing --execute-dependencies 2>&1 | grep -E "Processed" | sed "s/.*Processed/Processed/" || true
echo "gs_billing enabled"
# Marketing: landing pages, content calendar, sitemap, funnel dashboard (no seed).
$DRUSH en gs_marketing -y >/dev/null 2>&1
$DRUSH php:eval 'if (node_access_needs_rebuild()) { node_access_rebuild(); }' >/dev/null 2>&1
echo "gs_marketing enabled"
# Personas: private persona bundle, persona tags, seed (needs wiki, kb, landings above).
$DRUSH en gs_persona -y >/dev/null 2>&1
$DRUSH php:eval 'if (node_access_needs_rebuild()) { node_access_rebuild(); }' >/dev/null 2>&1
echo "gs_persona enabled"
# App data: Nuke Simulator weapon fields, damage rings, presets and labels (seeded on install).
$DRUSH en gs_app_data -y >/dev/null 2>&1
echo "gs_app_data enabled"
# App preview: pane on app edit forms, App preview page, signed preview API.
$DRUSH en gs_preview -y >/dev/null 2>&1
echo "gs_preview enabled"
$DRUSH en gs_rag -y >/dev/null 2>&1
echo "gs_rag enabled"
# Demos: /demo/<name> (outages scan first), persona landings and demos for every persona.
$DRUSH en gs_demo -y >/dev/null 2>&1
echo "gs_demo enabled"
# Tool pages: /tools, /tools/<name>, robots.txt, llms.txt, sitemap entries.
$DRUSH en gs_tools -y >/dev/null 2>&1
echo "gs_tools enabled"
# Ads and legal pages: /privacy, /terms, /cookies, /about, /contact, /ads.txt (ads stay off).
$DRUSH en gs_ads -y >/dev/null 2>&1
echo "gs_ads enabled"
# Anonymous read access for the public, read-only API.
$DRUSH role:perm:add anonymous 'access content' >/dev/null 2>&1
$DRUSH php:eval '
  $k = \Drupal::service("http_kernel");
  foreach (["/jsonapi", "/jsonapi/layer?filter[field_machine_name]=quakes&include=field_sources,field_layer_group", "/jsonapi/user/user"] as $p) {
    $r = $k->handle(\Symfony\Component\HttpFoundation\Request::create($p, "GET"));
    $b = json_decode((string) $r->getContent(), TRUE);
    printf("%s -> %d %s\n", $p, $r->getStatusCode(), isset($b["data"]) ? "data=" . (is_array($b["data"]) ? count($b["data"]) : 1) . " included=" . count($b["included"] ?? []) : "");
  }'
