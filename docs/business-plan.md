# Global Status business plan

Lee Quessenberry, December 14, 2026 (America/Chicago). Branch feat/quietearth-stub.

This plan sets out pricing, running costs and the hands-free marketing pipeline, and explains the reasoning behind each. All Stripe prices in the repo are TEST mode. Any number marked **proposal for Will and Lee** is a suggestion, not a decision. Revenue figures are hypotheses with their assumptions labeled; none of them are measurements.

## 1. At a glance

| | |
|---|---|
| Segments | 19 personas, grouped as storm and weather, radio and mesh, sky and aviation, roads and trucking, preparedness households, classrooms, NOC and SRE, newsroom. QuietEarth serves a darker-humor audience with its own advertisers. |
| Layers to products | Will's layers go into his six packages as built: Home, Radio (Mesh & SDR, PyrateRadio guides), Response, Roads, Sky, and Classroom (free with sign-in). The packages are unchanged. |
| Revenue | 1) Subscriptions (Supporter, Pro, Org, single packages). 2) Ads, only on /tools, /demo and /wiki, never for paying members and never in notifications. AdSense runs on GlobalStatus only; Adsterra is the QuietEarth network. 3) Later: Org and classroom licences. |
| Costs | About $38 a month at 1k MAU, $127 at 10k and $825 at 100k, including Stripe fees. Section 4 has the breakdown. |
| Break-even | About 6 paying subscribers, which is roughly 510 MAU at 1% paid conversion. On ads alone it would take about 4,500 MAU. |

The GlobalStatus and QuietEarth split segments marketing and advertisers. It does not restrict the product.

## 2. Pricing

### Existing prices (in the repo, TEST mode)

| Item | Price | Source in repo |
|---|---|---|
| Free globe | $0 | plans.json |
| Supporter | $7/mo or $60/yr, 14-day trial | gs_billing/seed/plans.json |
| Pro | $15/mo or $144/yr, 14-day trial | plans.json |
| Org | $99/mo or $948/yr | plans.json |
| Single package (Home, Radio, Response, Roads, Sky) | $3/mo, TEST placeholder | gs_auth/src/Packages.php |
| Member: all packages | $9/mo, TEST placeholder | Packages.php |
| Classroom & Earth History | Free with sign-in | Packages.php |
| QuietEarth briefings, Night frame, Dossiers | Included with any paid plan (stubs) | gs_auth/src/Addons.php |
| Mesh messaging (basic) | Free and opt-in, as planned | engagement playbook, section 10 |

### Proposal for Will and Lee

1. **Merge Member into Supporter.** Supporter already includes every layer and no ads for $7. The $9 Member placeholder costs more for the same thing, which reads as a mistake to a buyer. Recommendation: one "Supporter (all packages, no ads)" plan at $7/mo or $60/yr, with the plans.json Member range of $5–8/mo guiding the choice.
2. **Single package: keep $3/mo and add $24/yr.** The annual price equals 8 months, the same ratio as Supporter's $60 against $84.
3. **Pro $15/mo or $144/yr, Org $99/mo or $948/yr.** Keep these as seeded.
4. **QuietEarth pass, about $3/mo.** This would be an optional stand-alone pass for people who only want QuietEarth's subscriber extras. Paid members already get them. Pricing proposal only; the product is Will's call.
5. **Lead with the annual price.** Consumer weather, radar and flight apps cluster around $10–20 a year (benchmarks below), so put $60 a year up front and show the monthly price second.
6. **Revenue split between Will (layers, add-ons, data) and Lee (marketing, CMS):** open, needs a decision.

Comparable consumer pricing (read December 14, 2026; mostly third-party sources, so verify before quoting):

| Product | Price | Source |
|---|---|---|
| RadarScope Pro Tier 1 | $9.99/yr; higher tiers reportedly up to $99.99/yr | radarscope.com.au guide; third-party |
| Ventusky Premium | $19.99/yr (US App Store) | kartaapple listing |
| Windy Premium | "$8.99/yr" per one third-party source; looks low, verify | third-party |
| Flightradar24 Silver | "$9.99", billing period unclear | third-party |

## 3. Revenue model (assumptions)

| Assumption | Value | Why |
|---|---|---|
| Pageviews per MAU | 4 | hypothesis |
| Share of pageviews that are ad-eligible (/tools, /demo, /wiki) | 30%, so 1.2 ad pageviews per user | hypothesis |
| QuietEarth share of traffic | 20% | hypothesis |
| AdSense page RPM (GlobalStatus) | $8 | bannertag.com puts US page RPM at $5–40 (Nov 2026); adstimate.com puts news and media at $8–18 |
| Adsterra RPM (QuietEarth) | $2 | affmaven.com puts Tier 1 CPM at $3–12+ (Sept 2026); discounted for fill and RPM vs CPM |
| Paid conversion | 1% of MAU | hypothesis |
| Blended ARPU | $6/mo | between single-package $3 and Supporter $7 |
| Stripe cost per $6 charge | $0.516 | 2.9% + $0.30, plus Billing 0.7% (stripe.com/pricing) |

## 4. Usage cost model (monthly, USD)

Prices read December 14, 2026 from fly.io/docs/about/pricing, cloudflare.com/plans, resend.com/pricing, twilio.com/en-us/sms/pricing/us, emqx.com/en/pricing, workspace.google.com/pricing and stripe.com/pricing. Fly machine sizes come from fly.gsa.toml and cms/fly.toml (dfw, 512MB shared-cpu-1x, CMS volume 1GB).

| Line | 1k MAU | 10k MAU | 100k MAU | Notes |
|---|---|---|---|---|
| Fly.io | $7.63 | $14.85 | $51.67 | 1k: app and CMS at 512MB ($3.69 each), 1GB volume, 5GB egress. 10k: both at 1GB ($6.70 each), 3GB volume, 50GB egress. 100k: two 2GB app machines plus a 2GB CMS ($13.39 each), 10GB volume, 500GB egress at $0.02/GB |
| Cloudflare | $0 | $0 | $25 | Free plan, then Pro (optional) |
| Resend email | $0 | $20 | $90 | About 0.5k, 5.2k and 52k emails a month (3% of MAU sign up and get 3 welcome emails; 10% get the weekly digest). The Free plan allows 3k a month and 100 a day, Pro 50k, Scale 100k |
| SMS (Twilio + 10DLC) | $3.67 | $12.89 | $105.05 | 2% opt in, 4 texts a month, $0.0083 plus about $0.0045 carrier fee per segment, $1.50 campaign and $1.15 number. One-time brand and vetting fee about $19.50. Telnyx at $0.004 per part is cheaper |
| Web push | $0 | $0 | $0 | Our own VAPID sender. OneSignal Growth would be $19 plus $0.004 per subscriber |
| MQTT broker (mesh) | $0 | $0 | $3.69 | EMQX Serverless free tier (1M session minutes, 1GB), then self-hosted Mosquitto on a 512MB Fly machine (needs Lee's yes for Fly) or EMQX dedicated at about $234 |
| X API posts | $6 | $12 | $18 | 30, 60 and 90 posts with links at $0.20 each ($0.015 without a link) |
| Domains | $8.33 | $8.33 | $8.33 | 5 domains at about $20 a year (Hover .com $18.99–19.99) |
| Google Workspace | $7 | $7 | $7 | Business Starter, one user, flexible plan |
| Stripe fees | $5.16 | $51.60 | $516.00 | 1% paid at $6 ARPU |
| **Total cost** | **$37.80** | **$126.67** | **$824.74** | |
| Subscriptions | $60 | $600 | $6,000 | hypothesis |
| AdSense (GlobalStatus) | $7.68 | $76.80 | $768.00 | hypothesis |
| Adsterra (QuietEarth) | $0.48 | $4.80 | $48.00 | hypothesis |
| **Net** | **+$30.36** | **+$554.93** | **+$5,991.26** | before people's time |

Not included: the separate downtime-globe and gsa-agile-cycle Fly apps (fly.toml, fly.cycle.toml), people's time, and AdSense's 20% revenue share, which is already reflected in RPM.

**Break-even.** Fixed costs at the 1k tier are about $31.51 a month. Each subscriber nets $5.48 after Stripe, so 6 subscribers cover them, which is about 510 MAU at 1% conversion. On ads alone, at about $0.0082 per user against about $0.0011 of per-user cost, it takes roughly 4,480 MAU.

## 5. Hands-free marketing automation

"Hands free" means the system drafts and queues by itself. Every real external send (email, SMS, X) waits for Lee's one-tap approval until he grants standing permission, and Resend stays in dry run.

    flowchart LR
      D[Site data: new layers, tools, wiki, ticker] --> A[gs:autopilot drafter]
      T[Triggers: signup, subscribe, add-on view, mesh opt-in, inactivity] --> Q[Queue workers]
      A --> R{Brand and safety rules}
      Q --> R
      R -- blocked --> I[Calendar: idea + BLOCKED note]
      R -- ok --> V[Approval queue: stage review]
      V -- Lee approves: scheduled --> S[Senders: Resend, X, SMS]
      S --> C[gs_crm touchpoints + UTM]
      C --> F[Dashboard analytics] --> A

| Step | Status | Where |
|---|---|---|
| Content calendar (gs_content_item: channel, stage, publish date, body) | Built | gs_marketing, /admin/content/calendar |
| Draft generator from site data: X post per new layer, tool or wiki page; X draft per ticker change in the last 24h; weekly digest per brand | **Built in this commit** | gs_marketing/src/Autopilot/Drafter.php, drush gs:autopilot [--dry-run] |
| Brand and safety rules: banned words, no ad wording, QuietEarth topics routed off GlobalStatus, 280-character X limit, no mesh off-grid or encryption claims, no street addresses, memorial and crime review flags | **Built in this commit** | Autopilot/BrandRules.php, tests/marketing/autopilot-rules-test.php (21 checks pass) |
| Frequency caps (X 3/day, newsletter 1/day) and daytime slots (8 a.m., noon and 4 p.m. CT; none 9 p.m. to 8 a.m.) | **Built in this commit** | BrandRules::nextSlot |
| Persona and segment routing (tag per draft) | **Built in this commit** (keyword routing) | BrandRules::personaFor |
| Approval queue (stage review) on the dashboard | **Built in this commit** | /admin/reports/gs-marketing |
| Daily cron drafting | **Built, off** (state gs_marketing.autopilot_cron) | Hook/AutopilotHooks.php |
| Welcome drip, days 0, 2 and 5 | Built, dry run | gs_funnel + ResendSender |
| Subscriber add-on drip, days 0, 3 and 7 | Built | gs_auth AddonDrip |
| Subscribe trigger and checkout | Stubbed (Stripe test or stub checkout) | gs_billing |
| Ads per domain | Built, everything off | gs_ads |
| Signup, add-on view, mesh opt-in and inactivity triggers | Needed: queue workers that drop items into the calendar (ECA is not installed; queue workers avoid a new contrib dependency) | gs_marketing |
| Sender for approved X, email and SMS items | Needed, behind Lee's yes | gs_marketing |
| Analytics feedback (touchpoints to draft scoring) | Needed. gs_crm has touchpoints and UTM | gs_crm |

To try it: run drush gs:autopilot --dry-run on a site, then drush gs:autopilot to queue drafts. Enable the daily cron only when Lee says yes: drush state:set gs_marketing.autopilot_cron 1. It adds no new config, so no cim is needed.

## 6. Decisions for Lee (and Will)

1. Final prices, including merging Member ($9) into Supporter ($7).
2. The revenue split between Will and Lee.
3. Turn on autopilot cron drafting (it drafts only).
4. Standing send permission per channel, or keep one-tap approval.
5. Resend go-live: domain verification and leaving dry run.
6. 10DLC registration (about $19.50 one-time plus the campaign fee), or Telnyx.
7. MQTT host: EMQX free tier now; a Fly Mosquitto machine needs Lee's yes.
8. Cloudflare Pro at scale, Google Workspace seat, and X API credits.

## 7. Reasoning

- **Subscriptions carry the business; ads are a bonus.** At realistic RPMs, ads on three path families earn about a cent per user, while one subscriber nets $5.48.
- **The costs stay small until 100k** because the stack is Fly shared-CPU machines plus free tiers. The biggest variable cost is Stripe, which only grows with revenue.
- **Automation drafts but never sends.** That keeps every brand rule enforced in code and puts a human between the system and the public until Lee chooses otherwise.
