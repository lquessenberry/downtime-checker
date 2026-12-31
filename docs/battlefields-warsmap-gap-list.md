# Warsmap gap list

**Date:** Sunday, Nov 29, 2026, ET

**Source examined:** [https://warsmap.com/](https://warsmap.com/) (homepage, Learn section, era guides, About, Terms, Sources, and coverage articles). Research only when first written. This file now lives with the Battlefields plan in PR #246.

Nothing in this file is approved work. It is a checklist and a schedule. Build only when Will names the item numbers to start.

## How to read this file

Warsmap is not a set of separate downloadable maps. It is one interactive 3D globe with 7,971 battle, siege and war records from the Bronze Age to today, plus era-filter buttons (Antiquity, Middle Ages, Early modern, 19th century, 1914 onward) and a Learn section of war and battle articles. As of November 2026 Warsmap says 7,922 of those records are built from Wikidata and English Wikipedia, and 49 cards were written by hand.

This list turns that coverage into Global Status layers we do not have yet. Each numbered item is one curated pin layer, in the same pack format as the live WWII Western Front layer, and would be built as its own PR off origin/feat/globalstatus-prod.

Individual Warsmap 'famous battle' articles (Marathon, Cannae, Verdun, Stalingrad, and so on) are not listed as their own layers. They become pins inside the war or theater layer below. Dumping all 7,971 Warsmap records, or a whole era filter, as one layer is not proposed: the existing pack format is built for about 20-30 pins with scrollable cards.

UI rules for every layer: pin cards scroll, have a × close button, and contain no outbound links. Use "Global", not "World", except the existing slogan. Dark slate palette. Layers turn green #12b76a when ON. Credit the public source in plain text on the card.

## Licensing (Warsmap.com)

Do not copy Warsmap's maps, images, text, compiled dataset, design, or code. Their Terms of Use (last updated 12 November 2026) say the design, layout, code and original text belong to Warsmap; you may link to the site freely, but other use needs their permission, except where the third-party licences they name already allow it. Automated bulk copying of the site is not permitted. Their Learn articles, site design and translations are described on the Sources page as theirs; reuse requires contacting them and crediting Warsmap.

Warsmap's own battle facts come from public sources we can use directly: Wikidata names, dates, coordinates and categories (CC0 public domain), and Wikipedia infobox details such as sides, outcome and casualties (CC BY-SA 4.0). For Global Status, pull from those original sources (and from official public histories, the National Archives, the Library of Congress, Wikimedia Commons, US Army CMH, and Naval History and Heritage Command), write our own card text, and host only images we have the right to use, with a plain-text credit and no outbound links. Use Warsmap only as an idea and checklist.

## Layer picker: category and sub-category

Existing HISTORY & ARCHAEOLOGY sub-groups in `globalstatus/extra-layers-registry.js`:

- Ancient Ruins, Castles & Ghost Towns
- Shipwrecks & Maritime History
- Battles, Wars & Conquerors
- Explorers & Expeditions
- Fossil Sites
- Migration & Human History
- Fairs & Olympics
- Cities of the Dead

New sub-groups needed: none.

Every item below reuses the existing group and sub-group:

- **Category:** HISTORY & ARCHAEOLOGY
- **Sub-category:** Battles, Wars & Conquerors

That is the same place as the live American Revolution, Civil War, Alexander, and WWII Western Front layers. No new picker group is required.

## Already on Global Status

Live layers, all in HISTORY & ARCHAEOLOGY / Battles, Wars & Conquerors, data in `globalstatus/layers-data/pack-2.json`, registry keys as below. Each card is currently a one-line summary plus a Wikidata reference, without casualty figures or photos.

### 1. American Revolution Battle Sites

- **Key:** `cp-american-revolution-battle-sites`

25 pins, 1775-1781 (Lexington and Concord through the Siege of Yorktown). Already covers the Warsmap articles for Saratoga and Yorktown. Do not build a second Revolution layer.

### 2. American Civil War Part 1 (1861-1863)

- **Key:** `cp-american-civil-war-part-1`

24 pins, Fort Sumter through Port Hudson, including Antietam, Gettysburg and Vicksburg. Already covers the Warsmap articles for Antietam and Gettysburg. Warsmap reports 546 US records for 1861-1865; we already have a 48-pin curated set across two layers, which is the right scale. Do not add a third Civil War layer unless Will later asks for more pins inside the existing two.

### 3. American Civil War Part 2 (1863-1865)

- **Key:** `cp-american-civil-war-part-2`

24 pins, Fort Wagner through Appomattox Court House.

### 4. Campaigns of Alexander the Great

- **Key:** `cp-campaigns-of-alexander-the-great`

22 pins, from Pella and Chaeronea through Issus, Gaugamela and the Hydaspes. Already covers the Warsmap articles for Issus and Gaugamela. Do not build a second Alexander layer.

### 5. WWII Battles: The Western Front (1939-1945)

- **Key:** `cp-wwii-western-front-battles`

28 pins, Battle of Sedan (May 1940) through the Ruhr Pocket (April 1945), including Dunkirk, the five D-Day beaches, the Falaise Pocket, Market Garden, and the Battle of the Bulge. Already covers the Warsmap articles for the Normandy landings and the Battle of the Bulge. Do not duplicate these pins in a new WWII layer.

Also live, but not in the pack layers (simulator / nuclear history, `globalstatus/sims/nuclear.json`):

### 6. Nuclear history pins

Los Alamos; the Trinity test; Hiroshima (6 August 1945); Nagasaki (9 August 1945); plus nuclear-armed states and NATO nuclear-sharing hosts. Hiroshima and Nagasaki already have death-breakdown text and public-domain photos. A future Pacific theater layer should only cross-reference these, not copy them.

Planned, not built:

### 7. WWII Battles: The Pacific Theater (1941-1945)

Planned in [`docs/battlefields-plan.md`](battlefields-plan.md) (PR #246). About 11 pins. This is still a gap on the live site, so it is item 29 below.

Other HISTORY & ARCHAEOLOGY layers (ruins, shipwrecks, explorers, fossils, trails, fairs) are not battle maps and are not treated as Warsmap duplicates. A few shipwreck pins mention wartime sinkings (Lusitania, Thistlegorm, Yamato, Indianapolis); that is maritime history, not a war-theater layer.

Naming style to follow (live examples):

- WWII Battles: The Western Front (1939-1945)
- American Civil War Part 1 (1861-1863)
- Campaigns of Alexander the Great
- American Revolution Battle Sites

Keys follow `cp-...` in kebab-case, like `cp-wwii-western-front-battles`.

## Numbered gap list

Each numbered item is one curated pin layer, in the same pack format as the live WWII Western Front layer. The list below proposes building each as its own PR off `origin/feat/globalstatus-prod` when Will names the numbers.

### Antiquity

#### 1. Ancient Near East Battles

- **Layer name:** **Ancient Near East Battles (c. 1450-500 BCE)**
- **Key:** `cp-ancient-near-east-battles`
- **Category:** HISTORY & ARCHAEOLOGY
- **Sub-category:** Battles, Wars & Conquerors
- **What it shows:** Key Bronze and Iron Age battles of Egypt, Hatti, Assyria, Babylon and Persia. Warsmap highlights the Battle of Kadesh (c. 1274 BCE) and has about 311 records from before the common era on the globe. This layer would curate the major Near Eastern fights, not dump every ancient pin.
- **Suggested size:** About 15-20 pins (Kadesh and other major, well-located battles).
- **Public data sources:** Wikidata (CC0) for names, dates and coordinates; Wikipedia/Wikimedia summaries written in our own words (facts only; do not paste Warsmap or Wikipedia prose); public-domain or CC images from Wikimedia Commons, the Oriental Institute, and museum collections where the license is clear.
- **Estimated build time:** 2 hours (one PR).

#### 2. Greco-Persian Wars

- **Layer name:** **Greco-Persian Wars (499-449 BCE)**
- **Key:** `cp-greco-persian-wars`
- **Category:** HISTORY & ARCHAEOLOGY
- **Sub-category:** Battles, Wars & Conquerors
- **What it shows:** The Persian invasions of Greece. Warsmap has learn pages for Marathon, Thermopylae and Salamis. Pins for the Ionian Revolt, the two invasions, and the main land and sea battles.
- **Suggested size:** About 15-20 pins.
- **Public data sources:** Wikidata (CC0); our own short cards from standard public histories; Wikimedia Commons / public-domain vase and site photos where licensed.
- **Estimated build time:** 2 hours (one PR).

#### 3. Punic Wars

- **Layer name:** **Punic Wars (264-146 BCE)**
- **Key:** `cp-punic-wars`
- **Category:** HISTORY & ARCHAEOLOGY
- **Sub-category:** Battles, Wars & Conquerors
- **What it shows:** Rome versus Carthage across three wars. Warsmap highlights Cannae and Zama. Include the main Sicilian, Spanish, Italian and North African battles, plus the fall of Carthage.
- **Suggested size:** About 20-25 pins.
- **Public data sources:** Wikidata (CC0); our own cards from public sources ( livius.org-style public histories, US Army CMH background, Wikipedia facts); Wikimedia Commons public-domain maps or site photos if used.
- **Estimated build time:** 2.5 hours (one PR).

#### 4. Roman Republic and Empire Battles

- **Layer name:** **Roman Wars (200 BCE-476 CE)**
- **Key:** `cp-roman-wars`
- **Category:** HISTORY & ARCHAEOLOGY
- **Sub-category:** Battles, Wars & Conquerors
- **What it shows:** Major Roman battles after (and besides) the Punic Wars: late Republic civil wars, the conquest of Gaul, and the late-empire fights Warsmap features (Alesia, Pharsalus, Teutoburg Forest, Adrianople, Catalaunian Plains). Does not duplicate Campaigns of Alexander the Great, which is already live.
- **Suggested size:** About 25-30 pins.
- **Public data sources:** Wikidata (CC0); our own cards; Wikimedia Commons / public-domain site photography.
- **Estimated build time:** 3 hours (one PR).

### Medieval

#### 5. Early Islamic Conquests

- **Layer name:** **Early Islamic Conquests (622-750)**
- **Key:** `cp-early-islamic-conquests`
- **Category:** HISTORY & ARCHAEOLOGY
- **Sub-category:** Battles, Wars & Conquerors
- **What it shows:** From the lifetime of Muhammad through the Umayyad expansion into North Africa and Iberia. Warsmap learn pages: Badr, Yarmouk, al-Qadisiyyah, Karbala, and Tours (732).
- **Suggested size:** About 15-20 pins.
- **Public data sources:** Wikidata (CC0); our own short, careful cards from standard public histories; Wikimedia Commons only where the license is clearly public domain or CC and reuse is allowed. No outbound links on cards.
- **Estimated build time:** 2 hours (one PR).

#### 6. Medieval Battles of Britain

- **Layer name:** **Medieval Battles of Britain (1066-1485)**
- **Key:** `cp-medieval-battles-of-britain`
- **Category:** HISTORY & ARCHAEOLOGY
- **Sub-category:** Battles, Wars & Conquerors
- **What it shows:** Norman Conquest through the Wars of the Roses. Warsmap highlights Hastings, Bannockburn and Bosworth Field. A curated British set, not every skirmish.
- **Suggested size:** About 20-25 pins.
- **Public data sources:** Wikidata (CC0); UK public histories and Historic England / battlefield-register facts; Wikimedia Commons / public-domain images.
- **Estimated build time:** 2 hours (one PR).

#### 7. The Crusades

- **Layer name:** **The Crusades (1095-1291)**
- **Key:** `cp-the-crusades`
- **Category:** HISTORY & ARCHAEOLOGY
- **Sub-category:** Battles, Wars & Conquerors
- **What it shows:** The main Crusader campaigns in the Levant and related battles. Warsmap highlights Hattin, plus earlier and later Near Eastern fights such as Dandanaqan that can sit in this or the Islamic-conquest / Seljuk set as chronology requires. Keep the layer focused on the numbered Crusades and the Kingdom of Jerusalem period.
- **Suggested size:** About 20-25 pins.
- **Public data sources:** Wikidata (CC0); our own cards from public sources; Wikimedia Commons public-domain or CC images.
- **Estimated build time:** 2.5 hours (one PR).

#### 8. Mongol Empire Campaigns

- **Layer name:** **Mongol Empire Campaigns (1206-1405)**
- **Key:** `cp-mongol-empire-campaigns`
- **Category:** HISTORY & ARCHAEOLOGY
- **Sub-category:** Battles, Wars & Conquerors
- **What it shows:** The principal Mongol and Timurid-era battles Warsmap points to, including Mohi, the Siege of Baghdad (1258), Ain Jalut and Kulikovo, plus a few other well-documented campaigns in China, Central Asia and Eastern Europe.
- **Suggested size:** About 20-25 pins.
- **Public data sources:** Wikidata (CC0); our own cards; Wikimedia Commons / public-domain images.
- **Estimated build time:** 2.5 hours (one PR).

#### 9. Hundred Years' War

- **Layer name:** **Hundred Years' War (1337-1453)**
- **Key:** `cp-hundred-years-war`
- **Category:** HISTORY & ARCHAEOLOGY
- **Sub-category:** Battles, Wars & Conquerors
- **What it shows:** England and France, 1337-1453. Warsmap highlights Crecy, Agincourt and the Siege of Orleans. Curate the major field battles and sieges, including the French recovery under Joan of Arc and the war's end.
- **Suggested size:** About 20-25 pins.
- **Public data sources:** Wikidata (CC0); our own cards; Wikimedia Commons / public-domain images (French and British public collections).
- **Estimated build time:** 2.5 hours (one PR).

#### 10. Rise of the Ottoman Empire

- **Layer name:** **Rise of the Ottoman Empire (1071-1453)**
- **Key:** `cp-rise-of-the-ottoman-empire`
- **Category:** HISTORY & ARCHAEOLOGY
- **Sub-category:** Battles, Wars & Conquerors
- **What it shows:** From Manzikert and Myriokephalon through the Ottoman rise in the Balkans to the Fall of Constantinople. Warsmap highlights Kosovo (1389), Nicopolis, Ankara (1402), Varna, Otlukbeli and Constantinople (1453). Warsmap also notes 331 Ottoman-side records on its globe (1317-1920) plus hand-written cards; we would curate the key pre-1453 pins only, written ourselves from public sources.
- **Suggested size:** About 25-30 pins.
- **Public data sources:** Wikidata (CC0); our own cards; Wikimedia Commons / public-domain images. Do not copy Warsmap's hand-written Ottoman cards.
- **Estimated build time:** 3 hours (one PR).

### Early modern

#### 11. Ottoman Wars of Expansion

- **Layer name:** **Ottoman Wars of Expansion (1453-1683)**
- **Key:** `cp-ottoman-wars-of-expansion`
- **Category:** HISTORY & ARCHAEOLOGY
- **Sub-category:** Battles, Wars & Conquerors
- **What it shows:** The post-conquest expansion Warsmap features: Chaldiran, Marj Dabiq, Ridaniya, the Siege of Rhodes (1522), Mohacs, Preveza, Szigetvar, Lepanto and the Siege of Vienna (1683). Complements the rise-of-the-empire layer and stops at Vienna 1683.
- **Suggested size:** About 25-30 pins.
- **Public data sources:** Wikidata (CC0); our own cards; Wikimedia Commons / public-domain images.
- **Estimated build time:** 3 hours (one PR).

#### 12. Early Modern Battles of Asia

- **Layer name:** **Early Modern Battles of Asia (1526-1757)**
- **Key:** `cp-early-modern-battles-of-asia`
- **Category:** HISTORY & ARCHAEOLOGY
- **Sub-category:** Battles, Wars & Conquerors
- **What it shows:** A curated Asian set for wars Warsmap highlights in this era: the First Battle of Panipat, Sekigahara, and Plassey, plus a modest number of other well-documented Mughal, Japanese and East/South Asian battles of the same centuries (for example the Imjin War) so the layer is not only three pins.
- **Suggested size:** About 15-20 pins.
- **Public data sources:** Wikidata (CC0); our own cards; Wikimedia Commons / public-domain or clearly CC images.
- **Estimated build time:** 2 hours (one PR).

#### 13. Thirty Years' War

- **Layer name:** **Thirty Years' War (1618-1648)**
- **Key:** `cp-thirty-years-war`
- **Category:** HISTORY & ARCHAEOLOGY
- **Sub-category:** Battles, Wars & Conquerors
- **What it shows:** The major Central European war of the early 17th century. Warsmap has no dedicated learn article, but these battles sit on its globe in the Early modern filter. A curated set of the main battles and sieges (White Mountain, Breitenfeld, Lutzen, Rocroi, Prague, Westphalia context).
- **Suggested size:** About 20-25 pins.
- **Public data sources:** Wikidata (CC0); our own cards from public histories; Wikimedia Commons / public-domain images.
- **Estimated build time:** 2.5 hours (one PR).

#### 14. British Civil Wars and Jacobite Risings

- **Layer name:** **British Civil Wars and Jacobite Risings (1642-1746)**
- **Key:** `cp-british-civil-wars-and-jacobite-risings`
- **Category:** HISTORY & ARCHAEOLOGY
- **Sub-category:** Battles, Wars & Conquerors
- **What it shows:** English Civil Wars through Culloden. Warsmap highlights Culloden; the same layer should also carry the main 1640s field battles and the 1715/1745 risings so it is a coherent British early-modern set. Does not overlap the already-live American Revolution layer.
- **Suggested size:** About 20-25 pins.
- **Public data sources:** Wikidata (CC0); UK public histories; Wikimedia Commons / public-domain images (NRS, NPG, and similar where licensed).
- **Estimated build time:** 2 hours (one PR).

#### 15. Great Northern War

- **Layer name:** **Great Northern War (1700-1721)**
- **Key:** `cp-great-northern-war`
- **Category:** HISTORY & ARCHAEOLOGY
- **Sub-category:** Battles, Wars & Conquerors
- **What it shows:** Sweden, Russia and the Baltic. Warsmap highlights Poltava (1709). Curate the main campaigns (Narva, Poltava, the Finnish and German theaters, the war's end).
- **Suggested size:** About 15-20 pins.
- **Public data sources:** Wikidata (CC0); our own cards; Wikimedia Commons / public-domain images.
- **Estimated build time:** 2 hours (one PR).

#### 16. Seven Years' War

- **Layer name:** **Seven Years' War (1756-1763)**
- **Key:** `cp-seven-years-war`
- **Category:** HISTORY & ARCHAEOLOGY
- **Sub-category:** Battles, Wars & Conquerors
- **What it shows:** The first truly global 18th-century war: Europe, North America (French and Indian War), the Caribbean and India. Warsmap has no dedicated article, but the fights appear on the Early modern / late-18th-century globe. Do not duplicate American Revolution pins, which start in 1775.
- **Suggested size:** About 25-30 pins.
- **Public data sources:** Wikidata (CC0); our own cards; Library of Congress and Wikimedia Commons public-domain maps and prints.
- **Estimated build time:** 2.5 hours (one PR).

### Nineteenth century

#### 17. French Revolutionary and Napoleonic Wars

- **Layer name:** **Napoleonic Wars (1792-1815)**
- **Key:** `cp-napoleonic-wars`
- **Category:** HISTORY & ARCHAEOLOGY
- **Sub-category:** Battles, Wars & Conquerors
- **What it shows:** From the French Revolutionary campaigns through Waterloo. Warsmap has a full war page and says its dataset holds 491 records dated 1803-1815 (busiest year 1809; 131 in the Iberian Peninsula 1808-1814). Featured articles: the Pyramids (1798), Trafalgar, Austerlitz, Borodino, Leipzig and Waterloo. We would curate about 25-30 key pins, including the Peninsular War, not import all 491 records.
- **Suggested size:** About 25-30 pins, slightly richer cards (outcome and published casualty ranges).
- **Public data sources:** Wikidata (CC0); our own cards from public sources (Wikipedia facts, British and French official histories, Napoleonic battlefield monographs that are public domain); Wikimedia Commons / National Archives / Library of Congress public-domain art and prints.
- **Estimated build time:** 4 hours (one PR).

#### 18. War of 1812

- **Layer name:** **War of 1812 (1812-1815)**
- **Key:** `cp-war-of-1812`
- **Category:** HISTORY & ARCHAEOLOGY
- **Sub-category:** Battles, Wars & Conquerors
- **What it shows:** The American-British war contemporaneous with the later Napoleonic years. Not a Warsmap learn-page war, but it appears on the globe. Keep it a separate layer so it does not get lost inside the European Napoleonic set. Do not reuse American Revolution pins.
- **Suggested size:** About 20-25 pins.
- **Public data sources:** Wikidata (CC0); US and Canadian public military histories (US Army CMH, Parks Canada); Library of Congress / Wikimedia Commons public-domain images.
- **Estimated build time:** 2 hours (one PR).

#### 19. Texas Revolution

- **Layer name:** **Texas Revolution (1835-1836)**
- **Key:** `cp-texas-revolution`
- **Category:** HISTORY & ARCHAEOLOGY
- **Sub-category:** Battles, Wars & Conquerors
- **What it shows:** Warsmap highlights the Alamo. A small, complete layer: Gonzales, the Alamo, Goliad, San Jacinto and the other main 1835-1836 actions.
- **Suggested size:** About 8-12 pins.
- **Public data sources:** Wikidata (CC0); Texas public historical records; Library of Congress / Wikimedia Commons public-domain images.
- **Estimated build time:** 1.5 hours (one PR).

#### 20. Mexican-American War

- **Layer name:** **Mexican-American War (1846-1848)**
- **Key:** `cp-mexican-american-war`
- **Category:** HISTORY & ARCHAEOLOGY
- **Sub-category:** Battles, Wars & Conquerors
- **What it shows:** The 1846-1848 war, which sits on Warsmap's 19th-century filter but has no dedicated learn page. Palo Alto through the capture of Mexico City, plus the California and New Mexico campaigns.
- **Suggested size:** About 15-20 pins.
- **Public data sources:** Wikidata (CC0); US Army CMH and public US/Mexican histories; Library of Congress / Wikimedia Commons public-domain images.
- **Estimated build time:** 2 hours (one PR).

#### 21. Crimean War

- **Layer name:** **Crimean War (1853-1856)**
- **Key:** `cp-crimean-war`
- **Category:** HISTORY & ARCHAEOLOGY
- **Sub-category:** Battles, Wars & Conquerors
- **What it shows:** Named on Warsmap's 19th-century further-reading list. Alma, Balaclava, Inkerman, the Siege of Sevastopol and the related Baltic and Caucasus actions.
- **Suggested size:** About 15-20 pins.
- **Public data sources:** Wikidata (CC0); public official histories; Wikimedia Commons / public-domain Roger Fenton-era photography and prints.
- **Estimated build time:** 2 hours (one PR).

#### 22. Franco-Prussian War

- **Layer name:** **Franco-Prussian War (1870-1871)**
- **Key:** `cp-franco-prussian-war`
- **Category:** HISTORY & ARCHAEOLOGY
- **Sub-category:** Battles, Wars & Conquerors
- **What it shows:** Warsmap highlights the Battle of Sedan (1870) and lists the war in its 19th-century guide. Curate the main 1870-1871 battles and the Siege of Paris. This is not the WWII Battle of Sedan already on the Western Front layer.
- **Suggested size:** About 15-20 pins.
- **Public data sources:** Wikidata (CC0); our own cards; Wikimedia Commons / public-domain images.
- **Estimated build time:** 2 hours (one PR).

#### 23. Plains Wars Battle Sites

- **Layer name:** **Plains Wars Battle Sites (1866-1890)**
- **Key:** `cp-plains-wars-battle-sites`
- **Category:** HISTORY & ARCHAEOLOGY
- **Sub-category:** Battles, Wars & Conquerors
- **What it shows:** Warsmap highlights the Little Bighorn (1876). A curated layer of the major Plains Wars battles and related sites, written carefully from public sources. Does not overlap the already-live Civil War layers.
- **Suggested size:** About 20-25 pins.
- **Public data sources:** Wikidata (CC0); US public histories (NPS, US Army CMH); Library of Congress / Wikimedia Commons public-domain images. Own-written, careful summaries.
- **Estimated build time:** 2 hours (one PR).

#### 24. Russo-Turkish War (1877-1878)

- **Layer name:** **Russo-Turkish War (1877-1878)**
- **Key:** `cp-russo-turkish-war-1877`
- **Category:** HISTORY & ARCHAEOLOGY
- **Sub-category:** Battles, Wars & Conquerors
- **What it shows:** Warsmap highlights the Siege of Plevna. Curate the main 1877-1878 battles in the Balkans and the Caucasus.
- **Suggested size:** About 15-20 pins.
- **Public data sources:** Wikidata (CC0); our own cards; Wikimedia Commons / public-domain images.
- **Estimated build time:** 2 hours (one PR).

#### 25. Spanish-American War

- **Layer name:** **Spanish-American War (1898)**
- **Key:** `cp-spanish-american-war`
- **Category:** HISTORY & ARCHAEOLOGY
- **Sub-category:** Battles, Wars & Conquerors
- **What it shows:** A short, well-documented 1898 war on the 19th-century / early-modern-to-1914 globe: Manila Bay, Cuba (San Juan Hill, Santiago) and Puerto Rico. No Warsmap learn article, but a clean fit for the same pin format.
- **Suggested size:** About 12-15 pins.
- **Public data sources:** Wikidata (CC0); US Army CMH and Naval History and Heritage Command; Library of Congress / National Archives public-domain photos.
- **Estimated build time:** 1.5 hours (one PR).

### World War I

#### 26. WWI Western Front

- **Layer name:** **WWI Battles: The Western Front (1914-1918)**
- **Key:** `cp-wwi-western-front-battles`
- **Category:** HISTORY & ARCHAEOLOGY
- **Sub-category:** Battles, Wars & Conquerors
- **What it shows:** The trench war from the Marne to the 1918 offensives. Warsmap's WWI page reports 433 records dated 1914-1918 (318 in Europe) and features Verdun and the Somme. This is a new layer; it is not the already-live WWII Western Front layer. Curate about 25-30 key battles (Marne, Ypres, Verdun, Somme, Passchendaele, Kaiserschlacht, Meuse-Argonne), not all 318 European records.
- **Suggested size:** About 25-30 pins.
- **Public data sources:** Wikidata (CC0); our own cards from public sources (Wikipedia facts, official British, French, US and German histories, US Army CMH); Imperial War Museums / National Archives / Wikimedia Commons public-domain photographs. Do not copy Warsmap text or images.
- **Estimated build time:** 3 hours (one PR).

#### 27. WWI Eastern Front

- **Layer name:** **WWI Battles: The Eastern Front (1914-1918)**
- **Key:** `cp-wwi-eastern-front-battles`
- **Category:** HISTORY & ARCHAEOLOGY
- **Sub-category:** Battles, Wars & Conquerors
- **What it shows:** The more mobile eastern war. Warsmap highlights Tannenberg and describes the 1914-1917 campaigns in East Prussia, Galicia, Poland, the Brusilov Offensive, Serbia and Romania.
- **Suggested size:** About 20-25 pins.
- **Public data sources:** Wikidata (CC0); our own cards from public official histories; Wikimedia Commons / public-domain photographs.
- **Estimated build time:** 3 hours (one PR).

#### 28. WWI Ottoman Fronts

- **Layer name:** **WWI Battles: The Ottoman Fronts (1914-1918)**
- **Key:** `cp-wwi-ottoman-fronts`
- **Category:** HISTORY & ARCHAEOLOGY
- **Sub-category:** Battles, Wars & Conquerors
- **What it shows:** Gallipoli, the Caucasus, Mesopotamia, Sinai and Palestine. Warsmap reports 93 records in Anatolia, the Caucasus and the Middle East for 1914-1918, including 19 around the Gallipoli peninsula, and has learn pages for Sarikamish, Gallipoli, the Siege of Kut and Megiddo (1918). Curate the key campaigns into one theater layer.
- **Suggested size:** About 25-30 pins.
- **Public data sources:** Wikidata (CC0); our own cards from public sources (official Australian, British, Ottoman/Turkish and US histories, AWM, US Army CMH); public-domain photographs from AWM, IWM, National Archives and Wikimedia Commons.
- **Estimated build time:** 3 hours (one PR).

### World War II

#### 29. WWII Pacific Theater

- **Layer name:** **WWII Battles: The Pacific Theater (1941-1945)**
- **Key:** `cp-wwii-pacific-theater-battles`
- **Category:** HISTORY & ARCHAEOLOGY
- **Sub-category:** Battles, Wars & Conquerors
- **What it shows:** Already planned, not yet built, in [`docs/battlefields-plan.md`](battlefields-plan.md) (PR #246). About 11 first-batch pins: Pearl Harbor, Wake Island, Coral Sea, Midway, Guadalcanal, Saipan, Iwo Jima, Okinawa, short cross-reference pins for Hiroshima and Nagasaki (do not duplicate the nuclear history cards), and the Japanese surrender. Warsmap has learn pages for Pearl Harbor, Midway, Iwo Jima and Okinawa, and reports 171 Asia/Pacific records dated 1937-1945. Optional extras later: Philippine Sea, Leyte Gulf, Tarawa, Peleliu, Bataan/Corregidor, Burma.
- **Suggested size:** About 11 pins in the first batch, with richer cards (outcome, casualty ranges, public-domain photos).
- **Public data sources:** Wikidata (CC0); US Naval History and Heritage Command, US Army CMH, National Archives, Library of Congress; our own card text. Use Warsmap and the earlier Esri story map only as a checklist, never as a source to copy.
- **Estimated build time:** 5 hours (one PR).

#### 30. WWII Eastern Front

- **Layer name:** **WWII Battles: The Eastern Front (1941-1945)**
- **Key:** `cp-wwii-eastern-front-battles`
- **Category:** HISTORY & ARCHAEOLOGY
- **Sub-category:** Battles, Wars & Conquerors
- **What it shows:** The largest WWII gap on Global Status. Warsmap reports 611 records dated 1939-1945, of which 406 are in Europe and 150 on the Eastern Front, and features Leningrad, Moscow, Stalingrad, Kursk and Berlin. Curate the key 1941-1945 campaigns (Barbarossa, Moscow, Leningrad, Stalingrad, Kursk, Bagration, Warsaw, Berlin), not all 150 records.
- **Suggested size:** About 25-30 pins, slightly richer cards.
- **Public data sources:** Wikidata (CC0); our own cards from public sources (Wikipedia facts, official US, Soviet/Russian and German histories, US Army CMH); National Archives / Wikimedia Commons public-domain photographs.
- **Estimated build time:** 4 hours (one PR).

#### 31. WWII North Africa and the Mediterranean

- **Layer name:** **WWII Battles: North Africa and the Mediterranean (1940-1945)**
- **Key:** `cp-wwii-north-africa-mediterranean`
- **Category:** HISTORY & ARCHAEOLOGY
- **Sub-category:** Battles, Wars & Conquerors
- **What it shows:** The desert war and the Italian / Mediterranean campaign. Warsmap highlights El Alamein. Include Operation Compass, Tobruk, Gazala, El Alamein, Torch, Tunisia, Sicily, Salerno, Anzio, Monte Cassino and the Gothic Line.
- **Suggested size:** About 20-25 pins.
- **Public data sources:** Wikidata (CC0); our own cards; US Army CMH, British official histories, Naval History and Heritage Command; National Archives / Wikimedia Commons public-domain photographs.
- **Estimated build time:** 3 hours (one PR).

#### 32. WWII Britain and the Atlantic

- **Layer name:** **WWII Battles: Britain and the Atlantic (1939-1945)**
- **Key:** `cp-wwii-britain-and-the-atlantic`
- **Category:** HISTORY & ARCHAEOLOGY
- **Sub-category:** Battles, Wars & Conquerors
- **What it shows:** Warsmap highlights the Battle of Britain. A compact layer for the air war over Britain and the Battle of the Atlantic (key ports, convoy actions and U-boat landmarks that can be honestly pinned). Dunkirk is already on the WWII Western Front layer, so do not duplicate it.
- **Suggested size:** About 15-20 pins.
- **Public data sources:** Wikidata (CC0); our own cards; IWM, The National Archives (UK), Naval History and Heritage Command, US Army CMH; public-domain photographs.
- **Estimated build time:** 2.5 hours (one PR).

#### 33. WWII China-Burma-India

- **Layer name:** **WWII Battles: China-Burma-India (1937-1945)**
- **Key:** `cp-wwii-china-burma-india`
- **Category:** HISTORY & ARCHAEOLOGY
- **Sub-category:** Battles, Wars & Conquerors
- **What it shows:** The Sino-Japanese war and the Burma/India campaigns, which Warsmap counts inside its 171 Asia/Pacific records for 1937-1945 but does not give a separate learn page. A theater layer beside Pacific, not a duplicate of it: Marco Polo Bridge, Shanghai, Nanjing (context pin, careful wording), Wuhan, Changsha, Kohima and Imphal, Myitkyina, the Ledo/Burma Road, and related actions.
- **Suggested size:** About 20-25 pins.
- **Public data sources:** Wikidata (CC0); our own cards from public official histories (US Army CMH CBI series, official British and Chinese public histories); National Archives / Wikimedia Commons public-domain photographs. Careful, own-written text.
- **Estimated build time:** 3 hours (one PR).

### Modern (after 1918)

#### 34. Turkish War of Independence

- **Layer name:** **Turkish War of Independence (1919-1922)**
- **Key:** `cp-turkish-war-of-independence`
- **Category:** HISTORY & ARCHAEOLOGY
- **Sub-category:** Battles, Wars & Conquerors
- **What it shows:** Warsmap has a full war page and related articles for Inonu, Sakarya and the Great Offensive / Dumlupinar. It reports only 13 geolocated Anatolia records for 1919-1922 (Wikidata is thin here) and notes that Inonu is not a geolocated record in their dataset. We can still build a solid ~15-pin layer from public sources, including the battles Warsmap had to add by hand.
- **Suggested size:** About 12-18 pins.
- **Public data sources:** Wikidata (CC0) where coordinates exist; Wikipedia/Wikimedia facts written in our own words; public Turkish and Greek official histories and public-domain images. Do not copy Warsmap's hand-written cards.
- **Estimated build time:** 2 hours (one PR).

#### 35. Russian Civil War

- **Layer name:** **Russian Civil War (1917-1922)**
- **Key:** `cp-russian-civil-war`
- **Category:** HISTORY & ARCHAEOLOGY
- **Sub-category:** Battles, Wars & Conquerors
- **What it shows:** The 1917-1922 civil war and the related intervention campaigns, which appear on Warsmap's 1914-onward globe but have no dedicated learn page. Curate the main fronts (Petrograd, the Don, Siberia, Poland 1920, the Crimea).
- **Suggested size:** About 25-30 pins.
- **Public data sources:** Wikidata (CC0); our own cards from public histories; Wikimedia Commons / public-domain photographs.
- **Estimated build time:** 3 hours (one PR).

#### 36. Spanish Civil War

- **Layer name:** **Spanish Civil War (1936-1939)**
- **Key:** `cp-spanish-civil-war`
- **Category:** HISTORY & ARCHAEOLOGY
- **Sub-category:** Battles, Wars & Conquerors
- **What it shows:** A major interwar conflict on the 1914-onward globe with no Warsmap learn article. Curate the main battles and sieges (Madrid, Jarama, Brunete, Teruel, Ebro, the fall of Catalonia).
- **Suggested size:** About 20-25 pins.
- **Public data sources:** Wikidata (CC0); our own cards; Wikimedia Commons / public-domain or clearly CC photographs.
- **Estimated build time:** 2.5 hours (one PR).

#### 37. Korean War

- **Layer name:** **Korean War (1950-1953)**
- **Key:** `cp-korean-war`
- **Category:** HISTORY & ARCHAEOLOGY
- **Sub-category:** Battles, Wars & Conquerors
- **What it shows:** Warsmap has a full war page. Near its map point it reports 74 other battles within 500 km for 1950-1953. Curate the key campaign pins: the Pusan Perimeter, Inchon, the capture and recapture of Seoul, the Chongchon / Chosin, the stalemate battles (Imjin, Bloody Ridge, Heartbreak Ridge), and the armistice at Panmunjom.
- **Suggested size:** About 25-30 pins.
- **Public data sources:** Wikidata (CC0); US Army CMH Korean War series, official ROK and other public histories; National Archives / Wikimedia Commons public-domain photographs. Do not copy Warsmap text.
- **Estimated build time:** 3 hours (one PR).

#### 38. First Indochina War

- **Layer name:** **First Indochina War (1946-1954)**
- **Key:** `cp-first-indochina-war`
- **Category:** HISTORY & ARCHAEOLOGY
- **Sub-category:** Battles, Wars & Conquerors
- **What it shows:** Warsmap has a learn page for Dien Bien Phu. A compact layer for the 1946-1954 war so Dien Bien Phu is not an orphan pin, including Hanoi, Hoa Binh, Na San and the final campaign.
- **Suggested size:** About 12-18 pins.
- **Public data sources:** Wikidata (CC0); our own cards from public official histories; Wikimedia Commons / public-domain or clearly CC images.
- **Estimated build time:** 2 hours (one PR).

#### 39. Vietnam War

- **Layer name:** **Vietnam War (1955-1975)**
- **Key:** `cp-vietnam-war`
- **Category:** HISTORY & ARCHAEOLOGY
- **Sub-category:** Battles, Wars & Conquerors
- **What it shows:** Warsmap has a full war page and reports 46 other battles within 500 km for 1955-1975 near its map point. Curate the key actions (Ia Drang, Khe Sanh, Tet, Hue, the air campaigns' identifiable sites, Lam Son 719, the 1972 and 1975 offensives, the fall of Saigon), not every engagement.
- **Suggested size:** About 25-30 pins.
- **Public data sources:** Wikidata (CC0); US Army CMH Vietnam series, official public histories; National Archives / Wikimedia Commons public-domain photographs. Own-written cards; do not copy Warsmap.
- **Estimated build time:** 3 hours (one PR).

#### 40. Chinese Civil War

- **Layer name:** **Chinese Civil War (1927-1949)**
- **Key:** `cp-chinese-civil-war`
- **Category:** HISTORY & ARCHAEOLOGY
- **Sub-category:** Battles, Wars & Conquerors
- **What it shows:** The long civil war, including the 1945-1949 endgame, on Warsmap's 1914-onward globe with no dedicated learn page. Curate the major campaigns (Nanchang, the Encirclement Campaigns, the Long March waypoints, the 1946-1949 northeast and Huaihai campaigns, the fall of the mainland).
- **Suggested size:** About 20-25 pins.
- **Public data sources:** Wikidata (CC0); our own cards from public histories; Wikimedia Commons / public-domain or clearly CC images.
- **Estimated build time:** 3 hours (one PR).

#### 41. Arab-Israeli Wars

- **Layer name:** **Arab-Israeli Wars (1948-1973)**
- **Key:** `cp-arab-israeli-wars`
- **Category:** HISTORY & ARCHAEOLOGY
- **Sub-category:** Battles, Wars & Conquerors
- **What it shows:** The conventional wars of 1948, 1956, 1967 and 1973, which appear on the 1914-onward globe. One layer with clearly dated pins, not a live-current-events layer. Warsmap itself says it is a history tool and does not provide live coverage of current conflicts; we should follow that same limit.
- **Suggested size:** About 25-30 pins.
- **Public data sources:** Wikidata (CC0); our own careful cards from public official and standard histories; Wikimedia Commons only where the license is clear. No live / current-war coverage.
- **Estimated build time:** 3 hours (one PR).

#### 42. Iran-Iraq War

- **Layer name:** **Iran-Iraq War (1980-1988)**
- **Key:** `cp-iran-iraq-war`
- **Category:** HISTORY & ARCHAEOLOGY
- **Sub-category:** Battles, Wars & Conquerors
- **What it shows:** Warsmap has a full war page for the 1980-1988 war. Curate the main operations (the 1980 invasion, Khorramshahr, Basra, the tanker war's pin-able actions, the 1988 endgame). Keep C and casualty presentation in line with public-education, already-published figures only.
- **Suggested size:** About 15-20 pins.
- **Public data sources:** Wikidata (CC0); our own cards from public standard histories; Wikimedia Commons only where the license is clear.
- **Estimated build time:** 2.5 hours (one PR).

#### 43. Soviet-Afghan War

- **Layer name:** **Soviet-Afghan War (1979-1989)**
- **Key:** `cp-soviet-afghan-war`
- **Category:** HISTORY & ARCHAEOLOGY
- **Sub-category:** Battles, Wars & Conquerors
- **What it shows:** On the 1914-onward globe with no Warsmap learn article. A curated historical layer of the main campaigns and places, not a current-events layer.
- **Suggested size:** About 15-20 pins.
- **Public data sources:** Wikidata (CC0); our own cards from public histories; Wikimedia Commons only where the license is clear.
- **Estimated build time:** 2 hours (one PR).

#### 44. Falklands War

- **Layer name:** **Falklands War (1982)**
- **Key:** `cp-falklands-war`
- **Category:** HISTORY & ARCHAEOLOGY
- **Sub-category:** Battles, Wars & Conquerors
- **What it shows:** A short, well-documented 1982 campaign on the modern globe: the landings, Goose Green, Mount Longdon, Wireless Ridge, Stanley, and the main naval losses that can be honestly located.
- **Suggested size:** About 10-15 pins.
- **Public data sources:** Wikidata (CC0); official British public histories and US/UK public records; Wikimedia Commons / public-domain or Crown-copyright-expired / clearly licensed images.
- **Estimated build time:** 1.5 hours (one PR).

#### 45. Gulf War

- **Layer name:** **Gulf War (1990-1991)**
- **Key:** `cp-gulf-war-1991`
- **Category:** HISTORY & ARCHAEOLOGY
- **Sub-category:** Battles, Wars & Conquerors
- **What it shows:** The 1990-1991 Gulf War only (Desert Shield / Desert Storm), which appears on the modern globe. Not later Iraq or current conflicts. Curate the invasion of Kuwait, the air campaign's identifiable sites, the ground offensive and the ceasefire.
- **Suggested size:** About 15-20 pins.
- **Public data sources:** Wikidata (CC0); official US public histories (US Army CMH, official DOD historical studies); National Archives / Wikimedia Commons public-domain photographs. Historical only.
- **Estimated build time:** 2 hours (one PR).

#### 46. Wars of Yugoslav Succession

- **Layer name:** **Wars of Yugoslav Succession (1991-1999)**
- **Key:** `cp-wars-of-yugoslav-succession`
- **Category:** HISTORY & ARCHAEOLOGY
- **Sub-category:** Battles, Wars & Conquerors
- **What it shows:** The 1990s wars in Slovenia, Croatia, Bosnia and Kosovo, which appear on the 1914-onward globe. A careful historical pin layer of major operations and sieges (Vukovar, Sarajevo, Srebrenica, Operation Storm, the 1999 campaign). Public-education history only; no current-conflict coverage.
- **Suggested size:** About 20-25 pins.
- **Public data sources:** Wikidata (CC0); our own careful cards from public official and ICTY/public historical records already in the open; Wikimedia Commons only where the license is clear.
- **Estimated build time:** 2.5 hours (one PR).

### Just before the First World War

#### 47. Russo-Japanese War

- **Layer name:** **Russo-Japanese War (1904-1905)**
- **Key:** `cp-russo-japanese-war`
- **Category:** HISTORY & ARCHAEOLOGY
- **Sub-category:** Battles, Wars & Conquerors
- **What it shows:** The 1904-1905 war, which sits on Warsmap's late-19th / pre-1914 globe (Port Arthur, Mukden, Tsushima). A compact, well-documented layer and a useful bridge into the 20th century.
- **Suggested size:** About 15-20 pins.
- **Public data sources:** Wikidata (CC0); our own cards; official public histories; Wikimedia Commons / public-domain photographs and prints.
- **Estimated build time:** 2 hours (one PR).

#### 48. Balkan Wars

- **Layer name:** **Balkan Wars (1912-1913)**
- **Key:** `cp-balkan-wars`
- **Category:** HISTORY & ARCHAEOLOGY
- **Sub-category:** Battles, Wars & Conquerors
- **What it shows:** The 1912-1913 wars that immediately precede the First World War and appear on the globe. Useful context for the WWI Ottoman and Eastern layers, kept as its own short layer.
- **Suggested size:** About 15-20 pins.
- **Public data sources:** Wikidata (CC0); our own cards from public histories; Wikimedia Commons / public-domain images.
- **Estimated build time:** 2 hours (one PR).

## Proposed individual-build timeline

Each item is its own PR, branched off `origin/feat/globalstatus-prod`. One feature per branch. Hours are working hours, not calendar time. A standard ~20-30 pin pack layer is about 1-3 hours; richer cards (outcomes, casualty ranges, public-domain photos), as planned for the Pacific layer, take longer. After the first WWII/WWI theater lands, later theaters reuse the same registry, pack, loader and card pattern.

### Phase 1 — Highest-value world-war theater gaps

The theaters Global Status is missing, including the Pacific layer already planned in PR #246.

Phase hours: 26.5. Cumulative: 26.5 hours.

- **30.** WWII Battles: The Eastern Front (1941-1945) — 4 h
- **29.** WWII Battles: The Pacific Theater (1941-1945) — 5 h
- **26.** WWI Battles: The Western Front (1914-1918) — 3 h
- **28.** WWI Battles: The Ottoman Fronts (1914-1918) — 3 h
- **31.** WWII Battles: North Africa and the Mediterranean (1940-1945) — 3 h
- **27.** WWI Battles: The Eastern Front (1914-1918) — 3 h
- **32.** WWII Battles: Britain and the Atlantic (1939-1945) — 2.5 h
- **33.** WWII Battles: China-Burma-India (1937-1945) — 3 h

### Phase 2 — Other Warsmap featured wars of the 19th-20th centuries

Wars Warsmap gives a full Learn page (or a close companion page), minus the Civil War / Revolution / Alexander sets we already have.

Phase hours: 16.5. Cumulative: 43 hours.

- **17.** Napoleonic Wars (1792-1815) — 4 h
- **37.** Korean War (1950-1953) — 3 h
- **39.** Vietnam War (1955-1975) — 3 h
- **38.** First Indochina War (1946-1954) — 2 h
- **34.** Turkish War of Independence (1919-1922) — 2 h
- **42.** Iran-Iraq War (1980-1988) — 2.5 h

### Phase 3 — Antiquity (beyond Alexander, which is already live)

Phase hours: 9.5. Cumulative: 52.5 hours.

- **2.** Greco-Persian Wars (499-449 BCE) — 2 h
- **3.** Punic Wars (264-146 BCE) — 2.5 h
- **4.** Roman Wars (200 BCE-476 CE) — 3 h
- **1.** Ancient Near East Battles (c. 1450-500 BCE) — 2 h

### Phase 4 — Medieval

Phase hours: 14.5. Cumulative: 67 hours.

- **7.** The Crusades (1095-1291) — 2.5 h
- **9.** Hundred Years' War (1337-1453) — 2.5 h
- **10.** Rise of the Ottoman Empire (1071-1453) — 3 h
- **8.** Mongol Empire Campaigns (1206-1405) — 2.5 h
- **5.** Early Islamic Conquests (622-750) — 2 h
- **6.** Medieval Battles of Britain (1066-1485) — 2 h

### Phase 5 — Early modern

Phase hours: 14. Cumulative: 81 hours.

- **11.** Ottoman Wars of Expansion (1453-1683) — 3 h
- **13.** Thirty Years' War (1618-1648) — 2.5 h
- **16.** Seven Years' War (1756-1763) — 2.5 h
- **12.** Early Modern Battles of Asia (1526-1757) — 2 h
- **14.** British Civil Wars and Jacobite Risings (1642-1746) — 2 h
- **15.** Great Northern War (1700-1721) — 2 h

### Phase 6 — Nineteenth century additions (Civil War already live)

Phase hours: 17. Cumulative: 98 hours.

- **21.** Crimean War (1853-1856) — 2 h
- **22.** Franco-Prussian War (1870-1871) — 2 h
- **23.** Plains Wars Battle Sites (1866-1890) — 2 h
- **18.** War of 1812 (1812-1815) — 2 h
- **20.** Mexican-American War (1846-1848) — 2 h
- **24.** Russo-Turkish War (1877-1878) — 2 h
- **19.** Texas Revolution (1835-1836) — 1.5 h
- **25.** Spanish-American War (1898) — 1.5 h
- **47.** Russo-Japanese War (1904-1905) — 2 h

### Phase 7 — Other modern conflicts on the Warsmap globe

No dedicated Warsmap war article for most of these, but they appear on the 1914-onward filter. Historical layers only; not live coverage.

Phase hours: 21.5. Cumulative: 119.5 hours.

- **48.** Balkan Wars (1912-1913) — 2 h
- **35.** Russian Civil War (1917-1922) — 3 h
- **36.** Spanish Civil War (1936-1939) — 2.5 h
- **40.** Chinese Civil War (1927-1949) — 3 h
- **41.** Arab-Israeli Wars (1948-1973) — 3 h
- **43.** Soviet-Afghan War (1979-1989) — 2 h
- **45.** Gulf War (1990-1991) — 2 h
- **46.** Wars of Yugoslav Succession (1991-1999) — 2.5 h
- **44.** Falklands War (1982) — 1.5 h

**Total: 48 layers, 119.5 hours, 48 PRs.**

## Top 5 recommended (build these first)

1. **WWII Battles: The Eastern Front (1941-1945)** — item 30, 4 hours

   The single biggest WWII hole. Western Front is already live; Warsmap puts 150 of its WWII records on this front.

2. **WWII Battles: The Pacific Theater (1941-1945)** — item 29, 5 hours

   Already planned in PR #246; covers Pearl Harbor, Midway, Iwo Jima and Okinawa, which Warsmap features and we do not yet show as a battle layer.

3. **WWI Battles: The Western Front (1914-1918)** — item 26, 3 hours

   Natural counterpart to the live WWII Western Front layer; Verdun and the Somme are the Warsmap headlines.

4. **Napoleonic Wars (1792-1815)** — item 17, 4 hours

   Warsmap's largest featured pre-20th-century war page (491 records in 1803-1815). A curated 25-30 pin layer would be a flagship addition next to Alexander and the Civil War.

5. **Korean War (1950-1953)** — item 37, 3 hours

   First of the featured post-1945 wars we do not have; a clear 25-30 pin campaign set with strong official public sources.

## Total

- **Gap items:** 48
- **Total estimated build time:** 119.5 hours
- **Delivery:** 48 individual PRs off `origin/feat/globalstatus-prod`
- **Category for all items:** HISTORY & ARCHAEOLOGY / Battles, Wars & Conquerors
- **New sub-groups:** none

Nothing in this file is approved work. It is a checklist and a schedule. Build only when Will names the item numbers to start.
