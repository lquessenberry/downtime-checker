# Global Status: overall marketing plan

> **Status: PLAN and PROPOSALS, Dec 14, 2026 (CT).** Pre-launch. No traffic, revenue, subscriber or user numbers exist, so none appear here. Anything unknown is **TBD**; anything not yet decided by Lee is marked **proposal**.
>
> Page version (with interactive diagrams): https://cursor.com/canvas/store-39f2793d-56f3-480d-b967-0e5261d16424/6b1524d6-09a3-496e-aa88-07fd0cc33605

**Ownership.** Will Casey owns all layers, add-ons and data for GlobalStatus.app and QuietEarth. Lee Quessenberry owns marketing and the Drupal CMS. The CMS only packages, markets and gates Will's work; nothing here invents a feature or changes one of Will's layers, packages or landing pages.

Sources: /workspace/marketing/wopr/wopr-briefing-2026-12-14.md and WOPR's reply (summarized), /workspace/marketing/gtm-30day/, /workspace/marketing/quietearth/ad-networks.md, [feature-catalog.md](feature-catalog.md) and [feature-catalog.csv](feature-catalog.csv) (380 rows), [multisite-architecture.md](multisite-architecture.md), [ads-module.md](ads-module.md), [QUIETEARTH.md](QUIETEARTH.md), the will-handoff docs (DOMAINS.md, PLAN.md, TRACKER.md) and the Dec 14 Signal digest.

## 0. The split, meme edition (INTERNAL TEAM FRAMING, NOT PUBLIC COPY)

Lee's shorthand for the two brands. It jokes about **ad policies and brand vibes**, never about groups of people.

| Panel 1: "Woke" mode | Panel 2: "Unfiltered free speech" |
|---|---|
| GlobalStatus · AdSense · family-safe pages only | QuietEarth · Adsterra · banner and native only |
| *"Would it survive a 5th-grade field trip? Ship it."* | *"Dark jokes welcome. Felonies, hate and doxxing still get bounced."* |
| Weather radar, alerts and lightning | Gang territories (county-level, planned) |
| NASA GIBS satellite layers | Nuke and chem/bio weapons simulators |
| Tornado and hurricane simulators | ALPR and surveillance atlas layers |
| Shipwreck and expedition maps | SCANNERS live scanner audio |
| Aurora and space weather | Flat-earth satire (noglobe, brand TBD) |
| Live road cams | Doomsday satire |

The ad-policy Overton window (our reading of each policy, not an official ruling):

```
Family-safe only |----[AdSense]----------------------[Adsterra]-----| BANNED BY BOTH: illegal, hate, privacy violations
                   gore/violence/profanity            dark tone fine;
                   = restricted ads                   weapons sales, drugs = banned
```

| | AdSense (Google Publisher Policies) | Adsterra (publisher content rules) |
|---|---|---|
| Hard bans | Illegal content; hate or harassment of groups; glorifying violence; misleading claims about elections, health and climate | Illegal goods and services (weapons of any kind, drugs, WMD proliferation); privacy and copyright violations; propaganda glorifying war or violating human dignity |
| Allowed but fewer ads | "Shocking content": gore, depictions of shootings, explosions or bombings, heavy profanity (Google Publisher Restrictions) | No tone restriction listed; dark themes are fine |
| Also bans | Pop-ups and redirects anywhere near the ad code | Bot, proxy and incentivized traffic; unfinished sites |
| Our extra rules | Manual slots on /tools, /demo, /wiki only | Banner and native only; popunders and redirects refused in code |

Checked Dec 14, 2026: https://support.google.com/publisherpolicies/answer/10502938 , https://support.google.com/publisherpolicies/answer/10437795 , https://help-publishers.adsterra.com/en/articles/5405880 . Both sides keep the same lines: Hiroshima and Nagasaki stay memorial (never a joke, never a selling point), and crime layers stay county-level, never identify individuals and never target by race. Flat earth is not named in Google's unreliable-claims rule (which names elections, health and climate); a page asserting it as fact is still a risk we would rather not test on the AdSense side.

## 1. Business map

```mermaid
flowchart TB
  will([Will Casey: layers, add-ons, data]) -->|supplies| cms[One Drupal CMS<br/>Domain module multisite, gs_ads, gs_auth]
  lee([Lee Quessenberry: marketing, CMS]) -->|runs| cms
  cms --> gs[globalstatus.app<br/>live, classroom-safe core]
  cms --> sims[globalsims.app<br/>Option A hazards / Option B all sims]
  cms --> sdr[sdr-mesh.app<br/>radio and mesh, login-heavy]
  cms --> ng[noglobe.app<br/>flat-earth fork, brand TBD]
  cms --> qe[QuietEarth domain<br/>TBD]
  gs --> bgs[GlobalStatus brand: AdSense]
  sims -->|Option A| bgs
  sdr --> bgs
  sims -.->|Option B| bqe[QuietEarth brand: Adsterra]
  ng -.->|proposed| bqe
  qe --> bqe
  cms --> auth[One account and billing<br/>gs_auth token, Stripe test mode]
  bgs -->|ad revenue| bank[(One bank account)]
  bqe -->|ad revenue| bank
  auth -->|subscriptions| bank
```

| Domain | Vertical | Brand and ads | WOPR headline | Status |
|---|---|---|---|---|
| globalstatus.app | Classroom-safe core: weather, outages, transport, space, history, tools | GlobalStatus · AdSense | existing: LAUNCH GLOBE | Live |
| globalsims.app | A: 8 natural-hazard sims. B: all sims | A: GlobalStatus · AdSense. B: QuietEarth · Adsterra | "Model the hazard before the forecast changes." | Lee decides; WOPR recommends A |
| sdr-mesh.app | SDR and mesh feeds, frequencies by county, PyrateRadio guides | GlobalStatus · ads minor | "Live spectrum, shared nodes, and propagation context." | Proposal |
| noglobe.app | Flat-earth view over the same layers (build about 8%) | No ads until Lee picks; QuietEarth the safer fit | "Same live data layers. Zero curvature required." | WOPR: freeze until day 31 (pending Lee) |
| QuietEarth (TBD) | Nuke and chem/bio sims, surveillance, gang territories, doomsday satire | QuietEarth · Adsterra · never AdSense | "Shall we simulate a very bad day?" | No domain yet |

**The brand split is marketing and advertiser segmentation only, not a product restriction.** Gang territories and similar edgy tools are real products, sold to a market whose advertisers play by different rules.

## 2. Customer journey

```mermaid
flowchart LR
  ch[Persona channel<br/>search, community, video, X, ad] --> route{What brought them?}
  route -->|classroom-safe intent| lgs[GlobalStatus landing<br/>one per domain]
  route -->|dark or doomsday intent| lqe[QuietEarth landing<br/>Adsterra]
  lgs --> globe[Free globe, stays free and open]
  lqe --> globe
  globe --> acct[Free CMS account<br/>welcome drip day 0/3/7]
  acct --> pkg[Topic packages and bundles]
  pkg --> mem[Member tier: all packages, ad-free]
  mem --> priv[Private features revealed<br/>only after subscribing]
  priv --> drip[Subscriber add-on drip<br/>edgy, non-AdSense add-ons]
```

- Users never choose a platform; the search, ad or link that brought them decides the domain.
- Private features are never teased to non-members.
- Edgy add-ons reach subscribers by email drip, or live on QuietEarth.
- Launch targets are hypotheses: email opt-in 1 to 3 percent, tool page to globe 8 to 15 percent.

## 3. Layers → packages → add-ons → bundles

```mermaid
flowchart LR
  c1[Weather, hazards, outages] --> home[Home & Neighborhood]
  c1 --> roads[Roads, Fleet & Logistics]
  c2[Space, aviation, transport] --> sky[Sky, Space & Newsroom]
  c2 --> roads
  c3[SDR, mesh, community feed] --> radio[Radio, Mesh & SDR<br/>links PyrateRadio guides]
  c4[History and population] --> class[Classroom & Earth History<br/>free with sign-in]
  c5[Surveillance, ALPR, cams] -->|as built| resp[Emergency Response & Public Safety]
  c5 -.->|marketed| qeadd[QuietEarth add-ons<br/>subscriber-only]
  c6[Crime category, planned] -.->|aggregate stats| resp
  c6 -.->|gang territories| qeadd
  c7[Nuke and chem/bio sims] -.-> qeadd
  home --> member([Member: all packages])
  roads --> member
  sky --> member
  radio --> member
  resp --> member
  class --> member
  qeadd -.-> member
```

Solid lines are packages as built in Packages.php (test names and prices). Dashed lines are proposals. Will's layers stay in their packages exactly as built; the brand only changes where a layer is marketed and which advertiser sees it. 307 of 380 catalog rows are in no package yet (WH-20).

Proposed marketing home of the 380 rows: 279 GlobalStatus, 53 Both, 22 QuietEarth, 26 Lee to decide. Largest QuietEarth group: SURVEILLANCE (14 of 15 rows). The 14 surveillance rows that sit in the Response package stay there as built; they are marketed under QuietEarth.

**Per-advertiser segmentation:** every feature is an add-on or part of a bundle and can be marketed per advertiser. AdSense-safe rows run on GlobalStatus pages; "Both" rows get a second home on QuietEarth for the second network; QuietEarth rows never appear on an AdSense page.

**Crime, surveillance and ALPR** are bundled like any other service: county-level only, never identifying individuals or addresses, never targeting or segmenting by race, registry data as density only, no AdSense on those pages. Gang territories and similar tools are marketed under QuietEarth (Lee, Dec 14, 11:43 AM CT); classroom-safe aggregate crime stats can stay on GlobalStatus.

## 4. Revenue streams

```mermaid
flowchart LR
  gsp[GlobalStatus pages<br/>/tools, /demo, /wiki] --> gate[gs_ads per-domain gate<br/>built, all switches off]
  qep[QuietEarth pages] --> gate
  gate -->|globalstatus brand| adsense[AdSense<br/>manual fixed slots]
  gate -->|quietearth brand| adsterra[Adsterra<br/>banner and native only]
  members[Members and package buyers] -->|no ads shown| stripe[Stripe<br/>test mode, stubbed]
  adsense --> bank[(One bank account)]
  adsterra --> bank
  stripe --> bank
```

| Stream | Where | Never | State |
|---|---|---|---|
| AdSense | GlobalStatus domains: /tools, /demo, /wiki, manual fixed slots | Globe, nuclear or memorial pages, /l/*, /pricing, paying members, QuietEarth, Auto Ads, vignettes, anchors | Tag and ads.txt live on globalstatus.app; site under review |
| Adsterra | QuietEarth domains, banner and native | Popunders, redirects, Social Bar, SmartLink, interstitials | Signup waiting on Lee's messenger handle |
| Subscriptions and packages | One account across every domain | Live keys until Lee enables them | Stripe test mode, stubbed |
| gs_ads reporting | /admin/reports/gs-ads by domain, vertical, network, day | Invented numbers | Built on feat/quietearth-stub, every switch off |

## 5. Persona waves

```mermaid
gantt
  title Persona waves (Day 1 TBD)
  dateFormat X
  axisFormat Day %s
  section Waves
  Wave 1 - 4 personas : 1, 14
  Wave 2 - 7 personas : 8, 21
  Wave 3 - 8 personas (gated) : 15, 30
```

| Wave | Window | Personas | Lead domain (proposal) |
|---|---|---|---|
| 1 | Day 1–14 | Dana (prepared household), Kelsey (storm spotter), Avery (aviation and space), Dale (OTR trucker) | globalstatus.app; Dana and Kelsey also globalsims.app |
| 2 | Day 8–21 | Walt (ham), Marcus (radio and mesh), Priyanka (Meshtastic), Jonah (MeshCore) | sdr-mesh.app plus globalstatus.app |
| 2 | Day 8–21 | Gloria (neighborhood watch), Andre (fleet driver), Morgan (volunteer responder) | globalstatus.app |
| 3 | Day 15–30 | Sam (teacher) | globalstatus.app plus globalsims.app |
| 3 | Day 15–30 | Jordan (newsroom), Priya Shah (county EM), Chris (IT/SRE), Elena (dispatcher), Tasha (EMS), Ray (fire), Dee (police planner) | globalstatus.app; Priya also globalsims.app |

**WOPR's advice:** gate Wave 3 on Wave 1 conversion data (Day 14 checkpoint, Day 21 go/no-go). All 19 personas are hypotheses. If globalsims.app goes Option B, Sam and Priya land on globalstatus.app only.

## 6. 30-day go-to-market

53 planned items (calendar-30day.csv). Day 1 was proposed as Dec 14 but is **TBD** until staging deploys.

| Track | Wk 1 | Wk 2 | Wk 3 | Wk 4 |
|---|---:|---:|---:|---:|
| Measure & ops | 3 | 3 | 3 | 2 |
| SEO & AI search | 3 | 2 | 3 | 3 |
| Communities | 2 | 1 | 3 | 5 |
| Short video | 3 | 2 | 1 | 1 |
| X | 1 | 2 | 2 | 1 |
| Email & funnel | 2 | 1 | 1 | 0 |
| Monetization | 1 | 1 | 0 | 1 |

Channels: SEO tool pages plus AI search (sitemap, llms.txt, structured data); 7 short simulator videos; X threads and event tie-ins; value-first niche communities with disclosed affiliation; email capture with the day 0/3/7 welcome drip. Storm spotters via SKYWARN nets and chaser forums; truckers via trucker forums and CB groups in Lee's CB voice; ham/SDR/mesh via club nets, RTL-SDR and Meshtastic groups and the PyrateRadio guides; teachers via geography associations; responders via IAEM, CERT and state associations.

Every post, email and outreach needs Lee's approval first. **Proposal:** the Day 8 nuclear tool page predates the brand split; move it to the QuietEarth surface, ad-free, memorial tone.

## 7. Status board (Dec 14, 2026, 11:50 AM CT)

| Item | State |
|---|---|
| AdSense tag and ads.txt on globalstatus.app | **Live**, site under AdSense review |
| gs_ads module (per-domain brands, slots, ads.txt, earnings report) | **Built**, every switch off |
| CMS staging (globalstatus-cms-stage.fly.dev, globe at /globe) | **Built** |
| Deploys to the global-status Fly org | **Blocked**: needs a card on the org |
| Adsterra publisher signup | **Blocked**: waiting on Lee's messenger handle |
| AdSense approval | Waiting on Google |
| Email sending | Off (dry run) until Lee approves and supplies the postal address |
| Stripe | Test mode only, stubbed |

## 8. Open decisions for Lee

| Decision | Options | WOPR or our proposal | Tracker |
|---|---|---|---|
| Category-to-domain split | Proposal in DOMAINS.md | Will wants it by Dec 15 to start globalsims.app | WH-47 |
| globalsims.app scope | A: natural hazards · B: all sims | WOPR: A, keeps AdSense; nuke and chem/bio stay on QuietEarth | WH-47, WH-49 |
| noglobe priority | Now, or freeze | WOPR: freeze until day 31 | WH-48 |
| Ad brand per domain | GlobalStatus or QuietEarth | sims and sdr-mesh GlobalStatus; noglobe QuietEarth (proposal) | WH-49 |
| QuietEarth domain | quietearth.us or a fresh one | WOPR: get a fresh domain | WH-50 |
| RadioReference data | Use, license or skip | Their terms restrict redistribution | WH-46 |
| GPS nearby feed with CarPlay | Build or park | Needs design and privacy review; never encourage use while driving | WH-51 |
| Wave 3 timing | Day 15 or gated | WOPR: gate on Wave 1 conversions | GTM plan |

## 9. Why we chose what we chose

- **One Drupal with the Domain module:** one user table means one account and one subscription across every domain, on the one Fly machine and SQLite we already run. Classic multisite would duplicate users; a separate account service needs infrastructure Lee hasn't approved.
- **Brand decides the network, in code:** AdSense can never load on a QuietEarth domain even if config is wrong, which protects the AdSense account.
- **Ads only on /tools, /demo and /wiki:** those pages were built to carry them; the globe, memorial and money pages stay clean, and members never see ads.
- **QuietEarth carries what AdSense won't touch:** two networks diversify revenue, and edgy tools get a market whose advertisers accept them instead of being buried.
- **Adsterra banner and native only:** its reported problems (redirects, antivirus warnings) come from the aggressive formats, so those are refused.
- **Private features after subscribing:** keeps the AdSense side clean and gives members something to find.
- **Waves, not a blast:** small reputation-driven communities first; slow-cycle responder and newsroom audiences last, gated on Wave 1 data (WOPR).
- **No invented numbers:** everything measurable is a hypothesis or TBD until real data exists.

## Content rules that apply everywhere

- Hiroshima and Nagasaki keep a memorial tone on both brands, never a selling point or a joke.
- PyrateRadio mentions, wiki pages and sitemap entries stay.
- Crime, surveillance and ALPR layers: county-level, never identify individuals, never target by race.
- Free map sources only; credit licensed open-source software.
