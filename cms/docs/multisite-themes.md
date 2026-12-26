# Multidomain Drupal Brand Themes

This documents how the 9 Global Status brand domains render Drupal 11 CMS pages using proper Twig themes extended directly from each domain's live homepage.

## Visual Fidelity Principle

Each domain subtheme extends its current live homepage (`https://<domain>/`, matching `piece2-landing/out/<domain>/brand-home.html`) 1:1 into Drupal CMS pages (`/`, `/news`, `/wiki`, `/pricing`, `/privacy`, `/terms`, `/user/login`, `/user/register`, `/user/password`, `/quietearth`, and node views):

- Outer void `#05070d`, content/footer background `#0B1120`
- Georgia serif display headings (`h1`) with `.accent` highlight in `--accent-line`
- `system-ui` body typography (zero external font requests, zero tracking scripts)
- Exact 3-column `.nav` header carrying the domain's geometric globe mark SVG, live homepage section links, `News`, `Wiki`, right-side `Sign in` / `Request preview` action, and pill CTA button
- Exact `.brand-foot` footer carrying the brand mark, tagline, live homepage links, `News`, `Wiki`, `Methodology`, `Privacy`, and `Terms`
- Frosted glass cards (`--glass`, `backdrop-filter: blur(16px) saturate(180%)`, `--glow` halo, `16px` radius) and live button colors
- **QuietEarth** (`gs_brand_quietearth`) loads zero AdSense or advertising libraries, and keeps Hiroshima/Nagasaki entries in memorial tone.
- No invented logos, counts, testimonials, trust badges, or prohibited intelligence-jargon wording.

## Architecture

### Shared Base Theme
- `cms/web/themes/custom/gs_brand_base` (`base theme: stable9`)
  - CSS: `base.css`, `components.css`, `digest.css`, `auth.css`, `drupal-compat.css`
  - JS: `brand-nav.js` (mobile menu drawer + preview domain selector)
  - Overrides `gs_digest/digest` light CSS with dark brand-tokenized styles
  - Twig templates covering layout (`html`, `page`, `page--gs-auth`), blocks, messages, breadcrumbs, tabs, pager, nodes (`gs_news_digest`, `gs_digest_entry`, `gs_wiki_page`), `gs_digest` news/wiki views, CMS home, legal pages, QuietEarth page, and the preview gallery

### 9 Per-Domain Subthemes (`base theme: gs_brand_base`)
| Domain | Subtheme | Primary CTA | Accent Line | Card Surface |
| --- | --- | --- | --- | --- |
| `globalstatus.app` | `gs_brand_globalstatus` | `#0EA5E9` | `#10B981` | `#0d1424` |
| `noglobe.app` | `gs_brand_noglobe` | `#A3E635` | `#A3E635` | `#0c0d11` |
| `quietearth.app` | `gs_brand_quietearth` | `#D97706` | `#D97706` | `#0d100e` |
| `sdr-mesh.app` | `gs_brand_sdr_mesh` | `#F59E0B` | `#F59E0B` | `#111827` |
| `globalsims.app` | `gs_brand_globalsims` | `#F97316` | `#F97316` | `#092c2e` (teal blend) |
| `globalhistory.app` | `gs_brand_globalhistory` | `#B45309` | `#BA611D` | `#151b24` |
| `globalbiblehistory.app` | `gs_brand_globalbiblehistory` | `#C28E5C` | `#C28E5C` | `#131b29` |
| `globalwarhistory.app` | `gs_brand_globalwarhistory` | `#92400E` | `#AC6E4A` | `#131517` |
| `globalbigfootsightings.app` | `gs_brand_globalbigfootsightings` | `#EA580C` | `#EA580C` | `#0b2415` (forest blend) |

Contrast note: `globalwarhistory.app` lifts raw `--muted` (`#64748B`, 3.96:1 on `#0B1120`) to `#94A3B8` (7.34:1). `globalsims.app` and `globalbigfootsightings.app` blend `--surface` into `#05070d` matching the live homepage glass card rendering so text stays high contrast. Dark button ink (`#05070d`/`#0B1120`) is used on bright button backgrounds to preserve the exact live hue with WCAG AA contrast.

### Theme Negotiation Module (`gs_brand_theme`)
- `DomainThemeNegotiator` runs at **priority 50** (higher than `gs_admin_ux`'s `AuthThemeNegotiator` at priority 10):
  - Leaves **all** `_admin_route` paths, `/admin/*`, and authenticated user-profile/edit pages on `gs_admin`.
  - Applies the domain's brand subtheme to all public routes and anonymous auth routes (`/user/login`, `/user/register`, `/user/password`).
- `BrandRouteSubscriber` wraps `GET /start`, `gs_apps.privacy`, `gs_apps.terms`, and `gs_quietearth.home` in Twig render arrays while keeping `POST /start` on untouched `gs_start`/`gs_apps` trial handlers.
- `gs_digest` refactored from raw HTML string concatenation to 5 `#theme` Twig templates (with module-level fallbacks overridden by `gs_brand_base`).

### Caching & Leak Prevention
- All theme preprocess and controller render arrays declare `url.site`, `theme`, and `url.query_args:brand_preview` cache contexts.
- Drupal internal `page_cache` keys responses by full URI (host + path + query string), isolating all 9 domains and preview URLs.
- Preview query parameter (`?brand_preview=<domain>`) is strictly restricted to staging/control-plane hosts (`globalstatus-cms-stage.fly.dev`, `localhost`, `127.0.0.1`) and disabled when `DRUPAL_ENV=prod`.

## Staging Preview URLs
- Gallery: `https://globalstatus-cms-stage.fly.dev/_theme-preview`
- Per-domain preview: append `?brand_preview=<domain>` to `/start`, `/news/<domain>`, `/wiki/domain/<domain>`, `/pricing`, `/privacy`, `/terms`, or `/user/login`.

## Persistence Across Restarts
- All themes (`gs_brand_base` + 9 subthemes) and `gs_brand_theme` live in the Docker image under `cms/web/themes/custom/` and `cms/web/modules/custom/`.
- Theme/module enablement lives in the persistent SQLite databases under `/data/db/` (never wiped by `/data/multisite/restore.sh --from-start`).
- `cms/scripts/enable-brand-themes.php` is idempotent and can be re-run per site via `drush --uri=https://<domain> scr scripts/enable-brand-themes.php`.

## Alignment with Future Single-Drupal `drupal/domain` Migration
When migrating from SQLite multisite (`sites.php` + `gs_apps`) to a single Drupal instance with `drupal/domain`:
1. Keep `gs_brand_base`, all 9 `gs_brand_*` subthemes, and `DomainThemeNegotiator` unchanged.
2. Update `BrandCatalog::currentDomain()` / `resolveDomain()` to read the active `domain.negotiator` entity.
3. No Twig template or CSS rewrites are required.

## Single Page Title and Single Branded Footer (Dec 26, 2026)

- **One H1 per page.** Drupal's page-title block printed a plain `<h1 class="gsb-h1">` above news, wiki, legal, home, and theme-preview content that already renders its own styled `<h1 class="gs-digest__title">` (or hero/legal H1). `gs_brand_base_preprocess_block()` now flags the page-title block on routes whose content supplies its own H1 (`_gs_brand_base_content_has_own_h1()`), and `block.html.twig` skips rendering it. The template's H1 remains the single accessible heading. Routes without their own H1 (pricing, login, 404, help, etc.) keep the page-title block.
- **One footer.** `gs_ads` appended a generic `gs-legal-foot` footer through `page_bottom` after the branded `.brand-foot`, with Global Status text on every domain and links that dropped `brand_preview`. `gs_brand_base_page_bottom_alter()` removes that duplicate on brand themes, and `BrandCatalog::buildThemeContext()` adds its Cookies, About, and Contact links to the branded footer (after Privacy and Terms), carrying `brand_preview` in preview mode. Home, Live globe, Pricing, and Sign in from the old footer remain reachable from the branded header and footer. `.brand-foot` now carries `role="contentinfo"`, which the removed legal footer previously provided. The `gs_ads` module itself is unchanged, so admin pages and the ads tests are unaffected.
