# Seasons on the north-polar disc

This note is the research behind the draft player in `globalstatus/`. Two pictures are labeled separately and neither is stated as fact in the UI.

- **Observed.** Sun elevation from the NOAA solar-calculator series, evaluated on a sphere and drawn on the disc.
- **Flat model.** The spotlight account: a sun circling above the disc on the declination ring, with one fixed circle of light.

Year of the tables: **2027**, a 365-day year. Day 1 is 1 January. A leap year such as 2028 inserts 29 February, so every later day-of-year is one higher. This series is keyed to day-of-year, not to a full planetary ephemeris. Reusing these 365 rows on 2028's calendar would shift March through December by one day. The published 2028 June solstice is 20 June, not 21 June. A leap year needs its own table.

The map is the site's spherical azimuthal equidistant disc, R = 6378137 m, north pole at the center:

```
c = π/2 − lat
x = R · c · sin(lon)
y = −R · c · cos(lon)
```

The rim is x² + y² = (π R)², about 20,037.5 km. Longitude 0 points down the screen. North America (negative longitude, middle latitude) is upper-left. On this projection the geographic south pole is not a dot. Every longitude at 90°S is the same rim.

Ring radii on that formula:

| Ring | Latitude | Distance from the north pole |
| --- | --- | --- |
| North pole | 90°N | 0 |
| Arctic Circle | 66.56°N | 2,609 km |
| Tropic of Cancer | 23.44°N | 7,409 km |
| Equator | 0° | 10,019 km |
| Tropic of Capricorn | 23.44°S | 12,628 km |
| Antarctic Circle | 66.56°S | 17,428 km |
| Rim | 90°S, every longitude | 20,038 km |

## 1. How flat-earth accounts describe the seasons

The account used by the draft is the one in current popular explanations. The sun is a spotlight above the disc. It completes a circuit in a day, moving clockwise as seen from above the north pole. Through the year the circuit changes radius. In June the path is the inner ring, over the Tropic of Cancer. In December the path is the outer ring, over the Tropic of Capricorn. At the equinoxes the path is the equator ring. Sunrise and sunset are described as a perspective effect: the sun stays above the plane and is said to meet the vanishing point, rather than going below a horizon.

Eric Dubay's 17 March 2019 video "How Seasons Work on Flat Earth" states that version in the description: the sun and moon revolve as spotlights, the sun spirals from tropic to tropic, and it moves faster on the larger circuit and slower on the smaller one so that each circuit is still a day. His 18 November 2019 video "How the Midnight Sun Works on Flat Earth" says the June circuit is tight enough that a watcher inside the Arctic Circle is never far enough from the sun for it to set. The same description says there is never a 24-hour sun in Antarctica, and that a far-southern watcher in December still sees the sun rise and set every day.

The height of that sun is not one number.

- The Flat Earth Society summary repeated by FlatAtlas (page updated 12 November 2026) is about 3,000 miles (4,800 km) up and about 32 miles (51 km) across, if the light is taken to travel in straight lines. The same summary says about 6,000 miles (9,650 km) if the light is taken to bend upward.
- Wilbur Voliva's figure, as discussed in the NMSR note on sun-height triangles, is the 3,000-mile height. The 32-mile width is the figure paired with it in the Flat Earth Society summary.
- Samuel Rowbotham, *Zetetic Astronomy*, does not match that. The 1881 third edition, quoted by FlatAtlas from the London-to-Brighton sighting of 13 July 1870 (50 miles apart), says the sun over the subsolar point is only 700 statute miles up, and that the visible luminaries are within 1,000 miles. The 1865 edition's triangles are described there as coming out under 4,000 miles. NMSR's later arithmetic on those unfinished 1865 triangles is about 2,854 miles and about 2,606 miles. Those completed values are NMSR's, not a sentence of Rowbotham's.
- Guy Worthey (11 March 2025) computes sky positions with a sun at 4,800 km and path radii of about 10,000 km at the equinoxes, about 7,400 km in June, and about 12,600 km in December. One sentence of that post calls the June path "the Tropic of Capricorn at 23.5 degrees north." The latitude is the northern one; the tropic name is swapped. Cancer is the northern tropic. The distances themselves match Cancer in June and Capricorn in December. They are round kilometers, not the R = 6378137 rings above (7,409 / 10,019 / 12,628 km).

No source in that set publishes a single illumination radius. Worthey's 10,000 km is the equinox **path** radius, not a light radius. The draft does not borrow it as a measurement. The Flat model draws a fixed 10,000 km circle because that one choice lets the June path (sun 7,409 km from the pole) cover the center and the December path (sun 12,628 km from the pole) miss it. The legend calls it a 10,000 km circle and labels the height as 3,000 mi, the straight-line Flat Earth Society figure. The height is a label. A height only changes the drawing if a cone angle is chosen as well, and the accounts do not share one angle. The 80 km soft edge on the circle is so the polygon is not a stair-step. It is not one of the twilight bands.

A constant turn per day already makes the outer circuit a faster ground track. Capricorn's radius on this disc is 12,628 / 7,409 ≈ 1.70 times Cancer's, so the December path is about 1.7 times longer and the ground speed is about 1.7 times higher if the longitude rate is one turn per day. That is the "faster in winter" claim in angular terms. The draft moves the subsolar longitude at that constant rate (15° per hour, westward).

## 2. Observed sun: NOAA series for 2027

The daily sun is the series NOAA publishes for its solar calculator (the Fourier fit of Spencer, 1971). Declination comes out in radians. The equation of time comes out in minutes. Longitude is positive east.

```
γ = 2π/365 · (day_of_year − 1 + (hour − 12)/24)

decl = 0.006918
     − 0.399912 cos γ + 0.070257 sin γ
     − 0.006758 cos 2γ + 0.000907 sin 2γ
     − 0.002697 cos 3γ + 0.00148 sin 3γ

eqtime = 229.18 · (0.000075 + 0.001868 cos γ − 0.032077 sin γ
                 − 0.014615 cos 2γ − 0.040849 sin 2γ)
```

Subsolar latitude is the declination. Subsolar longitude at a UTC time, in degrees east, is `(720 − utc_minutes − eqtime) / 4`, wrapped to ±180. At 12:00 UTC that is `−eqtime / 4`, a few degrees at most.

Sunrise and sunset use zenith 90.833°: the center of the sun at −0.833°, the usual allowance for refraction and the sun's semidiameter. With longitude positive east:

```
cos HA = cos 90.833° / (cos φ cos δ) − tan φ tan δ
sunrise UTC minutes = 720 − 4·(lon_east + HA°) − eqtime
sunset  UTC minutes = 720 − 4·(lon_east − HA°) − eqtime
```

The equation of time is evaluated again at the estimated rise or set hour. Day length in minutes is `8 · HA°`. Civil twilight uses the center at −6° (zenith 96°) and is counted only in the all-day tests below, not as a second pair of clock times in the place file.

This series is a fit, not the almanac. Its declination crosses zero near **21 March 2027 16:00 UTC** and near **24 September 2027 03:20 UTC**. The published equinoxes are about 20 hours earlier (next section). Noon declination on the calendar equinox dates is −0.461° on 20 March and +0.249° on 23 September. The test calls that "near 0". It is not the equinox instant. The series peaks at **+23.456° on 22 June** and **−23.426° on 22 December**. At the published solstice hours it is +23.453° (21 June 14:11 UTC) and −23.425° (22 December 02:42 UTC). The tropic rings in the player are the fixed geographic parallels ±23.44°, not the peak of the series.

`seasons-data/sun-year.json` has all 365 noon values: day-of-year, date, declination, subsolar latitude, subsolar longitude, equation of time. Subsolar latitude is the same number as declination.

Spot check of the sunrise sign (longitude positive east). Chicago, 41.88°N 87.63°W, 21 June 2027: rise 10:15 UTC, set 01:29 UTC the next date, length 15 h 14 m. In Central Daylight Time that is 05:15 to 20:29. That is a normal Chicago summer day. The opposite longitude sign produces a sunrise in the middle of the night, so that convention was not used.

## 3. Equinox and solstice clock times, 2027

These are published almanac times, not the zeros of the series above. Sources disagree by a minute on three of the four. US Central is CDT (UTC−5) from the second Sunday of March, 14 March 2027, through the first Sunday of November, 7 November 2027. The December solstice is CST (UTC−6), and the local date is the 21st.

| Event | UTC, by source | Central |
| --- | --- | --- |
| March equinox | 20 Mar 20:24 (timeanddate, thetimenow) or 20:25 (freshcalendars, SunTimeline, CalculatorLib) | 20 Mar 15:24 or 15:25 CDT |
| June solstice | 21 Jun 14:10 (timeanddate, thetimenow) or 14:11 (freshcalendars, SunTimeline, CalculatorLib) | 21 Jun 09:10 or 09:11 CDT |
| September equinox | 23 Sep 06:01 (timeanddate, SunTimeline, CalculatorLib) or 06:02 (freshcalendars) | 23 Sep 01:01 or 01:02 CDT |
| December solstice | 22 Dec 02:42 (those sources agree) | 21 Dec 20:42 CST |

The slider ticks use the calendar dates 20 Mar, 21 Jun, 23 Sep, and 22 Dec.

## 4. Midnight sun and polar night

A date is classified from the declination at 12:00 UTC. Elevation at solar noon and solar midnight:

```
alt_noon     = arcsin(sin φ sin δ + cos φ cos δ)
alt_midnight = arcsin(sin φ sin δ − cos φ cos δ)
```

- **Midnight sun:** `alt_midnight > −0.833°`. The center never reaches the sunrise/sunset line.
- **Polar night:** `alt_noon < −0.833°`. The center never reaches that line from below.
- **Civil light:** `alt_midnight > −6°`. The center never gets darker than civil twilight. This includes the midnight-sun dates, plus dates when the sun does set.
- **Civil dark:** `alt_noon < −6°`. The center never reaches civil twilight. This is a subset of polar night.

Declination changes by well under half a degree in a day, so a boundary date can differ by a day from an almanac that uses a minute-by-minute ephemeris and a station elevation. These rows are sea-level, no station height. A wrapping season is one winter: it starts in autumn and ends in January. The day count is the number of 2027 dates in it. January 2028 has the same day-of-year numbers as January 2027, so under this series the count is one full season. The two calendar pieces are both stored in `polar-day-night.json`.

### Latitudes

| Latitude | Midnight sun | Days | Polar night | Days | Civil light (above −6° all day) | Days | Civil dark (below −6° all day) | Days |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 60°N | none | 0 | none | 0 | none | 0 | none | 0 |
| 65°N | none | 0 | none | 0 | 17 May–28 Jul | 73 | none | 0 |
| 66.56°N | 7 Jun–7 Jul | 31 | none | 0 | 11 May–4 Aug | 86 | none | 0 |
| 70°N | 18 May–28 Jul | 72 | 27 Nov–17 Jan | 52 | 29 Apr–15 Aug | 109 | none | 0 |
| 75°N | 29 Apr–15 Aug | 109 | 7 Nov–6 Feb | 92 | 14 Apr–30 Aug | 139 | 28 Nov–16 Jan | 50 |
| 80°N | 15 Apr–30 Aug | 138 | 23 Oct–21 Feb | 122 | 1 Apr–13 Sep | 166 | 7 Nov–5 Feb | 91 |
| 85°N | 1 Apr–12 Sep | 165 | 9 Oct–6 Mar | 149 | 19 Mar–26 Sep | 192 | 23 Oct–20 Feb | 121 |
| 90°N | 20 Mar–25 Sep | 190 | 26 Sep–19 Mar | 175 | 6 Mar–9 Oct | 218 | 10 Oct–5 Mar | 147 |

At 60°N on 21 June the midnight elevation is −6.55°. The sun sets, and midnight is just past civil twilight, so none of the four all-day states occur. The day is 18 h 52 m long and the December day is 5 h 52 m.

At 65°N the June midnight elevation is still below −0.833°, so there is no true midnight sun. For 73 days the sun sets but midnight stays brighter than −6°.

At 66.56°N, the complement of 23.44°, the June midnight elevation on the 21st is about +0.01° and the December noon elevation is about +0.01°. Refraction is why the midnight-sun window is 31 days while the polar-night window is empty: the center has to clear −0.833°, not 0°. A geometric "sun on the horizon at the solstice" is still a sunrise under this definition.

At 70°N the winter noon elevation on 22 December is −3.43°. That is polar night (the center never reaches −0.833°) and it is still civil twilight at noon, so civil-dark days are zero. Civil dark starts near 75°N in this series.

At the north pole the elevation equals the declination all day. Midnight sun runs from 20 March through 25 September because noon declination on 20 March is −0.461°, which is still above −0.833°. The geometric elevation that day is −0.46°, so the gold outline counts the pole while the Observed shade, which goes dark only below 0° and is full by −12°, still paints it in the twilight band. Those two drawings are supposed to disagree there. The shade matches the existing day/night mesh. The outline matches the sunrise definition.

### Named places

Coordinates are reference points, sea level: Fairbanks 64.8378°N 147.7164°W, Utqiagvik (Barrow) 71.2906°N 156.7886°W, Tromsø 69.6492°N 18.9553°E, Longyearbyen 78.2232°N 15.6267°E, Alert 82.5018°N 62.3481°W, North Pole 90°N, Chicago 41.88°N 87.63°W.

| Place | Midnight sun | Days | Polar night | Days | Civil light | Days | Civil dark | Days |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Fairbanks | none | 0 | none | 0 | 18 May–28 Jul | 72 | none | 0 |
| Utqiagvik (Barrow) | 12 May–2 Aug | 83 | 21 Nov–23 Jan | 64 | 25 Apr–19 Aug | 117 | none | 0 |
| Tromsø | 19 May–26 Jul | 69 | 29 Nov–15 Jan | 48 | 30 Apr–14 Aug | 107 | none | 0 |
| Longyearbyen | 20 Apr–25 Aug | 128 | 28 Oct–15 Feb | 111 | 6 Apr–8 Sep | 156 | 14 Nov–30 Jan | 78 |
| Alert | 8 Apr–6 Sep | 152 | 16 Oct–27 Feb | 135 | 25 Mar–19 Sep | 179 | 30 Oct–13 Feb | 107 |
| North Pole | 20 Mar–25 Sep | 190 | 26 Sep–19 Mar | 175 | 6 Mar–9 Oct | 218 | 10 Oct–5 Mar | 147 |
| Chicago | none | 0 | none | 0 | none | 0 | none | 0 |

Fairbanks does not get a true midnight sun in this series. It gets 72 days when the sun sets and midnight stays civil twilight, and a longest day of 21 h 51 m. Utqiagvik, Tromsø, Longyearbyen, Alert, and the pole do get a true midnight sun. Chicago never has a 24-hour day or a 24-hour night.

## 5. Day length through the year

`seasons-data/places-daylength.json` has rise, set, and length for all 365 dates at the seven places. Rise and set are minutes from 00:00 UTC on that date. A value past 1439 is the next UTC date. Null rise and set with length 1440 means the center never sets; length 0 means it never rises.

Four dates, as hours and minutes, and the UTC clock. "Up" and "down" are the 24-hour cases.

| Place | 20 Mar | 21 Jun | 23 Sep | 22 Dec |
| --- | --- | --- | --- | --- |
| Fairbanks | 15:55–04:02+1, 12 h 08 m | 10:57–08:48+1, 21 h 51 m | 15:34–03:54+1, 12 h 20 m | 19:58–23:40, 3 h 42 m |
| Utqiagvik | 16:29–04:39+1, 12 h 10 m | up | 16:07–04:34+1, 12 h 27 m | down |
| Tromsø | 04:49–16:58, 12 h 09 m | up | 04:23–16:48, 12 h 25 m | down |
| Longyearbyen | 05:00–17:15, 12 h 15 m | up | 04:26–17:09, 12 h 42 m | down |
| Alert | 10:07–22:34, 12 h 23 m | up | 09:27–22:30, 13 h 06 m | down |
| North Pole | up (center at −0.46°) | up | up (center at +0.25°) | down |
| Chicago | 11:56–00:01+1, 12 h 06 m | 10:15–01:29+1, 15 h 14 m | 11:37–23:47, 12 h 11 m | 13:15–22:23, 9 h 08 m |

The "+" is the next UTC date. Chicago in Central time on 21 June is 05:15–20:29 CDT. On 22 December it is 07:15–16:23 CST.

At the equator the same series gives 12 h 07 m on all four of those dates (727 minutes). The extra seven minutes are the −0.833° definition: the center is still counted as up for 0.833° on each side of a geometric sunset. On 20 March the city rows run from 12 h 06 m at Chicago to 12 h 23 m at Alert. On 23 September the high-latitude days are longer (Alert 13 h 06 m, Longyearbyen 12 h 42 m) because noon declination is still +0.25°, not zero. The north pole is not a 12-hour day on either date: the center stays above −0.833° all day.

## 6. The southern rim

Southern seasons are the northern ones swapped, with the same refraction offset. On this disc they are outer rings, and 90°S is the whole rim.

| Latitude | Midnight sun | Days | Polar night | Days |
| --- | --- | --- | --- | --- |
| 60°S | none | 0 | none | 0 |
| 66.56°S | 8 Dec–5 Jan | 29 | none | 0 |
| 70°S | 19 Nov–25 Jan | 68 | 26 May–19 Jul | 55 |
| 80°S | 18 Oct–25 Feb | 131 | 19 Apr–25 Aug | 129 |
| 90°S | 22 Sep–23 Mar | 183 | 24 Mar–21 Sep | 182 |

Civil light and civil dark for these latitudes are in `polar-day-night.json` under `south`. At 66.56°S there is no polar night in June: the noon elevation on 21 June is about −0.01°, the mirror of the Arctic Circle in December. There **is** a 29-day midnight sun around the December solstice. At 90°S the center stays up from 22 September through 23 March.

The Dubay midnight-sun description says a 24-hour sun does not happen in Antarctica and that December still has a daily sunrise and sunset there. The elevation table does not agree: 66.56°S and everything south of it has a run of dates with no sunset, and the south pole has that run for about half the year.

## 7. Where the flat spotlight does not follow the elevation table

The Flat model in the draft is one circle of radius 10,000 km around the NOAA subsolar point. Day length at a latitude is the fraction of the turn for which a point at that disc radius is inside the circle. It does not depend on longitude. Observed day length is also, to this precision, a latitude quantity. The lengths are not the same function of latitude.

Hours inside the 10,000 km circle, next to the Observed length:

| Place on the disc | 20 Mar | 21 Jun | 23 Sep | 22 Dec |
| --- | --- | --- | --- | --- |
| Equator, Observed | 12 h 07 m | 12 h 07 m | 12 h 07 m | 12 h 07 m |
| Equator, Flat model | 7.96 h | 9.09 h | 8.00 h | 6.78 h |
| Chicago 41.88°N, Observed | 12 h 06 m | 15 h 14 m | 12 h 11 m | 9 h 08 m |
| Chicago, Flat model | 9.84 h | 13.59 h | 9.94 h | 6.58 h |
| 70°N, Observed | 12 h 09 m | 24 h | 12 h 25 m | 0 h |
| 70°N, Flat model | 10.91 h | 24 h | 11.18 h | 0 h |
| 66.56°N, Observed | 12 h 08 m | 24 h | 12 h 21 m | 2 h 11 m |
| 66.56°N, Flat model | 10.80 h | 22.97 h | 11.03 h | 0 h |
| 66.56°S, Observed | sets and rises | noon elevation ~0°, not polar night | sets and rises | 24 h (inside 8 Dec–5 Jan) |
| 66.56°S, Flat model | 3.95 h | 0 h | 3.91 h | 4.59 h |
| Rim, 90°S, Observed | up (grazing) | 0 h (polar night) | up (grazing) | 24 h |
| Rim, 90°S, Flat model | 0.43 h | 0 h | 0 h | 3.25 h |

What this radius can show: at 70°N the June circuit covers the point all day, and the December circuit misses it all day. That is the northern midnight sun and the northern polar night, for this one radius, at that latitude. The player draws that.

What it does not show:

- **Equal equinox days.** Observed day length on 20 March is about 12 hours from the equator to the Arctic. The spotlight gives about 8 hours on the equator, about 10 hours at 70°N, and under 4 hours on the Antarctic Circle.
- **A 24-hour sun on the Antarctic rim.** On 22 December each rim point is inside the circle for about 3.3 hours. By symmetry, about 3.3/24 of the rim, near 50° of longitude, is lit at one moment. The rest of the rim is dark. Observed elevation at the south pole that day is +23.4° and stays there. A circle has one center, and on this disc the south pole is the entire rim, so no placement of one circle on the Capricorn ring lights every southern longitude at once.
- **The Arctic Circle in December.** Observed day length on 22 December is 2 h 11 m (noon elevation about +0.01°). That is a short day, not polar night. The spotlight gives 0 hours.
- **Twilight.** The spotlight is a hard edge. It has no −6°, −12°, or −18° band. The Observed shade does, down to −12°, because that is how the site's disc night is already drawn. The gold and blue outlines are the −0.833° all-day tests in both modes. In Flat model they are the elevation result drawn on top of the spotlight, so the outline and the lit circle can disagree. That disagreement is the comparison.

The UI names the modes "Observed" and "Flat model". The note under the legend states the −0.833° outlines, the −12° shade, the 10,000 km circle, and the 3,000 mi height label. It does not say which picture is the Earth.

## Sources

- NOAA Global Monitoring Laboratory, Solar Calculation Details, equations PDF: https://gml.noaa.gov/grad/solcalc/solareqns.PDF — U.S. government work, public domain. The coefficients are the Spencer 1971 series as NOAA prints them. The paper itself was not copied.
- Spencer, J. W. (1971). Fourier series representation of the position of the sun. *Search*, 2(5), 172.
- Equinox and solstice clocks, 2027: https://www.timeanddate.com/calendar/seasons.html?n=1440 ; https://freshcalendars.com/news/seasons-2027-equinox-solstice-dates-times/ ; https://www.suntimeline.com/solstice-equinox ; https://calculatorlib.com/seasons/2027 ; https://www.thetimenow.com/equinox-solstice . Times were compared, not quoted at length. The one-minute splits are in the table above.
- FlatAtlas, "How high is the Sun on a flat Earth?", updated 12 November 2026: https://flatatlas.app/guide/flat-earth-sun-height — secondary summary of the Flat Earth Society 3,000 mi / 32 mi and 6,000 mi figures, and of Rowbotham 1881's 700 statute miles.
- Guy Worthey, "I Computed Sky Positions of the Sun in the Flat Earth Model", 11 March 2025: https://guyworthey.net/2025/03/11/i-computed-sky-positions-of-the-sun-in-the-flat-earth-model/
- Eric Dubay, "How Seasons Work on Flat Earth", 17 March 2019, and "How the Midnight Sun Works on Flat Earth", 18 November 2019. The season account and the Antarctic claim above are from the public video descriptions, paraphrased.
- NMSR, "Height of the Sun" note (PDF on nmsr.org, July 2026 path): secondary arithmetic on Rowbotham's 1865 triangles and a statement of the Voliva 3,000-mile method. Used only for those attributions.
- Disc projection: `flat-earth-proj.js` and `flat-earth.js` on `feat/flat-earth-m2`. No code was copied into the seasons module; the formula was reimplemented to the contract in the header of `flat-earth-seasons.js`.

## Open points

- Proponents do not publish one light radius. Another radius would move the hours in section 7. It would not give one circle a way to cover the whole rim.
- Almanac clocks differ by a minute on the March, June, and September events.
- The NOAA series is about 20 hours off those equinox clocks. The player uses the series for declination and for the shade. The slider ticks use the almanac dates.
- Station elevation is ignored. At these coordinates it shifts a sunrise by a few minutes, not the season.
- Boundary dates are noon-declination tests. A minute-level ephemeris can move a first or last day by one date.
- 2028 is not tabulated.
