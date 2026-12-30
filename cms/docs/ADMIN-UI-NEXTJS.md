# Next.js admin panels (`cms/admin-ui`)

Some Drupal admin screens get a richer control panel built with Next.js (WOR-34, Lee t144u/t145u).
The first is the **Nuke Simulator control panel** at **Configuration › Content authoring › Nuke Simulator
settings** (`/admin/config/content/nuke-simulator`).

Drupal stays in charge: sign-in, permissions, CSRF, storage, revisions, the export and the guided tours.
The panel is a static page that Drupal shows inside its normal admin layout.

## How it fits together

```
Browser (signed-in editor)
 └─ /admin/config/content/nuke-simulator         Drupal page (gs_admin theme, tabs, App preview button)
     ├─ <iframe src="/admin-ui/nuke/">           Next.js static export (same origin)
     │    ├─ GET  /admin/gs/api/nuke-panel?_format=json        read (admin only, no-store)
     │    ├─ GET  /session/token                               CSRF token
     │    └─ POST /admin/gs/api/nuke-panel  + X-CSRF-Token     save (admin only)
     └─ App preview pane (gs_preview, WOR-33)    gets the panel's live values
```

- **No new Fly app, machine, volume or IP.** The Next.js app is built with `output: 'export'` in a
  `node:22-alpine` build stage of `cms/Dockerfile` and copied to `web/admin-ui/`. Caddy (FrankenPHP)
  serves it as plain files. There is no Node process at runtime and the source folder is removed from the image.
- `/admin-ui/*` holds no data, only the empty panel. Hashed bundles are cached as immutable, the HTML
  revalidates (`no-cache`), and everything sends `X-Frame-Options: SAMEORIGIN` and `X-Robots-Tag: noindex`.
- If the build is missing (for example on a dev site that never ran it), the Drupal page says so and links to
  the classic form.
- The **Classic form** tab (`/admin/config/content/nuke-simulator/classic`) is the original Drupal form, with the
  same settings. Its route name is unchanged (`gs_app_data.nuke_settings`).

## Security

| Check | Where |
| --- | --- |
| Read and save need **Administer Global Status app data** | route requirements (`gs_app_data.routing.yml`) |
| Saves need the session's CSRF token in `X-CSRF-Token` | `_csrf_request_header_token` on the POST route |
| Each weapon edit also needs node **update** access | `NukePanelController::save()` |
| Only nuclear simulators and hypothetical presets can be edited; only known settings and the 14 known labels | `save()` allow-lists |
| Everything is validated before anything is written (422 with every problem) | `save()` |
| Anonymous: panel page 403, JSON 403, POST 403; `/jsonapi/layer` POST stays 405 | tests + `cms-post-deploy.sh` |
| Responses are `Cache-Control: no-store, private` | `NukePanelController::noStore()` |
| Text is stripped of tags; labels refuse "OSINT" jargon, as the classic form does | client and server |
| Messages to the host page are posted only to this origin, and the host accepts them only from the panel frame | `lib/api.ts`, `js/nuke-panel-host.js` |

## What a save does

1. The panel sends **only what changed**: settings, labels and weapon yield, burst type and burst height,
   plus the editor's **revision note**.
2. Settings and labels are saved to `gs_app_data.nuke`. Each changed weapon gets a **new node revision** with the
   note as its revision log, so it shows on the weapon's Revisions tab.
3. The public export is marked dirty, so `nuke.json` is rebuilt about 30 s later (debounced; `gs_core` export
   scheduler). A log entry records who saved what.
4. The UI is optimistic: the panel shows "All changes saved" at once. If the CMS refuses the save, it goes back
   to "Unsaved changes", keeps the editor's values and lists the problems.
5. **Ctrl/Cmd+S** saves; **Discard** goes back to the saved values.

## Live app preview (WOR-33)

The **App preview** button (Alt+P) on the panel page opens the same preview pane as the edit forms. As the
editor types, the panel posts its values to the host page (`gs-admin-ui:values`). The host passes them on as a
`gs-preview:values` DOM event, and the pane forwards them to the app frame as a `gs-preview:patch` for the
`gs_app_data_nuke_settings` item.

The live values are the settings, the labels and the selected weapon's key, yield, burst and height. They carry
no tokens and no edit URLs.

The app does not apply Nuke Simulator settings live yet, so the pane says *"shows after Save"*. Once saved,
the preview's save counter moves and the app frame re-reads the draft catalog within a couple of seconds.

## The ring picture is a schematic

The panel draws the damage zones in catalog order, with their colours, thresholds and killed/injured
percentages, evenly spaced. The whole group grows with log10(yield) only as a visual cue. It is labelled
**"SCHEMATIC · NOT TO SCALE"**. The real distances are worked out in the app from yield, burst type and height;
Will's calculator is not copied into the CMS.

## Develop

```bash
cd cms/admin-ui
npm ci
npm test                      # vitest: yield maths, filters, validation, save payloads, CSRF retry
npx next build && node scripts/install-into-drupal.mjs   # -> web/admin-ui/ (gitignored)
```

Then open `/admin/config/content/nuke-simulator` on a local site (`php -S 127.0.0.1:8934 .ht.router.php` from
`cms/web`, signed in with `drush uli`).

`scripts/admin-theme-test.sh` builds the panel if `web/admin-ui/` is missing (`GS_ADMIN_UI_REBUILD=1` forces it)
and runs:

- `tests/admin-theme/e2e/nuke-panel.spec.mjs`: loads, edits a yield, saves with a note, reloads to check it
  persisted, checks the revision log, validation, the CSRF requirement, the preview hookup and anonymous refusal;
- the panel tour in `tours.spec.mjs`;
- server checks in `tests/app-data/app-data-test.php` section 8: 422 on bad input, allow-lists, revision and
  note, export dirty, `nuke.json` values.

## Adding another panel

1. Add `cms/admin-ui/app/<name>/page.tsx` and a client component.
2. Add a Drupal route that renders the iframe (copy `NukePanelController::page()`), plus admin-only JSON
   read/save routes with `_csrf_request_header_token`.
3. Add a tour in the owning module's `config/optional`, installed by a `hook_update_N`.
4. Add e2e tests and screenshots.

## Licences

Next.js, React and React DOM are MIT. Build-only tools: TypeScript and SWC helpers (Apache-2.0), lightningcss
(MPL-2.0), caniuse-lite (CC-BY-4.0). Next.js also pulls in `sharp`/libvips (Apache-2.0/LGPL-3.0) as an optional
build-time dependency for image optimization. The panel does not use it (`images.unoptimized`), and it is not
in the exported files or the runtime image.

## Files

- `cms/admin-ui/`: the Next.js app (`app/`, `components/`, `lib/`, `tests/unit/`).
- `web/modules/custom/gs_app_data/src/Controller/NukePanelController.php`: host page, read and save.
- `web/modules/custom/gs_app_data/js/nuke-panel-host.js`, `css/nuke-panel-host.css`: frame sizing and the preview relay.
- `web/modules/custom/gs_app_data/config/optional/tour.tour.gs_nuke_panel.yml`, `gs_app_data_update_11004`.
- `web/modules/custom/gs_preview/js/preview-pane.js`: accepts values from a non-form host (`[data-gs-preview-host]`).
