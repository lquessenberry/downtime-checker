# Will handoff tracker

**Every PR updates this file.** Change your row's status, put your branch or PR number, set "Last update" to the date (CST), and add a short note. One row per WH item; don't delete rows. If you finish something not in the plan, add a row with the next free WH number and say who asked for it.

Status values: `todo`, `doing`, `blocked` (say on what), `done` (say how it was verified).

| ID | Title | Owner | Status | Branch / PR | Last update | Notes |
|---|---|---|---|---|---|---|
| [WH-01](PLAN.md#wh-01) | Accept the Fly org invite and verify access | Will | todo | — | 2026-12-14 | Invite pending since Dec 14 ~8:52 AM CST |
| [WH-02](PLAN.md#wh-02) | Set up billing on the Global Status Fly org | Lee decides | blocked | — | 2026-12-14 | Waiting on Lee |
| [WH-03](PLAN.md#wh-03) | Accept the AdSense invite (read-only to start) | Will | todo | — | 2026-12-14 | Invite being sent by Lee |
| [WH-04](PLAN.md#wh-04) | Bot onboarding: read the pack and set up a working clone | Will's bots | todo | — | 2026-12-14 |  |
| [WH-05](PLAN.md#wh-05) | Agree on GitHub tracking: label and issues | Lee decides | blocked | — | 2026-12-14 | Nothing posted yet |
| [WH-06](PLAN.md#wh-06) | Inventory the GoDaddy production setup | Will's bots | todo | — | 2026-12-14 |  |
| [WH-07](PLAN.md#wh-07) | Answer the prod front-door questions (Cloudflare proxy) | Will | todo | — | 2026-12-14 |  |
| [WH-08](PLAN.md#wh-08) | Plan prod on Fly (draft for Lee) | Will's bots | todo | — | 2026-12-14 |  |
| [WH-09](PLAN.md#wh-09) | Move globalstatus.app DNS to Cloudflare and proxy | Lee decides | blocked | — | 2026-12-14 | Waiting on Lee and Will |
| [WH-10](PLAN.md#wh-10) | Cut prod over to Fly and retire the FTP deploy | Lee decides | blocked | — | 2026-12-14 |  |
| [WH-11](PLAN.md#wh-11) | Confirm every domain and who holds it | Will's bots | todo | — | 2026-12-14 | Dec 14: found globalsims.app, sdr-mesh.app, noglobe.app (Will). Still unknown: a QuietEarth domain, registrars, any others |
| [WH-12](PLAN.md#wh-12) | Sign off the domain-to-category map | Lee decides | blocked | — | 2026-12-14 |  |
| [WH-13](PLAN.md#wh-13) | Simulators domain: one clean sims-only front, reusing GlobalStatus code | Will's bots | blocked | — | 2026-12-14 | Umbrella; the concrete work is WH-40 (globalsims.app). Waiting on WH-11, WH-12 |
| [WH-14](PLAN.md#wh-14) | Multisite Domain-module work (CMS side) | Lee | blocked | — | 2026-12-14 | Waiting on Lee's decisions |
| [WH-15](PLAN.md#wh-15) | Check catalog feature keys against Will's real keys; agree token claims | Will's bots | todo | — | 2026-12-14 |  |
| [WH-16](PLAN.md#wh-16) | Dead id `ntsb-aviation-accidents` in the Sky package | Will's bots | todo | — | 2026-12-14 |  |
| [WH-17](PLAN.md#wh-17) | Gate the ungated Atlas and speed-camera data files | Will's bots | todo | — | 2026-12-14 |  |
| [WH-18](PLAN.md#wh-18) | Wire or retire `api/designations`, `violence`, `zones`, `claims` | Will's bots | todo | — | 2026-12-14 |  |
| [WH-19](PLAN.md#wh-19) | Replace the placeholder add-ons with Will's real features | Will's bots | blocked | — | 2026-12-14 | Needs Lee's picks |
| [WH-20](PLAN.md#wh-20) | Package the 307 unpackaged features | Lee decides | blocked | — | 2026-12-14 |  |
| [WH-21](PLAN.md#wh-21) | Feature registry API the CMS can bundle from | Will's bots | todo | — | 2026-12-14 |  |
| [WH-22](PLAN.md#wh-22) | Server-side data paths for layers loaded straight from third parties | Will's bots | todo | — | 2026-12-14 |  |
| [WH-23](PLAN.md#wh-23) | Stop the globe shell waking the CMS on every load | Lee | todo | — | 2026-12-14 |  |
| [WH-24](PLAN.md#wh-24) | Per-site app config for the globe (only if Lee chooses it) | Lee decides | blocked | — | 2026-12-14 |  |
| [WH-25](PLAN.md#wh-25) | Radio frequency layer by state and county (Uniden HPDB) | Will's bots | todo | — | 2026-12-14 | Will also wants it by IP or zip as a state/county layer; he asked for the RadioReference data (WH-46) |
| [WH-26](PLAN.md#wh-26) | Frequencies in the SDR workbench (tune by location) | Will's bots | todo | — | 2026-12-14 |  |
| [WH-27](PLAN.md#wh-27) | RadioReference refresh for the frequency data | Lee decides | blocked | — | 2026-12-14 | Will asked for the data Dec 14; see WH-46 |
| [WH-28](PLAN.md#wh-28) | Decide whose Stripe account takes payments | Lee decides | blocked | — | 2026-12-14 |  |
| [WH-29](PLAN.md#wh-29) | Stripe test mode on CMS staging | Will's bots | blocked | — | 2026-12-14 |  |
| [WH-30](PLAN.md#wh-30) | Accept restricted test keys (`rk_test_`) in the gateway | Lee | todo | — | 2026-12-14 |  |
| [WH-31](PLAN.md#wh-31) | Stripe go-live | Lee decides | blocked | — | 2026-12-14 |  |
| [WH-32](PLAN.md#wh-32) | `/ads.txt` at the globalstatus.app root | Will's bots | done | — | 2026-12-14 | Verified live Dec 14, 2026 |
| [WH-33](PLAN.md#wh-33) | Pick and sign up the QuietEarth ad network | Lee decides | blocked | — | 2026-12-14 |  |
| [WH-34](PLAN.md#wh-34) | Mail domain and real sending | Lee decides | blocked | — | 2026-12-14 |  |
| [WH-35](PLAN.md#wh-35) | Keep the staging sync log and this tracker current | Will's bots | doing | — | 2026-12-14 |  |
| [WH-36](PLAN.md#wh-36) | noglobe.app: domain-scoped flat-earth view in the same codebase | Will's bots | blocked | — | 2026-12-14 | Waiting on Lee's priority call (WH-51) and the domain map |
| [WH-37](PLAN.md#wh-37) | noglobe: its own app id and PWA manifest | Will's bots | blocked | — | 2026-12-14 | Waiting on WH-36 |
| [WH-38](PLAN.md#wh-38) | noglobe: landing page, default layer set and CMS domain config | Lee | blocked | — | 2026-12-14 | CMS lane; needs the Domain module (WH-14) |
| [WH-39](PLAN.md#wh-39) | noglobe.app, globalsims.app and sdr-mesh.app: DNS and hostnames | Lee decides | blocked | — | 2026-12-14 | Will registered all three Dec 14; DNS via Lee |
| [WH-40](PLAN.md#wh-40) | globalsims.app: pull the simulator pages under one domain front | Will's bots | blocked | — | 2026-12-14 | Concrete version of WH-13 (WH-13 stays as the umbrella). Starts Dec 15 once the split is decided |
| [WH-41](PLAN.md#wh-41) | sdr-mesh.app: design shared-feed logins and Pi nodes | Will's bots | todo | — | 2026-12-14 | Design only first; the auth parts are WH-42 (Lee's lane) |
| [WH-42](PLAN.md#wh-42) | Feed-share logins, single session and 2FA in gs_auth | Lee | blocked | — | 2026-12-14 | CMS lane; Will wants paywall, login, 2FA, single session, and unlimited feed-share logins |
| [WH-43](PLAN.md#wh-43) | Mapillary: finish the remaining street-level items | Will's bots | todo | — | 2026-12-14 | Will's task today (Dec 14) |
| [WH-44](PLAN.md#wh-44) | Crime category: about 11 to 12 layers, county-level | Will's bots | todo | — | 2026-12-14 | Will's task today, after Mapillary. Dec 14, 11:43 AM: gang territories approved to build, QuietEarth brand only |
| [WH-45](PLAN.md#wh-45) | Package the Crime layers (edgy ones are QuietEarth only, decided) | Lee | todo | — | 2026-12-14 | Brand decided Dec 14, 11:43 AM CT: gang territories and similarly edgy crime, gang or surveillance tools go to QuietEarth; classroom-safe aggregate crime stats can stay GlobalStatus. Still to do: bundle them into packages. QuietEarth has no domain yet (WH-50) |
| decision #7 | Gang territories layer: build at all? | Lee decides | done | — | 2026-12-14 | **Decided 11:43 AM CT:** yes, on QuietEarth only. Why: QuietEarth carries what AdSense won't touch, keeping the AdSense side clean |
| [WH-46](PLAN.md#wh-46) | Locate the ripped RadioReference data and hand it over | Lee decides | blocked | — | 2026-12-14 | Will's ask: he wants it to build frequency by IP or zip as a state/county layer |
| [WH-47](PLAN.md#wh-47) | DECIDE: category-to-domain split (Will wants it by Dec 15) | Lee decides | blocked | — | 2026-12-14 | Will wants to start globalsims.app on Dec 15. Proposal is in DOMAINS.md |
| [WH-48](PLAN.md#wh-48) | DECIDE: is noglobe the top priority? | Lee decides | blocked | — | 2026-12-14 | Will asked whether anything is more important. His queue today: Mapillary, Crime, then flat earth |
| [WH-49](PLAN.md#wh-49) | DECIDE: ad brand and network per new domain | Lee decides | blocked | — | 2026-12-14 | Includes noglobe's ad brand and whether globalsims.app shows the nuke sims |
| [WH-50](PLAN.md#wh-50) | DECIDE: QuietEarth domain (none yet) | Lee decides | blocked | — | 2026-12-14 | quietearth.us died in 2025 and is not held by Lee; Lee wants its 'end of the world' search terms |
| [WH-51](PLAN.md#wh-51) | BACKLOG: GPS-driven nearby news, wrecks and history feed with CarPlay push | Lee decides | blocked | — | 2026-12-14 | Lee's idea from the Signal chat; not scheduled |
| [WH-52](PLAN.md#wh-52) | Will: set nameservers and registrar access for the three new domains as Lee directs | Will | todo | — | 2026-12-14 | Will registered globalsims.app, sdr-mesh.app, noglobe.app on Dec 14 |

## How bots update it

1. In the PR that starts an item, set status `doing` and fill in the branch.
2. In the PR that finishes it, set `done`, the PR number, the date and one line on how it was verified (test name, URL checked).
3. If you hit a "Lee decides" question, set `blocked`, write the exact question in Notes, and stop. Will passes it to Lee.
4. Keep notes short and factual. No secrets, no credentials, no personal data.

## GitHub tracking (proposed, nothing created)

Until Lee approves (WH-05), this file **is** the tracker. If Lee says yes, the conventions are:

- **Labels:** `will-handoff` on every handoff issue and PR; `lane:will` (Will's bots build it), `lane:lee-cms` (CMS, Lee reviews), `lee-decides` (waiting on Lee), `blocked`, and a phase label `phase:0` to `phase:8`.
- **Titles:** `WH-NN: <title>`, matching PLAN.md.
- **Bodies:** the drafts in [issues/](issues/), posted as written. Each issue links back to its PLAN.md section, and the TRACKER row gets the issue number.
- **PRs:** `WH-NN: <what changed>`, body says `Refs WH-NN` (or the issue number), ends with the RULES.md checklist.
- **Never** create issues, labels, milestones or projects without Lee's approval, and never on the upstream `willlccasey/downtime-checker`.

Draft issues: [WH-01](issues/WH-01.md), [WH-04](issues/WH-04.md), [WH-06](issues/WH-06.md), [WH-07](issues/WH-07.md), [WH-08](issues/WH-08.md), [WH-11](issues/WH-11.md), [WH-13](issues/WH-13.md), [WH-15](issues/WH-15.md), [WH-16](issues/WH-16.md), [WH-17](issues/WH-17.md), [WH-18](issues/WH-18.md), [WH-19](issues/WH-19.md), [WH-21](issues/WH-21.md), [WH-22](issues/WH-22.md), [WH-25](issues/WH-25.md), [WH-26](issues/WH-26.md), [WH-29](issues/WH-29.md), [WH-36](issues/WH-36.md), [WH-37](issues/WH-37.md), [WH-40](issues/WH-40.md), [WH-41](issues/WH-41.md), [WH-43](issues/WH-43.md), [WH-44](issues/WH-44.md).
