# App preview

Added in walkthrough revision 5 (WOR-33). Staging CMS release **v21**, image `cms-2afdb6b`. The app side is on `globalstatus-stage` release **v88**, image `franken-e332c7f`. Screenshots were taken on staging on 30 November 2026, about 3:10 PM America/Chicago. Nothing was saved while they were taken: the label in the form was typed, previewed, and then put back.

Authors can now see the real Global Status app with their changes applied, next to the form they are editing. No publish or export run is needed first. The app reads the CMS over the same decoupled API it always uses, through a private preview channel.

## Where to find it

- **App preview page.** Click *App preview* in the left navigation (`/admin/gs/preview`).
- **Next to a form.** Every app content form has an **App preview** button in the bottom action bar, next to **Save**. You can also press **Alt+P**. This covers layers, sources, providers, pins, simulators, layer groups and the other app vocabularies, feature flags, UI text, basemaps, streams, and the Nuke Simulator catalog and settings. CRM, support, billing and marketing forms don't have it, because the app doesn't show that data.

![Layer form with the App preview button in the action bar](shots/app-preview/form-button.png)

## Preview next to a form

On a wide screen the pane opens on the right and the form moves over to make room. Drag the pane's left edge to resize it, or focus the edge and use the arrow keys. On a phone the pane fills the screen, and **Close** takes you back to the form.

![Preview pane beside the layer form](shots/app-preview/form-pane.png)

When you type a new layer name, the frame's LAYERS picker shows it about a quarter of a second after you stop typing, without a reload. On staging it took 2.2 s from typing to the label changing inside the frame. The status line says what was applied (for example "Live: name"). In this screenshot the layer sits in the collapsed *Global disasters* group; open that group in the frame to see the new name.

![Typed layer name applied live in the frame](shots/app-preview/form-live-label.png)

On a phone:

![Preview pane as a full-screen sheet on a phone](shots/app-preview/form-phone-sheet.png)

## The App preview page

The page shows the whole app at three sizes. The toolbar has:

- **Desktop / Tablet / Phone** sizes the frame. Tablet and phone scale down to fit.
- **Live** applies saved changes as soon as they happen. Turn it off to freeze the frame.
- **Drafts** includes unpublished items. Turn it off to see exactly what the public sees.
- **Reload** reloads the frame. **Open in new tab** opens the same preview full size in a new tab, and live values from an open form still reach it.
- The status line says whether the frame is connected and what changed last.

| Desktop | Tablet | Phone |
| --- | --- | --- |
| ![Desktop](shots/app-preview/page-desktop.png) | ![Tablet](shots/app-preview/page-tablet.png) | ![Phone](shots/app-preview/page-phone.png) |

## What updates when

| Change | When you see it in the frame |
| --- | --- |
| Typing a layer name, swatch color or weight; a layer group name or weight; the `site.title` UI text | Live, about 0.3 s after you stop typing, with no reload and before you save |
| Other typed values (description, credit, legend, caveat, other UI text, feature flags) | After **Reload** (your unsaved values are kept for the frame) or after **Save** |
| Saving any app item or app setting | Within about 2 s. Renames, headings and order change in place. Adding, removing or switching off a layer, or changing runtime settings, reloads the frame once |
| Item types the app doesn't read yet (simulator rings and stages, ticker messages) | The pane says so. They appear once the app reads that data |

Unsaved values only ever affect your own preview frame. The public site and public API change only when you save and the item is published.

## Guided tour

The App preview page has its own tour (the 15th). Start it with the help button in the top bar, **Alt+T**, or `?tour=1`. See [Guided tours](guided-tours.md#app-preview).

## How it stays private

- Each pane gets a personal preview pass. It is signed by the CMS, lasts 15 minutes, works only for the preview, and is renewed automatically while the page is open. It travels in the part of the frame address that browsers never send to a server, so it never shows up in server logs.
- Only the CMS site can embed the app's preview page (`frame-ancestors`). Every other page of the app can't be framed by anyone else.
- The preview API answers only the app's own site, never caches, and returns the same public data shapes as the export, so private records (contacts, tickets, subscriptions and so on) and operator fields are never included.
- The public API is unchanged. Anonymous writes are still refused (`POST /jsonapi/layer` returns 405, `/jsonapi/user/user` returns 404, private bundles return 404).

Technical details are in the module README, `web/modules/custom/gs_preview/README.md`.
