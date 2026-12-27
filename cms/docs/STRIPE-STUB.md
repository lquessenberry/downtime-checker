# Stripe stub (test checkout with no Stripe account)

Lee, Dec 13, 2026: "stub out stripe for the moment. We'll do test transactions locally for now and get our app running smoothly in test mode."

## The switch

| DRUPAL_ENV | STRIPE_SECRET_KEY | GS_STRIPE_STUB | Result |
|---|---|---|---|
| local / test / dev | none | unset or 1 | **stub on** |
| local / test / dev | none | 0 / false / no / off | stub off, Stripe "not configured" |
| local / test / dev | sk_test_... | unset or 1 | real Stripe test mode, stub off |
| local / test / dev | sk_test_... | force | stub on anyway |
| stage / prod / unset | anything except a test key | anything | stub off, checkout fails closed |
| any | sk_live_... | anything | refused, stub never runs |

Simulated checkout never grants paid access on staging or any public site.

With the stub on, update 11004 switches new sign-ups from the "Test" payment method to Stripe (the stub).

## What it does

- **Checkout:** `/subscribe/{plan}` sends you to `/billing/stub/checkout/cs_test_stub_...`. The page is marked **TEST CHECKOUT, no real payment**, has no card fields, and offers Pay (test), Simulate a declined payment, and Cancel.
- **Webhooks:** Pay sends a Stripe-shaped `checkout.session.completed`. It is signed with a per-site stub secret and handed to the same `StripeController::webhook()` that real Stripe calls, so signature checks, payer linking, role sync, entitlements and gating all run the real code. A decline sends no webhook, as in Stripe Checkout.
- **Portal:** on `/account`, "Manage billing" opens `/billing/stub/portal/{nid}/{token}`. From there you can switch plan (`customer.subscription.updated`), simulate a renewal (`invoice.paid`), simulate a failed payment (`invoice.payment_failed` plus `customer.subscription.updated` past_due), or cancel (`customer.subscription.deleted`).
- **Admin console:** `/admin/config/system/gs-billing/stub` needs the "edit gs private billing" permission. It can purchase, decline, switch, renew, fail, cancel or reset for any user, and lists recent stub events.

## Run it locally (one command)

```sh
cd cms && scripts/stub-local.sh path/to/gs.sqlite   # a copy of a CMS database, e.g. a staging backup
# then open http://localhost:8080/pricing  (admin console: /admin/config/system/gs-billing/stub)
```

The script builds the image and starts it on :8080 with the stub on, mail dry-run, gating on, and keys in the data dir. It runs pending updates and creates three local test accounts (stub-free, stub-radio, stub-member). Their password is printed once and written to `.stub-local/accounts.txt`. With ddev (`ddev start`), no Stripe key is set, so the stub is already on.

## Tests

`vendor/bin/drush php:script tests/billing/stub-test.php` runs 33 checks: the switch rules, a bad signature, a single package, the Member plan, an upgrade, a renewal, a failed payment with grace, cancel, decline then pay, gating on and off, and reset.
