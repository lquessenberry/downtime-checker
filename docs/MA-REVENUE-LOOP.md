# Combined revenue loop and marketing automation

This branch starts from PR #828 (`cursor/globalstatus-revenue-integration-0c4a`) and merges PR #829 (`gs_ma`). Nothing here deploys. Dry run stays on. Stripe stays in test mode. Ads stay off.

## Why a merge was not enough

A merge-tree check found no textual conflicts. The two PRs still did not form one loop:

- Funnel, landing, and explore signups stored leads, but `gs_ma` only enrolled a contact when the host domain matched one list.
- `/donate` recorded a CRM touch and did not tell automation about the conversion.
- HMAC `/api/funnel/cron` processed welcome mail and left `gs_ma` campaigns idle while the CMS slept.
- `/ma` was missing from the nine gsapp nginx configs.
- `gs_funnel` welcome mail and `gs_ma` welcome campaigns could both fire.
- QuietEarth stayed a separate list, but one address could not join both lists even with two explicit opt-ins.

## Decisions

### Signup paths

Every consented signup path posts to `/gs/funnel/subscribe` or `/gs/ma/form/{id}`:

- persona landings
- flagged landing inline forms
- explore tour, article, quiz, and QuietEarth forms
- `gs_ma` landings

`LeadValidator::requestedLists()` reads the lists the visitor actually ticked. Explore results send `list_choice=1` and subscribe nobody until a list is chosen. Persona forms that only show the Global Status consent box still join that list, because ticking that box is the opt-in.

`MaHooks::onFunnelLead()` passes the chosen list, not only the request host. A visitor on noglobe.app can join QuietEarth if they tick that list.

### Two lists, independent opt-in

QuietEarth remains a separate list and sender identity. One address may join both lists when the person opts into each list. The old `list_conflict` refusal is gone. Nobody is added to either list without consent. Unsubscribing one list leaves the other membership in place.

Frequency cap is per mailbox per UTC day, not per list. Two marketing emails is the shared budget across `gs_funnel` and `gs_ma`.

### Duplicate welcome and digest mail

`gs_digest` stores and publishes `/news` notes. It does not send digest email. `DigestStore.php` is unchanged.

When `GS_MA_ENABLED=1`, `WelcomeProcessor` skips the old three-email welcome so `gs_ma` owns that series. Unique send keys still stop a second cron pass from logging the same `gs_ma` step twice.

### Conversions

Subscription payment and `/donate` Checkout completion call `gs_ma` `convert()`. Conversion:

- records revenue
- marks existing memberships as customer
- exits welcome, digest, and win-back enrollments
- enrolls the retention campaign

A donation from an address that never opted in records the payment event and does not create a list membership.

### Cron while the CMS sleeps

`POST /api/funnel/cron` still uses `FEATURE_DROP_INGEST_SECRET`. It now also runs `gs_ma` batches. Digest cron on the control plane does the same for the default site.

Control-plane-only would be wrong here. Funnel leads and `gs_ma` contacts live in each brand SQLite database. A control-plane ping would leave the other eight sites idle.

Replay protection is required. The old check signed only the body, so a captured `{}` ping could be replayed. The endpoint now requires `X-GS-Timestamp`, signs `timestamp + body`, rejects skew over 300 seconds, and stores the signature for that window.

### Live brand sites

PR #828 `start.sh` enabled billing, funnel, marketing, digest, and explore on the eight brand databases on every boot, then seeded plans and persona landings. Staging CMS serves the nine live domains, so that would change live brand sites immediately.

Default brand boot is back to the #823 set: `gs_auth` and `gs_search`, plus router cache rebuild. New brand enablement and seeding run only when `GS_BRAND_BOOTSTRAP=1`. The control-plane database still enables preview modules, including `gs_ma`, so the staging host can review them. `GS_MA_ENABLED` stays unset.

Brand databases also run `drush updatedb` on image change. Default-site updates never applied `gs_funnel_update_11001`, `gs_billing_update_11006`, or `gs_ma_update_11001` to brand SQLite files.

### Security

- Public `/gs/ma/track` checks origin, ignores email and conversion fields, and accepts only visit/wiki/map/tour/quiz.
- Unsubscribe requires an HMAC token bound to contact id, email, and list. A bare email query is refused.
- Bounce requires the same ingest HMAC as cron.
- Admin campaign save keeps CSRF and `administer gs marketing automation`.
- `/donate` now uses the same flood limit pattern as subscribe: five attempts per hashed client per hour.

### DAM paths

Beauty-shot metadata used local `/workspace/...` paths. Those are rewritten to repo-relative paths under `cms/web/modules/custom/gs_dam/assets/`.

## Flags that stay off

- `GS_PUBLIC_INDEX=0`
- `GS_RESEND_DRY_RUN=1`
- `GS_PUSH_DRY_RUN=1`
- `GS_MA_ENABLED` unset
- `GS_BRAND_BOOTSTRAP` unset
- `GS_EXPLORE_ENABLED` unset
- `GS_LANDING_CONVERT` unset
- `GS_ADS_ENABLED` unset
- Stripe live keys refused

## Copy pending WOPR review

Existing approved lines stay. New visitor-facing lines from this combination:

- Also email me QuietEarth dispatches. I can unsubscribe any time.
- Also email me Global Status updates. I can unsubscribe any time.
- Too many donation attempts from here in the last hour. Please try again later.
- QuietEarth consent line: Email me QuietEarth dispatches. I can unsubscribe any time.
- Marketing landing body, form thank-you, and `gs_ma` email subjects and bodies listed in `cms/docs/MARKETING-AUTOMATION.md`.

Do not ship pending lines as live customer mail until WOPR and Lee approve them. PyrateRadio mentions stay.

## Tests

```bash
cd cms
php tests/ma/ma-flow-test.php
php tests/ma/combined-loop-test.php
php tests/funnel/funnel-dryrun-test.php
php tests/funnel/cron-hmac-test.php
php tests/billing/donation-unit.php
php tests/ops/revenue-funnel-config-test.php
```

## Remaining gaps

- Nothing was deployed. Live nginx still needs a later Lee persist of the prepared gsapp configs.
- `GS_MA_ENABLED` and `GS_BRAND_BOOTSTRAP` stay off.
- Drupal Commerce is still Lee's later package-checkout plan.
- Live Resend sending stays blocked by dry run, DNS, and the postal address.
- Photoreal DAM binaries that were never in git are still outside the repo.
