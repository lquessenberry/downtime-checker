# Global Status Admin (`gs_admin`)

A custom Drupal 11 admin theme for the Global Status CMS. It is **not** Gin, not a Gin sub-theme and
not Claro: the base theme is core `stable9`, which supplies markup only (no CSS). Every visual rule,
template override and script here was written for Global Status.

Companion module: `web/modules/custom/gs_admin_ux` (touch gestures, status pills, per-type lists,
media library widgets). Enabling `gs_admin_ux` installs this theme and sets it as the admin theme.

## Design

- **Brand:** night `#070b10`, signal `#7ec8ff`, pulse `#3dff9a`, alarm `#ff4d4d`, amber `#ffb020`,
  from the Global Status token kit (`globalstatus/assets/tokens`, WOR-5). The logo is the app mark
  (globe ring + green status pulse) from the asset sets.
- **Dark first, light ready:** `css/tokens.css` uses `light-dark()`, so the theme follows
  `prefers-color-scheme`. The top-bar toggle cycles *system → dark → light* and remembers the choice
  in `localStorage` (applied before first paint, no flash).
- **Data dense:** 14 px base, tabular numerals, mono machine names, uppercase micro-labels, sticky table
  headers, colored status pills that always carry text.
- **Shell:** sticky top bar (menu button, brand, breadcrumb, scheme toggle, account menu); left
  navigation built from the core admin menu with icons and disclosure buttons. Below 64rem it becomes an
  off-canvas drawer (modal: background `inert`, focus moves in, Escape closes). Above 64rem it can
  collapse to an icon rail (remembered).
- **Lists:** dense tables on desktop. Below 48rem every list table becomes labelled cards (cells carry
  `data-label`); tabledrag tables stay tables and scroll sideways instead.
- **Entity forms:** two columns: fields on the left, publishing meta (status, last saved, author,
  revision log, authoring and other details) in a sticky sidebar; one sticky action bar for Save/Delete.
  Every form's actions are sticky; the bulk-operations bar only appears once rows are selected.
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

- Contrast is checked for both schemes. A sample: dark text 14.7:1, dark muted 7.2:1, light muted
  6.7:1, accent on surface 10.4:1 (dark) and 6.6:1 (light), form control borders ≥ 3.5:1. The axe-core
  WCAG 2.0–2.2 A/AA run passes on the lists, the node form, the media grid and config in both schemes.
- There's one 2 px focus ring everywhere (core strips the outline from dropbuttons; we put it back).
- Skip link, landmarks, `aria-current` in the nav and tabs, `aria-expanded` disclosures, and live
  status messages (errors use `role=alert`).
- Touch targets are 44 px on coarse pointers, and inputs are 16 px on touch so iOS doesn't zoom.
- `prefers-reduced-motion` disables transitions and gesture slides. `forced-colors` maps focus and
  links to system colors.
- Every gesture has a non-gesture twin (WCAG 2.5.1), listed in the `gs_admin_ux` README.

## Files

| Path | What |
| --- | --- |
| `gs_admin.info.yml`, `gs_admin.libraries.yml` | Theme definition, regions, library extensions for dialog, dropbutton, vertical tabs, tabledrag, media library |
| `gs_admin.theme` | Preprocess (icons, user menu, nav current item, data-labels, tab `aria-current`), node form layout alter, sticky actions |
| `css/tokens.css` | Design tokens (`light-dark()`) |
| `css/base.css`, `shell.css`, `nav.css` | Base and buttons, app shell and drawer, navigation, tabs, breadcrumbs |
| `css/forms.css`, `node-form.css`, `tables.css`, `components.css` | Forms and details, entity form layout, tables and cards plus the swipe tray, messages, cards, panels, pager |
| `css/dialog.css`, `dropbutton.css`, `vertical-tabs.css`, `tabledrag.css`, `media-library.css` | Core widget restyles, attached only with their core library |
| `js/shell.js` | Drawer, rail, menu disclosures, scheme toggle, message dismiss, `Drupal.theme.message`, table roles, overflow regions |
| `templates/**` | Shell, navigation, tables, messages, entity form, fields, views, admin lists |
| `config/optional/block.block.gs_admin_*.yml` | Block placement |
| `images/icons.svg` | Icon sprite (original drawings) |
| `logo.svg`, `favicon.svg` | Global Status mark (from the asset sets) |

## What still uses core markup or styling

- Form elements use stable9 markup (`.form-item`, `.description`, …) and are restyled by CSS only.
- jQuery UI dialog, autocomplete, dropbutton, vertical tabs and tabledrag DOM come from core JS. We
  restyle them but don't rewrite them, so they keep working with core updates.
- CKEditor 5 isn't enabled on this site (no formatted-text editor yet), so it gets no styling yet.
- The off-canvas dialog, Views UI, Field UI and status report get base styling only, with no bespoke
  layout.
- The front-end node view (`/node/N`) uses the default front-end theme. The CMS is decoupled, so nobody
  browses it.

## Credits and licenses

- Theme code: GPL-2.0-or-later (Drupal).
- Logo and favicon: Global Status asset kit (`globalstatus/assets`, MIT OR Apache-2.0, same repo).
- Icons in `images/icons.svg`: original drawings for this theme, GPL-2.0-or-later.
- Fonts: none are shipped. If IBM Plex Sans, Plex Sans Condensed or Plex Mono (SIL OFL) are installed on
  the device, they're used; otherwise system fonts.
- Inspiration only, with no code copied: Gin and Claro (what to beat), Fences and Semantic Views (markup ideas).
