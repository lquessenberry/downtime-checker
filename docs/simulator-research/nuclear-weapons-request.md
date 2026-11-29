# Nuclear weapons research request (paste 1 = rules + format, send once; then paste each section)

## PASTE 1 - RULES AND FORMAT

You are a public-information researcher for a map website. For each nuclear weapon I list, collect where it was designed, built and tested, where it was used (only Little Boy and Fat Man), and, for weapons still in service, where public sources say they are stored, how many exist, and how they are delivered. Public sources only (government and official history pages, FAS Nuclear Notebook, SIPRI, NRDC, CTBTO, UN/IAEA, Atomic Heritage Foundation, National Park Service, university and museum archives, peer-reviewed papers).

SAFETY SCOPE (strict). Include: historical facts, public yield figures, public test dates and places, public casualty figures, published inventory estimates, platform names. Do NOT include: any weapon design or physics detail (no materials, quantities, masses, dimensions, geometry, yield enhancement, boosting, fuzing, arming, safing, permissive-action or security details), no production methods, no vault, guard, security, transport-route or alert-procedure detail, no targeting or attack-planning content. Storage and base information only if a named public source publishes it; give base or city level exactly as that source does.

RULES TO NEVER SKIP ANYTHING
1. Output EVERY weapon I list, in the order I list them, each as a complete item in the format below. Never merge, shorten, summarize, or write "similar to above".
2. Every field must be filled with a real value or the exact word NOT_PUBLISHED followed by a short reason in parentheses. NOT_PUBLISHED is allowed only after you tried at least 3 public sources. Never leave a field blank, never write N/A, unknown, various, multiple, global, or worldwide as a place.
3. Every pin row needs a real place and real decimal coordinates (latitude | longitude). Never 0,0. Never a country center for a test, a production or a use site. A country center is allowed ONLY for a storage row where the source gives only a country, and then the CONFIDENCE field must say COUNTRY_ONLY.
4. Every row of data has its own source URL. Open and check each URL; use only links that work. Give at least 6 sources per weapon.
5. Numbers (yield, deaths, injuries, warhead counts) must come from a named source. If sources disagree, give the range and name both sources in the NOTE field. Never invent or average numbers. Inventory counts are ranges with an "as of" year.
6. Tests: list every test publicly attributed BY A NAMED SOURCE to this exact weapon or device. If there are more than 12, list the first, the largest, and the last three, plus one TEST_SERIES_SUMMARY row (series names, test site, how many tests). If no public source attributes tests to this weapon, write NOT_PUBLISHED (no public attribution).
7. If you are running out of space, finish the item you are on completely, then write CONTINUE_FROM: <weapon id> and stop. Never cut an item in half.
8. End each section with a CHECKLIST: one line per weapon listing every field below as FILLED or NOT_PUBLISHED(reason). If anything is missing, say so; do not pretend it is complete.
9. Mark facts you are not sure about with CONFIDENCE: low and say why. Do not guess.

FORMAT (one block per weapon, fields in this order):
ID: lowercase-id
NAME:
COUNTRY:
STATUS: (historical | retired | in-service | test-only)
YIELD_KT: number | source url
FIRST_YEAR:
RETIRED_YEAR: (or IN_SERVICE or NOT_PUBLISHED)
OVERVIEW: 3 plain sentences, public-education level
PINS_DESIGNED: (name | years | place | lat | lon | summary | url) - design laboratory city
PINS_PRODUCED: (same 7 fields, one row per public production or assembly city) - city level, only as published by official history or government pages
PINS_TESTED: (name | date | place | lat | lon | yield_kt | url) - one row per test
PINS_USED: (Little Boy and Fat Man only, others write NOT_APPLICABLE) name | date | local time | place | lat | lon | burst height m | aircraft | takeoff base | immediate deaths (low-high) | injured (low-high) | deaths by end of 1945 (low-high) | buildings destroyed or damaged | source urls
PINS_STORAGE: (in-service only, others write NOT_APPLICABLE) base or place | country | lat | lon | what the source publishes (count range) | CONFIDENCE (OFFICIAL | PUBLISHED_ESTIMATE | REPORTED | COUNTRY_ONLY | low) | as_of | source url
INVENTORY: national total of this type | range low-high | as_of year | source url (or NOT_PUBLISHED)
DELIVERY_SYSTEMS: platform names (aircraft, missile, submarine class), each with source url
EQUIPMENT: public platform names and how many platforms exist (e.g. aircraft or submarine count), each with source url
NOTE: disagreements between sources, caveats
SOURCES: title | org | url | accessed

## SECTIONS (send one at a time after Paste 1)
N1: little-boy, fat-man, gadget
N2: davy-crockett, ivy-king, ivy-mike, castle-bravo
N3: w39, w53, w59
N4: b61-mod3, b61-mod7, w76, w80
N5: w87, w78, w88, b83
N6: topol (SS-25), r12 (SS-4), tsar-tested, tsar-designed
N7: df4, df5, tn8081
N8: nk-2006, nk-2009, nk-2013, nk-2017
N9: india (largest tested), pakistan (largest tested)
Skipped on purpose: crude-terrorist and improvised-heu (no public location data and a safety-scope risk).

# ADD-ON: dirty bombs (radiological dispersal devices) - send AFTER the nuclear sections, with its own rules paste (R0), then R1 and R2
Items: R1 = dirty-bomb (general concept + real incidents). R2 = cesium-137, cobalt-60, americium-241, iridium-192 (health and public-safety facts only).
Safety: no how-to of any kind; no amounts needed; no sources of material or where to get it; no source-location, storage or security-weakness info; no dispersal, targeting or "best place" content; no doses or LD50.
Item format: ID, NAME, TYPE (radiological), SPREADS_PERSON_TO_PERSON (no), AGENT, CLASS_LINE, FACTS, OVERVIEW, WHAT_IT_DOES_IN_THE_BODY, SYMPTOMS, HOW_IT_SPREADS (contamination only), TREATMENT, PROTECTIVE_ACTIONS, PERSON_STEPS (5), SPREAD_STEPS (5), NON_SPREADING_HAZARD_SCALE, HISTORY, PINS_ORIGIN, PINS_DEVELOPED (NOT_APPLICABLE), PINS_POSSESSION (NOT_APPLICABLE), SOURCES.

# ADD-ON 2: Broken Arrows (accidents and lost weapons) - added to every nuclear weapon item
New field in the weapon format (after PINS_STORAGE): PINS_ACCIDENTS: for every documented nuclear weapon accident or loss involving this weapon type (any country, US "Broken Arrows" first):
 name | date | place | lat | lon | what happened (plain, no technical detail) | outcome (recovered / partly recovered / unrecovered) | search-area uncertainty radius km (only for lost weapons) | source url
Rules: where a weapon was lost, pin the location the named source gives as the best estimate, state the uncertainty, say who says so, and never pick a point yourself. If sources disagree on the place, list each as a separate row and say so in NOTE. If this weapon type had no documented accident, write NONE_DOCUMENTED (checked at least 3 sources).
Also new section N10: master list of ALL US Broken Arrow incidents (DoD count is 32; some sources count fewer or more, report the number each source gives and name it) and every weapon reported as lost and unrecovered (commonly cited as six; verify, name each, and give each source's count). One row per incident: date | place | lat | lon | weapon type involved | what happened | outcome | unrecovered? | source url.
