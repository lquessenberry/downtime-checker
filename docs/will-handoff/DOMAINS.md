# Domains and segmentation (PROPOSAL, Lee decides the final split)

> **PROPOSAL (updated Dec 14, 2026).** Lee decides the final category-to-domain split (WH-47); Will wants it by Dec 15. See "Dec 14 update" at the bottom for Will's three new domains. The older draft below is kept for reference where the update doesn't replace it.
>
> **DRAFT for Lee and Will to confirm.** Nothing here has been bought, pointed, verified or built. It is a proposal derived from the [feature catalog](https://github.com/lquessenberry/downtime-checker/blob/feat/quietearth-stub/cms/docs/feature-catalog.md) (PROPOSED) and the 19 personas.

## Domains found

| Domain | Where it appears | Ownership |
|---|---|---|
| **globalstatus.app** | Prod site, CMS mail sender (`noreply@globalstatus.app`), AdSense site, repo docs everywhere | Confirmed in use. DNS at GoDaddy; Resend already has the domain; AdSense site under review |
| **quietearth.us** | QuietEarth brand docs and the multisite proposal | **Lee does not hold it.** Per the Dec 14 Signal thread, quietearth.us was a site that died in 2025. QuietEarth currently has **no domain**; Lee wants the old site's "end of the world" search terms as keywords (WH-50) |
| **globalsims.app** | Will registered it Dec 14 (8:15 AM) for the simulators-only front | Held by Will. Registrar not stated; DNS to go through Lee (WH-52) |
| **sdr-mesh.app** | Will registered it Dec 14 (8:42 AM) for SDR and Meshtastic mesh feeds | Held by Will. Registrar not stated (WH-52) |
| **noglobe.app** | Will registered it Dec 14 (9:30 AM) for the flat-earth fork | Held by Will. Registrar not stated (WH-52) |
| Other domains | Will, Dec 13: "You know all the domains we have" | Still no further list found. Lee and Will to confirm (WH-11) |
| globalstatus-stage.fly.dev, globalstatus-cms-stage.fly.dev | Staging | Fly default hostnames in the `global-status` org |
| godseyeview.ai / godseyeview.world | Shared in chat Dec 13 as a comparable product | Not ours. Reference only |

Not found anywhere: any flat-earth domain (Will mentioned flat earth could later be "its own app"), any separate classroom or radio domain.

## Proposed domain-to-category map (DRAFT)

Counts come from the catalog's proposed homes: GlobalStatus 279, QuietEarth 22, Both 53, Lee to decide 26 (380 rows).

| Domain | Carries | Ad network | Personas aimed here |
|---|---|---|---|
| **globalstatus.app** | All "GlobalStatus" rows (279) plus the "Both" rows (53): agency, transport, infrastructure, space and weather layers; science, climate, civic and population plots; ruins, expeditions, shipwrecks; war, nuclear-accident and crash history (memorial tone); curiosity maps (UFO, Bigfoot, Raining Frogs, Duga, Utopia); map tools and most SDR workbench tabs; the 8 natural-hazard simulators (tornado, asteroid, volcano, wildfire, hurricane, flood and sea-level rise, dam break, earthquake). The CMS front door, `/tools`, `/demo`, `/wiki`, `/pricing`. | AdSense (`pub-7810847213099722`), manual slots on `/tools`, `/demo`, `/wiki` only; never on the globe | All 19 current personas |
| **quietearth.us** (if confirmed) | The 22 "QuietEarth" rows: Nuke Simulator, Chemical & Biological Weapons Simulator, nuclear history sites and nuclear-armed states, Global Nuclear Detonations and Test Sites, Hibakusha pack (memorial tone, never a selling point), SCANNERS, ALPR cameras and agencies, CCTV, the EFF Atlas of Surveillance layers (cell-site simulators, face recognition, body-worn cameras, police drones, investigative platforms, camera registries, real-time crime centers, gunshot detection, predictive policing, video analytics, fusion centers), SAM sites and shootdowns, UAV drone strikes in Pakistan. Plus a second home for the 53 "Both" rows (full casualty readouts for the hazard sims, war history). | Proposed Adsterra (banner and native only), **not signed up**; A-Ads fallback. **AdSense never** | None of the 19 personas are QuietEarth-specific. Lee mentioned bundles "from conspiracy theorists to storm chasers ... preachers to militia leaders"; those QuietEarth personas don't exist yet (Lee's marketing lane) |
| **globalsims.app** (was "Will's sims domain") | See the Dec 14 update below | See below |
| (later) flat-earth app | Will's idea for a standalone app. **No flat-earth feature exists in the code yet**; the only related item is the 2D/2.5D view switch (a Lee-to-decide row) | Lee decides | — |
| Not placed | The **26 Lee-to-decide** rows stay unlisted on every brand until Lee picks | — | — |

Landing rule: a visitor lands on the brand that matches how they arrived (ad network, search query, landing page). There is no "choose your app" step. One account and one subscription work across brands if Lee approves the shared-account design (multisite decision 3).

## The 19 personas (from the GTM plan, all "hypothesis")

| Wave | Personas |
|---|---|
| 1 (Day 1 to 14) | Prepared household, Storm spotter, Aviation and space watcher, OTR trucker |
| 2 (Day 8 to 21) | Licensed ham operator, Radio and mesh operator, Meshtastic enthusiast, MeshCore enthusiast, Neighborhood watch, Local or regional fleet driver, Volunteer first responder (CERT) |
| 3 (Day 15 to 30) | Civics and geography teacher, Newsroom researcher, County emergency manager, IT / NOC / SRE engineer, Fleet dispatcher or traveler, EMS responder, Fire responder, Police or sheriff planner |

Current packages in `Packages.php` (TEST names and prices): Home & Neighborhood Preparedness, Radio Mesh & SDR (links the PyrateRadio guides), Emergency Response & Public Safety, Roads Fleet & Logistics, Sky Space & Newsroom ($3 each per month), Classroom & Earth History (free with sign-in), and Member: all packages ($9 per month).

## What Will's bots can do here

- Fill in the remaining unknowns (WH-11, WH-52): registrar and DNS location for each domain, and any other domains.
- Build the sims front (WH-40) only after Lee confirms the split (WH-47).
- Leave copy, SEO and landing pages to Lee.

## Dec 14 update: Will's three new domains (PROPOSAL)

Source: the Dec 13 to 14 Signal thread. Will registered **globalsims.app**, **sdr-mesh.app** and **noglobe.app**. Lee's rules from that thread: users never choose a platform, they land on the right one from how they arrived, with **one landing page per domain**; one CMS (Drupal with the Domain module) manages everything, with one bank account; "if GlobalStatus already has it, don't rewrite it." Everything below is a **proposal; Lee decides the final split** (WH-47, WH-49). AdSense policy readings are ours, not an official review.

| Domain | Proposed content | Proposed brand and ads | What's unclear (Lee decides) |
|---|---|---|---|
| **globalstatus.app** (unchanged) | Classroom-safe core: agency, transport, infrastructure, space and weather layers; science and civic plots; history in a memorial tone; tools, demos and wiki; the CMS front door | **GlobalStatus brand, AdSense** (`pub-7810847213099722`, tag and ads.txt live since Dec 13), manual slots on `/tools`, `/demo`, `/wiki` only | **Decided Dec 14, 11:43 AM CT:** gang territories and similarly edgy crime, gang or surveillance tools are QuietEarth only; classroom-safe aggregate crime statistics can stay here |
| **globalsims.app** | Option A (recommended default): the eight natural-hazard simulators with their historical presets (tornado, hurricane, flood and sea-level, wildfire, volcano, asteroid, dam break, earthquake). Option B: **all** simulators, as Will described ("all our simulators, one clean page with only sims") | **Option A:** GlobalStatus brand; AdSense is possible only on tool or demo style pages, never on the globe or sim canvas. **Option B:** the Nuke and Chemical & Biological Weapons simulators are exactly what AdSense won't take, so the domain would have to use the QuietEarth/Adsterra brand and no AdSense at all | **Does globalsims.app show the nuke sims?** If yes, it can't run AdSense. The Disease Simulator is a Lee-to-decide row. The sims show death and damage readouts, which is a policy risk even for the hazard sims. Nuke and chem/bio content on any domain: never NUKEMAP in titles or meta, no formulas, memorial tone for Hiroshima and Nagasaki |
| **sdr-mesh.app** | The SDR & MESH panel and workbench tabs that don't decode traffic tied to people, the mesh simulator, the HackRF ADS-B receiver, SDR satellite tracking, the Meshtastic and MeshCore feeds, the community live feed (opt-in), the frequency layer by state and county (WH-25), the Radio, Mesh & SDR package, and the PyrateRadio guides link (**stays**) | **GlobalStatus brand** for the general radio and mesh content. This is a login-heavy domain (Pi nodes, shared-feed logins, single session), so ads are minor. AdSense only on public tool and wiki pages, if at all | The four SDR decode tabs (Pagers, Devices, Bluetooth, Voice & Ham), local radio GPS units and utility meters are Lee-to-decide rows. SCANNERS (live scanner audio) is a QuietEarth row in the catalog. Don't mix those onto an AdSense page |
| **noglobe.app** | Flat-earth humor and novelty: a "FLAT EARTH VIEW" over the same imagery and layers (WH-36), the novelty maps (UFO, Bigfoot, Raining Frogs, Cities of the Dead, Duga, Utopia), and the 2D/2.5D view. Same layers, no rebuild | **Lee decides the ad brand.** AdSense has an unreliable-claims policy risk if pages assert flat earth as fact; a clearly humorous framing helps but isn't a guarantee. The QuietEarth/Adsterra brand is the safer fit. Until Lee decides: no ads | Brand and network; whether HAARP and the Irrational Environmental Engineering rows (Lee-to-decide) appear here; whether it is the top priority (WH-48) |
| **QuietEarth** (no domain yet) | The 22 QuietEarth catalog rows (nuke and chem/bio sims, nuclear history and test sites, Hibakusha pack in a memorial tone, scanners, ALPR and surveillance, SAM sites, drone strikes), plus gang territories and similarly edgy Crime tools (Lee, Dec 14, 11:43 AM CT) | **QuietEarth brand, Adsterra** (banner and native only; **not signed up**). **AdSense never loads here** | The domain itself (WH-50); whether globalsims.app or noglobe.app is a front for it |
| Lee-to-decide rows (26) | Stay unlisted on every domain until Lee picks | — | WH-47 |

**How a visitor arrives:** each domain has one landing page managed in the CMS; the ad, search or link that brought the visitor decides the domain. There is no "pick your app" screen. All domains share one account (`gs_auth` JWT) and one subscription system, so a package works wherever its layers appear.

**Hard rules that don't move with the split:** one ad provider per domain; AdSense never on a QuietEarth-brand domain; no ads on the globe, nuclear or memorial pages, `/l/*`, `/pricing`, or for paying members; crime, surveillance and ALPR stay county-level, never identify individuals, never target by race.

**Will's bots:** supply layer keys and entry URLs, build the views (WH-36, WH-40, WH-41). They don't write landing pages, copy or SEO, and they don't touch DNS.

**Decided, Dec 14, 11:43 AM CT (Lee):** "We can move gang territories and other tools like that to quietearth." Gang territories and similarly edgy crime, gang or surveillance tools are QuietEarth-only; classroom-safe aggregate crime statistics can stay on GlobalStatus. Constraints on every brand: county-level only, never identify individuals or addresses, never target or segment by race, registry data is density only, and no AdSense on those pages. Reasoning: QuietEarth carries what AdSense won't touch, which keeps the AdSense side clean. QuietEarth has no domain yet (WH-50).
