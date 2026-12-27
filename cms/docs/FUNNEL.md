# Funnel: email lead capture, persona CTAs and the welcome sequence

Module: `web/modules/custom/gs_funnel` (depends on gs_core, gs_crm, gs_marketing).
When `gs_ma` is enabled and `GS_MA_ENABLED=1`, a successful funnel signup also
enters the marketing-automation lists, and the old welcome series yields to
`gs_ma` so the same address does not get both. See `docs/MARKETING-AUTOMATION.md`
and `docs/MA-REVENUE-LOOP.md`.
Everything is managed in Drupal. Resend sends mail, and **dry run is the default**: until
`GS_RESEND_DRY_RUN=0` is set, the sender only writes each email to the log.

## What it does

| Piece | Where |
|---|---|
| Lead capture endpoint | `POST /gs/funnel/subscribe` (JSON for scripts and fetch, small HTML page for a plain form post) |
| Persona landing block | every `/l/for-{persona}` page: **Open Live Globe** primary CTA, email capture block, **Go ad-free with Member** footer CTA (`/pricing`) |
| Welcome emails | three templates in config `gs_funnel.settings`, edited at **Configuration > Web services > Funnel and welcome emails** (`/admin/config/services/gs-funnel`) |
| Sender | `Drupal\gs_funnel\Mail\ResendSender` reads `RESEND_API_KEY` and `RESEND_FROM_EMAIL` from the environment |
| Processor | `hook_cron` and `drush gs:funnel-process`; email 1 is also tried right after sign-up |
| Storage | table `gs_funnel_lead` (private; not in JSON:API, the export or any view) |
| CRM | each lead becomes a `gs_contact` (consent, source and a form touchpoint with UTM). Unsubscribe is the existing `/unsubscribe/{nid}/{token}` |

### Lead table (`gs_funnel_lead`)
email (unique), persona_slug, source_path, utm_source, utm_medium, utm_campaign, consented_at,
created, welcome_step (emails sent, 0 to 3), next_send_at, last_sent_at, attempts, dry_run_step,
crm_nid, status (active, done, failed, unsubscribed, suppressed). No IP address is stored; the rate
limiter sees a salted, day-scoped hash.

### Protection on the endpoint
- **CSRF:** the request must come from our own host (`Origin`, else `Referer`; `Sec-Fetch-Site: cross-site` is refused). A session token would break the page cache on the landing pages.
- **Honeypot:** a filled `website` field gets a quiet 200 and nothing is stored.
- **Rate limit:** 6 tries per client per hour and 3 per address per hour (Drupal flood, hashed ids), then 429.
- **Consent:** an unticked consent box is refused (422). `consented_at` is stored.
- **Validation:** one address per row. A repeat sign-up gets the same answer and does not restart the sequence. An already-unsubscribed address is suppressed. The `source_path` must be a local path.

## The sequence

| Email | When | Content |
|---|---|---|
| 1 | right after sign-up | Welcome, quick-start links matched to the persona (live globe, guided demo, persona page, its landing scenarios) and its top live layers |
| 2 | day 2 | Interactive simulators and one-purpose geo tools and demos |
| 3 | day 5 | Ad-free Member benefits, wiki, PyrateRadio wiki, help and support links |

Days, subject, preview text and body are editable. Tokens: `{{ persona_name }}`, `{{ quickstart_links }}`,
`{{ top_layers }}`, `{{ simulator_links }}`, `{{ tool_links }}`, `{{ globe_url }}`, `{{ demo_url }}`,
`{{ landing_url }}`, `{{ pricing_url }}`, `{{ wiki_url }}`, `{{ pyrateradio_url }}`, `{{ help_url }}`,
`{{ support_url }}`, `{{ site_url }}`, `{{ unsubscribe_url }}`, `{{ postal_footer }}`. Blank line = paragraph,
`- ` = list, `## ` = heading, `[label](https://url)`, `**bold**`. Everything else is escaped. The settings
form refuses unknown tokens and a footer without `{{ unsubscribe_url }}`.

Layers: a persona's layers are used in its own order, but crime, designation, firearms, violence, opt-in and
surveillance layers are never offered in funnel copy or blocks, whatever the persona seed lists. No crime layer is
linked to any persona by this module.

Spacing: after each send the next email waits for its day *and* at least `min_gap_hours` (24) after the last one,
so a lead that waited through dry run never gets two emails at once when sending is turned on.

## Dry run

`GS_RESEND_DRY_RUN` is **on unless** it is exactly `0`, `false`, `no` or `off`. In dry run:
- the HTTP client and any transport are never touched (checked first in `ResendSender::send()`);
- each email that would be due is written once to the `gs_funnel` log (recipient masked, unsubscribe token scrubbed);
- lead state does not advance (only `dry_run_step` moves), so switching to live later still sends every lead all three emails.

Check: `drush gs:funnel-status` (mode, counts, never the key or an address) and
`drush gs:funnel-preview 1 storm-spotter --out=/tmp/welcome1` (renders, sends nothing).

## Environment

| Variable | Purpose |
|---|---|
| `RESEND_API_KEY` | Resend key (`re_...`). Fly secret. Never in git, config or logs. |
| `RESEND_FROM_EMAIL` | Sender, `hello@domain` or `Name <hello@domain>`. Its domain must be verified in Resend. |
| `GS_RESEND_DRY_RUN` | Unset or anything else keeps dry run on. `0` sends for real. |
| `GS_FUNNEL_BASE_URL` | Public CMS URL for email links (for example `https://globalstatus-cms-stage.fly.dev`). Cron has no browser request. The "Public site URL" setting is the fallback. |

The app URL for "Open the live globe" comes from the existing `GS_PREVIEW_APP_URL` / gs_preview setting.

## Turn it on (when a builder is available)

1. Deploy the CMS image from this branch (`flyctl deploy` on `globalstatus-cms-stage`, with Lee's go-ahead).
2. `flyctl secrets set GS_FUNNEL_BASE_URL=https://globalstatus-cms-stage.fly.dev -a globalstatus-cms-stage` (dry run stays on).
3. Enable the module: `drush en gs_funnel -y` (creates the table, default copy and the `administer gs funnel` permission). Then `drush cr`. No config import is needed.
4. Open a `/l/for-*` page, submit a test address, then `drush gs:funnel-status` and `drush ws --type=gs_funnel` to read the dry-run lines.
5. Read the three emails with `drush gs:funnel-preview`, edit copy in the admin form, and add the postal address line.
6. To send for real (separate, explicit decision): `flyctl secrets set RESEND_API_KEY=... RESEND_FROM_EMAIL=... GS_RESEND_DRY_RUN=0`. Make sure cron runs even when the CMS machine sleeps: `POST /api/funnel/cron` on each brand host. Sign `timestamp + body` with the same HMAC secret as `/api/digest/cron`, send `X-GS-Timestamp`, and do not replay the same signature. That ping also runs `gs_ma` batches. Digest cron also processes due welcome emails on the control plane. Dry run stays on unless `GS_RESEND_DRY_RUN` is explicitly off.

## Tests

`tests/funnel/run.sh` (PHP only): syntax, the dry-run test, and a secret and wording scan. The Drupal-side pieces
(routes, table, hooks, form) need a Drupal install to exercise: run `scripts/install-test.sh` after enabling gs_funnel.


## Run it locally with DDEV

The repo already ships `cms/.ddev/config.yaml` (Drupal 11, `docroot: web`, PHP 8.4, MariaDB 10.11).
It sets `GS_FUNNEL_BASE_URL=http://globalstatus-cms.ddev.site` (so email links are absolute) and
`GS_RESEND_DRY_RUN=1` (log only, never send). Needs Docker (or another DDEV-supported runtime) and DDEV.

```bash
cd cms
ddev start
ddev composer install
ddev gs-install-all          # fresh install + every gs_* module, personas and landings (drops the DB!)
ddev drush en gs_funnel -y   # creates gs_funnel_lead
ddev drush cr
ddev launch /l/for-storm-spotter
```

Check the funnel:

```bash
ddev drush gs:funnel-status                       # mode, lead counts, site URL for links
ddev drush gs:funnel-preview 1 storm-spotter      # render, sends nothing
ddev drush gs:funnel-process                      # dry run: logs due emails
ddev drush watchdog:show --type=gs_funnel         # the "DRY RUN, nothing sent" lines
```

Submit the form on a persona page, or post JSON to `/gs/funnel/subscribe` with an `Origin` header
matching the site. To see emails 2 and 3 without waiting, backdate a lead:
`ddev drush sql:query "UPDATE gs_funnel_lead SET consented_at = consented_at - 259200"`, then run
`gs:funnel-process` again. If you hit HTTP 429, the rate limit is doing its job; clear it locally with
`ddev drush sql:query "DELETE FROM flood WHERE event LIKE 'gs_funnel%'"`.

Notes for this kind of Linux box:
- DDEV 1.25 needs docker buildx 0.17 or newer. If Debian's buildx is older, run
  `ddev config global --docker-buildx-version=0.39.0`.
- If the web container cannot reach `db` (connection timed out) and `iptables-legacy` has
  `FORWARD DROP`, allow traffic between the Docker bridge networks:
  `sudo iptables-legacy -I FORWARD 1 -i br-+ -o br-+ -j ACCEPT`.

Without Docker, the same checks run on the host PHP if it has mbstring, pdo_sqlite, gd and dom
(for example `. /workspace/phpext/env.sh`), using `scripts/install-test.sh` and then
`vendor/bin/drush en gs_funnel -y`. `tests/funnel/run.sh` needs only PHP.

Site URL rules: `GS_FUNNEL_BASE_URL`, then the "Public site URL" setting, then `DDEV_PRIMARY_URL`,
then `GS_CMS_PUBLIC_URL`, then the current request. `https://` is always accepted; plain `http://`
only for local hosts (`localhost`, `127.0.0.1`, `*.ddev.site`, `*.localhost`).

