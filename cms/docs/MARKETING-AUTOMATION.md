# Marketing automation (`gs_ma`)

Native Drupal 11 marketing automation for Global Status, inspired by the
open-source [Mautic](https://www.mautic.org/) product (contacts, segments,
campaigns, forms, email, points, reports). Mautic is credited as inspiration
only. This module does not embed a Mautic server and does not copy Mautic code.

The CMS already had pieces of this loop: `gs_crm` contacts and scoring,
`gs_funnel` lead capture and a three-email welcome, `gs_digest` daily notes,
`gs_billing` subscriptions, `gs_marketing` landing pages. `gs_ma` extends those
modules instead of replacing them.

## Flag and dry run

| Variable | Default | Effect |
|---|---|---|
| `GS_MA_ENABLED` | off | Public tracking, forms, `/ma/{slug}` landings, open/click pixels and cron stay off. Live domains are unchanged. |
| `GS_RESEND_DRY_RUN` | on | Mail is logged, never sent. |
| `GS_PUSH_DRY_RUN` | on | Push stays dry. This module does not send push. |

Admin screens at `/admin/reports/gs-ma` stay available so Lee can review
campaigns before turning the flag on. Stripe stays in test mode. Ads stay off.

## What it does

- Contacts with activity timelines (visits, wiki, map, tour, quiz, signup, opens, clicks, conversions, unsubscribe).
- First-party tracking with UTM attribution. No IP addresses are stored.
- Dynamic segments by list, domain, persona, interests, score and quiet days.
- Lead scoring using the same idea as `gs_crm`, plus wiki/map/tour/quiz weights.
- Visual campaign builder: triggers, delays, decisions, actions. Default graphs ship for all nine domains (welcome with A/B, daily digest, retention, win-back).
- Forms and landing pages per domain. Headlines and CTAs come from WOPR 2026-12-26.
- Email through the existing Resend dry-run path. Unique send keys stop duplicate sends. Frequency cap: two marketing emails per mailbox per UTC day, shared with `gs_funnel`.
- Consent required. Unsubscribe and bounce exit campaigns. QuietEarth stays a separate list. One address may join both lists only after a separate explicit opt-in for each list.
- Conversion records for subscriptions and donations. App-themed add-ons stay Will Casey's; this module does not invent add-on features. Private extras still appear only after subscribe. The globe stays free.
- Dashboard: funnel and revenue per domain, list counts kept separate.

Campaigns run on Drupal cron, `drush gs:ma-run`, or the HMAC `POST /api/funnel/cron` ping, in batches of 40. That ping is per brand host because each site has its own SQLite file. It requires a timestamped signature and rejects replay. High-volume events live in SQLite tables, not nodes.

Public tracking ignores email and conversion fields. Unsubscribe requires a token. Bounce requires HMAC.

## QuietEarth

QuietEarth (`quietearth.app`) uses list `quietearth`. The other eight domains use list `globalstatus`. The split is marketing and advertiser segmentation only. Never AdSense on QuietEarth. Ads remain off by default.

## Compatibility

- PR #826 (`gs_dam`): landings stay dark; DAM assets can be added later without changing this schema.
- PR #827 (`gs_explore`): tracker records `/explore` tour and quiz paths when those routes exist.
- `DigestStore.php` is not edited. Digest emails point readers at published `/news` notes.
- CMS boot still restores modules from `/data/multisite`. Enabling `gs_ma` is a later `drush en` after review.

## Tests

```bash
cd cms
php tests/ma/ma-flow-test.php
php tests/ma/combined-loop-test.php
```

The test uses synthetic contacts in dry-run mode: tracked visit and signup, segmentation, scoring, a multi-step campaign, conversion, unsubscribe, and QuietEarth list separation. It never opens a network socket.

## Enable later (Lee)

```bash
drush en gs_ma -y
# leave GS_MA_ENABLED unset on live domains
# staging review: GS_MA_ENABLED=1, keep GS_RESEND_DRY_RUN=1
```

## Mautic features not covered

- SMS, web push campaigns, and social posting
- Built-in Mautic plugin marketplace and third-party CRM connectors
- Full drag-and-drop email HTML builder (templates are text with tokens)
- Multi-language campaign variants
- Company/account-based objects beyond existing `gs_crm` organizations
- Mautic REST API compatibility
- Focus items / pop-up overlays (we do not use pop-ups)
- Dynamic web content slots on the globe (globe stays Will's app)

## Copy pending WOPR review

Approved already: domain headlines and signup CTAs from the 2026-12-26 WOPR responses; existing funnel consent and CRM unsubscribe sentence.

Pending:

- QuietEarth consent line: "Email me QuietEarth dispatches. I can unsubscribe any time."
- Also email me QuietEarth dispatches. I can unsubscribe any time.
- Also email me Global Status updates. I can unsubscribe any time.
- Welcome, nurture, digest, conversion, retention and win-back email subjects and bodies
- Welcome A/B variant B subject
- Landing body: "Read the wiki, open the map, and ask for the digest if you want the notes by email."
- Form thank-you: "Thanks. Check your inbox. You can unsubscribe from any email."
- Landing meta description pattern: "{headline}. {benefit}."

Do not ship those pending lines as live customer email until WOPR and Lee approve them.
