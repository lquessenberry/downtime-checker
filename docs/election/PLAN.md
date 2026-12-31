# Plan: Election category (270toWin-style)

**Status:** plan only. Nothing is built. Docs only, no code, no layer data, no deploy.
Will asked on Monday, Dec 14, 2026, 6:47 PM CT: "we are going to probably build a election Category that kinda works like 270towin.com please add this to git for when we decide to build it".

Base: `feat/globalstatus-prod` at `421fd76` (#619). It lives under repo-root `docs/`, like `docs/crime-category-plan.md`, `docs/flight-paths-layer.md` and `docs/flat-earth/`, outside the live `globalstatus/` tree. The production deploy workflow only runs for changes under `globalstatus/**` and `scripts/ftp_prod.py`.

## Files in this folder

- `PLAN.md`: this plan.
- `usa-presidential-elections-1789-2024.txt`: the data file Will supplied (about 4,000 lines). It covers every U.S. presidential election from 1789 to 2024, with:
  - the candidates and their parties
  - the electoral votes each state cast, and for whom
  - the national popular vote from 1824 on
  - notes from the National Archives, and an index
  - its sources: the National Archives Electoral College results (1789–2024), the Census Bureau's *Historical Statistics* (popular vote 1824–1968), the Clerk of the House (1972–1980) and the FEC (1984–2024). The file says these are U.S. federal works in the public domain.

  It also records the two cells in the Archives' tables that it corrects, and it says the next election, 2028, had not been held when it was made.

## 1. Goal

Add an **ELECTION** category (id `election`) to the LAYERS menu. It works like [270toWin](https://www.270towin.com/): a U.S. states map colored by who won each state's electoral votes, with the electoral-vote count on each state and a running total toward 270.

Two modes:

1. **History mode.** Pick any election year from 1789 to 2024 and see how that election actually went, taken from the supplied file.
2. **Make your own map.** Start from a chosen year, or from a blank map. Click states to flip them between parties and watch the totals change, then share the map as a link.

## 2. History mode

- **Map.** Each state is filled with the color of the party that won its electoral votes. The state's electoral-vote count is printed on it, in the style of 270toWin.
- **Tracker bar.** A horizontal bar totals each candidate's electoral votes, with a 270 line in the middle. Before the 20th century the total number of electors was different, so the bar uses the "needed for a majority" number printed for that election in the file, not always 270. For example, the file says "270 needed for a majority" for 2024 and other numbers for older years.
- **Results panel.** Lists the candidates who received votes, their party, their electoral votes and, from 1824, their national popular vote and share where the file prints one. It also shows who became president, how the election was decided (the Electoral College or the House of Representatives), the vice president, and any National Archives note for that year.
- **Year selector.** A slider or dropdown steps through the 60 elections, 1789 to 2024. Prev/next buttons and keyboard arrows also work. Changing the year recolors the map and updates the bar and panel.
- **State card.** Clicking or tapping a state opens the shared card with the state name, its electors that year, and who its electors voted for, including any split. **No outbound links on the card.**
- **Popular vote.** Shown only from 1824, because the file has no national popular-vote total before then. Where the file says the winner did not lead the recorded popular vote, the panel says so, using the file's own list at the top.

## 3. Make your own map

- A toggle switches from **History** to **Make your own map**.
- A starting point can be picked: a historical year (loaded as the real result) or a blank map. The blank map uses the electoral-vote counts from the most recent election in the file.
- **Clicking a state cycles its pick:** unassigned, then party A, then party B, then other or toss-up, then back to unassigned. This is how 270toWin behaves. The tracker bar updates on every click.
- **Reset** puts the map back to its starting point.
- **Share link.** The map is saved in the URL, for example `?election=make&base=2024&map=TX:r,CA:d,PA:t,...`. Opening that link restores the same map. The history mode can also be linked, for example `?election=1960`. The exact parameter names get decided at build time.
- Optional: in make-your-own mode, let Maine and Nebraska be split by district (see section 4).

## 4. Special cases the map must handle

All of these are described in the supplied file. The parser should keep the file's wording and facts, and the plan adds no numbers of its own.

- **1789–1800, two votes per elector.** Each elector cast two votes for president, not separated into president and vice president. The file lists both votes on each state line, for example "Connecticut (7 electors, 14 votes): ...". The map colors each state by the leading candidate on its line, and the card shows both votes. The panel explains the old runner-up rule for vice president. From 1804 on, the state lines are the presidential vote only.
- **Split states.** Maine and Nebraska can split their electoral votes by congressional district. The file marks these with "This state splits electoral votes by congressional district." Some older elections also split a state's vote by district. Options:
  - color the whole state with the party that won most of its electors and add a small split badge
  - or draw district shapes

  The first option is recommended for v1. The card lists the split.
- **Faithless electors.** The file marks these with "Includes a faithless elector." and names the people they voted for. Show the state as it was actually counted, with a note on the card. 270toWin usually colors by the statewide winner; which approach to use is an open question (section 8).
- **Electors who did not vote.** The file has Archives notes where some electors did not cast a vote, and one where a District of Columbia elector cast a blank ballot, so the District cast fewer votes than it had electors. The card shows the file's wording, for example "2 of 3 electors cast a counted vote".
- **States not voting.** A state missing from a year's state list cast no electoral votes that year. It may not have been a state yet, it may not have appointed electors, or it may not have been taking part. Draw these states in a neutral gray, labeled "did not vote", and never color them as a party.
- **Contested votes.** Some notes say Congress disputed a state's votes. Show the note on the card.
- **District of Columbia.** DC first appears in the file's state lists in 1964. It is drawn only from 1964 on, and before that it is not shown as a voting area. DC is small on the map, so show it as a small labeled box or inset, as 270toWin does.
- **States that exist today but not in an old year** are handled by the "did not vote" rule above. Alaska and Hawaii are the obvious cases.

## 5. How it fits Global Status

- **Menu.** A new **ELECTION** group in the LAYERS rail with one toggle, **U.S. PRESIDENTIAL ELECTIONS**. It is **off by default**, like every other layer. The election panel (year selector, tracker bar, results, mode toggle) shows only while the layer is on.
- **No clusters.** States are polygons, not pins.
- **No outbound links** on cards or the ticker. Source names can be written as plain text.
- Say **Global**, not "World".
- **Look.** Dark slate and IBM Plex Mono. Party colors need to read well on dark slate. Suggested: a blue and a red close to the usual party colors, a gray for other or toss-up, and a darker gray for did-not-vote. New styles go in their own file, for example `globalstatus/election.css`. Do not edit `cesium.css`.
- **Code.** Follow the existing extra-layer pattern: its own module, for example `globalstatus/election.js`, plus a registry entry.
- **Shapes.** Use the existing `globalstatus/geo/us-states.json`, which has the 50 states plus DC from the Census Bureau's public-domain cartographic boundary file. `crime.js` and `ccw.js` already draw these outlines as Cesium polygons. Stay on **Cesium 1.128**.
- **Views.** In **3D**, **2.5D (Columbus View)** and **2D**, the state polygons sit on the globe as normal.
- **Flat Earth view.** The state shapes and any labels or EV numbers **must re-project** onto the disc. They must also move back correctly when the user switches from 3D to Flat Earth and back. Use the same geometry path the other polygon layers use in `flat-earth-mode.js` and `flat-earth-geom.js`. Add a round-trip test that switches 3D to FLAT to 3D and checks that a clicked state is still the right state.
- **Mobile.** At 390 px wide, the panel should fold or move below the map, and taps on states should work.
- **Cache.** When it ships, bump the `sw.js` CACHE and `?v=` with a fresh, unused string.

## 6. Data

- **Build time.** A script, for example `scripts/election/build_elections.py`, parses `docs/election/usa-presidential-elections-1789-2024.txt` into JSON, for example `globalstatus/layers-data/election/presidential.json` (optionally gzipped). Follow the Crime pattern: `scripts/crime/build_crime_layers.py` writes `globalstatus/layers-data/crime/`.
- **Never commit `globalstatus/data/`.** It is the runtime cache folder.
- **JSON shape (draft).**
  - One entry per election year: winner, party, how it was decided, vice president, the electoral-vote total and the majority needed, the candidate list, the popular-vote lines, and the notes.
  - Per state: the electors, the votes per candidate, and flags for split, faithless, not fully cast, contested, two-vote (pre-1804), and DC.
  - Map the state names to the two-letter codes used in `us-states.json`.
- **Parser checks.**
  - It finds all 60 elections, 1789 to 2024.
  - For each year, the state votes add up to the national electoral totals in the file.
  - Every state name maps to a code.
  - It fails loudly on any line it doesn't recognize.
- **2028** has not happened. Don't add it. After 2028, the file can be extended from the same public-domain sources.
- **Historical borders.** `us-states.json` has today's borders. Old states are drawn with today's shapes, which is close enough at this scale but should be noted.

### Optional later ideas (not in v1)

| Idea | Possible sources | License notes |
| --- | --- | --- |
| County results (popular-vote map by county) | MIT Election Data + Science Lab, *County Presidential Election Returns 2000–2024*: https://dataverse.harvard.edu/dataset.xhtml?persistentId=doi:10.7910/DVN/VOQCHQ and https://electionlab.mit.edu/data. County shapes: Census cartographic county file https://www2.census.gov/geo/tiger/GENZ2024/shp/cb_2024_us_county_20m.zip | The Harvard Dataverse record lists **CC0 1.0**. Census files are public domain. |
| County results, alternate copy | https://github.com/tonmcg/US_County_Level_Election_Results_08-24 | **MIT License**. It is a third-party compilation, so check it against MEDSL before use. |
| Senate, House and governor races | FEC, *Federal Elections* (Senate and House results): https://www.fec.gov/introduction-campaign-finance/election-results-and-voting-information/. Clerk of the House statistics: https://clerk.house.gov/member_info/electionInfo/1972election.pdf (also 1976 and 1980). OpenElections state repos, for example https://github.com/openelections/openelections-data-us | FEC and Clerk publications are U.S. federal works (public domain). OpenElections: **no license found** in the repo listing, so check before use. Governor results come from state offices, and the license varies by state. |
| Live election-night feeds | News-wire feeds such as the AP are commercial. Free official results are spread across 50+ state sites. | Needs a paid or licensed feed, or a lot of per-state work. Not recommended unless Will wants it. |

All links above were checked with `curl` on Mon Dec 14, 2026, around 6:55 PM CT. All returned 200, except the Harvard Dataverse page, which returned 202 to `curl` but answered through its API.

## 7. Rough build-time estimates

| Step | Estimate |
| --- | --- |
| Parser from txt to JSON, plus checks | 1–1½ hr |
| State map layer, colors, EV labels, off by default, card | 2–3 hr |
| Year selector, tracker bar, results panel | 1½–2 hr |
| Special cases (pre-1804, splits, faithless, not voting, DC) | 1–1½ hr |
| Make your own map, reset, share links | 1½–2 hr |
| Flat Earth re-projection and round-trip test, mobile layout | 1–1½ hr |
| Tests, CI, deploy and live check | 1 hr |
| **Total v1** | **about 9–12 hr** |
| Optional: county results | +3–4 hr |
| Optional: Senate/House/governor | +4–6 hr each |
| Optional: live election night | not estimated; depends on the feed |

## 8. Open questions for Will

1. Should the category be its own **ELECTION** group, or go inside **GOVERNMENT & INFRASTRUCTURE**?
2. Should the starting year be the latest election (2024) or 1789?
3. For split states (Maine and Nebraska), should the whole state be colored with a split badge, or should district shapes be drawn?
4. For faithless electors, should the state be colored as it was actually counted, or by the statewide popular-vote winner like 270toWin?
5. Which party colors should be used on dark slate, and should a color-blind-friendly option be offered?
6. Should "make your own map" allow splitting Maine and Nebraska, and adding a third-party or toss-up pick?
7. Are any of the optional later ideas wanted: county results, Senate/House/governor races, or live election night?
8. Should 2028 be added to the data after it happens?
