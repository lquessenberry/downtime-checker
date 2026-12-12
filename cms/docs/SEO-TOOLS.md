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
