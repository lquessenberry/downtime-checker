/* Global Status · Historical pandemics for the Disease Simulator.
 * Figures from WHO, CDC, UNAIDS, the U.S. National Archives and published studies (Spyrou et al. 2022,
 * Faria et al. 2014, Taubenberger & Morens 2006, Mordechai et al. 2019 and others). Ancient death tolls,
 * R0 and fatality figures are estimates and are shown as ranges.
 * item is the Disease Simulator item played; care is the item's model option (untreated = before modern
 * medicine); span is the timeline length (n + unit, at most 5 years); site is the origin [lat, lon].
 * The spread model, rings and counts are unchanged: they show an illustrative community, not the toll.
 * Photos are local Public Domain or Creative Commons files with plain-text captions (no links). */
(function (root) {
  "use strict";
  root.GsaDiseaseHistory = [
  {
   "id": "black-death",
   "item": "plague-bubonic",
   "care": "untreated",
   "span": {
    "n": 5,
    "unit": "year"
   },
   "photos": [
    {
     "src": "/assets/history/disease/black-death-1.webp",
     "caption": "The people of Tournai bury plague victims, from the chronicle of Gilles Li Muisis, about 1349–1352",
     "credit": "Pierart dou Tielt, Royal Library of Belgium / Public Domain"
    },
    {
     "src": "/assets/history/disease/black-death-2.webp",
     "caption": "The Triumph of Death, Pieter Bruegel the Elder, about 1562",
     "credit": "Museo del Prado / Public Domain"
    },
    {
     "src": "/assets/history/disease/black-death-3.webp",
     "caption": "Yersinia pestis, the plague bacterium, under a fluorescence microscope",
     "credit": "CDC / Larry Stauffer, Oregon State Public Health Laboratory / Public Domain"
    }
   ],
   "name": "Black Death (Second Plague Pandemic)",
   "sub": "Central Asia → Europe, Middle East, North Africa · 1346–1353",
   "pathogen": "Yersinia pestis, the plague bacterium (bubonic, pneumonic and septicemic forms)",
   "date": "1346–1353 (the main wave). Plague returned to Europe again and again until the early 1700s, and to the Middle East into the 1800s.",
   "location": "Origin in the Tian Shan mountains of Central Asia. Ancient DNA from 1338–1339 graves near Lake Issyk-Kul, Kyrgyzstan (about 42.8° N, 75.0° E), matches the ancestor of the Black Death strain (Spyrou et al., Nature 2022).",
   "site": [
    42.85,
    75
   ],
   "spread": "Carried west along Silk Road caravan routes to the Golden Horde. It struck the Mongol siege of Kaffa (Feodosia, Crimea) in 1346; Genoese ships then carried it to Constantinople, Messina in Sicily (October 1347), Alexandria, Marseille and Venice. By 1348 it was in Paris, Florence, Cairo and southern England; by 1349–1351 it reached Scandinavia, the Baltic and Russia.",
   "deaths": "An estimated 75–200 million people across Eurasia and North Africa. In Europe about 25–50 million, roughly 30–60% of the population; Egypt and the Middle East lost about a third.",
   "r0": "About 1.5–2 for bubonic plague spread by fleas and rats; pneumonic plague can pass directly from person to person by coughing.",
   "cfr": "Untreated bubonic plague killed about 30–75% of patients; pneumonic and septicemic plague were nearly always fatal. There were no antibiotics.",
   "incubation": "2–8 days for bubonic plague (often 1–3 days for pneumonic). Death often followed within a week of the first symptoms.",
   "ended": "The wave burned out once so many people had died or survived and the flea and rat populations crashed. Venice and Ragusa (Dubrovnik) began isolating ships and travelers, first for 30 days (1377), later 40 days — the origin of the word quarantine. Plague still lives in wild rodents on several continents and today is cured with antibiotics.",
   "summary": "The Black Death was the deadliest pandemic in recorded history. A plague strain that emerged in the rodent populations of the Tian Shan mountains moved west along trade routes, and in 1346 broke out among the Mongol army besieging the Genoese port of Kaffa on the Black Sea. Merchant ships carried the infected rats and fleas across the Mediterranean. Within five years it had swept through the Middle East, North Africa and all of Europe, killing perhaps half of Europe's people. Cities closed their gates, whole villages were abandoned, and the labor shortage that followed reshaped wages, farming and society for centuries. Public health responses born in this era, including quarantine, plague hospitals and health boards, are still used today."
  },
  {
   "id": "spanish-flu-1918",
   "item": "influenza-1918",
   "care": "untreated",
   "span": {
    "n": 2,
    "unit": "year"
   },
   "photos": [
    {
     "src": "/assets/history/disease/spanish-flu-1918-1.webp",
     "caption": "Emergency hospital for influenza patients at Camp Funston, Kansas, 1918",
     "credit": "National Museum of Health and Medicine / Public Domain"
    },
    {
     "src": "/assets/history/disease/spanish-flu-1918-2.webp",
     "caption": "Seattle police officers wearing gauze masks, December 1918",
     "credit": "U.S. National Archives / Public Domain"
    },
    {
     "src": "/assets/history/disease/spanish-flu-1918-3.webp",
     "caption": "Volunteer nurses of the American Red Cross care for flu patients in the Oakland Municipal Auditorium, 1918",
     "credit": "Edward A. Rogers, Oakland Public Library / Public Domain"
    }
   ],
   "name": "1918 Influenza Pandemic (“Spanish Flu”)",
   "sub": "Camp Funston, Kansas → global spread · 1918–1920",
   "pathogen": "Influenza A virus, subtype H1N1 (of bird origin)",
   "date": "March 1918 – about April 1920, in three main waves; the deadliest was the second wave, September–December 1918",
   "location": "Earliest well-documented outbreak at Camp Funston, Fort Riley, Kansas, USA (about 39.07° N, 96.80° W), on 4 March 1918. Where the virus first arose is still debated (Kansas, France and China have all been proposed).",
   "site": [
    39.07,
    -96.8
   ],
   "spread": "Troop trains and transport ships of the Great War (1914–1918) carried it from U.S. Army camps to the trenches of France by April 1918, then across Europe. The deadly autumn wave broke out almost at once in Brest (France), Freetown (Sierra Leone) and Boston in August 1918, then reached India, Africa, Asia, South America and remote Pacific islands within months. It was called the Spanish flu because neutral Spain's uncensored press reported it openly.",
   "deaths": "About 500 million people infected, roughly one third of the global population. Deaths are estimated at 50 million (estimates run 17–100 million), including about 675,000 in the United States and perhaps 12–17 million in India.",
   "r0": "About 1.4–2.8 (median estimates near 2), higher in crowded camps and ships",
   "cfr": "Above 2.5% overall, compared with about 0.1% for typical seasonal flu. Unusually, healthy adults aged 20–40 died at high rates, many from bacterial pneumonia; there were no antibiotics or flu vaccines.",
   "incubation": "1–4 days; people were contagious about a day before symptoms. Severe cases could die within hours to days.",
   "ended": "There was no vaccine or antiviral. Cities closed schools, theaters and churches, banned gatherings and required masks; those that acted early and kept measures longer had fewer deaths. The pandemic faded by 1920 as most people had been infected and gained immunity and the virus became milder; its descendants circulated as seasonal flu for decades.",
   "summary": "The 1918 influenza was the deadliest pandemic of the 20th century. It surfaced in the spring of 1918 among soldiers at Camp Funston, Kansas, a crowded training base for the U.S. Army, and moved with American troops to France. A far deadlier version emerged in late summer and raced around the globe along wartime shipping and rail lines. Hospitals overflowed, coffins ran short, and in some places more people died in a few weeks than in the entire war. The virus was rebuilt from preserved tissue in 2005, showing it was an H1N1 strain of bird origin, and its lessons still guide pandemic planning today."
  },
  {
   "id": "hiv-aids",
   "item": "hiv",
   "care": "untreated",
   "span": {
    "n": 5,
    "unit": "year"
   },
   "photos": [
    {
     "src": "/assets/history/disease/hiv-aids-1.webp",
     "caption": "Electron micrograph of HIV-1 virus particles budding from a cultured white blood cell",
     "credit": "CDC / C. Goldsmith, P. Feorino, E. L. Palmer, W. R. McManus / Public Domain"
    },
    {
     "src": "/assets/history/disease/hiv-aids-2.webp",
     "caption": "The AIDS Memorial Quilt on the National Mall in Washington, D.C., October 1996",
     "credit": "National Institutes of Health / Public Domain"
    },
    {
     "src": "/assets/history/disease/hiv-aids-3.webp",
     "caption": "Panels of the AIDS Memorial Quilt at the 2012 International AIDS Conference",
     "credit": "Blueras, Wikimedia Commons (CC BY-SA 3.0)"
    }
   ],
   "name": "HIV/AIDS Pandemic",
   "sub": "Kinshasa, Central Africa → global spread · 1920s–today",
   "pathogen": "Human immunodeficiency virus, HIV-1 group M (descended from a chimpanzee virus, SIVcpz, of southeastern Cameroon)",
   "date": "Circulating in people since about 1920; first recognized in 1981; still ongoing",
   "location": "The pandemic strain's common ancestor arose in Kinshasa (then Léopoldville, Belgian Congo), Democratic Republic of the Congo (about 4.33° S, 15.32° E), around 1920 (Faria et al., Science 2014).",
   "site": [
    -4.325,
    15.32
   ],
   "spread": "Railways and river traffic carried it from Kinshasa across Central Africa by the 1950s. It reached Haiti in the 1960s and the United States around 1970, spreading quietly for a decade before the CDC reported the first AIDS cases in Los Angeles in June 1981. By the late 1980s it was on every continent, with the heaviest toll in eastern and southern Africa.",
   "deaths": "About 44 million deaths in total by the end of 2024 (UNAIDS). About 41 million people were living with HIV in 2024 and about 630,000 died of AIDS-related illness that year.",
   "r0": "About 2–5 in the early epidemic, spread through sex, shared needles, blood and from mother to child — not through casual contact",
   "cfr": "Without treatment nearly all people with HIV eventually develop AIDS and die, usually about 10–11 years after infection. With modern treatment, life expectancy is near normal.",
   "incubation": "A flu-like illness 2–4 weeks after infection, then a silent phase averaging 8–10 years before AIDS without treatment",
   "ended": "Not over. HIV was identified in 1983 and a blood test licensed in 1985. The first drug (AZT) came in 1987 and combination antiretroviral therapy in 1996 turned HIV into a manageable condition; treatment that keeps the virus undetectable also stops sexual spread. Pre-exposure prophylaxis (PrEP) since 2012 prevents infection. AIDS deaths have fallen about 70% from their 2004 peak, but there is still no cure and no vaccine.",
   "summary": "HIV crossed from chimpanzees to people in west-central Africa early in the 20th century, and the strain behind the pandemic first took hold in the fast-growing colonial city of Léopoldville, now Kinshasa. For six decades it spread silently, carried along railways, rivers and air routes. When doctors in the United States noticed clusters of rare pneumonia and cancers in young men in 1981, the virus was already on several continents. AIDS became one of the deadliest pandemics in history, devastating southern Africa above all. Activism, science and global programs such as PEPFAR and the Global Fund brought treatment to tens of millions, and today most people diagnosed with HIV can expect a long, healthy life."
  },
  {
   "id": "justinian",
   "item": "plague-bubonic",
   "care": "untreated",
   "span": {
    "n": 5,
    "unit": "year"
   },
   "photos": [
    {
     "src": "/assets/history/disease/justinian-1.webp",
     "caption": "Emperor Justinian I and his court, mosaic in the Basilica of San Vitale, Ravenna, about 547",
     "credit": "Basilica of San Vitale / Public Domain"
    },
    {
     "src": "/assets/history/disease/justinian-2.webp",
     "caption": "Saint Sebastian Interceding for the Plague Stricken, Josse Lieferinxe, 1497–1499, showing a later wave of this pandemic in Pavia",
     "credit": "Walters Art Museum / Public Domain"
    },
    {
     "src": "/assets/history/disease/justinian-3.webp",
     "caption": "Plague in an Ancient City, Michiel Sweerts, about 1652–1654",
     "credit": "Los Angeles County Museum of Art / Public Domain"
    }
   ],
   "name": "Plague of Justinian (First Plague Pandemic)",
   "sub": "Pelusium, Egypt → Constantinople and the Mediterranean · 541–549",
   "pathogen": "Yersinia pestis, the plague bacterium (confirmed by ancient DNA from 6th-century graves in Bavaria and elsewhere)",
   "date": "541–549 AD for the first wave, with about 18 recurrences until about 750 AD",
   "location": "First recorded at Pelusium, the Nile Delta port at the eastern edge of Egypt (about 31.04° N, 32.55° E), in 541. The strain likely came from Central Asia, perhaps arriving via Red Sea trade from East Africa or Arabia.",
   "site": [
    31.04,
    32.55
   ],
   "spread": "From Pelusium it reached Alexandria, then grain ships carried it to Constantinople, capital of the Byzantine Empire, in spring 542, where the historian Procopius described thousands dying each day. It spread across Palestine, Syria, Persia, North Africa, Italy, Gaul and as far as the British Isles by 544–549.",
   "deaths": "Estimates range from 15 to 100 million over two centuries of waves. Older accounts claim up to a quarter to half of the Mediterranean population died; some recent studies argue the toll was lower and uneven.",
   "r0": "Not known; probably similar to later bubonic plague, about 1.5–2",
   "cfr": "Untreated bubonic plague kills roughly 30–75% of patients; pneumonic plague nearly all",
   "incubation": "2–8 days for bubonic plague",
   "ended": "There was no treatment. Each wave burned out after killing or immunizing much of the population, and plague faded from the Mediterranean after about 750 AD. Emperor Justinian himself caught the plague in 542 and survived.",
   "summary": "The Plague of Justinian is the first plague pandemic clearly recorded. It appeared in 541 at Pelusium in Egypt and the next year struck Constantinople, the largest city in Christendom, where Procopius and John of Ephesus wrote of mass graves and bodies piled in towers. It struck during Emperor Justinian's campaigns to rebuild the Roman Empire, draining money and soldiers. Plague returned again and again for two centuries. In 2013 and later, DNA recovered from 6th-century skeletons confirmed the cause was Yersinia pestis, the same bacterium behind the Black Death eight hundred years later."
  },
  {
   "id": "smallpox",
   "item": "smallpox-natural",
   "care": "untreated",
   "span": {
    "n": 6,
    "unit": "month"
   },
   "photos": [
    {
     "src": "/assets/history/disease/smallpox-1.webp",
     "caption": "Nahua people stricken by smallpox, from the Florentine Codex, 16th century",
     "credit": "Bernardino de Sahagún, Florentine Codex / Public Domain"
    },
    {
     "src": "/assets/history/disease/smallpox-2.webp",
     "caption": "Edward Jenner vaccinates James Phipps on 14 May 1796, painting by Ernest Board",
     "credit": "Wellcome Collection / Public Domain"
    },
    {
     "src": "/assets/history/disease/smallpox-3.webp",
     "caption": "Rahima Banu of Bangladesh, the last person infected with naturally occurring variola major, 1975",
     "credit": "CDC / WHO, Stanley O. Foster / Public Domain"
    }
   ],
   "name": "Smallpox (Variola)",
   "sub": "Ancient Egypt → global spread → eradicated 1980",
   "pathogen": "Variola virus (variola major and the milder variola minor), an orthopoxvirus",
   "date": "At least 3,000 years of human history until the last natural case in October 1977; WHO declared smallpox eradicated on 8 May 1980",
   "location": "Origin unknown. The pin is Thebes (Luxor), Egypt (about 25.70° N, 32.64° E), home of the mummy of Pharaoh Ramses V (died 1145 BC), whose skin lesions are often cited as early evidence. Smallpox-like illness was described in India and China in ancient texts, and the oldest confirmed variola DNA comes from Viking-age skeletons (about 600–1050 AD).",
   "site": [
    25.7,
    32.64
   ],
   "spread": "Spread with trade, war and migration across Asia, Africa and Europe. After 1492 European ships brought it to the Americas, where it devastated Indigenous peoples with no immunity: it reached Hispaniola in 1518 and Tenochtitlan in 1520, killing a large share of the Aztec capital. The Atlantic slave trade, colonization and later travel carried it across the globe.",
   "deaths": "About 300 million deaths in the 20th century alone, and hundreds of millions more over its history. In the Americas, epidemics led by smallpox killed a very large share of many Indigenous populations.",
   "r0": "About 3.5–6, spread mainly by face-to-face contact and contaminated bedding or clothing",
   "cfr": "About 30% for variola major (much higher in populations meeting it for the first time); about 1% for variola minor. Survivors were often scarred or blinded.",
   "incubation": "7–19 days (usually 10–14), with fever followed by the typical rash; people were most contagious once the rash appeared",
   "ended": "Edward Jenner's cowpox vaccine (1796) made prevention possible. WHO's Intensified Eradication Programme (1967–1980) used mass vaccination and then surveillance and ring vaccination. The last natural variola major case was Rahima Banu in Bangladesh (1975); the last natural case of all was Ali Maow Maalin in Merca, Somalia (October 1977). Smallpox is the only human disease ever eradicated; the virus survives only in two WHO-approved laboratories.",
   "summary": "Smallpox was one of humanity's greatest killers for thousands of years. It left marks on Egyptian mummies, toppled empires in the Americas after Europeans arrived, and in the 1700s killed about 400,000 Europeans a year. In 1796 Edward Jenner showed that material from cowpox protected against it, the first vaccine in history. Still, as late as 1967 smallpox infected 10–15 million people a year. A global campaign led by the WHO tracked every outbreak, vaccinated everyone around each case and finally stopped the virus. Its eradication in 1980 remains one of the greatest achievements in public health."
  }
 ];
})(typeof window !== "undefined" ? window : globalThis);
