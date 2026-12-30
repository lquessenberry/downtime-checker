# Tool pages, robots.txt, llms.txt (gs_tools)

Module: `cms/web/modules/custom/gs_tools`. Content lives in Drupal.

- **Tool pages:** node type `gs_tool_page` (add at /node/add/gs_tool_page). Public at `/tools/<machine name>`; hub at `/tools`. Seed: `seed/tools.json` (population-radius, radius-map), created once and never overwritten.
- **Embed and CTA:** "Embedded globe view" JSON becomes an iframe `?welcome=0&embed=1&splash=classic#gs-shot=...`; the button opens the full app with UTM tags.
- **JSON-LD:** WebApplication, FAQPage, BreadcrumbList on tool pages; CollectionPage, ItemList, BreadcrumbList on /tools. FAQ answers are the visible FAQ.
- **Ads:** three slot containers per page, hidden until ads are switched on at /admin/config/system/gs-tools; not rendered for accounts whose plan tier is not "free". No ad network script is loaded.
- **robots.txt:** open only on hosts listed in settings (globalstatus.app, www.globalstatus.app); every other host gets `Disallow: /`. Core's static web/robots.txt is deleted in the Dockerfile so this route answers.
- **llms.txt / llms-full.txt:** built from live tools, landings, demos, wiki (PyrateRadio included) and help.
- **sitemap.xml:** gs_marketing now calls alter hook `gs_marketing_sitemap`; gs_tools adds /tools, tool pages and demos. Existing entries are untouched.

Test: `vendor/bin/drush php:script tests/tools/tools-test.php`.
Deploy: `drush en gs_tools -y && drush cr` (never `drush cim`). Add seed tools later with `drush php:eval "\\Drupal::service('gs_tools.seeder')->run();"`.

## Wave 1 (landings and demos)

- Eight more tool pages in seed/tools.json: tornado-damage-estimator, earthquake-simulator, hurricane-simulator, volcano-simulator, asteroid-impact-simulator, nuclear-blast-radius, flood-dam-break-simulator, live-air-traffic-launches. Existing sites get them with drush updb (gs_tools_update_11001, add-only; it runs after gs_demo_update_11001).
- Seven new demos in gs_demo/seed/demos.json: history-earthquakes, history-volcanoes, history-hurricanes, history-asteroids, history-storms-floods-fires (scan demos on the baked history source, gs_demo/data/history.json, built from the simulator presets: names, places, dates and tolls only) and live-skies-launches, radio-shack (chains; a chain step's only=a,b plays just those steps of the linked demo).
- Persona landings (/l/for-*) get a "Tools and demos for you" section from hook_gs_marketing_landing_alter (gs_tools PersonaLinks): tool pages that list the persona, the matching new demos, then the full globe with UTM tags. Landing text, CTAs and wiki links (PyrateRadio included) are not changed.
- Nuclear page: NUKEMAP is credited as inspiration in Good to know and credits only, never in the title, description, h1, FAQ or keywords. Rings are described as schematic; no formulas are published.
