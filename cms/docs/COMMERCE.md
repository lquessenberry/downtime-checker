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

`commerce_stripe` 2.2.3 still trips a Drush `hook_requirements` autoload bug. Enablement loads the requirements class first, and Composer autoloads `Drupal\commerce_stripe\`.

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
