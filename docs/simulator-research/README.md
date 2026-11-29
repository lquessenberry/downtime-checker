# Simulator research files

These are the fill-in-format research files for the Global Status
Disease and Chemical & Biological Weapons simulators. They are
public-education facts only. They are saved here so the work can
continue over several days without being lost.

**Do not merge this branch until Will says.** Nothing under
`docs/` or `scripts/sims/` is uploaded to the live site. The
production deploy workflow only runs on pushes to
`feat/globalstatus-prod` that change `globalstatus/**` or
`scripts/ftp_prod.py`.

Converted item JSON is produced by `scripts/sims/research_convert.py`
and is **not** committed under `globalstatus/`. See
`scripts/sims/RESEARCH_CONVERTER.md`.

## Accepted files (ready to convert)

| File | Items | Notes |
|---|---|---|
| `sections/section-03.txt` | Marburg, Nipah, Hantavirus pulmonary syndrome, Lassa fever | Days since exposure. Nipah and Hantavirus have R0 below 1 (fade out). |
| `sections/section-06.txt` | SARS, MERS, COVID-19, 1918 influenza | Days since exposure. MERS R0 is below 1. 1918 influenza CFR is 0.10 per CDC (upper-end, kept). Several items use the same with-care and without-care fatality rate because no untreated figure is published. |
| `sections/section-09.txt` | Sarin, VX, sulfur mustard, chlorine | Times are whole-number **minutes** since release. |

These 12 items all passed the converter and the catalog unit test on a
scratch copy of the repo. Nothing was added to the site.

## Not accepted (kept for history, do not convert as current)

| File | Why it is kept but not accepted |
|---|---|
| `sections/section-01.txt` | Earlier draft of batch 1. Replaced by section-03. |
| `sections/section-02.txt` | First correction of batch 1. Replaced by section-03. |
| `sections/section-04.txt` | Exact duplicate of section-03. |
| `sections/section-05.txt` | Earlier draft of batch 2. Replaced by section-06. |
| `sections/section-07.txt` | Anthrax, ricin, botulinum toxin, tularemia: history too short or filler, some 0,0 coordinates, possession rows are not countries, sources are thin. Waiting on a corrected file. |
| `sections/section-08.txt` | Earlier draft of the chemical section, with times in whole days (almost all 0). Replaced by section-09. |

The original request files Will pastes to the research AI are in
`requests/`.

## Standing rules to paste at the start of the next research section

```
Standing rules for every section from now on. Follow all of them, and only deliver the file when every item in the section is complete.
1. Use the full fill-in format, with no field left blank. Never write NOT_PUBLISHED or NONE except for the final person step's untreated days. If nothing is published, give your best estimate, mark it "(estimate)" and say how you got it.
2. Give every number as a plain number. R0 values use a decimal, death rates use a decimal between 0 and 1, days are whole numbers. R0_LOW <= R0_TYPICAL <= R0_HIGH.
3. PERSON_STEPS use ONE clock, days since exposure (or minutes since release for chemicals, stated at the top of the item). Each step starts on or after the previous step's start day. Every step except the last needs untreated time to outcome, low and high.
4. Death rates: CFR_WITH_CARE and CFR_WITHOUT_CARE must describe the same group. With care must be lower than or equal to without care. Name the group in the _SETTING field. If only one real figure exists, put it in both and say "no published untreated figure".
5. LARGEST_OUTBREAK must be one real, named outbreak with confirmed cases, deaths and duration in days. Never an annual or endemic estimate. (Not applicable for agents that do not spread person to person.)
6. Give 5 to 8 sources per item, each with a working URL and the accessed date. Use WHO, CDC, ECDC, PubMed or peer-reviewed papers. Spread-model numbers must each trace to a source.
7. Diseases that rarely pass between people (R0 below 1) are still included with their real R0. Do not inflate R0.
8. Chemicals and agents that do not spread person to person: set SPREADS_PERSON_TO_PERSON to no, give NON_SPREADING_HAZARD_SCALE, and write NOT_APPLICABLE for the spread-model fields. Do not give death or casualty counts for them.
9. Weapon and agent items: public-education facts only. No doses or LD50s, and nothing about making, growing, improving, weaponizing or spreading them. PINS_POSSESSION is at country level only, with status, as_of date and a source, and written NOT_APPLICABLE if the agent has no state possession.
10. Same file layout every time, with section headers, and the title line matching the section number. Deliver ONE complete file as an attachment, only when all four items are finished. Do not abbreviate or write "..." anywhere.
```

## Weapons-specific rules (add when the section is weapons, or mixed)

```
Keep following all the standing rules, plus these for weapons items:
1. Set TYPE to chemical or biological. Set SPREADS_PERSON_TO_PERSON to no unless the agent really spreads between people (smallpox and pneumonic plague do; anthrax, ricin, botulinum toxin, tularemia, Q fever and brucellosis do not).
2. Items that do not spread between people: SPREAD_MODEL fields are NOT_APPLICABLE, and give NON_SPREADING_HAZARD_SCALE as a plain description of the hazard area and how it changes over minutes to hours (persistent versus volatile, upwind or uphill protective actions, and published emergency-guide isolation distances). No death counts or casualty estimates. Include "Scale relative to initial area: 1.0 at release, ..." with a shrinking list of fractions.
3. Give CLASS_LINE (for example "nerve agent" or "Category A bioterrorism agent"), the 5 PERSON_STEPS on a minutes-to-days clock for the agent, and the 5 SPREAD_STEPS as stages of the hazard area (release, plume, shelter, response, resolution). State the time unit at the top of each item (MINUTES or DAYS) and use whole numbers in increasing order. For chemicals, use minutes, and every step except the last must give untreated minutes to outcome (low and high), not NONE.
4. HISTORY: 3 to 6 real, dated, named incidents per item, each with a real place and real latitude and longitude (never 0.0, 0.0), a one-sentence neutral summary and a source URL. No "ongoing" or "various" entries, and no tactics.
5. PINS_ORIGIN is where it was first developed or first used, as a real map pin. PINS_DEVELOPED (chemical only) is the country where it was first developed, as a real map pin. PINS_POSSESSION is country level only: each row is "country | status | summary | as_of year | source name | url | ended". Status is declared, reported or suspected. Use real countries (for example historical state programs from the Arms Control Association or OPCW), or write NOT_APPLICABLE. No rows that describe regulations instead of a country. Never a stockpile, facility or lab location inside a country.
6. Absolutely no doses, LD50s, synthesis, precursors, production, culturing, enhancement, weaponization, dissemination or delivery details. Treatment and protective actions stay at the level of public CDC, WHO and OPCW guidance.
```

## Order of work (so diseases and weapons stay even)

Finished and accepted: 8 diseases and 4 chemical weapons.

```
Marburg, Nipah, Hantavirus, Lassa, SARS, MERS, COVID-19 and 1918 influenza are finished and accepted. Do not resend them.
Sarin, VX, sulfur mustard and chlorine are finished and accepted. Do not resend them.

Order of work from now on, one file per section, delivered only when all four items are complete:
- Next: the corrected section 4 weapons file (anthrax (inhalational), ricin, botulinum toxin, tularemia), fixing the history, pin, possession and source issues already flagged.
- Then section 5 onward: 2 diseases + 2 weapons per section, alternating.
  Diseases still to cover: Ebola, smallpox, plague (bubonic and pneumonic as separate items), measles, cholera, seasonal influenza, HIV, rabies, dengue, yellow fever.
  Weapons still to cover: phosgene, hydrogen cyanide, Novichok class, Q fever, brucellosis, plus any others you think a public-education hazard simulator should have.
```

(Ebola, smallpox, anthrax and sarin already exist as hand-written items on the site. New research can still be saved here; it will not be added to the site until Will says build.)

## How a new corrected file should be saved

1. Save the attachment as the next `sections/section-NN.txt` (do not overwrite an accepted file).
2. Run `python3 scripts/sims/research_validate.py sections/section-NN.txt`.
3. If it is accepted, add it to `scripts/sims/research_manifest.json` and rerun the converter with `--accepted-only`.
4. Keep earlier drafts. Do not delete them.
