# Domains and segmentation (DRAFT)

> **DRAFT for Lee and Will to confirm.** Nothing here has been bought, pointed, verified or built. It is a proposal derived from the [feature catalog](https://github.com/lquessenberry/downtime-checker/blob/feat/quietearth-stub/cms/docs/feature-catalog.md) (PROPOSED) and the 19 personas.

## Domains found

| Domain | Where it appears | Ownership |
|---|---|---|
| **globalstatus.app** | Prod site, CMS mail sender (`noreply@globalstatus.app`), AdSense site, repo docs everywhere | Confirmed in use. DNS at GoDaddy; Resend already has the domain; AdSense site under review |
| **quietearth.us** | QuietEarth brand docs and the multisite proposal | **Not confirmed.** QuietEarth.us was a now-defunct dystopian movie review site; the brand is a nod to it. Who holds the domain could not be verified (multisite decision 2) |
| **Will's simulators domain** | Will in chat, Dec 13: he'll start "global Sims" on a domain he just bought | **Name unknown.** Not found in the repo or notes. Will to fill in |
| Other domains "we have" | Will in chat, Dec 13: "You know all the domains we have" | **Not listed anywhere we could read.** Lee and Will to list them (Lee registers at hover.com; globalstatus.app DNS is at GoDaddy) |
| globalstatus-stage.fly.dev, globalstatus-cms-stage.fly.dev | Staging | Fly default hostnames in the `global-status` org |
| godseyeview.ai / godseyeview.world | Shared in chat Dec 13 as a comparable product | Not ours. Reference only |

Not found anywhere: any flat-earth domain (Will mentioned flat earth could later be "its own app"), any separate classroom or radio domain.

## Proposed domain-to-category map (DRAFT)

Counts come from the catalog's proposed homes: GlobalStatus 279, QuietEarth 22, Both 53, Lee to decide 26 (380 rows).

| Domain | Carries | Ad network | Personas aimed here |
|---|---|---|---|
| **globalstatus.app** | All "GlobalStatus" rows (279) plus the "Both" rows (53): agency, transport, infrastructure, space and weather layers; science, climate, civic and population plots; ruins, expeditions, shipwrecks; war, nuclear-accident and crash history (memorial tone); curiosity maps (UFO, Bigfoot, Raining Frogs, Duga, Utopia); map tools and most SDR workbench tabs; the 8 natural-hazard simulators (tornado, asteroid, volcano, wildfire, hurricane, flood and sea-level rise, dam break, earthquake). The CMS front door, `/tools`, `/demo`, `/wiki`, `/pricing`. | AdSense (`pub-7810847213099722`), manual slots on `/tools`, `/demo`, `/wiki` only; never on the globe | All 19 current personas |
| **quietearth.us** (if confirmed) | The 22 "QuietEarth" rows: Nuke Simulator, Chemical & Biological Weapons Simulator, nuclear history sites and nuclear-armed states, Global Nuclear Detonations and Test Sites, Hibakusha pack (memorial tone, never a selling point), SCANNERS, ALPR cameras and agencies, CCTV, the EFF Atlas of Surveillance layers (cell-site simulators, face recognition, body-worn cameras, police drones, investigative platforms, camera registries, real-time crime centers, gunshot detection, predictive policing, video analytics, fusion centers), SAM sites and shootdowns, UAV drone strikes in Pakistan. Plus a second home for the 53 "Both" rows (full casualty readouts for the hazard sims, war history). | Proposed Adsterra (banner and native only), **not signed up**; A-Ads fallback. **AdSense never** | None of the 19 personas are QuietEarth-specific. Lee mentioned bundles "from conspiracy theorists to storm chasers ... preachers to militia leaders"; those QuietEarth personas don't exist yet (Lee's marketing lane) |
| **Will's sims domain** (name TBD) | One clean simulators-only front that reuses `globalstatus/` simulator code: the 8 natural-hazard simulators. **Placement of the Nuke and Chem/Bio simulators is Lee's call**: if this domain runs AdSense they can't live here (catalog puts them on QuietEarth). Disease Simulator is a Lee-to-decide item | Lee decides (AdSense only if the nuke and chem/bio sims stay off it) | Storm spotter, prepared household, classroom teacher, county emergency manager |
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

- Fill in the "Ownership" column (WH-11): the sims domain name, who holds quietearth.us, every other domain, and where each one's DNS lives.
- Build the sims front (WH-13) only after Lee confirms this map.
- Leave copy, SEO and landing pages to Lee.
