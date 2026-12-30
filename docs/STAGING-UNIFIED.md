# Unified Global Status staging build

This branch starts from PR #830 (`cursor/globalstatus-ma-revenue-loop-7a06`) and merges PR #831 (Drupal Commerce). Nothing here deploys or merges. Work stays on Lee's fork `lquessenberry/downtime-checker`.

Email and push stay in dry run. Stripe stays in test mode. Ads stay off. `GS_COMMERCE_ENABLED` stays `0`. `GS_MA_ENABLED` stays unset. `DigestStore.php` and `.github/workflows` are unchanged. Mesh messaging is unchanged. `/data/multisite` restore is unchanged.

## Why a normal boot must stay quiet

`globalstatus-cms-stage` serves all nine live domains. A normal boot restores the volume multisite files, runs `updatedb` for modules that are already installed, and rebuilds brand router caches. It does not enable modules on brand databases, does not seed landings, and does not rewrite brand admin settings.

The previous boot still ran `drush en gs_auth gs_search` on every brand. That turned on `gs_search` where it had been off, and brand `updatedb` wrote `gs_auth.soft_gate` and set an empty Donate link to `/donate`.

## Controlled rollout

Set `GS_BRAND_BOOTSTRAP=1` only when Lee wants the eight brand databases brought up to consented signup, pricing, donation, billing, `/go/wiki`, `/sitemap.xml`, `/robots.txt` and `/llms.txt`.

On that boot, `cms/docker/brand-rollout.php` runs for each brand URI:

1. Creates `user.role.gs_support_agent` if it is missing, without requiring the optional tour module.
2. Enables modules in dependency order: tour, gs_support, gs_crm, gs_billing, gs_auth, gs_marketing, gs_persona, gs_demo, gs_funnel, gs_tools, gs_digest, gs_explore, gs_ma. Repair of missing CRM, billing, and persona fields runs only after those modules are enabled. Leftover field storage, field config, content types, and vocabularies are left in place. If that leftover config blocks an install, the rollout stops instead of deleting it. When `gs_support` is off and its config remains, rollout keeps the support form displays, views, migrations, and `gs_support_agent` role. If an earlier run already removed one of those objects, the next rollout restores the missing object from the module and leaves existing config unchanged.
3. Installs missing `gs_subscription` storage and fields, including `field_account`, without overwriting existing field config.
4. Seeds plans only when no `gs_plan` exists. Creates missing landing pages only. Existing pages and editor changes stay.
5. Creates `gs_auth.soft_gate` only when it is missing. Sets Donate to `/donate` only when that URL is empty.
6. Enables Commerce only when `GS_COMMERCE_ENABLED=1`.
7. Logs the real module error. A failure is not reported as "skipped".

`gs_search` is not enabled on brand sites by this rollout.

Leave `GS_BRAND_BOOTSTRAP` unset for a normal staging deploy.

## Consent and lists

QuietEarth stays a separate list. Consent boxes start unticked. quietearth.app home and `/start` offer a QuietEarth list sign-up that posts to `/gs/funnel/subscribe` with `list=quietearth`. Those leads stay on the QuietEarth list and do not receive the Global Status welcome series. A visitor can join only the second list. Each list keeps its own consent history, and a later signup does not replace the first consent source or the shared consent time. The later consent is recorded in that list's history.

A bare CRM unsubscribe link, the one that says marketing email will stop, unsubscribes that address from every list and campaign, including QuietEarth lead rows. A link with `?list=quietearth` or `?list=globalstatus` still unsubscribes only that list. Invalid tokens stay rejected.

Marketing welcome, digest, and campaign email waits during quiet hours, 9 PM to 8 AM in the subscriber time zone. The default zone is America/Chicago. Account and payment email is not delayed. DigestStore.php is unchanged; digest sends go through the marketing automation mailer.

## Stripe

Simulated checkout grants access only when `DRUPAL_ENV` is `local`, `test`, or `dev`. Staging and any public deploy fail closed when no test key is set.

Subscription checkout, donations, the customer portal, and Drupal Commerce Stripe checkout redirect with `TrustedRedirectResponse` only when the destination is an HTTPS URL on `checkout.stripe.com` or `billing.stripe.com`. Commerce buy and donate forms also accept a same-site path that starts with one `/`. A protocol-relative URL, a backslash, or a control character is rejected. Other external redirects stay blocked.

Success, cancel, and portal return URLs use the request `Host` header. A local port such as 18087 is kept. The nine brand hosts and `globalstatus-cms-stage.fly.dev` return on https. `X-Forwarded-Host` is ignored, so a caller cannot choose the return host.

Checkout now sends `subscription_data.metadata`, including `subscription_nid`, so the Stripe subscription and its invoices can be linked if `invoice.paid` arrives before `checkout.session.completed`. Early invoices with no link yet are stored and replayed after Checkout links the subscription. Replay stays idempotent.

A $0 trial invoice keeps the subscription in trial, records a 0-cent payment, and uses Stripe's trial period. It does not mark a 700-cent invoice paid and does not move `period_end` one month past the trial end.

The cancel link `/billing/cancel/{nid}/{token}` updates Stripe before it changes the site. A paid subscription is set to cancel at the end of the period. A trial is canceled in Stripe before the first charge. The page says the subscription is canceled only after Stripe confirms. If Stripe fails, the page shows an error and the subscription stays active. The cancel page keeps the anonymous session so that error is still visible after the redirect. An invalid token stays rejected, and a second cancel is safe.

A replayed or delayed `invoice.payment_failed` for an invoice that was later paid does not move an active subscription back to past due. A new unpaid failure still marks the subscription past due. When Stripe sends a current period end, including after a plan switch, Drupal stores that date instead of adding the old trial remainder.

An empty soft-gate Donate URL hides the Donate button. A configured `/donate` URL still shows it.

The donation forms at `/donate` and `/store/donate` require a CSRF token for anonymous and signed-in visitors. Drupal normally drops an anonymous session that holds only the CSRF seed, which made a normal donation look outdated. The donation form now stores a session value so the seed and cookie survive until the POST. A POST with no token, a bad token, or no session cookie does not open Checkout. A normal donation that loaded the form still redirects to Checkout. `/donate` stays private and uncached because the token is per visitor.

The billing webhook and the Commerce webhook both check Stripe `livemode` against the configured key. A test key, stub mode, or a missing key accepts only `livemode=false`. A live key would accept only `livemode=true`. A mismatch, or a missing `livemode`, is rejected with HTTP 400 and does not change subscriptions, payments, or invoices. Live keys stay blocked for checkout.

Refund events (`charge.refunded`, `charge.refund.updated`, `refund.created`, `refund.updated`) mark the matching payment refunded and end the linked subscription. A full refund also marks the Drupal invoice refunded and cancels the Stripe subscription, including when the same refund event arrives again. `customer.subscription.deleted` leaves that subscription canceled. A later `invoice.paid` or `customer.subscription.updated` does not turn a canceled or refunded subscription back on. A partial refund does not cancel the subscription in Stripe and does not mark the invoice fully refunded. A partial refund also keeps the linked Drupal subscription and the customer's access active, and leaves the payment as it is, because the customer still pays for the subscription; the refunded amount is recorded per payment (key-value `gs_billing_refund_totals`, and a `Stripe refunded X of Y cents` line on the payment notes) so that partial refunds add up across `charge.refunded` and `refund.created`/`refund.updated` events, and replays are not counted twice. When partial refunds add up to the full charge, or Stripe reports the charge as refunded, the refund is handled as a full refund and cancels the subscription in Drupal and in Stripe. `charge.refund.updated` carries a Refund object, so its amount is read as one refund's amount, not the charge total. Failed or canceled refunds are ignored. Commerce refund handling follows the same rule: a partial refund marks the grant `partially_refunded` without revoking it, and a later refund that completes the full amount revokes it. A second refund event does not grant access again. Commerce refund handling uses the same `gs_billing` records and does not create a second subscription.

## Cache headers

`/user/login`, `/start`, `/account`, `/pricing`, `/subscribe/*`, `/donate`, `/donate/thanks`, `/billing/*`, `/store/*`, `/go/wiki/*`, `/go/map` and `/api/gs-search` are `private, no-store` on every domain. Drupal page cache is killed for those paths. The cancel page shows a plan and access end date, so it must not be stored as a public page.

## Map links

`/go/map` and `/go/wiki` accept only the nine Global Status domains and the intended map paths `/globe`, `/app` and `/index.html`. Other hosts and paths stay rejected. PyrateRadio wiki links stay.

## Explore admin contrast

The Explore campaigns status banner uses white text. The sky-to-orange gradient is darkened to `#0369a1` and `#c2410c` so that text stays at least 4.5:1. The banner copy is unchanged.

## Visitor copy for review

Existing approved lines stay. New or changed visitor-facing lines:

- Also email me QuietEarth dispatches. I can unsubscribe any time.
- Email me QuietEarth dispatches. I can unsubscribe any time.
- Request QuietEarth Dispatches
- Time zone (optional)
- Also email me Global Status updates. I can unsubscribe any time.
- Too many donation attempts from here in the last hour. Please try again later.
- You are unsubscribed from QuietEarth dispatches. Global Status email is unchanged unless you unsubscribe from that list too.
- You are unsubscribed from Global Status email. QuietEarth dispatches are unchanged unless you unsubscribe from that list too.
- Search query is too long. / Too many search requests. Please try again shortly.
- Commerce store lines listed in `cms/docs/COMMERCE.md`, still behind `GS_COMMERCE_ENABLED`.
- The subscription could not be canceled with Stripe. It is still active. Please try again.

Do not use the banned intelligence acronym. PyrateRadio mentions stay.

## Safe staging deploy (Lee only)

Do not run these without Lee's approval. Staging already serves the nine live domains.

1. Confirm a current volume snapshot and `gs-backup` copy of `/data/db`.
2. Build the CMS image from this branch. Do not raise RAM. Keep auto-stop.
3. Deploy with Commerce off, dry run on, ads off, `GS_BRAND_BOOTSTRAP` unset:
   `cd cms && flyctl deploy -c fly.toml --ha=false`
4. Confirm `/healthz.php` 200. Confirm `/user/login` and `/start` return `Cache-Control: private, no-store` on a brand host as well as the staging host.
5. Confirm a normal boot did not enable `gs_funnel` or `gs_search` on brand databases.
6. After review, set `GS_BRAND_BOOTSTRAP=1` for one boot, then unset it. Watch the boot log for `Brand rollout complete` on all eight brands.
7. Confirm on all nine hosts: `/pricing`, `/donate`, `/gs/funnel/subscribe` (POST), `/sitemap.xml`, `/robots.txt`, `/llms.txt`, `/go/wiki/pyrateradio-gulf-caribbean`.
8. Keep `GS_COMMERCE_ENABLED=0` until a 512 MB memory check. Stripe test keys stay optional; without them, staging checkout fails closed.
9. Live gsapp nginx persist remains a separate Lee step.

## Rollback

- CMS: redeploy the staging image that already includes the staff wiki hotfix from PR #833. That image is `registry.fly.io/globalstatus-cms-stage@sha256:3d09249a9506ec19b008d45341102ad28c8142d6b7ceb870873df547526e3405` (release v76). Do not roll back to `registry.fly.io/globalstatus-cms-stage:pr823-stage-8b4f83ca` (release v75); that older image exposed staff wiki pages.
- Database: restore the pre-deploy `gs-backup` copies under `/data/backups` for the default site and each brand SQLite file. Module enable and field repair are not undone by an image rollback alone.
- Leave `/data/multisite` in place. Restore does not rewrite the SQLite files.
- Overlay rollback: `cms/docker/start.sh` saves this image's `gs_marketing` and `gs_search` in temporary storage, then puts those image copies back after `/data/multisite/restore.sh`. The three overlay files are backed up once per unique content under `/data/backups/multisite-overlay/`. Existing backups are kept. To undo only that step, copy the saved overlay file for that content hash back. Do not delete `/data/multisite`.
- Unset `GS_BRAND_BOOTSTRAP` and `GS_COMMERCE_ENABLED` after rollback.

## Why the volume overlay must not win

On every start, the staging volume copies `/data/multisite/overlay/gs_marketing/` and `/data/multisite/modules/gs_search` over the image. The Dec 24 overlay also has hero behavior this branch now includes: the live globe stays off until `?gs-hero=live` or the play card, and loop clips may be webm, ogg, or mp4. The image keeps the optional Markdown fallback. Boot keeps the image code, stores its own copy outside the volume, and backs up each overlay file once.

## Tests

```bash
cd cms
php tests/billing/donation-unit.php
php tests/billing/stripe-redirect-unit.php
php tests/billing/stripe-redirect-http-test.php
# vendor/bin/drush php:script tests/billing/stripe-return-url-test.php
php tests/funnel/funnel-dryrun-test.php
php tests/funnel/cron-hmac-test.php
php tests/ma/combined-loop-test.php
php tests/search/search-limits-test.php
php tests/go-redirect/redirect-unit.php
php tests/explore/explore-unit.php
php tests/cache-headers/proxy-config-test.php
php tests/ops/revenue-funnel-config-test.php
sh tests/ops/keep-image-code-test.sh
# vendor/bin/drush php:script tests/billing/pricing-escape-test.php
python3 tests/ops/gsapp-live-baseline-test.py
# Drupal, DRUPAL_ENV=local:
# vendor/bin/drush php:script tests/billing/billing-test.php
```
