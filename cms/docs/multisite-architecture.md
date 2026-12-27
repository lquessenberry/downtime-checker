# Multisite architecture: one Drupal backend for GlobalStatus.app and QuietEarth.us

> **Status note (Dec 26, 2026):** this is the original dated proposal. Since then the CMS has been built on Fly as `globalstatus-cms-stage` and runs as **one Drupal 11 multisite serving all nine brand domains**, each with its own brand theme: `sites/default` for globalstatus.app and the staging host, and a separate site directory and SQLite database for each of the other eight domains. The live `gsapp-*` apps proxy CMS paths to it. See [../README.md](../README.md), [multisite-themes.md](multisite-themes.md) and [../../docs/CURRENT-STATUS.md](../../docs/CURRENT-STATUS.md). The proposal text below is kept as written.

> **PROPOSED, awaiting Lee's decisions.** This is a design only. Nothing described here has been built, installed, deployed or bought. No new Fly apps, machines or volumes are proposed without Lee's explicit yes.

Source Page: https://cursor.com/canvas/store-39f2793d-56f3-480d-b967-0e5261d16424/611ab71d-7cfb-42d5-a236-8dd25498cf70. Companion catalog: [feature-catalog.md](feature-catalog.md) and [feature-catalog.csv](feature-catalog.csv). Facts about the code were read from commit 910750e on `feat/quietearth-stub`.

## Recommendation

Run **one Drupal site with the Domain module family**, serving both GlobalStatus.app and QuietEarth.us, with **shared accounts and subscriptions**.

- One site, one database (the existing SQLite file), one user table and one billing record set. A subscriber to either brand is one person, with one entitlement list in one signed token.
- Two domains on top of it. Each domain gets its own theme, ad provider, landing pages, packages and discovery files.
- Will supplies the layers, add-ons and data for both apps. The CMS (Lee's) decides which features each brand lists, packages, markets and gates. The CMS only packages, markets and gates Will's work.
- The globe itself carries no ads on either brand. The brand split is mostly about what each site markets, packages and links to, not about changing Will's app. Will's landing pages and his layers in the packages stay exactly as built.

Why this choice: shared accounts are native to one site and one database; it fits the one Fly machine and SQLite we already run; it needs no new infrastructure; and it can be built in small reversible steps.

## What exists today

| Area | What the code does | Why it matters for two brands |
| --- | --- | --- |
| Database | SQLite at `/data/db/gs.sqlite` on one Fly volume (1 GB). One default DB; pgsql is an env switch. | One DB is ideal for shared accounts. Classic multisite would need a second file and a way to share users. |
| Hosts | `DRUPAL_TRUSTED_HOSTS` is one regex for the stage host. The CORS block in the Caddyfile hardcodes globalstatus.app and the stage host. | Both lists must name the second domain. |
| Front door | Caddy serves the CMS at `/` and proxies `/globe`, `/api/*`, `/layers-data/*` and more to the globe app over the private network. | Already host-agnostic: a second domain can reach the same globe with no change to Will's app. |
| Gating | The `@gsLocked` matcher sends the data URLs of locked layers through `forward_auth` to `authz.php`, which verifies the `gs_at` cookie. | Works per host as is; the cookie is host-scoped, so each domain checks its own. |
| Auth | `gs_auth` issues a 10-minute RS256 JWT at `/gs-auth/session` and publishes `/gs-auth/jwks.json`. | The token is the seam between CMS and globe. Adding a site claim is small. |
| Packages | Six packages in `Packages.php`: home, radio (with the PyrateRadio guides link), response, roads, sky, and classroom (free with sign-in). A Member plan covers all. | Hard-coded in PHP today. They must become per-site data without changing what each package contains. |
| Add-ons | `Addons.php`: three placeholder QuietEarth add-ons (briefings, night frame, dossiers) for current paying subscribers, hidden from everyone else. | Placeholders to be replaced by real add-ons from Will's feature list. |
| QuietEarth | `gs_quietearth` serves a dark standalone page at `/quietearth`, noindex, framing `/globe?embed=1`. `AdProviders::forPath` picks altnet for paths under `/quietearth`, AdSense elsewhere. | Path-based, so it cannot become its own domain without a rewrite of the selector. |
| Ads | `AdsGate` allows ads only on `/tools`, `/tools/*`, `/demo/*` and `/wiki/*`, with hard exclusions and nothing shown unless config and `GS_ADS_ENABLED=1` agree. | A strong gate, but it only guards AdSense. The altnet provider has no path gate yet. |
| Discovery | `robots.txt` is host-aware. `sitemap.xml`, `llms.txt` and `/ads.txt` are single and not filtered by site. | Each needs a per-host version before QuietEarth gets a domain. |
| Personas | 19 personas (`gs_persona`). | Add a site field. QuietEarth personas are new nodes. |

## Options compared

| Question | (a) Classic multisite | (b) One site, Domain modules | (c) Hybrid: shared account service |
| --- | --- | --- | --- |
| How it works | One codebase, `sites/globalstatus` and `sites/quietearth`, each with its own `settings.php` and database. | One site and DB. The Domain module records each hostname; Domain Access, Domain Config and a theme switcher vary content, config and theme per host. | Account, billing and entitlement service in one place; each brand is a separate Drupal content site that trusts its tokens. |
| Shared accounts and subscriptions | Poor. Users are per database; sharing tables across two SQLite files is fragile, so users would be duplicated and synced. | Native. One user table, one subscription per person. | Good by design, but the service is a third thing to run. |
| Cross-sell only after subscribing | Needs a cross-site lookup on every page. | One query: does this account own a QuietEarth entitlement? | A token claim, once the service exists. |
| AdSense never on QuietEarth | Strong, by separate settings. | Strong if enforced in four places (see Ad isolation). Needs tests, because one codebase renders both. | Strong. |
| QuietEarth content never on AdSense pages | Strong by physical separation. | Depends on filters. Every list must honor the site flag, and unflagged content is hidden. | Strong. |
| Fits one Fly machine and SQLite | Yes, but two DB files, two config sets, two updatedb runs. | Yes, no change to the machine. | No. Needs a new app or Postgres, which Lee has not approved. |
| Effort from today | Large: split the DB, duplicate every module's data. | Small to medium, in reversible steps. | Large, plus new infrastructure. |
| Verdict | No | **Recommended** | Keep as a later escape hatch |

### Rejected or deferred options

- **Classic multisite (rejected):** it duplicates users and subscriptions across databases, which breaks one shared account and one subscription per person.
- **Hybrid shared account service (deferred):** it needs new infrastructure (a new app or Postgres) that Lee has not approved. It stays reachable later: the globe already trusts a signed token and a public key, so a second content site could verify the same tokens without moving accounts.
- **A `cms.` subdomain (rejected earlier):** the CMS is the front door on the root domain. Staging shows the CMS at `/` and the globe at `/globe`.

Domain module 3.0.x lists Drupal 10.2 and 11 as stable; this project is on Drupal 11, so check the exact core version against the release notes before installing.

## Layers

```mermaid
flowchart TB
  subgraph Edge["Cloudflare (one zone per brand)"]
    CFG["globalstatus.app"]
    CFQ["quietearth.us"]
  end
  subgraph Fly["Fly app globalstatus-cms-stage (one machine, one volume)"]
    CADDY["Caddy / FrankenPHP: host router, @gsLocked, CSP per host"]
    AUTHZ["authz.php: gs_at JWT check"]
    subgraph Drupal["Drupal 11, one site, one SQLite DB"]
      CTX["gs_site context (Domain module + gs_site.settings)"]
      CAT["Feature catalog (gs_feature + per-site availability)"]
      PKG["Packages and add-ons (per site)"]
      ENT["Entitlements (gs_auth)"]
      AUTH["Token issuer + JWKS /gs-auth/session"]
      BILL["Billing (gs_billing, Stripe stub)"]
      MAIL["Mail + drip (gs_core.mail, Resend dry run)"]
      ADS["gs_ads: AdSense (GS) / altnet (QE)"]
      DISC["robots, sitemap, llms.txt, ads.txt per host"]
    end
  end
  GLOBE["Will's globe app, Fly globalstatus-stage, unchanged"]
  CFG --> CADDY
  CFQ --> CADDY
  CADDY --> CTX
  CADDY -->|"locked data URLs"| AUTHZ
  CADDY -->|"/globe, /api/*, /layers-data/*"| GLOBE
  CTX --> CAT
  CAT --> PKG
  PKG --> ENT
  BILL --> ENT
  ENT --> AUTH
  AUTH -->|"RS256 JWT, 10 min"| GLOBE
  AUTH --> AUTHZ
  PKG --> MAIL
  CTX --> ADS
  CTX --> DISC
```

## Data model

Most of this already exists as PHP arrays or Drupal nodes. The change is to make them data, add a site dimension, and leave what each package contains exactly as built.

| Entity | New or changed | Key fields | Per-site part |
| --- | --- | --- | --- |
| `gs_site` (config) | New | id (globalstatus, quietearth), hostnames, brand name, tone, theme, ad provider, mail from-name, legal page set, robots policy, noindex flag | It is the per-site row. Staging hostnames map to a site too. |
| `gs_feature` (catalog) | New, seeded from the 380-row catalog | machine key matching Will's layer or simulator key, name, category, app menu, data source, memorial flag, ad-sensitive flag | Holds no brand data itself. |
| `gs_feature_site` | New | feature, site, status (listed, unlisted, hidden), promoted, ad-eligible | The availability flag. GlobalStatus, QuietEarth and Both map straight from the catalog; Lee-to-decide starts unlisted on both. |
| `gs_package` | Moved from `Packages.php` | key, site, label, plan, locked layer keys, add-on keys, personas, free-with-sign-in | The six current packages are seeded for GlobalStatus unchanged. QuietEarth gets its own packages. |
| `gs_addon` | Moved from `Addons.php` | key, label, teaser, site, private flag, bundled-in packages, drip steps | Private by default: listed only to accounts that own them. |
| Entitlement | Derived, not stored | account, live subscription, plan, package keys, add-on keys | Computed per site; the token carries package keys and the site. |
| `gs_persona` (nodes) | Field added | existing 19 personas plus a site field and suggested packages | QuietEarth personas are new nodes, defined by Lee. |
| `gs_ad_slot` (config) | New, replaces AdsGate settings | site, provider, slot name, size, allow paths, extra exclusions, network ids by env name | Sites can only narrow the shared hard floor, never widen it. |
| Content nodes | Field added | landing pages, tool pages, demos, wiki pages, KB articles each get a site access field | Existing content stays on GlobalStatus. PyrateRadio pages stay where they are. |

Availability controls marketing, packaging and gating, not Will's code. The globe app keeps every feature it has today on both domains unless Lee and Will choose otherwise (open decision 5). Crime, surveillance and ALPR features stay county-level and never identify individuals or target by race on either brand.

## Separate brand surfaces

| Surface | GlobalStatus.app | QuietEarth.us | Change needed |
| --- | --- | --- | --- |
| Theme | Current Global Status theme. | A dark theme of its own (today's inline stub styling becomes a real theme). No AdSense library in it. | Domain theme switch; QuietEarth stops using a raw Response page. |
| Landing pages | Existing landings, including Will's, untouched. | Its own landings, persona-led, darker tone, memorial tone for Hiroshima and Nagasaki. | Landing nodes get a site field; existing ones default to GlobalStatus. |
| SEO titles and meta | Plain, general audience. | Own titles and meta. Inspiration credits stay in a footer line only, never in titles, headings, meta, FAQs or structured data. | Per-site title pattern and default meta in `gs_site`. |
| sitemap.xml | Only GlobalStatus-listed pages. | Only QuietEarth-listed pages, and only once Lee decides QuietEarth is public. | Add a site filter to the sitemap controller (unfiltered today). |
| llms.txt and llms-full.txt | GlobalStatus tools and landings only. | Its own, written in its own tone. | Same filter in Discovery. |
| robots.txt | Host-aware today through the `public_hosts` list. | Disallow all until the launch decision; then its own rules. | Per-site public flag instead of a flat host list. |
| ads.txt | Google line for the AdSense publisher id. | Never contains a Google line. Only the lines the chosen network gives Lee. | Serve per site; test that the QuietEarth body has no google.com. |
| Legal and consent | Privacy, terms, cookies for AdSense and a Google-certified CMP. | Its own privacy and cookie copy for the alternative network; no Google CMP script. | Legal page set per site. |
| Mail | Resend, dry run, GlobalStatus from-name. | QuietEarth from-name for the add-on drip, only to subscribers. | Sending domain decision; keep `GS_RESEND_DRY_RUN=1`. |
| Sign-in | Cookies on its own host. | Cookies on its own host. A one-time handoff links the two. | Small `gs_auth` route pair; cookies cannot cross two domains. |
| Globe at /globe | As today. | Same proxy, same app, QuietEarth chrome around it. | Add the second host to Caddy CORS and trusted hosts. |

## Ad isolation: four independent guards

> **Built (Dec 14, 2026):** guards 1 and 3 now exist in gs_ads. Ads are chosen per domain entry (brand, vertical, network; unknown hosts get none), and one hard floor applies to both AdSense and Adsterra. ads.txt is served per domain. Guard 4 (per-host CSP) and the crawl test are still to do. See [ads-module.md](ads-module.md).

Four guards, so one mistake cannot put AdSense on QuietEarth or QuietEarth content on an AdSense page.

1. **Site context.** Ads are chosen by the active site, not by a path prefix. An unknown or unflagged host gets no ads, and each ad provider refuses to render unless the site names it.
2. **Route and content access.** Routes carry a site requirement, and content, catalog entries and discovery files filter on the site flag. A QuietEarth-only feature has no listing, link, sitemap entry or llms.txt line on GlobalStatus.
3. **One shared ad floor for both providers.** Today the hard exclusions guard AdSense only; the altnet placeholder on the QuietEarth page has no path check. The floor (globe, nuclear and memorial pages, `/l/*`, `/pricing`, `/account`, paying members) must apply to every provider on both sites.
4. **Browser CSP per host.** GlobalStatus allows only AdSense script hosts; QuietEarth allows none of them and only the chosen network's. Even a template bug cannot load the wrong script.

A small crawl test belongs with the migration: fetch a sample of pages on each host and fail if QuietEarth ever shows adsbygoogle, pagead2 or a Google line in ads.txt, or if a QuietEarth-only slug appears on a GlobalStatus page, sitemap or llms.txt.

### Standing ad rules

- AdSense never loads on QuietEarth.
- Ads are off by default. Manual fixed slots only, with no Auto Ads, vignettes or anchors, and only on `/tools`, `/demo` and `/wiki`.
- No ads on the globe, nuclear or memorial pages, `/l/*`, `/pricing`, or for paying members.

### Private features

Members learn about private features only after subscribing. Anything that cannot run alongside AdSense, or that is too edgy for a general audience, is offered only as an add-on to current subscribers and marketed by email drip, or goes to QuietEarth. Cross-sell happens only after subscribing: QuietEarth add-ons are private catalog entries, and GlobalStatus pages, sitemap and llms.txt never list them to anyone who hasn't subscribed.

## Hosting and cost

The design runs on the existing machine. **No new Fly apps, machines or volumes are needed.**

| Item | Today | With both brands | Cost | Needs Lee's yes? |
| --- | --- | --- | --- | --- |
| Fly app `globalstatus-cms-stage` | 1 machine, shared-cpu-1x 512 MB, auto-stop, 1 GB volume | Same machine serves both hosts. One SQLite file. | No change | No |
| Fly app `globalstatus-stage` (globe) | FrankenPHP and Cesium | Unchanged, reached over the private network by both brands | No change | No |
| Custom hostnames on the CMS app | Fly default hostname only | Add certificates for the two domains to the existing app, or let Cloudflare rewrite the Host header | Check Fly's cert pricing | Yes: a Fly change, not new infrastructure |
| Cold starts | The CMS stops when idle and wakes in a few seconds | The globe calls `/gs-auth/session` on every load, which wakes it. Cache anonymous responses at Cloudflare; bypass when a session cookie is present. | $0 | No (Cloudflare rule) |
| Always-on option | `min_machines_running = 0` | min 1 keeps both brands instant | About $3.69 per month for 512 MB | Yes |
| More RAM or a second machine | 512 MB | Not expected; revisit if memory pressure shows | $6.70 per month for 1 GB if ever needed | Yes |
| Postgres | Not used | Not needed | About $4 per month if ever used | Yes |
| Cloudflare | Front proxy | One zone per brand | Free plan expected; confirm | Zones and DNS: yes |
| Resend | Dry run | A QuietEarth sending domain may need its own verified domain | Check Resend plan | Yes, plus postal address before real sends |
| Ad networks | AdSense id in config, ads off | Alternative network for QuietEarth; ads stay off by default | Revenue share | Yes: signups |
| Will's prod on GoDaddy | Auto-deploys by FTP from `feat/globalstatus-prod` | Untouched | No change | No |

## Code gaps found

- **The altnet stub has no path exclusion.** The hard ad exclusions guard AdSense only; the QuietEarth placeholder provider does not check the path. (Guard 3 fixes this.)
- **Sitemap, llms.txt and ads.txt are not per-site.** Only `robots.txt` is host-aware.
- **CORS and trusted hosts name a single host.** The Caddyfile CORS block and `DRUPAL_TRUSTED_HOSTS` must also name the second domain.
- **The globe calls `/gs-auth/session` on every load,** which wakes the CMS when it has stopped. Cloudflare caching of anonymous responses is the proposed fix.
- **The ad provider is chosen by path** (`AdProviders::forPath`), which cannot become a second domain without a rewrite of the selector.

## Migration path

Each step is small, ships on staging first, and can be undone. None changes what any package contains or what Will's app does.

| Step | What changes | Visible to visitors? | Rollback |
| --- | --- | --- | --- |
| 1. Baseline | Tag 910750e. Run the existing tests. | No | Nothing to undo |
| 2. Packages and add-ons as data | Seed `gs_package` and `gs_addon` from the current PHP arrays, same contents. | No | Switch the readers back to the arrays |
| 3. Catalog import | Load the 380 features with their availability flags. Read-only admin view. | No | Delete the imported rows |
| 4. Site context | Add the `gs_site` service and a route requirement; define one site, GlobalStatus. | No | Disable the module |
| 5. Domain modules | Install Domain, Domain Access, Domain Config and the theme switcher. Tested locally with Host headers, no DNS. | No | Uninstall; the field defaults to GlobalStatus |
| 6. Ads by site | Replace `AdProviders::forPath` with a site-based choice. Shared floor, per-host CSP, crawl test. | No | Revert the selector |
| 7. Discovery by site | Filter sitemap, llms.txt and ads.txt by site; per-site robots. | Only if content is flagged QuietEarth | Revert the filter |
| 8. QuietEarth as a host | Move the stub from `/quietearth` to its own host on staging; real theme; handoff sign-in; site claim in the token. | Staging only, noindex | Keep `/quietearth` alive until step 8 passes |
| 9. Real add-ons and drip | Swap placeholder add-ons for Will's real list. Drip stays in dry run. | Subscribers only | Re-seed the placeholders |
| 10. Production hosts | Certificates, Cloudflare zones, DNS, ads.txt, launch decision. | Yes | Point DNS back |

## Open decisions for Lee

1. Approve option (b), one Drupal site with the Domain modules, as the target design.
2. Domain: confirm who holds quietearth.us. It could not be verified from the code. The stub's footer says QuietEarth is a nod to the defunct site with no affiliation, which needs rewording if the brand lives on that exact domain.
3. Accounts: one shared account with a sign-in handoff (recommended) or separate QuietEarth accounts.
4. Discovery: is QuietEarth public and indexed at launch, or reachable only by subscribers? Today it is noindex.
5. Globe features: should globalstatus.app's globe keep every feature as built (recommended), or hide QuietEarth-flagged ones through per-site app config? The second needs Will.
6. The 26 Lee-to-decide features in the [feature catalog](feature-catalog.md): stay unlisted on both brands until Lee picks (proposed default).
7. Ad network for QuietEarth: Adsterra is recommended, with A-Ads as the fallback. Not approved; no signup without Lee's yes.
8. Mail: a separate QuietEarth sending domain or a QuietEarth from-name on the existing one; the postal address and approval for real sends. Dry run stays on until then.
9. Plans and prices: one Member plan across both brands or a separate QuietEarth plan. Stripe stays stubbed, test mode only.
10. Always-on machine (about $3.69 per month) or Cloudflare caching to let it sleep.
11. Will: confirm the feature keys in the catalog match his layer and simulator keys, and agree on the token claims (pk, site) the globe reads.

## Content rules

- NUKEMAP is credited as inspiration only and stays out of titles, headings, meta, FAQs and structured data. No formulas are published.
- Hiroshima and Nagasaki keep a memorial tone, never a selling point, on either brand.
- PyrateRadio mentions, wiki pages and sitemap entries stay as they are.
- Crime, surveillance and ALPR features stay county-level, never identify individuals, never target by race.
