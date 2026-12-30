# Global Status admin UX (`gs_admin_ux`)

Companion module for the `gs_admin` theme.

## What it does

- **Installs the theme:** `drush en gs_admin_ux` installs `gs_admin`, sets it as the admin theme and
  uses it for node editing. Uninstalling resets the admin theme setting.
- **Touch gestures** (`js/gestures.js`, `js/gesture-core.js`, `css/gestures.css`). They use plain
  Pointer Events, with no library. They load only when `gs_admin` is the active theme.

  | Gesture | Where | Non-gesture twin |
  | --- | --- | --- |
  | Edge swipe from the left opens the nav drawer; swipe left closes it | < 64rem | Menu button, close button, backdrop, Escape |
  | Horizontal swipe moves to the previous/next primary tab | Any page with tabs | The visible tabs |
  | Swipe left on a list card reveals its actions; swipe right hides them | List cards < 48rem | Per-row "Actions" button, plus focus inside the row; Escape closes |
  | Pull down at the top of a list refreshes it (AJAX views refresh in place) | List pages | Refresh button in the page header |
  | Long-press (500 ms) a list card to select it for bulk operations | List cards | The card's checkbox |

  One dispatcher owns every touch, so gestures never fight each other. Gestures ignore mouse input.
  They never start in:
  - textareas, contenteditable or CKEditor
  - tabledrag handles and dragged rows
  - jQuery UI dialogs and the media library
  - autocomplete lists, video and audio
  - `[data-gs-no-gesture]`

  Text inputs and selects keep horizontal drags for text selection, but an edge swipe or a pull may
  start on them, because touch adjustment snaps fingers near the edge or top onto controls. Sideways
  scrollers keep their own horizontal scroll. After a committed gesture, the click under the finger is
  swallowed.

  `touch-action` keeps vertical scrolling and pinch zoom native (`pan-y pinch-zoom`). At the top of a
  list, `pan-down` lets the pull reach Pointer Events, and `overscroll-behavior-y: contain` disables the
  browser's own pull-to-refresh. Reduced motion turns off the content slide and the animations.
- **Sign-in in gs_admin:** a route subscriber marks `user.login`, `user.pass`, `user.register` and the
  reset routes (layout `auth`), plus the user page (`app`), and a theme negotiator (priority 10) serves
  them in `gs_admin` for every visitor while it is the admin theme. Core's admin negotiator alone
  would only do that for users who may see the admin theme.
- **Inline Form Errors:** depends on core `inline_form_errors` (update `11001` enables it on existing
  sites), so errors show next to their fields on phones.
- **Status pills:** Views status and `field_status` cells render as text pills (Active, Paused, Broken,
  Candidate, Retired, Published).
- **Per-type admin lists** (`config/optional/views.view.gs_admin_*.yml`): `/admin/content/layers`,
  `/sources`, `/pins` and `/simulators`. These are tabs next to Content, with type-specific columns, bulk
  operations and 100 rows per page. They're cloned from core's content view by
  `scripts/build_admin_views.php`.
- **Media library widgets:** media reference fields on gs node forms (`field_icon`, `field_favicon`,
  `field_marker_icon`, `field_images`, `field_preview_video`) switch from autocomplete to the media
  library widget.

Depends on core `inline_form_errors`, `media_library` and `views`, and on `gs_core`.
