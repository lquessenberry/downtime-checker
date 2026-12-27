# Global Status revenue integration (staging branch)

This branch combines the deployed staging head (`8b4f83ca`, PR #823) with the Drupal DAM (`e1e8474d`, PR #826) and the flagged inbound campaign (`68151bfe`, PR #827), then closes the search-to-signup-to-payment gaps that those PRs left open.

Nothing in this document deploys. `globalstatus-cms-stage` still serves the nine live domains' CMS pages.

## Why the merge is not “just merge #827”

Verified on 2026-12-27:

| PR | Head | Notes |
|---|---|---|
| #823 | `8b4f83ca` | Deployed staging. Private cache host gate, JSON-LD escaping, canonicals, per-app live configs. |
| #826 | `e1e8474d` | Latest DAM/visuals. Not an ancestor of #827. |
| #827 | `68151bfe` | Parent is `260041b9`, so it misses `e1e8474d`. |

The previous INTEGRATION.md said #827 contained all of #826 at `e1e8474d`. That is no longer true. This branch merges #826 first, then #827.

Conflict resolution kept the #823 `PrivateCacheSubscriber` host gate, robots gating, `jsonLdSafe`, canonicals, and `pageDescription()`. DigestStore.php is unchanged.

## Live gaps verified before coding

- `/news`, `/explore`, `/articles`, `/terminal`, `/puzzles`, and `/donate` currently fall through to the map app on all nine domains.
- `/pricing` is a Drupal 404 on sdr-mesh, globalsims, globalwarhistory, and globalbigfootsightings. Those requests already reach Drupal, so the missing piece is brand-site modules and plan seed, not only nginx.
- `/robots.txt` is a Drupal 404 on eight domains because `gs_tools` is not enabled there.
- Persona `/l/for-*` pages 404 off globalstatus.app because `gs_marketing` landings are not seeded on those databases.
- `globalbiblehistory.app/sitemap.xml` returns 500. The sitemap query assumed fields that a brand database may not have.
- Live landings have no `/wiki`, `/news`, `/pricing`, `/explore`, or email form. The prepared `deploy/gsapp-landings` files already had Wiki/News; this branch adds a hidden conversion block.
- Welcome email processing only ran from Drupal cron, and the CMS machine auto-stops.
- There was no one-time donation path. Soft-gate `donate_url` was empty.

## What this branch changes

1. Nginx on all nine prepared gsapp configs sends campaign, donate, and `/api/funnel/` to Drupal. Existing map fallback, uploads, caching, cron, and volumes stay.
2. CMS boot still restores `/data/multisite`. The control-plane database can preview billing, marketing, funnel, tools, digest, explore, and `gs_ma`. Brand databases keep the live #823 module set unless `GS_BRAND_BOOTSTRAP=1`. Every brand database still runs `updatedb` on image change.
3. Sitemap generation skips missing bundles/fields instead of 500ing.
4. `POST /api/funnel/cron` uses the same HMAC secret as digest cron. Digest cron also processes due welcome emails on the control plane. Dry run stays default.
5. `/donate` opens Stripe Checkout in `mode=payment`, test keys only. The visitor types the amount. No suggested prices were added.
6. Campaign nav is shortened. Quiz results show wiki titles, not slugs. The results form does not preselect a list. QuietEarth signup uses its own layout and list. No autoplay.
7. Landing conversion links and forms stay `hidden` unless `GS_LANDING_CONVERT=1`.
8. `scripts/health-funnel-check.py` and `cms/tests/ops/revenue-funnel-config-test.php` check the funnel paths.

## Drupal Commerce

Lee wants Drupal Commerce with Stripe for layer packages. The follow-up branch `cursor/globalstatus-drupal-commerce-stripe-64a2` installs Commerce behind `GS_COMMERCE_ENABLED` (default off) and keeps `gs_billing` data. See `cms/docs/COMMERCE.md`.

## Overlap with marketing automation

The combined branch merges `gs_ma` from PR #829 and connects it to these signup, donate, and cron paths. See `docs/MA-REVENUE-LOOP.md`.

## Copy pending WOPR review

Reused existing copy where possible: Wiki, News, Pricing, Donate, Get your quick-start, Send my quick-start, Request QuietEarth Dispatches, Global Status daily brief, QuietEarth dispatches.

New visitor-facing lines pending review:

- Explore (nav)
- The last question helps pick a starting world. You still choose the email list on the next page, and nothing is subscribed until you tick consent and send the form.
- Articles (index heading)
- Amount in US dollars / Enter the amount you want to give. Stripe Checkout collects the card.
- Thanks. If the payment went through, the donation is recorded in Stripe test mode.
- QuietEarth uses a separate email list.
- Landing conversion helper: Three short emails for the welcome series. No spam. Unsubscribe in one click.
- Also email me QuietEarth dispatches. I can unsubscribe any time.
- Also email me Global Status updates. I can unsubscribe any time.
- Too many donation attempts from here in the last hour. Please try again later.

Do not use the banned intelligence acronym. PyrateRadio mentions stay.

## Flags that stay off

- `GS_PUBLIC_INDEX=0`
- `GS_RESEND_DRY_RUN` unset or `1`
- `GS_PUSH_DRY_RUN` unchanged
- `GS_EXPLORE_ENABLED` unset
- `GS_LANDING_CONVERT` unset
- `GS_ADS_ENABLED` unset
- `GS_MA_ENABLED` unset
- `GS_BRAND_BOOTSTRAP` unset
- Stripe live keys refused

## Staging deploy (Lee only)

Do not run these without Lee's approval. Staging is live for the nine domains.

1. Build CMS and wiki-front images from this branch. Do not raise RAM. Keep auto-stop.
2. `cd cms && flyctl deploy -c fly.toml --ha=false --local-only`
3. Confirm `/healthz.php` 200. Keep dry-run flags.
4. `drush updb -y` on the default site and each brand URI for `gs_billing_update_11006`, `gs_funnel_update_11001`, and `gs_ma_update_11001` if pending.
5. Leave `GS_EXPLORE_ENABLED`, `GS_LANDING_CONVERT`, `GS_MA_ENABLED`, and `GS_BRAND_BOOTSTRAP` unset until review.
6. Optional HMAC ping, dry run still on:
   `TS=$(date +%s); BODY='{}'; SIG="sha256=$(printf '%s\n%s' "$TS" "$BODY" | openssl dgst -sha256 -hmac "$FEATURE_DROP_INGEST_SECRET" | awk '{print $2}')"`
   then `POST /api/funnel/cron` with `X-GS-Timestamp` and `X-GS-Signature` on each brand host after nginx is applied.
7. Live gsapp nginx/landing persist is a separate Lee step. Volume apps need an image rebuild that keeps crond, PHP 8.3 extensions, and Fly volumes.

## Rollback

- CMS: `registry.fly.io/globalstatus-cms-stage:pr823-stage-8b4f83ca` (release v75)
- wiki-front: `pr823-stage-8b4f83ca` (v2)
- gsapp nginx/landings: restore the current live machine files / images. This branch does not apply them.
