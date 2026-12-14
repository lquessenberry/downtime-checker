# Stripe setup for Global Status (test mode first)

For Will and Will's bots. Read [RULES.md](RULES.md) first. **Nothing here goes live without Lee's written approval.** Today Stripe is **stubbed** on staging (Lee, Dec 13, 2026: "stub out stripe for the moment. We'll do test transactions locally"). Code references are to `cms/web/modules/custom/gs_billing/` on branch `feat/quietearth-stub` (same as `stage/cms` for billing).

## Step 0: whose Stripe account? (Lee decides)

Both brands' revenue is meant to land in **one bank account**, so the natural setup is **one Stripe account** whose payouts go to that bank account, with Will added as a team member. Which account that is (Lee's existing Stripe, which is already connected to Lee's tools, or a new one for a shared business) is **Lee's call**. Until Lee answers:

- Don't create a Stripe account, don't enter business or bank details, and don't accept a live-mode activation.
- Once Lee picks the account, he invites Will in the Stripe Dashboard (Settings → Team) with a **Developer** or **View only** role. Bots work through Will's access, never with a shared login.

## Step 1: understand how the CMS charges

- Gateway: `src/Gateway/StripeGateway.php`. It calls Stripe's REST API directly (`https://api.stripe.com/v1`), no SDK.
- Checkout: hosted **Stripe Checkout**, `mode=subscription`, created when a visitor goes to `/subscribe/{plan}`. The price is sent **inline** as `price_data` (USD, `unit_amount` from the CMS plan, `recurring.interval` month or year), with the CMS plan name as the product name and `metadata.gs_test=1`. Trial days come from the plan (`subscription_data.trial_period_days`).
- So **the CMS plans are the source of truth for prices**, not Stripe Products. You don't have to create Products and Prices in Stripe for checkout to work. (You may still create them for reporting or for Customer Portal plan switching; see Step 7.)
- Plans are `gs_plan` nodes in the CMS, keyed by `field_machine_name`. The package plans come from `gs_auth/src/Packages.php` `plans()` and are created on install (`gs_auth.install`, monthly):

| Plan machine name | What it unlocks | TEST price | Status |
|---|---|---|---|
| `pkg-home` | Home & Neighborhood Preparedness | $3.00 / month | **Placeholder, pending Lee** |
| `pkg-radio` | Radio, Mesh & SDR | $3.00 / month | Placeholder |
| `pkg-response` | Emergency Response & Public Safety | $3.00 / month | Placeholder |
| `pkg-roads` | Roads, Fleet & Logistics | $3.00 / month | Placeholder |
| `pkg-sky` | Sky, Space & Newsroom | $3.00 / month | Placeholder |
| `member-all-packages` | Member: all six packages, no ads | $9.00 / month | Placeholder |
| (none) | Classroom & Earth History | Free with sign-in | Placeholder |

Older test drafts also exist in `gs_billing/seed/plans.json` (Free, Supporter $7/mo or $60/yr, Pro $15/mo or $144/yr, Organization $99/mo or $948/yr, 14-day trials). They are test drafts too. **Final names, prices, intervals and trials are Lee's decision.**

## Step 2: run the stub locally (no Stripe account needed)

```sh
cd cms && scripts/stub-local.sh path/to/gs.sqlite   # a copy of a CMS database
# open http://localhost:8080/pricing   (admin console: /admin/config/system/gs-billing/stub)
```

The script builds the image, starts it on :8080 with the stub on, mail dry-run on and gating on, runs pending updates, and creates three local accounts (`stub-free`, `stub-radio`, `stub-member`); their password is written to `.stub-local/accounts.txt` (git-ignored). With DDEV (`ddev start`) there's no key, so the stub is on too.

The stub fakes Checkout (`/billing/stub/checkout/cs_test_stub_...`), signs Stripe-shaped webhook events with a per-site stub secret and hands them to the **real** `StripeController::webhook()`, so linking, roles, entitlements and gating all run real code. The stub portal can switch plan, renew, fail a payment and cancel. Local tests: `vendor/bin/drush php:script tests/billing/stub-test.php` (33 checks). **Never run `tests/billing/billing-test.php` on staging.**

## Step 3: get test keys (after Step 0)

In the chosen Stripe account, switch to **Test mode** (or a sandbox):

1. Developers → API keys → copy the **test secret key** (`sk_test_...`).
2. **Restricted keys:** Stripe recommends a restricted key (`rk_test_...`) with only Checkout Sessions (write), Customer Portal sessions (write), Customers, Subscriptions and Invoices (read). **The current CMS code only accepts keys that start with `sk_test_`** (`StripeGateway::isConfigured()`), so a restricted key would read as "not configured". Accepting `rk_test_` is a small CMS change (WH-31, Lee's lane). Until it lands, use the `sk_test_` key on staging only.
3. Never paste a key into git, a PR, an issue, chat or a log. Keys go straight into Fly secrets.

## Step 4: env vars the CMS reads

| Env var | Where read | Value |
|---|---|---|
| `STRIPE_SECRET_KEY` | `StripeGateway` (`getenv`) | `sk_test_...` (at least 20 chars). `sk_live_` is refused and blocks checkout |
| `STRIPE_WEBHOOK_SECRET` | `StripeGateway` | `whsec_...` from the webhook endpoint (Step 5). Without it, signed webhooks are refused |
| `GS_STRIPE_STUB` | `StripeGateway::stubWanted()` | unset or `1`: stub on when there's no test key, real test mode when there is one. `0`/`false`/`no`/`off`: stub off. `force`: stub on even with a test key |

The switch table:

| STRIPE_SECRET_KEY | GS_STRIPE_STUB | Result |
|---|---|---|
| none | unset or 1 | stub on (today's staging) |
| none | 0 | stub off, Stripe "not configured" |
| sk_test_... | unset or 1 | **real Stripe test mode**, stub off |
| sk_test_... | force | stub on anyway |
| sk_live_... | anything | refused |

Setting them on staging (**needs Lee's go**; it's a Fly change), on the existing app only:

```sh
flyctl secrets set --app globalstatus-cms-stage --stage STRIPE_SECRET_KEY=sk_test_xxx STRIPE_WEBHOOK_SECRET=whsec_xxx
# then a normal redeploy under the deploy procedure (DEPLOY.lock, record rollback, --local-only, --ha=false)
```

`--stage` stores the secret without restarting; the next deploy picks it up. Leave `GS_STRIPE_STUB` unset: with a test key present, the stub turns itself off. To go back to the stub, `flyctl secrets unset --app globalstatus-cms-stage --stage STRIPE_SECRET_KEY STRIPE_WEBHOOK_SECRET` and redeploy.

## Step 5: webhook endpoint

In Stripe (test mode): Developers → Webhooks → Add endpoint.

- URL: `https://globalstatus-cms-stage.fly.dev/billing/stripe/webhook` (route `gs_billing.routing.yml`, `StripeController::webhook()`)
- Events the code handles (`Billing.php`):
  - `checkout.session.completed`
  - `invoice.paid`
  - `invoice.payment_succeeded`
  - `invoice.payment_failed`
  - `customer.subscription.updated`
  - `customer.subscription.deleted`
- Copy the signing secret (`whsec_...`) into `STRIPE_WEBHOOK_SECRET`.
- Signature check: HMAC-SHA256 over `timestamp.payload`, 300-second tolerance. The handler never logs secrets.
- The CMS staging machine auto-stops when idle. Stripe retries failed deliveries, so a cold start is fine, but check Developers → Webhooks → the endpoint's delivery log after each test.
- Checkout returns to `/billing/stripe/success`. Payers are linked through `client_reference_id` (`sub-<nid>`) and plan metadata.

Local development: `stripe listen --forward-to localhost:8080/billing/stripe/webhook` with the Stripe CLI prints a temporary `whsec_` to use locally.

## Step 6: switch the gateway

The billing settings page at `/admin/config/services/gs-billing`. The page shows whether a test key and webhook secret are present and refuses live keys. Update 11004 already set the gateway to Stripe while the stub is on, so with keys present it uses real test mode. Then `drush cr`.

## Step 7: test it

Use Stripe's test cards (any future expiry, any CVC, any ZIP):

| Card | Result |
|---|---|
| 4242 4242 4242 4242 | Succeeds |
| 4000 0000 0000 0002 | Declined |
| 4000 0025 0000 3155 | Requires 3-D Secure authentication |
| 4000 0000 0000 0341 | Attaches, then fails on the next charge (use it to test `invoice.payment_failed` and past-due) |

Test plan, for each plan type (one package, Member):

1. Sign up on staging, go to `/pricing`, subscribe, pay with 4242. Expect a `gs_subscription` node, the right role (`gs_member` for Member), and the right `pk` claim in `/gs-auth/session`.
2. Check gating: a locked layer's data URL (for example `/api/mesh` for Radio) returns data only for the entitled account.
3. Decline with 0002: no subscription, no role.
4. Renewal and failure: in Stripe, use a **test clock** to advance time; check `invoice.paid` renews and `invoice.payment_failed` puts the subscription into past-due with grace.
5. Cancel from `/account` → Manage billing (Customer Portal) and check `customer.subscription.deleted` removes access.
6. Confirm the subscriber-only add-ons appear only for paying subscribers (`addons` key in `/gs-auth/session`, section on `/account`).

**Customer Portal:** configure it in test mode (Settings → Billing → Customer portal): allow cancel, update payment method and invoice history. Because checkout uses inline `price_data`, the portal's "switch plans" option needs real Products and Prices; keep it off and switch plans through `/pricing` unless Lee decides to model plans as Stripe Products. The CMS opens the portal at `/billing/portal/{nid}/{token}` (`createPortalSession()`, needs a `cus_` customer).

**Tax:** the code doesn't turn on Stripe Tax (no `automatic_tax`). Whether to collect sales tax is Lee's decision (and his accountant's); it's a go-live item.

**Receipts:** turn on customer emails for successful payments and refunds in Settings → Customer emails. Stripe doesn't send receipt emails for test-mode payments automatically; check receipts in the Dashboard. The CMS's own mail stays in dry run (`GS_RESEND_DRY_RUN=1`).

## Step 8: go-live checklist (every line needs Lee's approval)

- [ ] Lee picked the Stripe account (Step 0); business details and the payout bank account are complete; the account is activated by Lee.
- [ ] Lee approved final package names, prices, intervals, trials and the Member plan.
- [ ] Lee decided on Stripe Tax and refund policy; `/terms` and `/privacy` reflect them.
- [ ] Live keys go **only** on the production CMS, never on staging. Allowing `sk_live_` is a deliberate code change to `StripeGateway` (today it refuses live keys everywhere), reviewed and approved by Lee, scoped to prod.
- [ ] A separate live webhook endpoint on the production host with the same six events, and its own `whsec_`.
- [ ] Customer Portal configured in live mode.
- [ ] Resend real sending approved, postal address supplied, `GS_RESEND_DRY_RUN` lifted on prod only.
- [ ] A real end-to-end purchase and refund done by Lee.
- [ ] Rollback plan written (how to switch the gateway back to Test or the stub).

## Never

- Never commit a key, `whsec_`, or customer data.
- Never put `sk_live_` or `rk_live_` on staging, in a test, or in a bot's environment. If you see one, stop and tell Lee.
- Never store card numbers. Checkout is hosted by Stripe.
