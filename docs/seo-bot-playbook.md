# SEO and PPC playbook for Will's bots

Written by Lee Quessenberry's assistant, December 14, 2026 (America/Chicago). Tool docs: `docs/seo-toolkit.md` on branch feat/gs-seo. Copy: `/workspace/marketing/seo/seo-bot-playbook.md`.

This tells the bots when to start scoring content for SEO and researching paid (PPC) keywords, what to run each week, and what to report. Everything runs through `drush gs:seo-*` (JSON output) or the admin pages at `/admin/reports/gs-seo` and `/admin-ui/seo/`. All of it needs the `administer gs seo` permission.

## 1. When to start

| Trigger | Start | Why |
|---|---|---|
| T0: gs_seo enabled and `drush gs:seo-sources` shows Search Console ready for globalstatus.app, sitemap submitted | Baseline: `gs:seo-audit`, `gs:seo-authority`, `gs:seo-metrics`. Turn on daily cron (setting `cron_enabled`) only with Lee's OK | Costs nothing, needs no traffic, and gives a "before" line on the dashboard |
| T1: 14+ days of Search Console data and 25+ indexable pages (audit metric `audit_indexable_pages`) | Weekly content scoring loop (section 2) | Search Console lags 2–3 days and is noisy for the first two weeks; scoring a handful of pages with no impressions is guessing |
| T2: 1,000+ impressions in the last 28 days (`gs:seo-dashboard --summary`) or 50+ queries with impressions | Striking-distance work: queries at positions 8–20 and pages with high impressions but low CTR | There is now real query data to prioritise with, which beats any estimated volume |
| T3: first persona wave launches (`/workspace/marketing/gtm-30day/persona-waves.csv`) | Keyword research for that wave's personas (section 3) | Research ahead of the content each wave needs |
| T4: 100+ search clicks and 10+ signups in 28 days, or Lee asks | PPC research and plans only (section 4) | You need a measured click-to-signup rate before any CPC ceiling means anything |

Until T1, do not rewrite pages on SEO grounds. Until Lee approves in writing, never spend on ads.

## 2. Weekly loop (Mondays, America/Chicago)

1. `drush gs:seo-sources`: check nothing is disconnected. Note any source that dropped.
2. `drush gs:seo-rank-sync --days=7`: pull Search Console and Bing rows.
3. `drush gs:seo-metrics`: snapshot clicks, impressions, CTR, position, CWV, indexed pages, referring domains, signups, subscriptions.
4. `drush gs:seo-dashboard --summary`: last 28 days vs the 28 before.
5. `drush gs:seo-ranks --limit=50`: list striking distance (positions 8–20) and low-CTR pages (top 10 position, CTR under 2%).
6. `drush gs:seo-score --all`: re-score every page with a target keyword. Flag pages under 60.
7. `drush gs:seo-audit globalstatus.app --max=200 --psi`: crawl our site; list new errors.
8. Monthly (first Monday): `drush gs:seo-authority`, `drush gs:seo-gap`, `drush gs:seo-bing-links`, and import a fresh Search Console links export with `gs:seo-links-import`.

Scoring a page: pick one primary keyword per page from Search Console queries for that page (`gs:seo-ranks --keyword=...`), then `drush gs:seo-score NID "keyword"` or the page's SEO tab. Each check returns a reason; fix the lowest-points items first. Scores below 60 are a rewrite candidate, 60–79 a tune-up, 80+ leave alone.

Who changes what: Will owns layers, add-ons, data and his landing pages, so his bots propose changes there and Will decides. Lee owns marketing and the CMS pages, so proposals for those go to Lee. No bot edits live content automatically.

## 3. Keyword research per persona and wave

The 19 personas and their waves come from `persona-waves.csv`. Research a wave about a week before it starts, primary personas first.

| Wave (days) | Primary personas | Secondary personas | Seed themes to research |
|---|---|---|---|
| 1 (Day 1–14) | prepared-household, storm-spotter | aviation-space-watcher, otr-trucker | radius map, population within a radius, power outages near me, tornado simulator, tornado damage estimate, plane crash map, asteroid impact simulator, road hazards and traffic cameras |
| 2 (Day 8–21) | ham-operator, radio-mesh-operator | meshtastic-enthusiast, meshcore-enthusiast, neighborhood-watch, fleet-driver, first-responder-volunteer | aurora forecast, space weather, HF propagation, GPS jamming map, aircraft tracking, PyrateRadio, meshtastic map, meshcore nodes, earthquakes near me, CERT tools |
| 3 (Day 15–30) | newsroom-researcher, county-emergency-manager | civics-geography-teacher, noc-sre-engineer, fleet-dispatcher, ems-responder, fire-responder, police-responder | shipwreck map, plane crash data by year, flood and dam break simulation, county hazard map, is it down / outage map, wildfire simulator, classroom map activities, county-level crime statistics |

For each seed:

```
drush gs:seo-research "aurora forecast" --list=wave2-ham --persona=ham-operator --limit=50
drush gs:seo-research "meshtastic map" --list=wave2-mesh --persona=meshtastic-enthusiast --deep
drush gs:seo-list wave2-ham
```

Pick keywords with: difficulty under 35 (or under 60 with "medium" confidence and a page that already ranks), clear intent that matches a page we have or should build, and demand from a real source (Search Console impressions beat Bing, which beats Keyword Planner ranges, which beat Wikipedia pageviews). Then run `gs:seo-gap` monthly to find topics competitors cover and we don't.

Use Google Trends by hand for seasonality (aurora, tornado, wildfire and hurricane seasons): export the CSV and run `drush gs:seo-trends-import FILE`.

## 4. PPC workflow (planning only)

1. Build a list from section 3, transactional and commercial intent first.
2. `drush gs:seo-ppc LIST --clicks=100` groups keywords into ad groups with match types and, when Keyword Planner is connected, CPC ranges and an estimated daily budget.
3. Set a CPC ceiling from our own numbers: max CPC = (net revenue per subscriber over 3 months, from docs/business-plan.md) × (click-to-paid rate from `gs:seo-dashboard`). If either number is missing, the ceiling is "unknown" and the plan stops there.
4. Send the plan to Lee as a draft: ad groups, keywords, negatives, landing page, CPC ceiling, daily cap, test length.

Guardrails: no Google Ads campaign, billing setup or spend without Lee's written approval of the exact budget. Never bid on memorial, banned or race-based terms (the tool blocks them). Crime keywords only at county level. Landing pages for ads are Lee's CMS pages unless Will agrees to use one of his.

## 5. Commands and what they print

All commands print JSON. Examples are trimmed output from a local test site.

| Command | Output |
|---|---|
| `gs:seo-sources` | Each source: ready, cost, quota, missing credential names (never values) |
| `gs:seo-research SEED [--list --persona --modifiers --deep --limit]` | `keywords[]` with intent, difficulty, confidence, demand, demand_source, Search Console clicks/impressions/position, CPC; `blocked`; `not_connected` |
| `gs:seo-list [LIST] [--delete=KW]` | Saved lists, or a list's keywords |
| `gs:seo-rank-sync [--days]` | Rows stored per engine and site |
| `gs:seo-ranks [--keyword --limit --engine]` | Latest rank per keyword and page |
| `gs:seo-audit DOMAIN [--max --psi]` | `run_id`, pages, errors, warnings, issues per page |
| `gs:seo-score NID KEYWORD [--url] / --all` | `score`, `words`, `density`, `checks[]` with points, max and reason |
| `gs:seo-links-import FILE --target`, `gs:seo-bing-links SITE --target` | Links stored, referring domains |
| `gs:seo-cc-ranks-import FILE` | Hosts imported from a Common Crawl host-ranks file |
| `gs:seo-authority [DOMAINS]` | `gs_authority`, `coverage`, inputs |
| `gs:seo-gap [COMPETITORS] [--limit]` | Topics competitors have and we don't |
| `gs:seo-ppc LIST [--clicks]` | Ad groups, match types, CPC range, budget estimate |
| `gs:seo-serp KEYWORD [--import FILE]` | Stored SERP snapshot (from Search Console or an import; we never scrape) |
| `gs:seo-trends-import FILE` | Points imported |
| `gs:seo-metrics`, `gs:seo-dashboard [--days --summary]` | Metric series; 28-day comparison and conversion |
| `gs:seo-pagespeed URL`, `gs:seo-schema URL`, `gs:seo-social QUERY` | PSI/CrUX numbers; JSON-LD problems; Hacker News results |
| `gs:seo-indexnow HOST --urls=...` | Dry run payload; `--send` only with Lee's OK |

Example, `drush gs:seo-research "aurora forecast" --list=demo --persona=ham-operator --limit=3`:

```json
{
  "seed": "aurora forecast",
  "count": 3,
  "wikipedia": { "article": "Aurora", "monthly": 56399 },
  "saved_to": "demo",
  "blocked": [],
  "not_connected": { "search_console": "No Search Console properties in GS SEO settings.", "...": "..." },
  "keywords": [
    { "keyword": "aurora forecast", "sources": ["google","bing","youtube","duckduckgo"],
      "intent": "informational", "difficulty": 62, "confidence": "low",
      "demand": 56399, "demand_source": "wikipedia_pageviews_month:Aurora",
      "gsc_position": null, "cpc_low": null, "persona": "ham-operator" }
  ]
}
```

Example, `drush gs:seo-score 1 "aurora forecast"`:

```json
{ "score": 35, "keyword": "aurora forecast", "words": 354, "density": 0,
  "checks": [ { "check": "title_keyword", "points": 0, "max": 15, "reason": "Put the keyword in the title." }, "..." ] }
```

Example, `drush gs:seo-dashboard --summary`:

```json
{ "since": "2026-09-15",
  "summary": { "signups": { "last_28d": 1, "previous_28d": null, "change_pct": null }, "gs_authority": { "last_28d": 9 } },
  "conversion": { "search_clicks_28d": null, "signups_28d": 1, "signups_per_100_clicks": null } }
```

## 6. What to report, and to whom

- **Weekly, to Will and Lee**: one short report: clicks, impressions, CTR, average position and signups vs the previous 28 days; top 5 gains and losses; striking-distance list; pages scored under 60; new audit errors; sources that are disconnected. Save it as `docs/seo-reports/YYYY-Www.md` on a working branch; delivery goes through the team's usual channel, as a draft for the owner to send.
- **To Will**: proposals that touch layers, add-ons, data or his landing pages.
- **To Lee**: proposals for CMS and marketing pages, every PPC plan, any new credential, and anything that costs money.
- **To the Chief of Staff bot**: the one-line status for the weekly rollup.

## 7. Hard rules

- Never use the banned four-letter intelligence acronym anywhere. The inspiration-credit simulator name never goes in titles, SEO, meta, keywords, JSON-LD or FAQs.
- Never target Hiroshima or Nagasaki as keywords, or make memorial pages money pages.
- Never remove PyrateRadio mentions; it is fine as a keyword.
- Crime content is county level only. No individuals, no race- or group-based keywords.
- Don't change Will's code, layers or landing pages without Will; don't touch `.github/workflows`.
- No ad spend, Google Ads campaigns or billing without Lee's written approval.
- No sign-ups for new tools or API accounts by bots; ask Lee (see "Accounts" in docs/seo-toolkit.md).
- Never scrape Google or Bing result pages. Respect robots.txt and rate limits; the crawler only crawls our own domains.
- No deploys, Fly changes, `drush cim`, or the gs_seed `--update` migration on staging.
- No external messages without the owner's approval. Never invent numbers: if a source is not connected, say so.
