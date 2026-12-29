# Global Status Drupal Commerce (default off)

Lee wants Drupal Commerce with Stripe so subscriptions, donations, one-time purchases, and later microtransactions can be managed in Drupal. This module does **not** replace `gs_billing`. Existing plans, subscriptions, invoices, payments, and entitlements stay in place.

Nothing here deploys. `GS_COMMERCE_ENABLED` defaults to `0`. Visitor `/store` routes stay closed until Lee turns the flag on.

## Compatibility and memory

| Item | Result |
| --- | --- |
| Drupal | 11.4.14 |
| Commerce | 3.4.0 (`drupal/commerce`) |
| Stripe | `drupal/commerce_stripe` 2.2.3, Stripe PHP 15 |
| Recurring | `drupal/commerce_recurring` 1.0.0-rc4 (still a release candidate) |
| Database | SQLite. Commerce enabled on a probe site. |
| PHP | 8.4, **bcmath required** (added to the CMS image) |
| Probe memory | Cart request peaked near 68 MB with Commerce enabled. PHP `memory_limit` is 256M. |
| Fly machine | 512 MB shared CPU. Opcache 128M + APCu 32M + FrankenPHP leave little headroom. Keep Commerce off until Lee measures a staging boot. Do not raise RAM in this change. |

SQLite is acceptable for staging and low write volume. Concurrent checkout writes are a remaining risk if Commerce is turned on for all nine brand databases at once.

`commerce_stripe` 2.2.3 trips a Drush `hook_requirements` autoload bug: the pre-install requirements check includes `commerce_stripe.install`, which uses `Drupal\commerce_stripe\Install\Requirements\CommerceStripeRequirements` before the uninstalled module's namespace is registered. `cms/composer.json` now maps `Drupal\commerce_stripe\Install\` to `web/modules/contrib/commerce_stripe/src/Install/`, so `composer install` / `composer dump-autoload` makes plain `drush en gs_commerce` work (the command `docker/start.sh` runs).

## Commerce fixes (Dec 28, 2026)

### Stripe ids on Commerce subscriptions

`checkout.session.completed` carries the Stripe customer (`cus_`), subscription (`sub_`) and first invoice (`in_`) ids. Commerce used to store only the Checkout session id (`cs_`) in `field_gateway_ref`. The cancel form, the billing portal and the `gs_billing` webhook handlers look subscriptions up through `StripeGateway::parseRef()`, which reads `cus_|sub_|cs_`, so a Commerce subscription could not be canceled in Stripe and had no portal.

- `Checkout::stripeRefs()` extracts the ids, and `EntitlementBridge::grantPaid()` stores them with `StripeGateway::packRef()` as `cus_|sub_|cs_`. The `cs_` id stays in the ref, so refund lookups by session id and the `gs_commerce_grants` map keep working.
- Subscriptions created before this fix still hold only `cs_`. `Billing::ensureStripeRefs()` retrieves that Checkout session from Stripe (test mode only; it does nothing with the stub or a live key) and fills in the customer and subscription ids. The cancel form, cancel submit and portal controller call it.
- `Billing::subscriptionFromStripe()` now tries ids from most to least specific: the subscription id, then nested invoice subscription ids, then the session id, and the customer id last. One Stripe customer can hold several subscriptions (two packages, or a package and Member), so matching on the customer first could pick the wrong one.

### First invoice is not a second payment

The Commerce checkout payment is recorded under the `cs_` id. Stripe then sends `invoice.paid` for the first invoice (`billing_reason=subscription_create`) with the `in_` id. `grantPaid()` now links the first invoice and payment intent ids to that payment in `gs_billing_payment_refs`, and `Billing::paymentWithRef()` checks that map, so the first `invoice.paid` is treated as a duplicate instead of recording a second payment. Later renewal invoices are still recorded normally.

### Replaced subscriptions (upgrade, downgrade, repeat purchase)

`EntitlementBridge::supersede()` runs after a paid, non-one-time package or Member grant for a signed-in user. It only considers live package and Member subscriptions (`Packages::ALL_PLAN` and the package plans in `Packages::all()`); other plans are left alone.

| New purchase | Earlier subscription | Result |
| --- | --- | --- |
| Member | any live package | package stops renewing |
| one package | live Member | Member stops renewing (downgrade) |
| one package | same package again | older one stops renewing |
| one package | a different package | both keep renewing |

"Stops renewing" means `Billing::scheduleEndAtPeriodEnd()`: Stripe is set to `cancel_at_period_end` and the local `field_cancel_at_period_end` flag is set. Access from the replaced subscription lasts until its paid period ends. If Stripe does not confirm, the replacement is retried (see below).

**Policy decision for Lee:** there is no proration or refund. On an upgrade or downgrade the old subscription stops renewing at the end of its paid period, so the customer pays both plans for that month without proration. The alternative (cancel the old subscription immediately, with or without a prorated credit) is not implemented. Lee should confirm which policy he wants before Commerce is turned on.

### Cross-path replacement (/subscribe and Commerce)

A layer package or Member can be bought two ways: the gs_billing `/subscribe` flow or a Commerce checkout. `EntitlementBridge::supersede()` only ran after a Commerce grant, so buying a package in Commerce and then buying the same package (or Member) through `/subscribe` left both Stripe subscriptions renewing.

`Billing::markPaid()` now calls `supersedeReplacedPackages()` after the first paid invoice of a gs_billing subscription. It hands the account and the new subscription to the same `EntitlementBridge::supersede()`, so both paths follow the same replacement table above, and the replaced subscription stops renewing at the end of its paid period (no proration, same policy decision as above).

Why the guards are there:

- **Only the earliest paid invoice.** `markPaid()` also runs for every renewal payment. Without this guard, a renewal of an older subscription would treat itself as a new purchase and stop the newer subscription that replaced it. The earliest paid invoice is chosen by lowest nid, not by `loadMultiple()` order, because `loadMultiple()` returns cached entities first. $0 invoices titled "Stripe trial invoice" are ignored, so a trial conversion counts as the first real payment.
- **Only once per subscription.** The key-value store `gs_billing_supersede_done` records each subscription that has been processed. A replayed or re-saved first payment therefore cannot run the replacement again later, after the customer has bought something newer.
- **Skip subscriptions already set to cancel at period end.** One-time purchases are created with cancel at period end, and a subscription that is itself already scheduled to end should not replace anything.
- **Only for a signed-in buyer.** See below.
- **Only when gs_commerce is installed.** With Commerce absent, no replacement runs.

Commerce grants also record a payment, which reaches `markPaid()`, so a Commerce purchase may reach the replacement through both paths. `supersede()` itself runs once per subscription, so the second call does nothing.

`tests/commerce/commerce-drupal-test.php` covers both orderings, a renewal and a replayed first payment on the older subscription, and two different packages bought one through each path. On a real Stripe test gateway the two grant checks that expect an immediate stub payment are skipped, because the hosted payment grants later.

### Who may replace a subscription

Signed-out checkout and donations still work, and a signed-out purchase still attaches to the account with the given email so the access is delivered. An email address proves nothing about who paid, so **only a purchase made while signed in as that account can stop its other subscriptions.**

- `Checkout::sessionCompleted()` passes the id saved on the order at checkout (`buyer_uid`, 0 when signed out) separately from the account found by email.
- `Billing::subscribe()` and `EntitlementBridge::grantPaid()` record the signed-in buyer in the key-value store `gs_billing_verified_buyer` before any payment is applied. `supersede()` refuses every subscription without that record.
- Because a signed-in `/subscribe` purchase has its account from the start and a signed-out one never replaces anything, the outcome no longer depends on whether `invoice.paid` or `checkout.session.completed` arrives first.
- Consequence: a customer who buys again while signed out keeps both subscriptions renewing until they sign in and cancel one. A subscription started before this change also has no buyer record, so it will not replace others when its first payment arrives.

### Retrying failed replacements

Before calling Stripe, `supersede()` saves the chosen subscriptions in `gs_commerce_supersede_errors`. The entry is removed once all of them are done, and kept if any call fails.

- `gs_billing_cron()` retries every entry. Non-refund webhooks on either endpoint retry up to three entries, with a backoff from 30 seconds up to an hour.
- Retries use only the saved list, skip targets that are already ending, have ended or moved to another account, and hold a per-account lock. They are dropped if the replacing subscription itself has ended.
- Failures are logged as errors and listed on the Commerce admin dashboard.

### Plan tier with several subscriptions

`Billing::syncTier()` uses the highest-ranked tier (`field_rank`: free < trial < member < partner) among all live subscriptions. After a downgrade, the member tier and `gs_member` role therefore last until the paid Member period ends. This also applies with Commerce off.

### Unresolved legacy references

If an active or past-due Stripe subscription still has only a `cs_` reference after `ensureStripeRefs()`, replacement and the cancel form report an error instead of marking it ended locally. Replacement then retries. Refund cancellation and webhook matching still do not backfill these references.

### Package plans on older databases

`Catalog::plans()` reads `gs_plan` nodes from the database only. A database that already had `gs_plan` nodes before the package plans were added has no `pkg-*` plans, so the package products were never seeded. `Installer::enableStack()` now calls gs_auth's existing create-once `_gs_auth_ensure_plans()` before seeding the catalog. It does not change package names, layers or prices.

### Test fixtures

`tests/billing/partial-refund-test.php` Commerce refund events now include `livemode: FALSE`, because `StripeGuard::refuseLiveEvent()` refuses events without a `livemode` field (added in 6fbc4ed64). The partial/full refund behavior itself is unchanged.

## What stays the same

- Will Casey’s six layer packages and locked layers in `gs_auth/src/Packages.php`
- Existing TEST prices in `gs_billing/seed/plans.json` and `Packages::plans()`
- Globe remains free and open
- Private add-ons (`Addons.php`) stay hidden until subscribe
- Crime, surveillance, and ALPR layers stay county-level only
- PyrateRadio mentions stay
- `#823` private cache host gate and `#828` revenue-funnel work stay
- `DigestStore.php` and `.github/workflows` are unchanged
- Mesh messaging code is unchanged

## Flag and Stripe

- Env: `GS_COMMERCE_ENABLED` (default `0` in `cms/fly.toml`)
- Live keys (`sk_live_`, `pk_live_`, `rk_live_`) are refused
- Test keys: `STRIPE_SECRET_KEY`, `STRIPE_PUBLISHABLE_KEY`, `STRIPE_WEBHOOK_SECRET`
- Without a test secret, checkout uses the Stripe stub only when `DRUPAL_ENV` is `local`, `test`, or `dev`. Staging and public deploys fail closed and do not grant entitlements.
- Webhooks: `/billing/stripe/webhook` (existing) and `/commerce/stripe/webhook` (Commerce, flag on). Both verify `Stripe-Signature`. Livemode events are refused.

## Entitlements

Successful payment writes a `gs_subscription` (or donation record) so existing `gs_auth` gating keeps working.

| Event | Result |
| --- | --- |
| Subscription or package paid | Live `gs_subscription`, roles/packages follow the plan |
| One-time purchase | Access for one existing billing period, then expiry |
| Donation | Recorded. Optional admin-configured bonus packages. Private add-ons still need a subscription |
| Cancel / expire / refund | Subscription ends, bonus packages revoked when no live subscription remains |

Migration copies `gs_subscription` IDs into `gs_commerce_migration` and does not delete `gs_billing` rows.

## Admin

- `/admin/gs-commerce` dark dashboard
- `/admin/config/services/gs-commerce` flag and Stripe status
- `/admin/gs-commerce/addons` package sale switches and patron bonuses
- Native Commerce screens remain at `/admin/commerce` when the stack is enabled

## Visitor copy pending WOPR review

Reused existing lines where possible: Donate, Amount in US dollars, Enter the amount you want to give. Stripe Checkout collects the card.

New lines:

- Plans and packages
- The globe stays free and open. Layer packages unlock the existing gated layers after payment.
- Subscribe
- Buy one period
- Thanks. If the payment went through, access updates in a moment (Stripe test mode). If you canceled Checkout, you have not been charged.
- Back to plans
- Checkout could not be started. You have not been charged.

## Lee credentials still needed

- Stripe test secret, publishable key, and webhook secret as Fly secrets
- A Stripe webhook endpoint for `/commerce/stripe/webhook` and the existing `/billing/stripe/webhook`
- Decision to set `GS_COMMERCE_ENABLED=1` after a 512 MB memory check

## Tests

```bash
php cms/tests/commerce/commerce-unit.php
php cms/tests/billing/donation-unit.php
# Drupal:
# GS_COMMERCE_ENABLED=1 vendor/bin/drush php:script tests/commerce/commerce-drupal-test.php
```
