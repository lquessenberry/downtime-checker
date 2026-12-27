# Visitor-facing copy pending WOPR review

WOPR reviewed hub, quiz, tour names/headlines/SEO/meta/end CTAs, some article titles, lead-capture lines, Your map lines, and QuietEarth campaign lines. The sentences below were written to make the pages work. Article bodies are also in `cms/web/modules/custom/gs_explore/seed/content.json`.

## Navigation and chrome
- Nine Worlds, One Map (header brand)
- Explore, Wiki, News, Pricing
- Tours, Quiz, Replays, Journeys, Articles, Open the map
- Pick a world / Start the tour
- Historic replay explorer / Bible journeys explorer / Campaign articles
- Guided tours, a five-question matcher, and source-linked articles. Map links open the live view.
- PyrateRadio guides, Wiki, Tools, News, QuietEarth terminal
- Stop N of M, Back, Next, See it on the map, See your map, Printable tour sheet, Related articles
- The last question helps pick a starting world. You still choose the email list on the next page, and nothing is subscribed until you tick consent and send the form.
- Thanks. Check your inbox. You can unsubscribe from any email.

## Tour intros and stop captions
Every tour intro and every stop title/caption is new copy. Counts match WOPR meta: Global Status 7, Global Sims 7, NoGlobe 6, QuietEarth 7. Other tours use six stops.

## Explorers
- Historic replay explorer headline and intro
- Hazard and event names/facts on `/explore/replay`
- Bible journeys explorer headline and intro
- Journey stop titles and captions

## Articles
WOPR supplied some titles. These titles were not in the WOPR table:
- How to read live flight paths, ships and outages on one map
- What's near home: population, hospitals and outages within a radius
- Vesuvius, Krakatoa and Tambora: historic eruptions on a map
- The twelve tribes: territories, migrations and heraldry
- Reading the grid: power plants and infrastructure on the QuietEarth map
- When the power goes out: outages, hazards and public data, county by county
- Radio when it matters: SDR, repeaters and the PyrateRadio guides
- County-level public safety data: what it shows and what it doesn't
- Historic disasters as lessons: floods, dam breaks and tornadoes

All article bodies, image credits, and internal-link labels are new.

## QuietEarth extras
- Survival, self-reliance, and community preparedness. Public maps and county-level records only.
- DIRECTIVES / Share a poster. The code opens the terminal.
- Poster GRID-12: READ THE GRID, NOT THE RUMOR. (replaces unused nuclear RAD-00 poster)
- Puzzle hint: Caesar shift of 3. Spaces stay.
- Not yet. Check the shift and try again.
- Print this sheet. The cipher is a Caesar shift of 3.
- No ads on QuietEarth campaign pages. Hiroshima and Nagasaki stay memorial pages, never campaign hooks.
- QuietEarth campaign pages. County-level public records only. Mesh notes describe an internet relay over MQTT.
- Terminal MAP/GRID/SIGNALS/COUNTY/FILES responses add public URLs after WOPR's command sentences.

## QuietEarth tour (implementation wording)
WOPR supplied a post-recovery / post-nuclear tour. The built tour uses preparedness wording instead:
- Tour name: Grid, County & Radio
- Headline: Read the grid, the county, and the public record
- SEO: QuietEarth Tour | Grid & County Notes
- Meta: Walk power, hazards, radio notes, and county-level public records in seven guided stops.

## WOPR wording that did not match the implementation
- QuietEarth tour name, headline, SEO, and meta (nuclear/post-recovery framing vs preparedness audience and memorial rules)
- Poster 3: READ THE CRATER, NOT THE RUMOR / Code RAD-00 (nuclear hook; not published)
- Quiz Q5 notes said it hard-locks list routing. Implementation only preselects the list; consent is still required
- Global History results recommend the Western Front article because WOPR did not supply a separate History article title
- Welcome email subjects are stored, not sent
