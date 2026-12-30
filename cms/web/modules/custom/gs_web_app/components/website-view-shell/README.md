# Website View shell (`gs_web_app:website-view-shell`)

Drupal 11 Single Directory Component that wraps the 2D Website View at `/app/`.
`templates/gs-web-app.html.twig` embeds it and puts the active brand's mount
template in the `mount` slot.

## Props

| Prop | Type | Required | Rendered as |
| --- | --- | --- | --- |
| `attributes` | Attribute | Drupal supplies it | wrapper `<div>` |
| `site_key` | string | yes | `data-gs-web-app`, class `gs-web-app-shell--<key>` |
| `domain` | string | yes | `data-gs-domain` |
| `theme` | string | no | `data-gs-brand-theme` |
| `asset_base` | string | no | `data-gs-asset-base` |
| `shared_base` | string | no | `data-gs-shared-base` |
| `image_base` | string | no | `data-gs-image-base` |
| `globe_url` | string | no (default `/app/globe/`) | `data-gs-globe-url` |
| `app_version` | string | no (default `cms-1`) | `data-version` |

Unknown props are rejected.

## Slots

- `mount` (required): the brand's mount markup from `templates/mounts/`.

## Libraries

`libraryOverrides.dependencies` attaches `gs_web_app/bridge` from
`gs_web_app.libraries.yml`. The controller adds the one per-brand library
(`gs_web_app/app_<site_key>`) and `drupalSettings.gsWebApp`. Do not add
`<script>` or `<link>` tags to the component.

## 2D fallback

The shell renders server-side, so the mount markup in the slot is in the HTML
without JavaScript. The map and cards need `drupalSettings.gsWebApp` and the
per-brand library, which only the `/app/` route provides. Placing this
component on another page shows that static markup only. Editors change the
view through its Drupal content (content types under `/admin/content` and
`/admin/config/content/website-view`), not by editing this component.
