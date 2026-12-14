# Global Status SEO toolkit (gs_seo)

Lee Quessenberry, December 14, 2026 (America/Chicago). Branch feat/gs-seo.

gs_seo is an admin-only Drupal module (permission `administer gs seo`) that covers the everyday work people buy Ahrefs, Mangools and Moz Pro for, using only free data plus our own database. A Next.js panel (`cms/admin-ui`, served at `/admin-ui/seo/`) adds charts on top; the Twig admin pages under `/admin/reports/gs-seo` stay the base. Bots drive everything headless with `drush gs:seo-*`, which prints JSON.

Honest limits: free data cannot match paid clickstream search volume, competitor keyword/traffic estimates, or a full web backlink index. Where that matters the matrix says "needs a paid feed". The cheapest add-on is DataForSEO (pay as you go: SERP API, Keywords Data, Labs, Backlinks); it is optional, not a default, and needs Lee's approval before any spend.

## 1. Parity matrix

Vendor tool names were checked on December 14, 2026: Ahrefs' own guide (ahrefs.com/academy/how-to-use-ahrefs/account/navigating) lists Site Explorer, Keywords Explorer, Site Audit, Rank Tracker, Content Explorer, Web Explorer and Competitive Analysis; Moz's glossary (moz.com/help/moz-procedures/glossary/pro-glossary) lists Keyword Explorer, Link Explorer, Domain Authority, Page Authority, Brand Authority, Spam Score and Site Crawl, with On-Page Grader now called Page Optimization; Mangools' five tools (KWFinder, SERPChecker, SERPWatcher, LinkMiner, SiteProfiler) are from a third-party review (zutrix.com, Sept 2026) because mangools.com did not return its tool pages to our fetch.

**Summary: 39 features: 24 built now, 9 phase 2 (free, not built yet), 6 need a paid feed.**

| Vendor feature | Our equivalent | Free source | Status | Note |
|---|---|---|---|---|
| Ahrefs · Site Explorer: Domain Rating / URL Rating | GS Authority (domain, 0–100) | Open PageRank, Tranco, Cloudflare Radar, Common Crawl host graph, Wayback CDX, our referring domains | built now | Transparent formula, not their index |
| Ahrefs · Site Explorer: backlinks and referring domains (our sites) | Links tab, `gs:seo-links-import`, `gs:seo-bing-links` | Search Console links export, Bing Webmaster inbound links | built now | Sees far fewer links than Ahrefs |
| Ahrefs · Site Explorer: backlinks of any domain | Host-level links from Common Crawl | Common Crawl host-level web graph | needs a paid feed | Host-level only for free; page-level depth needs DataForSEO Backlinks or similar |
| Ahrefs · Site Explorer: organic keywords and traffic (our sites) | Ranks + dashboard | Search Console, Bing Webmaster | built now | Real data, better than estimates |
| Ahrefs · Site Explorer: organic keywords and traffic (competitors) | — | none free | needs a paid feed | Clickstream / SERP panels (DataForSEO Labs) |
| Ahrefs · Site Explorer: top pages (ours) | Ranks by page (`gs_seo_rank.page`) | Search Console | built now |  |
| Ahrefs · Keywords Explorer: ideas, questions, related | `gs:seo-research` (6 autocomplete engines + question/modifier/a–z expansion) | Google, Bing, YouTube, DuckDuckGo, Wikipedia, Amazon autocomplete; Search Console queries | built now |  |
| Ahrefs · Keywords Explorer: search volume | Demand column (labeled by source) | Search Console impressions, Bing keyword stats, Wikipedia pageviews, Keyword Planner (optional) | built now | Proxies, not clickstream volume; Keyword Planner shows ranges without ad spend |
| Ahrefs · Keywords Explorer: Keyword Difficulty | KD estimate (formula below) | SERP snapshot + GS Authority, wording, demand, our position | built now | Estimate with a confidence label |
| Ahrefs · Keywords Explorer: traffic potential, clicks per search | — | none free | needs a paid feed | Clickstream data |
| Ahrefs · Keywords Explorer: SERP overview | SERP snapshots | Search Console (our pages per query), manual or imported top-10 | built now | Live top-10 for any keyword needs a SERP API (we never scrape Google) |
| Ahrefs · Keywords Explorer: lists | Keyword lists | our database | built now |  |
| Ahrefs · Keywords Explorer: trend | Trends interest series | Google Trends CSV export (`gs:seo-trends-import`) | built now | Trends API is invite-only alpha; switch when invited |
| Ahrefs · Site Audit | `gs:seo-audit` crawler + Audit tab | our crawler (robots.txt, crawl delay), PageSpeed Insights | built now | ~25 checks vs their 140+; more in phase 2 |
| Ahrefs · Site Audit: JS rendering, redirect chains, orphan pages, sitemap validation | — | our crawler | phase 2 |  |
| Ahrefs · Rank Tracker | Ranks tab, daily cron (off by default) | Search Console, Bing Webmaster | built now | Average position, not a live SERP check |
| Ahrefs · Rank Tracker: device and country split | — | Search Console device/country dimensions | phase 2 | Free; small change to rank-sync |
| Ahrefs · Rank Tracker: competitors' positions | — | none free | needs a paid feed | SERP API |
| Ahrefs · Content Explorer | Topic and link-prospect search (`gs:seo-social`) | Hacker News (Algolia), Wikipedia pageviews, Common Crawl URL index | phase 2 | Basic HN + Wikipedia built; full-text page search over Common Crawl is a batch job |
| Ahrefs · Web Explorer | URL and history lookups | Common Crawl index, Wayback CDX | phase 2 | Domain URL lists built (used by gap) |
| Ahrefs · Competitive Analysis: content gap | `gs:seo-gap` + Gap tab | Common Crawl URL index or competitor sitemaps, our titles and Search Console queries | built now | Topic gap from slugs; keyword-level gap needs paid data |
| Ahrefs · Competitive Analysis: link intersect | — | Common Crawl host graph | phase 2 |  |
| Mangools · KWFinder | `gs:seo-research` | same as Keywords Explorer | built now | Local volume needs Keyword Planner |
| Mangools · SERPChecker | SERP snapshots with GS Authority per result | stored snapshots + authority sources | built now | Live SERP needs a SERP API |
| Mangools · SERPWatcher | Ranks tab + dashboard | Search Console, Bing | built now |  |
| Mangools · SERPWatcher: Dominance index | Share of clicks across tracked keywords | Search Console | phase 2 | Free; dashboard addition |
| Mangools · LinkMiner (our sites) | Links tab | Search Console export, Bing | built now |  |
| Mangools · LinkMiner (any site) | — | none free | needs a paid feed |  |
| Mangools · SiteProfiler | GS Authority card + referring domains | authority sources above | built now | Competitor top content is phase 2 |
| Moz Pro · Keyword Explorer | `gs:seo-research` | as above | built now |  |
| Moz Pro · Link Explorer (our sites) | Links tab | Search Console export, Bing | built now |  |
| Moz Pro · Link Explorer (any site) | — | none free | needs a paid feed |  |
| Moz Pro · Domain Authority | GS Authority | as above | built now |  |
| Moz Pro · Page Authority | Page-level score | internal links from our audit + Search Console | phase 2 | No free page-level link graph |
| Moz Pro · Spam Score | Referring-domain risk flags | Tranco absence, Wayback age, Open PageRank, TLD | phase 2 | Heuristic, ours |
| Moz Pro · Brand Authority | Brand demand index | branded Search Console impressions, Wikipedia pageviews, Trends | phase 2 |  |
| Moz Pro · Site Crawl | `gs:seo-audit` | our crawler | built now |  |
| Moz Pro · Rank Tracking | Ranks tab | Search Console, Bing | built now |  |
| Moz Pro · On-Page Grader (Page Optimization) | Content scorer, node SEO tab, `gs:seo-score` | our page HTML | built now | 0–100 with reasons |

## 2. Free sources wired in

Every source below is free for the feature we use. Quotas are as published by the provider unless marked third-party.

| Source | Used for | Credential | Free quota / terms |
|---|---|---|---|
| Google Search Console API | Rankings, clicks, impressions, CTR, queries per page, URL Inspection | Service account (GS_SEO_GOOGLE_SA_JSON) added to each property | Search Analytics is limited per site and per user per minute plus a daily load quota; URL Inspection 2,000 calls a day per property (developers.google.com/webmaster-tools/limits) |
| Bing Webmaster Tools API | Bing clicks, impressions, positions, keyword research (GetKeywordStats), inbound links, indexed pages | GS_SEO_BING_KEY | Free with a verified site; quota not published |
| Google Analytics 4 Data API | Sessions and key events by channel | Same service account + GS_SEO_GA4_PROPERTY | Free standard property; daily token quota per property |
| First-party data in Drupal | Signups (users), subscriptions (gs_subscription), cookieless pageviews (off by default) | none | Our database. A Matomo or Plausible server would need a new app (a Fly change), so the built-in counter comes first |
| PageSpeed Insights API | Lighthouse performance, lab LCP/CLS/TBT, field data | GS_SEO_GOOGLE_API_KEY (optional) | Works without a key on a small shared quota (we got HTTP 429 in testing); with a free key about 25,000 a day (third-party) |
| Chrome UX Report API | p75 LCP, INP, CLS for our origins | GS_SEO_GOOGLE_API_KEY | Free; 150 queries a minute |
| Google Trends | Interest over time | none | No general public API (the Trends API is an invite-only alpha since July 2025); we import the CSV export |
| Autocomplete: Google, YouTube, Bing, DuckDuckGo, Wikipedia, Amazon | Keyword ideas | none | Wikipedia's is the official MediaWiki API; the others are public suggestion endpoints with no published quota, so we cache 7 days, send at most 1 request a second per host, and each engine can be switched off in settings |
| Wikimedia pageviews API | Demand proxy for topics | none | Free; identify with a user agent |
| Common Crawl URL index | Competitor URL lists for content gap and web lookups | none | Free; we wait 2 s between calls and fall back to older crawls when the newest is busy |
| Common Crawl host-level web graph | Harmonic-centrality rank for GS Authority, host-level links | none (download) | Free bulk files; imported with `gs:seo-cc-ranks-import` |
| Open PageRank (now run by Keywords Everywhere) | Domain strength input | GS_SEO_OPR_KEY | Free: 30,000 domains a month, 60 requests a minute; free keys only work from the one IPv4 set on the account |
| Tranco list API | Popularity rank | none | Free; 1 query a second |
| Cloudflare Radar API | Popularity rank (1.1.1.1 DNS) | GS_SEO_CF_RADAR_TOKEN | Free API token |
| Wayback Machine CDX | Domain age (first capture) | none | Free |
| Hacker News search (Algolia) | Topic and link-prospect research | none | Free |
| schema.org checks (local) | JSON-LD parse and required properties | none | Offline |
| IndexNow | Tell Bing, Yandex and others about new URLs | GS_SEO_INDEXNOW_KEY (self-made) | Free; dry run unless `--send` |
| Google Ads Keyword Planner (optional) | CPC range, competition, volume ranges for PPC planning | GS_SEO_ADS_* (developer token + OAuth) | Free with a Google Ads account, no campaign needed; without spend it shows ranges |

### Free sources rejected, and why

- **Reddit Data API**: Reddit stopped accepting new API access requests on Oct 31, 2026 and commercial use needs a contract (third-party summary, reddireach.com, Nov 2026). The code path stays dormant.
- **Google Trends API**: invite-only alpha; we use the CSV export until invited.
- **Bing Web Search API**: retired by Microsoft in 2025, so no free live SERP from Bing.
- **Google Custom Search JSON API**: closed to new customers; it would also only give 100 free queries a day.
- **Scraping Google or Bing result pages**: against their terms. We never do it; live SERPs come only from APIs or manual imports.
- **Ahrefs Webmaster Tools**: free for verified sites but UI-only (no API on the free plan). Fine for Lee to use by hand; not automatable.
- **Moz API free tier, Semrush, Similarweb, SerpApi and DataForSEO trials**: trial-only or too small to plan around. DataForSEO stays the optional paid add-on.
- **Self-hosted Matomo or Plausible**: free software, but needs a new server or Fly app; deferred until Lee approves infrastructure. The built-in cookieless counter covers basics now.

## 3. Formulas

**Keyword difficulty (0–100)**: KD = round(100 × (0.40 A + 0.20 L + 0.15 I + 0.15 D + 0.10 G))

- A, who ranks: mean GS Authority (÷100) of the top-10 domains in the latest stored SERP snapshot; 0.5 when there is no snapshot.
- L, head term: 1 word 1.0, 2 words 0.7, 3 words 0.45, 4 or more 0.25.
- I, intent: transactional 1.0, commercial 0.8, navigational 0.6, informational 0.4, question 0.3.
- D, demand: log10(1 + monthly demand) ÷ 6, capped at 1 (Search Console impressions, else Keyword Planner, else Bing, else Wikipedia pageviews).
- G, our gap: (our position − 1) ÷ 50, capped at 1; 1 when we do not rank.
- Confidence: medium with 2+ of snapshot, demand and our position; low with one; very low with none. Bands: under 35 easy, 35–59 possible, 60+ hard.

**GS Authority (0–100)**: 100 × weighted mean of the inputs we have, weights renormalized over what exists; coverage reports how much weight had data.

- referring domains 0.35: log10(1 + RD) ÷ log10(10,001)
- Open PageRank 0.25: score ÷ 10
- Tranco 0.20: 1 − log10(rank) ÷ 6
- Common Crawl harmonic-centrality rank 0.10: 1 − log10(rank) ÷ 8
- age 0.10: years since first Wayback capture ÷ 15

**Content score (0–100)**: title has keyword 15 (partial 8); title 30–65 chars 5; meta 70–160 chars 5; meta has keyword 5; H1 has keyword 10; keyword in first 100 words 10 (partial 5); density 0.5–2.5% 10 (over 3% is stuffing, 0); 300+ words 5; 800+ words 5; H2/H3 with a keyword term 5; 2+ internal links 5; 1+ source link 5; all images have alt 5; slug has a keyword term 5; average sentence ≤ 25 words 5. Blocked keywords score 0.

## 4. Guardrails in code

`Guardrails::blockReason()` runs on every keyword, list, SERP snapshot, gap phrase, PPC group, title/meta audit and JSON-LD block. It blocks the banned word, the inspiration-credit simulator name, Hiroshima and Nagasaki as targets, race- or group-based crime keywords, and individual lookups (mugshots, inmate search, "who lives at"). PyrateRadio is allowed. The crawler only audits domains listed as ours. PPC is planning only.

## 5. Running it

- Enable: `drush en gs_seo` (new module; no config import needed). Settings: `/admin/config/search/gs-seo`.
- Credentials: environment variables or `$settings['gs_seo']['NAME']` in settings.php. Never in config or the repo. `drush gs:seo-sources` shows what is connected without printing values.
- Next.js panel: `cd cms/admin-ui && npm ci && npm run build && npm run install-into-drupal` copies the static export into `web/admin-ui/` (build output, gitignored). Pages: `/admin-ui/seo/`, `keywords/`, `ranks/`, `audit/`, `scores/`, `links/`, `ppc/`. They read `/admin/gs/api/seo/{op}` with the admin's Drupal session; POSTs send the CSRF token from `/session/token`.
- Tests: `php tests/seo/seo-analysis-test.php` (no Drupal); `drush php:script tests/seo/seo-routes-test.php` on a local test site only; `npm test` in cms/admin-ui.

## 6. Accounts Lee creates himself (free)

Nothing here has been signed up for. Each line says where the value goes: an environment variable, or the same name under `$settings['gs_seo']` in settings.php (on Fly that would be a secret, which is a deploy change for Lee or Will).

1. **Google Cloud project** (console.cloud.google.com, for example "gs-seo"): enable Search Console API, Google Analytics Data API, PageSpeed Insights API and Chrome UX Report API. Create a service account (no project roles needed) and a JSON key; store the file on the server outside the repo and set **GS_SEO_GOOGLE_SA_JSON** to its path. Create an API key restricted to the PageSpeed Insights and Chrome UX Report APIs: **GS_SEO_GOOGLE_API_KEY**. Add people under IAM (Will as Editor if he manages it).
2. **Google Search Console** (search.google.com/search-console): a Domain property for globalstatus.app, verified by a DNS TXT record at the DNS host (Hover). Repeat for every other domain Lee owns and plans to use (QuietEarth's domain once chosen, and any registered among globalsims.app, sdr-mesh.app, noglobe.app). Submit `https://globalstatus.app/sitemap.xml`. Settings → Users and permissions → Add user: the service account email with Restricted permission (read is enough), and Will as Full or Owner. In `/admin/config/search/gs-seo` add `sc-domain:globalstatus.app` to Search Console sites.
3. **Bing Webmaster Tools** (bing.com/webmasters): sign in, choose "Import from Google Search Console" to add and verify the same sites. Settings → API access → API key: **GS_SEO_BING_KEY**. Settings → User management to add Will. Add `https://globalstatus.app/` to Bing sites in the module settings.
4. **Google Analytics 4** (optional; needs a tag on the site, which is a front-end change): one property with a web data stream per domain. Admin → Property access management: add the service account email as Viewer, Will as needed. Property ID (numbers only): **GS_SEO_GA4_PROPERTY**. Without GA4, the module's own counters and signups still work.
5. **Open PageRank** (keywordseverywhere.com/openpagerank): free account and key, **GS_SEO_OPR_KEY**. The free key only works from one IPv4 address set on the account (changeable once a week); Fly's outbound address can change, so run `gs:seo-authority` from a machine with a fixed IP, or leave it off.
6. **Cloudflare** (free account): My Profile → API Tokens → create a custom token with Radar read access: **GS_SEO_CF_RADAR_TOKEN**.
7. **IndexNow**: no account. Generate a random 32-character hex string: **GS_SEO_INDEXNOW_KEY**. The module serves it at `/{key}.txt`.
8. **Google Ads, for Keyword Planner** (optional, no spend): create a Google Ads manager account and a client account, skip campaign creation and do not add billing. API Center in the manager account → apply for a developer token: **GS_SEO_ADS_DEVELOPER_TOKEN**. Client account ID (digits only): **GS_SEO_ADS_CUSTOMER_ID**; manager ID: **GS_SEO_ADS_LOGIN_CUSTOMER_ID**. In the Cloud project create an OAuth client (Desktop) and generate a refresh token for the Ads user: **GS_SEO_ADS_CLIENT_ID**, **GS_SEO_ADS_CLIENT_SECRET**, **GS_SEO_ADS_REFRESH_TOKEN**. Add Will under Admin → Access and security with read-only access.
9. **Google Trends**: no account; export CSVs by hand.

Check with `drush gs:seo-sources`, which lists missing names without printing values.
