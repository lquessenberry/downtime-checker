# Marketing automation decisions

## Native Drupal, not a Mautic server

A separate Mautic install would need another service, more RAM than the 512 MB
CMS machine has, and a second contact database. The CMS already stores contacts
in `gs_crm` and sends mail through Resend. A native module keeps one SQLite
file and one cron.

## Custom tables, not nodes, for events

A node per page view would exhaust memory on the staging machine. Contacts,
events, enrollments and sends are SQLite tables, the same pattern as
`gs_funnel_lead`. CRM nodes are updated on signup and conversion so existing
attribution still works.

## Feature flag off

Live domains must not grow new public routes until Lee says so. `GS_MA_ENABLED`
defaults off. Admin can still inspect seeded campaigns.

## Dry-run advances the test loop, unique keys stop duplicates

Funnel dry run does not advance welcome_step, so a later live switch still
sends. Automation tests need the campaign graph to move (delays, decisions,
unsubscribe). Dry-run sends are recorded with a unique idempotency key that
includes the mode, so a second cron pass cannot double-log. Live sends use a
different key. Turning dry run off later does not treat a dry-run log line as
a live delivery.

## QuietEarth list isolation

QuietEarth stays a separate list. A Global Status opt-in never adds the
QuietEarth list, and the reverse. One person may join both lists when they
tick each list's consent. The earlier rule that an address could not join both
lists blocked that explicit choice.

## globalsims stays on the Global Status list

DomainRegistry currently marks globalsims brand as quietearth for ads. Lee has
not locked Option A vs B. Email list membership follows the hostname the
visitor used. Only `quietearth.app` writes to the QuietEarth list.

## No Next.js rebuild for the first admin UI

Lee likes a Next.js-like admin. The nuke panel already needs a Node build
stage. This first version uses Drupal admin plus a small dark JS canvas so the
CMS image stays unchanged. A static Next.js panel can wrap the same JSON later.

## DigestStore untouched

Daily digest campaigns send a short note that points at published `/news`
pages. They do not rewrite digest storage.

## Copy

Customer-facing headlines and CTAs reuse WOPR. New email bodies stay pending
WOPR review and are listed in MARKETING-AUTOMATION.md.
