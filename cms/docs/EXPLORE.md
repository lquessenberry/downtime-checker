# Explore campaigns (flagged)

Interactive inbound hub, nine domain tours, quiz, historic replay explorer, Bible journeys explorer, articles, and the QuietEarth BUREAU 1984 campaign.

Public routes stay **off** unless `GS_EXPLORE_ENABLED=1` or an editor ticks the staging override at `/admin/content/gs-explore`. Live brand hosts stay unchanged while the flag is off. CMS staging can enable the flag without turning the pages on for live domains.

## Routes

- `/explore` hub
- `/explore/tours` and `/explore/tour/{domain}`
- `/explore/quiz` and `/explore/your-map`
- `/explore/replay` historic events
- `/explore/journeys` Bible journeys
- `/articles` and `/articles/{slug}`
- `/terminal`, `/explore/posters`, `/puzzles/{slug}` QuietEarth

Map deep links go through `/go/wiki` and `/go/map`. Main Open buttons go to `/app/`.

## Leads

Forms post to `/gs/funnel/subscribe` with consent unticked until the visitor ticks it. Quiz answers never subscribe anyone. Question 5 only preselects Global Status or QuietEarth. The two lists are stored separately.

Emails stay in dry run while `GS_RESEND_DRY_RUN=1`. Push stays in dry run while `GS_PUSH_DRY_RUN=1`.

## Copy

WOPR phrasing is in `web/modules/custom/gs_explore/seed/content.json`. Extra visitor-facing sentences that WOPR has not reviewed are listed in `docs/EXPLORE-COPY-PENDING-WOPR.md`.
