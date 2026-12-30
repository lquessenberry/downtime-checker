# Global Status Admin (`gs_admin`)

A custom Drupal 11 admin theme for the Global Status CMS. It is **not** Gin, not a Gin sub-theme and
not Claro: the base theme is core `stable9`, which supplies markup only (no CSS). Every visual rule,
template override and script here was written for Global Status.

Companion module: `web/modules/custom/gs_admin_ux` (touch gestures, status pills, per-type lists,
media library widgets). Enabling `gs_admin_ux` installs this theme and sets it as the admin theme.

## Design

- **Brand tokens (source of truth):** `css/tokens.css` takes its values from Lee's brand / UI tokens on
  `origin/wip/brand-tokens` (commit `a73e289`, the visualizer's `:root` and live-overlay legend). Only
  the values were copied; that branch is not merged. Dark: bg `#04070d`, panel `#060e18`, ink `#d7f6ff`,
  cyan `#3cf0ff`, up `#3dff9a`, down `#ff3b6b`, gold `#f0c14a`, cyan lines at 18 % / 42 %, the layer
  colours (jam, air, AIS, war, radio), Orbitron + IBM Plex Mono, the .08–.22em tracking, the cyan glows
  and the 1.6 s status pulse. The light scheme is derived from the same hues, darkened until AA passes.
  The logo is the app mark (globe ring + green status pulse) from the asset sets.
- **Dark first, light ready:** `css/tokens.css` uses `light-dark()`, so the theme follows
  `prefers-color-scheme`. The top-bar toggle cycles *system → dark → light* and remembers the choice
  in `localStorage` (applied before first paint, no flash). Shadows and glows pick their colour per
  scheme too (`light-dark()` only takes colours, so the unused layer is transparent).
- **Mobile first:** base CSS targets a ~360 px phone with touch. Wider layouts are added with
  `min-width` media queries and container queries (`gs-list` cards ↔ table at 48rem, `gs-vtabs`
  accordion ↔ vertical tabs at 40rem, `gs-actions` for the action bar). Desktop density (smaller
  controls) only applies at 64rem with a fine pointer. The one `max-width` query left is in
  `dialog.css`, because jQuery UI writes inline sizes that only a small-screen override can beat.
- **Shell:** sticky top bar (menu button, brand, scheme toggle, account menu; breadcrumbs from 64rem);
  left navigation built from the core admin menu with icons and disclosure buttons. Below 64rem it is
  an off-canvas drawer (modal: background `inert`, focus moves in, Escape closes). Above 64rem it can
  collapse to an icon rail (remembered). Tabs scroll sideways with fade edges, and the active tab is
  scrolled into view.
- **Lists:** labelled cards on phones (cells carry `data-label`), dense tables once the list is 48rem
  wide. Exposed filters are one search field plus a **Filters** button that opens a bottom sheet, with
  a removable chip per active filter (inline toolbar from 48rem). Bulk operations stay hidden until a
  row is selected (tap the checkbox or long-press a card); then a bottom bar shows the count, an action
  picker sheet (destructive actions last, in red) and Apply. Swipe left on a card to uncover a
  fixed-width actions tray behind it: the card's cells re-wrap beside the tray (nothing is clipped),
  the checkbox stays visible and Delete sits apart at the bottom.
- **Forms (entity and config):** one column, full-width fields, 48 px targets, 16 px+ input text (no
  iOS zoom), labels above fields. Long help texts collapse behind a "?" toggle on phones. Inputs get
  `inputmode`, `autocomplete`, `enterkeyhint` and no-autocorrect hints by type and name
  (`gs_admin_input_hints()`). Save / Preview / Delete live in a sticky bottom bar that clears the
  safe-area inset (`viewport-fit=cover`); Delete is separated and red. Details and vertical tabs are an
  accordion of 48 px summaries. Long node forms are split into sections with a sticky jump nav
  (Layer: Basics, Source, Display, Access; also Data source, Pin, Simulator). Errors are inline (core
  Inline Form Errors), open their section and scroll into view, and the jump nav flags the step.
  Publishing meta sits below the content on phones and becomes a sticky sidebar at 64rem.
- **Controls:** touch-sized selects, 22 px checkboxes and radios on 48 px rows, a full-size file picker
  button, media library cards and type menu sized for thumbs, 48 px autocomplete options. Tabledrag
  rows get 48 px handles plus Move up / Move down buttons (they drive core's keyboard reordering).
- **Sign-in:** `/user/login`, `/user/password`, `/user/register` and reset links render in gs_admin
  for everyone (`gs_admin_ux` route subscriber + theme negotiator) with a minimal brand card layout
  (`page--gs-auth`) and username / current-password autofill.
- **Dialogs:** core's jQuery UI dialog restyled; on phones it becomes a bottom sheet.
- **Media library:** full visual layer (core ships none without Claro): selection grid with
  click-to-select cards, upload panel, Grid/Table switch, selection count, widget thumbnails.

## Semantic markup (Fences / Semantic Views ideas, no extra modules)

- Blocks have no wrapper unless they show a label.
- Regions add no wrapper.
- `field.html.twig`: a hidden-label single value prints only the value. Hidden-label multi-value prints one
  `<ul>`. A labelled field is a `<dl>`.
- `views-view.html.twig`: keeps the classes Views AJAX needs, uses `<header>` / `<footer>` and
  `role="search"` for exposed filters, and drops empty wrappers.
- Local tasks and local actions render as labelled `<nav>` landmarks with real lists.
- Admin overview pages (Dashboard, Structure) render as a list of cards instead of `<dl>` soup.
- Tables get explicit ARIA table roles, so card layout keeps its semantics in every screen reader.

We evaluated the **Fences** contrib module (3.0.9, D11) and **Semantic Views** (`semanticviews` 3.1.0,
D11). Both work with D11, but this CMS is decoupled: content displays are never rendered for the
public, and JSON:API ignores field markup. The theme-level templates above cover the admin. Add Fences
later if an editor-facing preview display needs per-field markup control.

## Accessibility (target: WCAG 2.2 AA)

- Contrast is checked for both schemes (WCAG 2.2 AA: 4.5:1 text, 3:1 UI). Brand values adopted as-is
  unless marked *changed*:

  | Token | Dark | on panel | Light | on surface |
  | --- | --- | --- | --- | --- |
  | text | `#d7f6ff` | 17.1 | `#06121b` | 18.9 |
  | text-muted (*changed*: brand `#6f8b99` is 3.97:1 on a selected row) | `#7d98a6` | 6.38 (4.71 selected row) | `#4a5f6b` | 6.69 |
  | accent / links | `#3cf0ff` | 13.9 | `#006b78` | 6.22 |
  | text on accent buttons | `#04070d` on cyan | 14.5 | `#fff` on `#006b78` | 6.22 |
  | pulse (up) | `#3dff9a` | 14.7 | `#0a7a47` | 5.40 |
  | alarm (down, errors) | `#ff3b6b` | 5.62 (5.18 on error bg) | `#c4224f` | 5.69 (4.93 on error bg) |
  | amber | `#f0c14a` | 11.5 | `#8a5a00` | 5.93 |
  | control borders (*changed*: brand cyan-dim `#1a8fa0` lifted) | `#2a9fb0` | 6.17 | `#5d7a86` | 4.57 |
  | layer colours jam / air / AIS / war / radio | brand legend | 7.5 / 10.7 / 15.1 / 5.6 / 12.0 | derived | 5.4 / 6.6 / 5.7 / 5.7 / 6.1 |

  The axe-core WCAG 2.0–2.2 A/AA run passes on the lists, the node form, the media grid, config and
  the login page in both schemes and at 360, 390 and 1440 px.
- There's one 2 px focus ring everywhere (core strips the outline from dropbuttons; we put it back).
- Skip link, landmarks, `aria-current` in the nav and tabs, `aria-expanded` disclosures, and live
  status messages (errors use `role=alert`).
- Touch targets are 48 px by default (44 px only at 64rem with a mouse), and input text is 16 px+ so
  iOS doesn't zoom.
- `prefers-reduced-motion` disables transitions, gesture slides and the status pulse. `forced-colors` maps focus and
  links to system colors.
- Every gesture has a non-gesture twin (WCAG 2.5.1), listed in the `gs_admin_ux` README.

## Files

| Path | What |
| --- | --- |
| `gs_admin.info.yml`, `gs_admin.libraries.yml` | Theme definition, regions, library extensions for dialog, dropbutton, vertical tabs, tabledrag, media library |
| `gs_admin.theme` | Preprocess (icons, user menu, nav current item, data-labels, tab `aria-current`), input hints, viewport-fit, node form sections and layout, sticky actions, search filters, login autofill, auth page suggestion |
| `css/tokens.css` | Design tokens (`light-dark()`), from Lee's brand tokens |
| `css/base.css`, `shell.css`, `nav.css` | Base and buttons, app shell and drawer, navigation, tabs, breadcrumbs |
| `css/forms.css`, `node-form.css`, `tables.css`, `components.css`, `auth.css` | Forms, details, sections, sheets, filters, chips and bulk bar; entity form layout; tables and cards plus the swipe tray; messages, cards, panels, pager; sign-in card |
| `css/dialog.css`, `dropbutton.css`, `vertical-tabs.css`, `tabledrag.css`, `media-library.css` | Core widget restyles, attached only with their core library |
| `js/shell.js` | Drawer, rail, menu disclosures, scheme toggle, message dismiss, `Drupal.theme.message`, table roles, overflow regions |
| `js/forms.js` | Bottom sheets, filters sheet + chips, bulk bar + action sheet, tab fades, help toggles, error reveal, section jump nav, tabledrag Move buttons |
| `templates/**` | Shell, sign-in layout (`page--gs-auth`), navigation, tables, messages, entity form, fields, views, admin lists |
| `config/optional/block.block.gs_admin_*.yml` | Block placement |
| `images/icons.svg` | Icon sprite (original drawings) |
| `logo.svg`, `favicon.svg` | Global Status mark (from the asset sets) |

## What still uses core markup or styling

- Form elements use stable9 markup (`.form-item`, `.description`, …) and are restyled by CSS only.
- jQuery UI dialog, autocomplete, dropbutton, vertical tabs and tabledrag DOM come from core JS. We
  restyle them but don't rewrite them, so they keep working with core updates. Core skips vertical
  tabs below 640 px, so phones get plain details (styled as the same accordion). Core's
  `vertical-tabs.css` is removed via `libraries-override`.
- CKEditor 5 isn't enabled on this site (no formatted-text editor yet), so it gets no styling yet.
- The off-canvas dialog, Views UI, Field UI and status report get base styling only, with no bespoke
  layout.
- The front-end node view (`/node/N`) uses the default front-end theme. The CMS is decoupled, so nobody
  browses it.

## Credits and licenses

- Theme code: GPL-2.0-or-later (Drupal).
- Logo and favicon: Global Status asset kit (`globalstatus/assets`, MIT OR Apache-2.0, same repo).
- Icons in `images/icons.svg`: original drawings for this theme, GPL-2.0-or-later.
- Brand tokens: Lee Quessenberry's brand / UI tokens, `origin/wip/brand-tokens` `a73e289` (same repo,
  values only). Contrast-driven changes are listed under Accessibility.
- Fonts: none are shipped. If Orbitron, IBM Plex Sans, Plex Sans Condensed or Plex Mono (all SIL OFL)
  are installed on the device, they're used; otherwise system fonts.
- Inspiration only, with no code copied: Gin and Claro (what to beat), Fences and Semantic Views (markup ideas).
