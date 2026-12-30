# Engagement playbook: every way to reach users, and the drip and lifecycle system

> **Status: PLAN and PROPOSALS, Dec 14, 2026 (CT).** Pre-launch. No traffic, subscriber or revenue numbers exist, so none appear here. Prices were read from the linked sources on Dec 14, 2026 and can change without notice. Every send, post, signup and registration needs Lee's approval first. Resend stays in dry run (`GS_RESEND_DRY_RUN=1`).
>
> Page version (Engagement engine section): https://cursor.com/canvas/store-39f2793d-56f3-480d-b967-0e5261d16424/6b1524d6-09a3-496e-aa88-07fd0cc33605

**Ownership.** Will Casey owns all layers, add-ons and data. Lee Quessenberry owns marketing and the Drupal CMS. This playbook only decides how we tell people about existing work: it adds no layer and no add-on, and it changes none of Will's packages or landing pages. The only add-ons named here are the ones already in the catalog (the six layer packages and Member in `Packages.php`, and the three subscriber extras in `Addons.php`).

Related: [marketing-plan.md](../cms/docs/marketing-plan.md), [FUNNEL.md](../cms/docs/FUNNEL.md), [MAIL.md](../cms/docs/MAIL.md), [QUIETEARTH.md](../cms/docs/QUIETEARTH.md), [feature-catalog.md](../cms/docs/feature-catalog.md), and the persona table in `/workspace/marketing/gtm-30day/persona-waves.csv`.

## 0. The short version

1. **Own the channels that cost nothing and cannot be taken away first:** in-app toasts, a bell inbox, web push (Chrome, Firefox, Safari), email, RSS and ICS. Add Telegram and Discord (free, and where the radio, mesh, spotter and trucker personas already are).
2. **Treat SMS as an expensive, regulated, life-safety-only channel.** It is the one real paid channel worth starting, and it needs entity registration, so it waits for Lee's yes.
3. **Ask permission late and narrowly.** Chrome now removes notification permission from sites that send a lot and get little interaction, and says under 1% of notifications get any interaction. Volume discipline protects the permission.
4. **Location is coarse and mostly on device.** Precise geolocation is sensitive data in California and several other states. We match on county or a ~5 km cell, store no raw coordinates, and share nothing with ad systems.
5. **No ads and no upsells inside any notification.** Marketing and alerts are separate streams with separate preferences. AdSense never touches QuietEarth.
6. **Private features are revealed after subscribing, never teased before.** Edgy add-ons go to the subscriber email drip or to QuietEarth, on separate lists and sender domains.
7. **Segment by persona and wave,** reuse the 19 personas, and gate Wave 3 on Wave 1 data as WOPR advised.

## 1. Reasoning (why this shape)

- **One source of truth for events, many pipes.** Every alert is an event with a place, a topic and a severity. Channels are just pipes, so adding or dropping one never changes the product. If a platform bans us, RSS and email still work.
- **Subscription = topic × place × channel × severity.** This is what users actually want ("tornado warnings in my county, by push, only severe") and what keeps volume low enough that Chrome and Safari users keep the permission.
- **Cheapest reliable channel first, escalate only on severity.** Push and in-app cost nothing and are fast. SMS costs money and carries legal duty, so it only carries the top tier, and only for people who explicitly chose it.
- **Brand split is a list split, not a feature split.** The split is marketing and advertiser segmentation (Lee, Dec 14). So GlobalStatus and QuietEarth get separate lists, sender domains and opt-ins, while the account, billing and product stay one. A QuietEarth email never goes to someone who only opted into GlobalStatus.
- **Carriers and ad platforms set the edge.** SMS campaigns, WhatsApp and Meta ads reject weapons and similar content, so QuietEarth uses email, Telegram, Discord, RSS and X, which tolerate dark tone. This is a distribution fact, not a product restriction.
- **We are not a warning system.** Official sources are NWS and agencies. Our alerts quote the source, link to it and say so. We never imitate EAS or WEA tones or styling.
- **No invented numbers.** Engagement is rated qualitatively (high, medium, low) from channel behavior, not from Global Status data, because none exists. The launch KPIs in `kpi-targets.csv` stay hypotheses.

## 2. Deliverable 1: the channel catalog

Phase key: **Now** = build or set up in the first two weeks at $0; **Next** = cheap or needs Lee's yes; **Later** = after traffic exists; **Skip** = do not use. "Brand" is GlobalStatus (GS), QuietEarth (QE) or both. Engagement ratings are our judgment, not measured.

### On-site and browser

| Channel | Cost (checked Dec 14, 2026) | Consent and legal rules | Setup effort | Expected engagement | Brand | Free or FOSS options | Phase |
|---|---|---|---|---|---|---|---|
| **In-app toast and bell inbox (location-aware)** | $0 (our code) | Browser Geolocation prompt on a user tap. Precise location is sensitive personal data under CPRA and several state laws, so match on coarse place (county FIPS or a ~5 km cell), on device where possible, and store no raw lat/lon. A toast of data already on screen needs no extra consent. | Low. Being built on staging by the GPS-toast track. | High while the visitor is on the site; reaches nobody who is away. No permission wall. | Both | Native browser APIs, Drupal core | Now |
| **Web push: Chrome, Edge, Brave, Android browsers** | $0 with our own VAPID sender (Chrome's push service is backed by FCM, which Firebase lists as no-cost). Hosted option: OneSignal Free (web push, up to 10,000 subscribers per send) or Growth from $19/mo plus $0.004 per web push subscriber. | The browser permission prompt is the consent, and it must follow a user gesture. Push token plus place is personal data under GDPR/ePrivacy: disclose it in the privacy policy. TCPA does not apply to push. Chrome auto-removes permission from sites with high volume and little interaction, and says under 1% of notifications get any interaction. | Low to medium: service worker, VAPID keys, subscription table, sender job. Being built on staging by the GPS-toast track. | Medium to high for severity-filtered local alerts; collapses fast if over-sent. | Both | Web Push standard (RFC 8030) with VAPID (RFC 8292); PHP web-push library (MIT); Mozilla autopush is open source | Now |
| **Web push: Firefox (desktop and Android)** | $0 (Mozilla's push service, same VAPID sender). | Same as Chrome. Firefox shows a permission prompt only after a user gesture on most builds. | None beyond the Chrome work. | Medium. Smaller audience, but the SDR, mesh and ham personas lean Firefox. | Both | All open source | Now |
| **Web push: Safari (macOS, iOS, iPadOS)** | $0. No Apple developer account is needed for web push. Hosted options bill as above. | Same consent rules. On iPhone and iPad (16.4 and later) push works only for a site the user added to the Home Screen, and permission can only be requested from a tap. Safari 18.4 adds Declarative Web Push. Notifications respect Focus modes. | Medium: the PWA manifest and an install nudge; test on real devices. | Medium on Mac, low to medium on iPhone because of the install step, but installed users are the most engaged. | Both | Same open standards (WebKit blog) | Now |
| **OS desktop notifications (Notifications API with a tab open)** | $0 | Same permission as push. Shows a native OS toast while a tab or the service worker is alive. | Low | Medium for people who keep the globe on a second monitor (spotters, station TVs, NOC walls). | Both | Browser Notifications API | Now |
| **PWA badge (Badging API)** | $0 | Silent, so no extra consent beyond the install. Never use the badge for promotions. | Low once the PWA is installable. | Low to medium: a quiet nudge for unread alerts in the bell inbox. | Both | Badging API (Chromium, and Safari on iOS 16.4+ Home Screen web apps) | Next |
| **Browser extension badge and alerts (Chrome, Edge, Firefox)** | Chrome Web Store charges a one-time developer registration fee (historically $5; confirm in the dashboard). Firefox add-ons are free. | Store policies require a clear privacy policy and limited use of data. Keep location on device. | Medium: a small separate codebase and store review. | Medium for the few who install; a persistent toolbar badge is visible all day. | GlobalStatus | WebExtensions API | Later |
| **Mesh messaging: on-site, user-to-user (coming soon; Will's feature; Meshtastic and MeshCore linked through MQTT bridges via the site)** | Not set. Whether it is free or part of a bundle is a proposal for Will and Lee. | Opt-in and off by default; the user turns it on. Location stays blurred and nothing is shared unless the user chooses to. Messages between users need moderation (report, block, rate limits) and no ads. Follow any legal duty that applies to hosting user content; keep no precise location. | Will builds the basic version first. Marketing adds nothing to the code. | Unknown until real use. It gives mesh and SDR users a reason to return while others are online. | GlobalStatus (sdr-mesh.app); QuietEarth a proposal for Lee and Will | Meshtastic and MeshCore are open source | Coming soon |

### Email

| Channel | Cost (checked Dec 14, 2026) | Consent and legal rules | Setup effort | Expected engagement | Brand | Free or FOSS options | Phase |
|---|---|---|---|---|---|---|---|
| **Email lifecycle drip and alerts (Resend, currently dry run)** | Resend Free $0 (3,000/month, 100/day limit), Pro $20/mo, Scale $90/mo; marketing broadcasts are priced by contact count (resend.com/pricing, Dec 14, 2026; plan allowances from third-party summaries). | CAN-SPAM: accurate headers, physical postal address, working unsubscribe honored within 10 business days, no purchased lists. Gmail and Yahoo bulk-sender rules (since Feb 1, 2024): SPF and DKIM, DMARC above 5,000 a day, spam rate under 0.3%, one-click unsubscribe for marketing. GDPR/ePrivacy and UK PECR: opt-in consent for marketing. CASL: express consent. | Low: gs_funnel (welcome) and AddonDrip (subscriber add-ons) are built. Blocked on DNS verification, the postal address and Lee's go (GS_RESEND_DRY_RUN stays 1). | High for value mail (digests, alerts) and the only channel we fully own and can run the same way for both brands. | Both (separate From domain and list for QuietEarth) | Listmonk (AGPL, self-host over any SMTP), Mautic (GPL), Postal | Now (dry run) then Next (go-live) |
| **Local digest email (daily or weekly, near you)** | Same stack as above; counts against the same quota. | Same as email. Digests are marketing mail if they carry any promotion, so keep them promo-free or treat them as marketing. | Medium: needs the place and topic preferences. | High and steady; the safest default for people who decline push. | Both | Listmonk, Drupal cron | Next |

### Text and chat apps

| Channel | Cost (checked Dec 14, 2026) | Consent and legal rules | Setup effort | Expected engagement | Brand | Free or FOSS options | Phase |
|---|---|---|---|---|---|---|---|
| **SMS via 10DLC (local number)** | Twilio: $0.0083 per outbound segment plus carrier fees (AT&T $0.0035 to $0.0045, T-Mobile $0.0045 to $0.0062, Verizon $0.005 per its table). Registration: brand $4.50 (sole proprietor or low volume) or $46 standard with vetting, campaign vetting $15, campaign $1.50 to $10 a month by use case. Number about $1.15 a month. Telnyx: $0.004 per part plus carrier fees at cost. | TCPA: prior express written consent for marketing texts, express consent for alert texts, and keep proof (time, wording, source). Quiet hours 8 a.m. to 9 p.m. recipient local time (47 CFR 64.1200(c)); several states are stricter. Honor STOP and HELP. The FCC's revoke-all rule is waived until Jan 31, 2027. Carriers filter SHAFT-C content (sex, hate, alcohol, firearms, tobacco, cannabis). | Medium to high: legal entity, brand and campaign registration, weeks of approval, opt-in flow with OTP. | Very high open rate but a short fuse; reserve for life-safety and high-severity local alerts only. | GlobalStatus only (QuietEarth content risks campaign rejection) | None legitimately. Use push, email and ntfy as the free analogs. | Next (needs Lee's yes) |
| **SMS via toll-free number** | Twilio toll-free number $2.15 a month; same $0.0083 per segment plus carrier fees. Toll-free verification replaces 10DLC (no fee shown on Twilio's pricing page; confirm). | Same TCPA rules. Toll-free verification asks for the same opt-in proof. | Medium: usually the quickest legal route for small volume. | Same as SMS. | GlobalStatus only | None | Next (needs Lee's yes) |
| **SMS short code** | Twilio: random short code $1,000 per quarter, vanity $1,500 per quarter, plus a one-time setup fee; free-to-end-user messages $0.05 each. | Carrier approval of the program, same TCPA consent. Audits can bring non-compliance fees. | High: weeks of carrier review. | Highest throughput and trust; only worth it at volume. | GlobalStatus only | None | Later |
| **MMS (map snapshot texts)** | $0.022 per outbound MMS on Twilio. | Same as SMS. | Low once SMS exists. | Medium; a small map image is attractive but costs about 2.6 times an SMS segment. | GlobalStatus | None | Later |
| **RCS business messaging** | Twilio lists RCS at $0.0083 per segment in the same table, plus RCS sender onboarding fees. | Branded sender verification, consent as for SMS. iPhone business RCS reach is limited, so verify before planning on it. | High: brand verification per carrier. | Rich cards and verified brand, but reach is uneven. | GlobalStatus | None | Later |
| **WhatsApp Business (templates)** | Per delivered message. A third-party reading of Meta's Oct 2026 rate card: utility $0.0034 in the US, marketing $0.025; 1,000 free service replies per number each month (Meta pricing page). The same source says marketing templates are not currently delivered to US numbers. | Opt-in required by WhatsApp Business policy; templates must be pre-approved; a 24-hour window for free-form replies. Commerce policy bars weapons and similar content. | Medium: Meta business verification and a provider. | Very high outside the US (Latin America, India, Europe); modest in the US. | GlobalStatus | None | Later |
| **Telegram channel and bot** | $0. Bots can broadcast about 30 messages a second free; paid broadcasts cost 0.1 Star per message above that (Telegram bot FAQ). | The user starts the bot or joins the channel, which is the opt-in. Respect /stop. Follow Telegram's terms on spam and illegal content. GDPR applies if we store chat IDs. | Low: BotFather token and a sender job. Needs Lee's yes (account). | Medium to high for the radio, mesh, spotter and trucker personas who already live on it. | Both (separate channels) | Bot API is free; libraries are open source; Matrix is the open-protocol alternative | Now (after Lee's yes) |
| **Signal** | $0, but there is no official bot or business API. | Automated broadcast through unofficial tools such as signal-cli risks account bans and breaks Signal's terms. | Not recommended. | Low reach for us; fine as a manual community presence only. | None | signal-cli (GPL, unofficial) | Skip |
| **Discord server and webhooks** | $0 for webhooks, bots and servers. | Discord's terms and community rules; users join voluntarily. Keep the QuietEarth server separate and age-gated per Discord's rules. | Low: webhook per region or topic channel. Needs Lee's yes (server). | High inside active communities (ADS-B, SDR, Meshtastic, spotters); moderation is a real time cost. | Both (separate servers) | Webhooks free; Matrix or Revolt as open alternatives | Now (after Lee's yes) |
| **Slack, Teams and Google Chat apps or webhooks** | $0 for incoming webhooks on a customer's own workspace. | The customer's workspace admin installs it; no consumer consent issue. Never post individual-level data. | Low to medium. | Medium for newsrooms, NOC and emergency-management staff who live in these tools. | GlobalStatus | Webhook payloads are plain JSON | Next |

### Social and open feeds

| Channel | Cost (checked Dec 14, 2026) | Consent and legal rules | Setup effort | Expected engagement | Brand | Free or FOSS options | Phase |
|---|---|---|---|---|---|---|---|
| **X posts and DMs** | Pay-per-use credits: create a post $0.015, a post with a URL $0.20, a DM $0.015 per request (docs.x.com, via a Dec 2026 third-party mirror; the official page defers to the Developer Console). | X automation rules: no spam, no unsolicited bulk DMs, label bots. Every post needs Lee's approval first (standing rule). | Low. Needs Lee's yes (developer credits on a card). | Medium for public breaking posts; DMs only to users who follow and ask. | Both (separate accounts) | Manual posting from the web app is free | Next |
| **Bluesky and Mastodon bot accounts** | $0 | Instance rules; mark accounts as bots; post public official data only. | Low: per-region or per-topic bot accounts. | Low to medium; the audience is small but overlaps ham, mesh and science users. | Both | Open protocols (AT Protocol, ActivityPub) | Later |
| **Social pages and groups (Facebook Page and groups, Reddit, YouTube Community, TikTok)** | $0 organic. | Each platform's rules; disclose affiliation in communities; no spam; Lee approves every post. Weapons and violent content are restricted on Meta and YouTube, so QuietEarth stays off them. | Manual. | Medium; best for neighborhood groups, drivers and communities. | GlobalStatus | Organic only | Now (per GTM plan) |
| **RSS, Atom and JSON Feed (per county, topic and persona)** | $0 | No consent needed (pull, not push). Public data only; credit sources. | Low: Drupal can generate feeds from the same alert store. | Low reach but loyal; powers newsroom, ham, NOC and automation users and is the fallback if any platform bans us. | Both | Open standards | Now |
| **Calendar (ICS) subscription and alerts** | $0 | None for pull feeds. Calendar apps refresh subscribed feeds on their own schedule (hours), so use ICS for scheduled events, not breaking news. | Low. | Medium for scheduled events (launches, meteor showers, aurora windows, storm season, school dates); alarms are built in. | Both | iCalendar (RFC 5545) | Next |
| **Audio bulletin as a podcast feed** | $0 to publish an RSS audio feed; text-to-speech compute not priced. | Voice-synthesis disclosure; no EAS-style attention tones ever. | Medium. A new delivery format for existing content, so it needs Lee's call. It is also how a driver could listen without any CarPlay entitlement. | Unknown; plausible for truckers and fleet drivers if it stays short. | GlobalStatus | Open TTS engines, RSS | Later (Lee to decide) |
| **Open notifier hub: ntfy, Gotify, Apprise, webhooks, Home Assistant** | $0 self-hosted. ntfy.sh hosted: free tier 2,500 daily messages and paid plans above. Pushover: $4.99 one-time per platform for the receiver, sender can use 10,000 messages a month free. | User-owned endpoint: the user supplies the URL or topic, which is the consent. Do not put personal data in topics. | Low: one signed webhook per user plus ntfy topics. | Low reach, very high loyalty: power users, NOC and mesh builders pipe alerts into their own tools. | Both | ntfy (Apache-2.0 and GPL), Gotify (MIT), Apprise (BSD) fan out to many services | Next |
| **Growl-style desktop notifiers (Growl GNTP, macOS and Windows toasts, libnotify)** | $0 | User-installed receiver; consent is the install. | Low if routed through Apprise or ntfy. Growl itself is a legacy tool; modern desktops have native notification centers. | Low, but a good fit for ham, SDR and NOC desks. | Both | Apprise (includes a Growl target; confirm in the version we pin), ntfy desktop clients | Later |

### Native apps, car, watch and voice

| Channel | Cost (checked Dec 14, 2026) | Consent and legal rules | Setup effort | Expected engagement | Brand | Free or FOSS options | Phase |
|---|---|---|---|---|---|---|---|
| **iOS native push (APNs, Live Activities, Time Sensitive)** | Apple Developer Program $99 a year. | App Store review; Critical Alerts need a special Apple entitlement; same GDPR rules for tokens. | High: there is no native app today, only the PWA. | High for installed users; the best lock-screen presence on iPhone. | GlobalStatus | None on Apple's side | Later |
| **Android native push (FCM)** | Google Play $25 one-time; FCM is no-cost. | Play policy and the Data Safety form; notification runtime permission on Android 13 and later. | High: no native app today. | High for installed users. | GlobalStatus | FCM free; UnifiedPush and ntfy for F-Droid builds | Later |
| **Smartwatch (Apple Watch, Wear OS)** | $0. Watches mirror phone notifications, including web push on Android. | Same as push. | None for mirroring; no watch app needed. | Free reach for the alerts that matter: short title and body that read well on a wrist. | Both | Built into the OSes | Now |
| **CarPlay and Android Auto** | Apple requires a CarPlay entitlement for approved app categories (audio, navigation, EV charging and others); Android Auto limits car notification categories to a small set (emergency, warning, information, call, message, navigation). | Driver-distraction rules. WH-51 (GPS nearby feed with CarPlay) is already marked as needing design and privacy review; never encourage use while driving. | High, and gated by platform approval. | Unknown; high safety risk. | None for now | None | Skip (WH-51) |
| **Voice assistants (Alexa, Google Assistant, Siri)** | Alexa Proactive Events API: no per-message fee found; the skill must be published and certified. Google retired Conversational Actions in 2023 (verify). Siri needs a native app. | Alexa delivers only to customers who opted in to the skill's notifications, and only factual event schemas. | Medium for Alexa, none practical elsewhere. | Low to unknown. | GlobalStatus | None | Later |

### Voice, radio and mesh

| Channel | Cost (checked Dec 14, 2026) | Consent and legal rules | Setup effort | Expected engagement | Brand | Free or FOSS options | Phase |
|---|---|---|---|---|---|---|---|
| **IVR: inbound alert hotline (and outbound voice later)** | Twilio US voice: $0.0140 a minute outbound, $0.0085 a minute inbound on a local number, number about $1.15 a month; toll-free inbound $0.0220 a minute. | Inbound calls are user-initiated, so legal risk is low. Outbound prerecorded or AI-voice calls fall under TCPA and need prior express written consent. Honor do-not-call lists; never use EAS-style tones. | Medium: Twilio Studio or a small voice app reading the latest county alert. | Medium for rural, older and driver audiences who prefer a phone call; a CB-flavored greeting suits the trucker persona. | GlobalStatus | Asterisk or FreeSWITCH self-hosted behind a SIP trunk (the trunk is not free) | Later (needs Lee's yes) |
| **Mesh channel bridges (Meshtastic, MeshCore)** | $0 for software; node hardware cost not researched. | US LoRa runs in the unlicensed 915 MHz band if the region is set correctly (Meshtastic docs). Community-run bridges only. Public node data only, with a removal path. | Medium: an MQTT or webhook bridge that a community node operator runs. | Niche but passionate, and ties directly to the mesh persona and the SDR angle. | GlobalStatus (sdr-mesh.app) | Meshtastic and MeshCore are open source | Later |
| **Ham net and APRS bulletins by licensed volunteers** | $0 | Transmitting on amateur bands needs a license. Lee holds none and does not want one, so we never transmit. We publish copy-ready bulletin text (and the PyrateRadio guides stay linked) for licensed members to read on their nets. | Low: a bulletin page and feed. | Niche, trusted, reputation-driven. | GlobalStatus | Plain text and RSS | Later |

### Paid retargeting

| Channel | Cost (checked Dec 14, 2026) | Consent and legal rules | Setup effort | Expected engagement | Brand | Free or FOSS options | Phase |
|---|---|---|---|---|---|---|---|
| **Retargeting pixels and custom audiences (Meta, Google)** | Pixels are free; the cost is ad spend (not priced here). | Cookie consent under ePrivacy and GDPR; CPRA sharing opt-out and Global Privacy Control; no pixels on memorial or nuclear pages, account, billing or any page that reveals a precise location; platform policies restrict weapons and violent content. | Medium: a consent banner comes first. | Medium at a real cost; weak fit for a pre-launch site with no traffic baseline. | GlobalStatus only | First-party email lists are the free substitute | Later |

### Other ideas considered

- **Apple Wallet and Google Wallet passes** can show a lock-screen update tied to a place. They need a developer pass certificate (Apple's $99 program), so they ride with the iOS decision. Later.
- **Station-TV or kiosk view** (fire, EMS, NOC): not a notification, just the live globe at a saved place on a wall display. Already possible with a URL.
- **Email-to-text carrier gateways** (for example txt.att.net): AT&T shut its gateway on June 17, 2025 and others are retiring theirs. Do not build on them.
- **Wireless Emergency Alerts, IPAWS and EAS:** only authorized agencies originate these. We never send in that style, never play attention tones, and never suggest we replace them.
- **Purchased or scraped lists, auto-play sound, and pop-unders for our own push prompts:** never.

### Anti-patterns (hard rules)

- No ads or sponsor lines in any notification, email alert or digest. Ad-free means ad-free everywhere for paying members, and AdSense is never on QuietEarth.
- No pre-prompt that overlays an ad slot. AdSense forbids pop-ups near ad code (our reading), so the soft-ask is an inline banner on /tools, /demo and /wiki and never a modal.
- No notification content that identifies an individual or address. Crime, surveillance and ALPR content is county level only, never targeted by race, registry data as density only.
- No push, email or SMS tied to Hiroshima and Nagasaki anniversaries or used as a hook. Memorial tone only, and the default is silence.
- PyrateRadio mentions, wiki pages and sitemap entries stay in every email and page that already has them.
- Simulator inspiration is credited as inspiration only, never in titles, SEO or any notification or email copy. Will's calculators and formulas are never published, and rings stay schematic.

## 3. Recommended channel stack (cheapest high-impact first)

| Order | Channel | Why | Cost | Needs Lee's yes? |
|---|---|---|---|---|
| 1 | In-app toast and bell inbox | Highest reach among current visitors, zero consent friction | $0 | No (being built) |
| 2 | Web push: Chrome and Firefox, then Safari installed web app | Free, fast, works on Android, desktop and iPhone PWA | $0 | No for staging; production copy and prompt placement yes |
| 3 | Email (Resend): welcome, local digest, lifecycle | Owned, works for both brands, already built | Free tier, then $20/mo | Yes: DNS, postal address, go-live |
| 4 | RSS and Atom per county and persona, plus ICS for scheduled events | Free, no consent, serves newsroom, ham, NOC | $0 | No |
| 5 | Telegram channel and bot, Discord server | Free, and where radio, mesh, spotter and trucker personas already gather | $0 | Yes: accounts |
| 6 | Ntfy, webhooks and Slack or Teams apps | Cheap, loyal power users and staff audiences | $0 | No for webhooks; yes for Slack app listing |
| 7 | X (approved posts only) | Public breaking posts; link posts cost $0.20 each | pay-per-use | Yes: credits and every post |
| 8 | SMS via toll-free or low-volume 10DLC, top severity only | Highest urgency; real cost and legal duty | about $0.012 to $0.015 per text all-in, $4.50 to $46 registration, $15 vetting, small monthly fees | Yes: entity, registration, card |
| 9 | Inbound alert hotline (IVR) | User-initiated, low legal risk, good for drivers and rural users | about $0.0085 per minute plus number | Yes |
| 10 | Native apps (APNs, FCM), WhatsApp outside the US, RCS, retargeting | Only after traffic and a consent system exist | $99/yr, $25 once, usage | Yes |

Skip for now: Signal broadcasting, CarPlay and Android Auto (WH-51), voice assistants, and email-to-text gateways.

## 4. Deliverable 2: the drip and lifecycle system

### 4.1 The inbound funnel

```mermaid
flowchart LR
  v[Visitor<br/>globe, tools, demo, wiki, landings] -->|saves a place| p[Place chosen<br/>coarse, on device]
  p -->|soft ask, inline| o[Opt-in<br/>push, email, or both]
  o -->|welcome drip| a[Free account]
  a -->|value moments, packages| s[Subscriber<br/>live paid plan]
  s -->|reveal after paying| b[Add-on buyer<br/>packages, Member, private extras]
  o --> ev[Event alerts<br/>by place, topic, severity]
  a --> ev
  s --> ev
  b --> ev
  o -.->|quiet 30 days| w[Win-back or sunset]
  w -.-> a
```

| Stage | Entry event | What we may send | Goal and measure (hypotheses) |
|---|---|---|---|
| Visitor | Lands on globe, tool page, demo, wiki or a persona landing (/l/for-*) | Nothing. In-page toasts about data already on screen | Place saved. Measure: place-saved rate per tool page |
| Opt-in | Ticks consent and enters an email (gs_funnel), or accepts the browser push prompt after the soft ask, or verifies a phone by one-time code | Confirmation, then welcome sequence and alerts they chose | Email opt-in 1 to 3% (existing KPI target); push accept rate after soft ask |
| Account | Creates a free CMS account | Welcome, preference-center nudge, topic education | Preferences saved; second-week return |
| Subscriber | A live subscription on a paid plan (Supporter, Pro or Organization; test mode) | Receipt (transactional), the add-on reveal drip, "your account is ready" in-app | Pricing click rate among subscribers (3 to 8% target) |
| Add-on buyer | Buys a layer package or Member | Package-specific onboarding, feature tips, renewal notices | Activation of the bought layers within 7 days |

**Permission ladder.** Level 0 anonymous. Level 1 a place, kept in the browser only. Level 2 push or email. Level 3 SMS, double opt-in with a one-time code. We never ask for a higher level on the same visit as a lower one, and a refused prompt is not repeated for 30 days (90 after a second refusal).

**Soft ask first.** The page shows its own inline banner ("Alert me about severe weather near Pulaski County?"). Only a tap on Yes triggers the browser prompt. On iPhone the banner first explains Add to Home Screen, because push only works for installed web apps.

### 4.2 Event routing: what goes where

An event is scored by severity × distance × the user's topics. It is delivered once, on the best channel the user chose.

| Tier | Examples (existing data only) | Delivery | Quiet hours |
|---|---|---|---|
| S1 life-safety | Official warnings for the user's county (tornado, flash flood, evacuation) | Push and toast; SMS or IVR only if the user chose it | Skipped only if the user ticked "wake me for official warnings in my county" |
| S2 significant | Watches, a strong earthquake near the place, a large outage, a nearby wildfire | Push and toast | Held until morning |
| S3 notable | Advisories, aurora storms, launches, aircraft incidents in their topics | Toast, bell inbox, digest | Not sent as push |
| S4 background | Everything else | Digest email, RSS | n/a |

Rules: the alert quotes the source and time, links to the official page, and carries the line "Not an official warning service." It has no promotion, no upsell and no ad. Duplicate events collapse into one with updates. After an S1 event in a user's county, **all promotional sends pause for 72 hours.**

Sources first: official public feeds. Third-party news headlines only where their terms allow (headline and link), never full text.

### 4.3 Sequences

| # | Sequence | Trigger | Steps | Exit |
|---|---|---|---|---|
| 1 | **Welcome** (built, dry run) | Lead form with consent | Email 1 right away (quick-start links for the persona); email 2 on day 2 (simulators, tools); email 3 on day 5 (Member benefits, wiki, PyrateRadio wiki). At least 24 h between emails | Unsubscribe, account created, or done |
| 2 | **Place and alerts activation** | Place saved, no push yet | Day 0 inline soft ask. Day 2 in-app toast with a "send me a test alert" button. Day 7 email: "pick your topics and quiet hours" linking the preference center | Push or email accepted, or 2 refusals |
| 3 | **Local breaking news** | Event match | One alert; one "update" at most; next-morning all-clear or recap in the digest | Event closed |
| 4 | **Seasonal and weather subscriptions** | Season start (storm season, hurricane season June 1 to Nov 30, wildfire, winter storm, aurora, meteor showers, launches) | One calm preparedness email per season to opted-in places, plus an ICS feed of scheduled events. Education, not fear | Season ends |
| 5 | **Persona nurture** (waves) | Persona tag from the landing page | One value email a week for four weeks, linked to that persona's lead assets, then a monthly digest | Account, or inactivity rule |
| 6 | **Re-engagement and win-back** | No open or click in 14 days | Day 14 "tune your alerts" (fewer, not more). Day 30 "still want these?" with one click to stay. Day 45 drop to a monthly digest. Day 90 stop all marketing and keep transactional only. Push: after three ignored pushes in a row, move that topic to the bell inbox. Lapsed subscribers: cancellation survey at the time, a "what changed" update at day 30, any offer only if Lee approves | Reply or click resets the clock |
| 7 | **Add-on upsell** (non-subscribers) | Behavior: opened a locked package layer 3 times, or reached a persona's lead asset | In-app toast once, then one email after 3 days. Maximum one upsell a week. Package named from the catalog (for example Radio, Mesh & SDR). Never inside alerts, never within 72 h of an S1 event | Bought, or 2 ignored upsells (then 60-day pause) |
| 8 | **Private-feature reveal** (subscribers only) | Subscription becomes live | See `4.4 | Day 30 |
| 9 | **Edgy add-ons** | Subscribed and opted into the QuietEarth list, or arrived on a QuietEarth domain and opted in there | See `4.5 | Unsubscribe |
| 10 | **Partner and press** (Wave 3) | A reply or a download | Human-written messages from Lee, five touches at most, no automation blast. State that we are not an accredited warning or dispatch system | Reply or silence |

**Reconcile before launch.** FUNNEL.md and the code send the free welcome on day 0, 2 and 5. The marketing plan and the customer-journey diagram say "day 0, 3, 7", which is actually the subscriber add-on drip (`AddonDrip.php`). Both stay as built; the docs should say which is which.

### 4.4 The private-feature reveal

Members learn about private features only after subscribing. Non-subscribers see the generic public benefits (ad-free, all packages) and nothing that names the private extras.

| Day after subscribing | Channel | Content |
|---|---|---|
| 0 | Email (built) and an in-app note on the account page | "Your subscriber add-ons are ready": QuietEarth briefings, Night frame, Dossiers |
| 3 | Email (built) | The first QuietEarth briefing is up |
| 7 | Email (built) | Dossiers |
| 14 | In-app toast | A pointer to whichever add-on the member has not opened |
| 30 | Email | "What you used, what you haven't": usage recap, one reminder only |

Rules: the reveal starts only after payment is live (the existing `isSubscriber` check); the add-ons list is absent from the public session for everyone else; the QuietEarth briefings opt-in is a separate, unticked checkbox at subscribe time with its own unsubscribe; no push for add-ons unless the member opts into a "member news" topic.

### 4.5 The edgy add-ons: subscriber drip or QuietEarth

These are marketed to a market whose advertisers accept them (Lee, Dec 14). The routes:

1. **Subscriber email drip** (existing AddonDrip day 0, 3, 7, extended with day 14 and 30 above). The member sees the edgy items only after subscribing, and only if they opted into the QuietEarth list.
2. **QuietEarth domain visitors** opt in on QuietEarth itself, with a separate sender domain (a fresh domain is the WOPR recommendation), separate list, separate privacy line.
3. **Channels:** email, Telegram, Discord, RSS and X. Not SMS, WhatsApp, Meta or retargeting, because carriers and platforms reject the content.
4. **Content rules:** gang territories and similar tools are county level only, never identify individuals or addresses, never target by race; registry data is density only; no AdSense on those pages; Adsterra banner and native only; Hiroshima and Nagasaki memorial only, never a hook or a joke, in any voice.
5. **No cross-promotion without consent:** GlobalStatus lists do not receive QuietEarth mail, and the other way round, unless the person ticks the other brand's box.

### 4.6 Caps, quiet hours and the preference center

| Control | Default (proposal) | Why |
|---|---|---|
| Push, S1 | No cap; one message per event per place; updates collapse | Life safety, but deduped |
| Push, S2 | At most 2 a day and 6 a week | Keeps permission alive (Chrome revocation) |
| Push, S3 and S4 | None; in-app and digest only | |
| Promotional push | None in v1 | No ads and no upsells in notifications |
| Email, lifecycle and drip | At most 2 a week and 1 a day; at least 24 h between emails (as built) | Gmail and Yahoo spam-rate limits (under 0.3%) |
| Email, digest | Daily or weekly, the user's choice | |
| SMS | S1 and S2 only; about 4 a month on average; never promotional | TCPA and carrier filtering |
| Across channels | One message per event; at most 5 non-S1 notifications a day in total | |
| Quiet hours | 9 p.m. to 8 a.m. at the user's place, from the browser time zone or the county | Matches the 8 a.m. to 9 p.m. TCPA window |
| Inactivity | 3 ignored pushes: topic to inbox. 30 days idle: digest only. 90 days: stop marketing | Protect deliverability and permission |
| Promo blackout | 72 h after an S1 event in the user's county | Ethics, not only law |

**Preference center** (account page and a tokenized link in every email; no login needed to unsubscribe):

- Per channel: push, email, SMS, Telegram, Discord, webhook; each on or off.
- Per brand: GlobalStatus and QuietEarth are separate switches.
- Places: a small number of saved places (home, work, a stop), each county or coarse cell.
- Topics: from existing layers only (weather and alerts, earthquakes, outages, fires and smoke, space and aurora, aviation, and so on).
- Severity threshold, quiet hours, digest cadence, pause for 7 or 30 days.
- One-click unsubscribe header (RFC 8058) plus a visible link; honor immediately, never later than 10 business days.
- Download and delete my data; show what we store (county, topics, tokens, consent log).

**Data to keep** (proposal): consent log (timestamp, wording version, source path, channel), subscription rows, suppression list shared across channels, event delivery log. No IP address, no raw coordinates.

### 4.7 Segmentation by persona and wave

The 19 personas are hypotheses (all "hypothesis" status). Their waves and windows come from the 30-day plan: Wave 1 Day 1 to 14, Wave 2 Day 8 to 21, Wave 3 Day 15 to 30, gated on the Day 14 checkpoint and Day 21 go or no-go.

| Persona | Name | Wave | Channel mix, in order | Opt-in moment | Package it leads to (as built) |
|---|---|---|---|---|---|
| prepared-household | Dana Reyes | 1 | Push for official warnings and big local events; weekly near-home email digest; toll-free SMS for life-safety only, after opt-in | After she saves a home place | Home & Neighborhood Preparedness |
| storm-spotter | Kelsey Ward | 1 | Push with a lower severity threshold; Discord and Telegram channels; webhooks; X (approved posts) | After a first radar or alerts session | Home & Neighborhood Preparedness, then Member |
| aviation-space-watcher | Avery Lin | 1 | RSS and ICS (launches, aurora windows); push for aurora; Discord; weekly digest | After a Skies or aircraft view | Sky, Space & Newsroom |
| otr-trucker | Dale Hutchins | 1 | Push (read at stops, never required while driving); opt-in SMS; email lane-style digest by saved places; hotline later; CB-flavored copy | After he saves a place or a radius | Roads, Fleet & Logistics |
| ham-operator | Walt Brennan | 2 | Email digest; RSS; ICS space-weather windows; Discord or Matrix; PyrateRadio guides linked; we never transmit | After an aurora or Skies visit | Radio, Mesh & SDR |
| radio-mesh-operator | Marcus Hale | 2 | Discord; Telegram; webhooks and ntfy; RSS | After the first SDR or jamming layer view | Radio, Mesh & SDR |
| meshtastic-enthusiast | Priyanka Rao | 2 | Discord; Reddit posts by Lee; webhooks; RSS; outage toasts | After the mesh node layer | Radio, Mesh & SDR |
| meshcore-enthusiast | Jonah Pike | 2 | Same as Meshtastic | After the mesh node layer | Radio, Mesh & SDR |
| neighborhood-watch | Gloria Simmons | 2 | Weekly email digest; push for warnings and outages; Facebook group posts. Weather, outages and public safety stations only; no crime pushes | After she saves a neighborhood place | Home & Neighborhood Preparedness |
| fleet-driver | Andre Bell | 2 | Push; opt-in SMS; short email | After he saves a stop | Roads, Fleet & Logistics |
| first-responder-volunteer | Morgan Ellis | 2 | Push; email; Slack or Teams for an organization; opt-in SMS | After a hazards view | Emergency Response & Public Safety |
| civics-geography-teacher | Sam Ortega | 3 | Email (January classroom pack); ICS of scheduled events; RSS. No push, no student accounts under 13, no marketing to students | After the classroom guide download | Classroom & Earth History (free with sign-in) |
| newsroom-researcher | Jordan Blake | 3 | Slack; RSS and JSON feeds; webhooks; email; X | After a press-kit download | Sky, Space & Newsroom |
| county-emergency-manager | Priya Shah | 3 | Human-written email from Lee; Slack or Teams; RSS. Not an automated blast; state we are not an accredited warning system | After a feedback reply | Emergency Response & Public Safety |
| noc-sre-engineer | Chris Nguyen | 3 | Webhooks; Slack; Discord; RSS; ntfy | After the outages layer | Emergency Response & Public Safety |
| fleet-dispatcher | Elena Vasquez | 3 | Email; Slack or Teams; opt-in SMS; push | After a camera layer | Roads, Fleet & Logistics |
| ems-responder | Tasha Greene | 3 | Email first (slow association channels); push | After a hazards view | Emergency Response & Public Safety |
| fire-responder | Ray Kowalski | 3 | Email; push; the station-TV view is just a URL, not a notification | After a fire or smoke view | Emergency Response & Public Safety |
| police-responder | Dee Carter | 3 | Email; push. Weather, outages and agency locations only; no crime content in this pitch | After a hazards view | Emergency Response & Public Safety |

Wave rollout of channels (aligned to the plan): **Wave 1** starts with toast, push, email and RSS only. **Wave 2** adds Telegram, Discord, webhooks and ICS (radio and mesh communities live there). **Wave 3** adds Slack or Teams and human-led email, and SMS opt-in if Lee has approved it. A channel opens only after the one before it shows healthy opt-out and complaint rates.

## 5. Consent and legal rules by region

| Area | Rule | What we do |
|---|---|---|
| US, SMS and calls (TCPA) | Prior express written consent for marketing texts; express consent for informational texts; quiet hours 8 a.m. to 9 p.m. recipient local time; some states stricter; revocation by any reasonable method. The FCC waived its "revoke all" rule until Jan 31, 2027 (DA 26-12, Jan 6, 2026) | Double opt-in with a one-time code, stored proof, STOP and HELP, no marketing by SMS, the stricter local window, review again before Jan 31, 2027 |
| US, SMS carriers (10DLC) | Every business text from a local number must be registered under a brand and campaign | Register only after Lee's yes; use toll-free verification if faster |
| US, email (CAN-SPAM) | Truthful headers, postal address, opt-out honored within 10 business days, no list purchase | Postal footer token required by the form already; one-click unsubscribe |
| Gmail and Yahoo | SPF and DKIM, DMARC for large senders, spam rate under 0.3%, one-click unsubscribe | Verified sending domain, separate streams, monitor Postmaster Tools |
| EU and UK (GDPR, ePrivacy, PECR) | Consent for push and marketing email; lawful basis and notice for location and tokens | Opt-in only, no pre-ticked boxes, privacy-policy update, deletion on request |
| Canada (CASL) | Express consent for commercial messages, with identification and unsubscribe | Same opt-in flow, honor within 10 business days |
| US states (CPRA and others) | Precise geolocation is sensitive personal information; opt-out of sale or sharing; Global Privacy Control | Coarse place only, no raw coordinates, nothing sent to ad pixels, honor GPC |
| Children (COPPA) | No data from children under 13 | No student accounts under 13; teacher persona only; no marketing to students |
| Push | The browser or OS prompt is the consent | Soft ask first; never ask on page load |
| WhatsApp | Opt-in and approved templates | Skip US until it is worthwhile |

This is a working summary, not legal advice. Have counsel review the consent copy, the privacy policy and the SMS program before any live send.

## 6. Build map (what exists, what is missing)

| Piece | State |
|---|---|
| Lead capture, three welcome emails, dry run | Built (`gs_funnel`) |
| Subscriber add-on drip day 0, 3, 7, dry run | Built (`gs_auth\AddonDrip`) |
| CRM contacts, touchpoints, UTM, unsubscribe token | Built (`gs_crm`) |
| Resend sender and dry-run gate | Built; sending off |
| GPS toasts and Chrome push on staging | In progress on another track; this playbook sets its rules (coarse place, severity tiers, caps) |
| Preference center, event store, delivery log, suppression list | Not built; proposed above |
| Telegram, Discord, RSS, ICS, ntfy and webhook senders | Not built |
| SMS, IVR, native apps | Not started; need Lee's yes |

## 7. Measurement and tests

All targets are hypotheses until data exists. Track per channel: opt-in rate by prompt type, push permission grant and revoke, delivery and click rates, unsubscribe and complaint rates, quiet-hour violations (must be zero), and alerts per user per week. Guardrails: spam complaints well under the Gmail 0.3% limit, no promotional send inside a promo blackout, no ad, upsell or individual-level data in any notification. First experiments: toast timing (first view vs after a second action), banner wording, digest cadence, and which severity threshold keeps push revocations low.

## 8. Decisions and signups that need Lee's yes

| # | Decision or signup | Why | Cost seen |
|---|---|---|---|
| 1 | Resend go-live: verify the sending domain in DNS, supply the postal address, then turn off dry run | Email is the core channel | Free tier, then $20/mo |
| 2 | A separate sending domain for QuietEarth mail | Keeps QuietEarth reputation away from GlobalStatus | Domain registration (not priced here) |
| 3 | Twilio or Telnyx account, plus 10DLC brand and campaign (or toll-free verification), and which legal entity registers | Needed for any SMS | Brand $4.50 to $46, vetting $15, $1.50 to $10 a month, number $1.15 to $2.15 a month, $0.0083 per text plus carrier fees |
| 4 | Telegram bot via BotFather, a Discord server, Bluesky or Mastodon bots | Free community channels | $0 |
| 5 | X developer credits on a card, and approval of each post | Public breaking posts | $0.015 per post, $0.20 with a link |
| 6 | Consent and privacy copy, cookie banner and Global Privacy Control, counsel review | Needed before push in production, SMS and any pixel | Counsel time |
| 7 | Web push: self-hosted VAPID or OneSignal | Self-hosting keeps place data in our system | $0, or $19/mo plus $0.004 per subscriber |
| 8 | Native apps (Apple $99 a year, Google Play $25) | Only after traffic | $99 a year and $25 once |
| 9 | Alert hotline and audio bulletin | Optional, new formats | about $0.0085 a minute |
| 10 | WH-51 CarPlay and Android Auto | Stays parked | n/a |
| 11 | Retargeting pixels | Wait for consent tooling and a traffic baseline | Ad spend |

## 9. Sources (read Dec 14, 2026 unless noted)

- Twilio SMS pricing: https://www.twilio.com/en-us/sms/pricing/us ; Twilio 10DLC fees: https://help.twilio.com/articles/1260803965530 ; Twilio voice pricing: https://www.twilio.com/en-us/voice/pricing/us
- Telnyx messaging pricing: https://telnyx.com/pricing/messaging?currency=USD
- Resend pricing: https://resend.com/pricing (plan allowances from third-party summaries)
- OneSignal pricing: https://onesignal.com/pricing ; Pushover pricing: https://pushover.net/pricing ; ntfy: https://ntfy.sh/ ; Apprise: https://github.com/caronc/apprise
- Meta WhatsApp pricing: https://developers.facebook.com/docs/whatsapp/pricing (US per-message figures from a third-party reading of the Oct 2026 rate card: https://dialraven.com/blog/whatsapp-business-api-pricing)
- X API pricing: https://docs.x.com/x-api/getting-started/pricing (per-endpoint figures via https://opentweet.io/x-api-pricing; the official page was not fetchable)
- Telegram bot FAQ: https://core.telegram.org/bots/faq
- Apple developer fee: https://developer.apple.com/programs/ ; Google Play fee: https://support.google.com/googleplay/android-developer/answer/6112435 ; Chrome Web Store registration: https://developer.chrome.com/docs/webstore/register
- Firebase pricing: https://firebase.google.com/pricing
- WebKit: https://webkit.org/blog/13878/ (web push and Badging on iOS 16.4) and https://webkit.org/blog/16535/webkit-features-in-safari-18-4/ (Declarative Web Push)
- Chrome notification auto-revocation: https://blog.google/chromium/automatic-notification-permission/
- FCC TCPA revocation waiver: https://docs.fcc.gov/public/attachments/DA-26-12A1.txt ; quiet hours: https://www.ecfr.gov/current/title-47/chapter-I/subchapter-B/part-64/subpart-L/section-64.1200
- Gmail sender rules: https://support.google.com/a/answer/81126
- Android Auto notifications: https://developers.google.com/cars/design/automotive-os/product-experience/system-ui/notifications/how-car-notifications-work
- Meshtastic region settings: https://meshtastic.org/docs/configuration/radio/lora/
- Alexa Proactive Events: https://developer.amazon.com/en-US/docs/alexa/smapi/proactive-events-api.html
- AT&T email-to-text shutdown: https://www.smscomparison.com/gateway/email-to-sms/att/
- The FTC CAN-SPAM guide could not be fetched this run, so those terms are from the statute as we understand it; confirm before launch.

## 10. Mesh messaging (coming soon, Will's feature)

Source: Lee's description of Will's new feature, Dec 14, 2026, and his 1:34 PM CT clarification: it is Meshtastic and MeshCore, and MQTT and related technology will be used to build resilience within the userbase network. This is a marketing and engagement plan only. We do not touch feature code, and nothing here changes what Will builds. Will is building the basic version first.

**What it is.** Today a user can plug in a mesh radio, or use an SDR, and see nearby mesh nodes on the map. Soon, users who turn the feature on will also be able to send and receive messages with other people who have it turned on and are connected to the site at the same time. It is completely optional. Location stays blurred, and nothing is shared unless the user chooses to. It lets people with mesh devices talk to each other through the website even when their radios are not close enough to reach each other directly.

**The stack.** Meshtastic and MeshCore radios, linked through MQTT bridges via the site, so meshes that are far apart become one resilient user network. Messaging angle: "your mesh, linked to every other Global Status mesh".

**It is an internet relay.** Messages travel through the website over MQTT, not only over the radio. Copy must never say or imply "off-grid", "no internet needed" or "RF-only", and must not claim encryption, privacy or range beyond "opt-in" and "location blurred".

### Where it sits

- **Business map:** next to the existing mesh node layers and the Radio, Mesh & SDR package (sdr-mesh.app is the proposed lead domain for radio and mesh). The catalog marks the local and community mesh node layers and the SDR Workbench Mesh Radio tool as GlobalStatus.
- **Customer journey:** radio and mesh communities to the sdr-mesh.app landing to the free globe with mesh nodes, then the user chooses to turn on messaging and chats with connected users who also turned it on. Whether an account is needed is Will's design choice. It is not part of the subscriber private-feature reveal unless Will and Lee decide that.
- **Brand:** GlobalStatus is the natural home. A QuietEarth home is possible, because the brand split is marketing and advertiser segmentation only, but that is Lee's and Will's call.
- **Free or bundle:** not decided. Proposal for Will and Lee: the basic version is free and opt-in, so it draws mesh owners in. Later it could be named in the Radio, Mesh & SDR package, only if both agree. No price is proposed, and package gating and Will's landing pages stay as built.

### Personas it fits

| Persona | Wave | Why it fits |
|---|---|---|
| Marcus Hale, radio and mesh operator | 2 | Already uses SDR and mesh feeds; a natural first audience |
| Priyanka Rao, Meshtastic enthusiast | 2 | Meshtastic users whose radios are not close enough to reach each other directly |
| Jonah Pike, MeshCore enthusiast | 2 | Same communities as Meshtastic |
| Walt Brennan, licensed ham operator | 2 | Club and net overlap; we never transmit on amateur bands |
| Dana Reyes, prepared household | 1 | Preparedness interest; frame as a normal internet feature, never as emergency or off-grid communications |
| Dale Hutchins, OTR trucker, and Andre Bell, fleet driver (CB folks) | 1 and 2 | Only if the feature is meant for general users; Lee can speak in a CB voice |
| Morgan Ellis, volunteer first responder | 2 | Possible later; never present it as a dispatch or warning system |
| Neighborhood, off-grid and CB folks | Not in the CSV | Nearby interest groups, reached through the same radio and preparedness communities |

### As an engagement channel

It is an on-site, user-to-user channel: the site's users talk to each other, and we do not send them anything. So it does not count toward push, email or SMS caps, and we never use it to deliver our own alerts, promotions or upsells. Possible uses, all proposals: a return visit when others are online; community presence in the radio and mesh groups; a "who is on" hint on the globe. Any notice about it, such as "someone sent you a message", would be a toast or bell item at most, opt-in, and never an email, SMS or push unless the user asks for it. The PyrateRadio guides stay linked in the radio and mesh sequences.

### Honesty note: public channels and MQTT

- On Meshtastic's default or public channels, the channel key is published, so anything sent there can be read by anyone. Once messages reach MQTT they can be relayed further. Copy must not imply privacy or encryption beyond what Will has built. Treat default-channel messages as public, and say only "location blurred" and "opt-in".
- Meshtastic's own public MQTT etiquette, verified in the official docs on Dec 14, 2026: traffic from the public MQTT server is zero-hop, so directly connected nodes receive it but it does not spread further through the local mesh. On the default key, the public server limits location precision and only shares position packets with imprecise location data (10 to 16 bits).
- Sources: https://meshtastic.org/docs/software/integrations/mqtt/ (Zero-Hop Policy and Location Precision Filtering) and https://meshtastic.org/docs/overview/encryption/ (the default primary channel uses the published key AQ==).
- Whether our bridges follow the same etiquette is Will's design choice.

### Trust and safety basics for launch

- Opt-in: off by default; the user turns it on and can turn it off.
- Blurred location on the public map; precise coordinates are never shown or shared.
- Nothing shared unless the user chooses to.
- Report a user or message, with a review path.
- Block another user.
- Rate limits on message rate and length, to limit spam and flooding.
- No ads in messages or in the message view.
- Terms and a privacy note that explain the internet relay plainly, and that default or public channels are effectively public.
- No person-level data and no addresses in messages or profiles.

### Decisions for Lee and Will

- Free, or named in the Radio, Mesh & SDR package.
- GlobalStatus only, or also a QuietEarth home.
- Whether messaging needs an account.
- Who moderates reports and how quickly.
- When to announce: the drafts in docs/announcements/mesh-messaging.md say "coming soon".
