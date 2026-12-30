/* Global Status · Historical chemical weapons battles for the Chemical & Biological Weapons Simulator.
 * Figures from the Imperial War Museums, the British Official History (Edmonds), the Canadian War Museum,
 * L. F. Haber "The Poisonous Cloud" (1986), the United Nations specialist mission reports (1984, 1986, 1988),
 * SIPRI and Human Rights Watch "Genocide in Iraq" (1993). Tolls and quantities are historical estimates.
 * site is [lat, lon]. agent is the simulator's closest agent; wind is the historical wind (drawing only).
 * The simulator's release areas, rings and counts are its own model with today's population. */
(function (root) {
  "use strict";
  root.GsaChemBioHistory = [
 {
  "id": "ypres-1915",
  "agent": "chlorine",
  "site": [
   50.905,
   2.885
  ],
  "wind": {
   "fromDeg": 22,
   "kmh": 7,
   "text": "Light north-northeast breeze, about 2 m/s (roughly 7 km/h), carrying the cloud south-southwest onto the French lines"
  },
  "photos": [
   {
    "src": "/assets/history/chembio/ypres-1915-1.webp",
    "caption": "German aerial photograph of Ypres taken during the Second Battle of Ypres, 1915",
    "credit": "Leutnant Eichler, Imperial German Flying Corps / Public Domain"
   },
   {
    "src": "/assets/history/chembio/ypres-1915-2.webp",
    "caption": "The First German Gas Attack at Ypres, painted by William Roberts for the Canadian War Memorials, 1918",
    "credit": "William Roberts, National Gallery of Canada / Public Domain"
   },
   {
    "src": "/assets/history/chembio/ypres-1915-3.webp",
    "caption": "The fields at Langemark-Poelkapelle where the gas cloud was released, photographed in 2015",
    "credit": "ViennaUK, Wikimedia Commons (CC BY-SA 4.0)"
   }
  ],
  "name": "Second Battle of Ypres (first chlorine attack)",
  "sub": "Langemarck, West Flanders, Belgium · 22 April 1915",
  "date": "22 April – 25 May 1915; the first cloud was released at about 5:00 pm on 22 April 1915",
  "location": "Ypres Salient between Steenstraat and Langemarck (Langemark), West Flanders, Belgium (about 50.91° N, 2.89° E)",
  "agentText": "Chlorine gas (German Pioneer Regiments 35 and 36 under Fritz Haber's program)",
  "release": "About 150–170 tonnes of liquid chlorine from roughly 5,730 buried cylinders, opened along a front of about 6.5 km and released as a greenish-yellow cloud",
  "casualties": "Allied reports at the time claimed about 5,000 dead and 10,000 affected on the first evening; modern historians put first-day deaths nearer 1,000–1,400, with several thousand men gassed",
  "impact": "French Territorial and Algerian colonial troops (45th and 87th Divisions) broke, opening a gap about 6–7 km wide in the line north of Ypres. Canadian troops of the 1st Canadian Division and British reserves closed it, and the Canadians were gassed again at St. Julien on 24 April, protecting themselves with cloths soaked in water or urine.",
  "outcome": "The salient held but shrank to within about 5 km of Ypres. The attack began the Great War's chemical arms race: Britain answered with gas at Loos five months later and both sides raced to build gas masks, new agents and gas shells.",
  "summary": "On the evening of 22 April 1915, after weeks of waiting for a favorable wind, German pioneers opened thousands of chlorine cylinders dug into their front line north of Ypres. A light breeze carried a low greenish-yellow cloud across no man's land into French trenches held by Territorial and Algerian troops, who had no protection. Chlorine attacks the lungs and eyes; men choked, coughed and fled, and a gap several kilometers wide opened in the Allied line. The Germans, surprised by their own success and short of reserves, advanced only cautiously. Canadian and British troops plugged the gap over the following days, even as the Canadians were themselves gassed near St. Julien on 24 April. The fighting, later called the Second Battle of Ypres, went on until 25 May. It marked the first large-scale use of lethal gas in warfare and changed how the rest of the war was fought."
 },
 {
  "id": "loos-1915",
  "agent": "chlorine",
  "site": [
   50.47,
   2.8
  ],
  "wind": {
   "fromDeg": 225,
   "kmh": 4,
   "text": "Very light, shifting southwest wind, about 1 m/s or less in places (roughly 3–5 km/h); it stalled or turned back along parts of the front"
  },
  "photos": [
   {
    "src": "/assets/history/chembio/loos-1915-1.webp",
    "caption": "British infantry of the 47th (London) Division advancing into the gas cloud at Loos, 25 September 1915",
    "credit": "London Rifle Brigade soldier, Imperial War Museum HU 63277B / Public Domain"
   },
   {
    "src": "/assets/history/chembio/loos-1915-2.webp",
    "caption": "The 46th (North Midland) Division attacking the Hohenzollern Redoubt behind a gas and smoke cloud, 13 October 1915",
    "credit": "Imperial War Museum Q 29001 / Public Domain"
   },
   {
    "src": "/assets/history/chembio/loos-1915-3.webp",
    "caption": "Map of the Loos battlefield from the 47th (London) Division's history, 1922",
    "credit": "A. H. Maude, 1922 / Public Domain"
   }
  ],
  "name": "Battle of Loos (first British gas attack)",
  "sub": "Loos-en-Gohelle and Hulluch, northern France · 25 September 1915",
  "date": "25 September – 13 October 1915; gas was released at about 5:50 am on 25 September",
  "location": "Between Grenay and the La Bassée Canal around Loos-en-Gohelle and Hulluch, Pas-de-Calais, France (about 50.47° N, 2.80° E)",
  "agentText": "Chlorine gas (code name \"accessory\"), released by the Royal Engineers' Special Companies",
  "release": "About 140 tonnes of chlorine from roughly 5,100 cylinders along a front of about 10 km, released for 40 minutes mixed with smoke candles",
  "casualties": "About 2,600 British gas casualties (official count 2,632 men, 7 of them killed), many caused by gas drifting or blowing back into British trenches; German gas losses were lighter",
  "impact": "Where the wind held, as in front of Loos itself, the cloud helped the 15th (Scottish) and 47th Divisions break into the German line and take the village. Near Hulluch, the Hohenzollern Redoubt and Givenchy the gas hung in no man's land or rolled back over British troops.",
  "outcome": "Early gains could not be held: reserves arrived too late and the offensive ended with about 50,000–60,000 British casualties overall. Loos showed how much cloud gas depended on the weather and pushed armies toward gas shells.",
  "summary": "Loos was Britain's first use of poison gas, five months after Ypres. With too few heavy guns for a long bombardment, General Sir Douglas Haig relied on chlorine to open the way for six divisions. On the morning of 25 September the wind was faint and changeable. Haig's staff gave the order anyway, and Royal Engineers opened the cylinders at 5:50 am. On the right the cloud drifted toward the German trenches and the infantry took Loos and Hill 70; on the left it lingered or blew back, gassing British soldiers who were already struggling with early smoke-helmet gas masks. The British took ground at heavy cost but could not exploit it, and fighting around Loos and the Hohenzollern Redoubt dragged on until mid-October."
 },
 {
  "id": "wieltje-1915",
  "agent": "phosgene",
  "site": [
   50.877,
   2.928
  ],
  "wind": {
   "fromDeg": 45,
   "kmh": 9,
   "text": "Light northeast wind, about 2–3 m/s (roughly 9 km/h), carrying the cloud southwest over British trenches toward Ypres"
  },
  "photos": [
   {
    "src": "/assets/history/chembio/wieltje-1915-1.webp",
    "caption": "'A Gas Attack', a 1915 drawing of a cloud gas attack on the Western Front",
    "credit": "William Lionel Wyllie, Royal Museums Greenwich / Public Domain"
   },
   {
    "src": "/assets/history/chembio/wieltje-1915-2.webp",
    "caption": "A British PH helmet, the phenate-hexamine hood issued against phosgene in late 1915",
    "credit": "Auckland War Memorial Museum (CC BY 4.0)"
   },
   {
    "src": "/assets/history/chembio/wieltje-1915-3.webp",
    "caption": "British helmet-type gas hood of 1915, worn tucked into the tunic",
    "credit": "Wellcome Collection (CC BY 4.0)"
   }
  ],
  "name": "German Phosgene Attack at Wieltje",
  "sub": "Northeast of Ypres, Belgium · 19 December 1915",
  "date": "19 December 1915, released before dawn at about 5:15 am",
  "location": "British line from Wieltje toward Boezinge, northeast of Ypres, West Flanders, Belgium (about 50.88° N, 2.93° E)",
  "agentText": "Chlorine mixed with phosgene (the first large German cloud attack using phosgene)",
  "release": "About 88 tonnes of a chlorine-phosgene mixture from several thousand cylinders on a front of about 4 km, followed by shelling with gas and high explosive",
  "casualties": "About 1,069 British gas casualties, about 120 of whom died; phosgene's delayed effect meant some men collapsed and died a day or two later",
  "impact": "The British 6th and 49th Divisions had just been issued the new PH helmet and had been warned by intelligence, so the line held and the German infantry did not press a major assault.",
  "outcome": "A tactical failure for Germany but a warning to the Allies: phosgene, nearly colorless and far more toxic than chlorine, became the deadliest chemical agent of the war, blamed for most of its roughly 90,000 gas deaths.",
  "summary": "Before dawn on 19 December 1915 German troops released a cloud of chlorine laced with phosgene against British positions around Wieltje, northeast of Ypres. Phosgene was harder to see and smell than chlorine and often caused little distress at first, but it flooded the lungs hours later. British intelligence had learned of the plan from a prisoner, and troops had the new PH gas helmet, whose phenate and hexamine treatment neutralized phosgene. Even so, more than a thousand men were gassed and about 120 died, some after walking away apparently unharmed. The attack confirmed phosgene as a weapon; by 1918 it and its relative diphosgene caused most gas deaths on the Western Front."
 },
 {
  "id": "mustard-1917",
  "agent": "sulfur-mustard",
  "site": [
   50.851,
   2.9
  ],
  "wind": {
   "fromDeg": null,
   "kmh": null,
   "text": "Delivered by artillery shells at night, so the attack did not depend on the wind; the warm July weather kept the oily liquid evaporating for days"
  },
  "photos": [
   {
    "src": "/assets/history/chembio/mustard-1917-1.webp",
    "caption": "'Gassed' by John Singer Sargent (1919), soldiers blinded by mustard gas being led to a dressing station",
    "credit": "John Singer Sargent, Imperial War Museum / Public Domain"
   },
   {
    "src": "/assets/history/chembio/mustard-1917-2.webp",
    "caption": "Royal Flying Corps aerial photograph of the shell-torn ground at Pilckem Ridge, July 1917",
    "credit": "9th Squadron, Royal Flying Corps / Public Domain"
   },
   {
    "src": "/assets/history/chembio/mustard-1917-3.webp",
    "caption": "Stretcher bearers in deep mud near Boesinghe during the Third Battle of Ypres, 1 August 1917",
    "credit": "John Warwick Brooke, Imperial War Museum Q 5935 / Public Domain"
   }
  ],
  "name": "First Mustard Gas Attack (Third Battle of Ypres)",
  "sub": "Ypres, Belgium · 12–13 July 1917",
  "date": "Night of 12–13 July 1917, then repeated through the Third Battle of Ypres (31 July – 10 November 1917)",
  "location": "British positions in and around Ypres and the salient east of the city, West Flanders, Belgium (about 50.85° N, 2.90° E)",
  "agentText": "Sulfur mustard (German \"Yellow Cross\", called Yperite by the French after Ypres)",
  "release": "Roughly 50,000 Yellow Cross artillery shells fired on the first nights, about 125 tonnes of agent, and more in the weeks that followed",
  "casualties": "About 2,100–2,500 British casualties from the first bombardment, roughly 87 of whom died; about 14,000 British mustard gas casualties in the first three weeks",
  "impact": "Mustard soaked into ground and clothing and blistered skin, eyes and lungs hours after exposure, so it disabled men and contaminated areas rather than killing most of its victims. It forced troops to wear masks for long periods and slowed preparations for the British offensive.",
  "outcome": "Mustard became the most important chemical weapon of the war's last year, used by both sides for area denial; by 1918 Britain and France were firing their own mustard shells.",
  "summary": "On the night of 12 July 1917 German artillery bombarded British positions around Ypres with a new kind of gas shell marked with a yellow cross. The shells burst with a dull pop and little smell, and many soldiers did not put on masks. Over the next hours men developed burning eyes, temporary blindness, vomiting and large blisters wherever the oily liquid or vapor touched damp skin. Most survived, but recovery took weeks, and hospitals filled. Because mustard lingers in soil and shell holes for days in summer weather, ground and trenches stayed dangerous long after the shelling ended. Sulfur mustard changed chemical warfare from sudden clouds to persistent contamination, and Sargent's painting 'Gassed' later made its blinded victims a lasting image of the war."
 },
 {
  "id": "majnoon-1984",
  "agent": "sulfur-mustard",
  "site": [
   31.04,
   47.52
  ],
  "wind": {
   "fromDeg": null,
   "kmh": null,
   "text": "Delivered by aircraft bombs and artillery over the marshes; local wind was not recorded"
  },
  "photos": [
   {
    "src": "/assets/history/chembio/majnoon-1984-1.webp",
    "caption": "Iranian troops during Operation Kheibar in the Hoor al-Hoveyzeh marshes, 1984",
    "credit": "Islamic Republic News Agency / Public Domain"
   },
   {
    "src": "/assets/history/chembio/majnoon-1984-2.webp",
    "caption": "Chemical shells bursting near Al-Qurnah during the fighting for the Majnoon Islands, 1 March 1984",
    "credit": "Mohammad Hossein Heidari / Public Domain"
   },
   {
    "src": "/assets/history/chembio/majnoon-1984-3.webp",
    "caption": "Map of Operation Kheibar and the Majnoon Islands",
    "credit": "AnonMoos and Gire 3pich2005, Wikimedia Commons (CC BY 3.0)"
   }
  ],
  "name": "Majnoon Island (Operation Kheibar)",
  "sub": "Iran–Iraq War, southern Iraq marshes · February–March 1984",
  "date": "Operation Kheibar began 22 February 1984; Iraqi chemical attacks continued into March 1984",
  "location": "Majnoon Islands oil field in the Hoor al-Hoveyzeh marshes, Basra Governorate, southern Iraq (about 31.04° N, 47.52° E)",
  "agentText": "Sulfur mustard, with tabun nerve agent also identified by the 1984 United Nations team",
  "release": "Aircraft bombs and artillery shells over the marshes and causeways; total quantity not published",
  "casualties": "About 2,500 Iranian chemical casualties reported, with many more in the wider battle",
  "impact": "Iran's waterborne offensive seized the Majnoon Islands and their oil field, but Iraqi chemical attacks helped stop the drive toward the Basra–Baghdad highway at Al-Qurnah.",
  "outcome": "Iran kept the islands until 1988. A United Nations specialist team confirmed mustard and tabun use in March 1984, the first such confirmation in the war, and the Security Council condemned chemical weapons use.",
  "summary": "In February 1984 Iran launched Operation Kheibar, sending troops by boat and helicopter through the vast Hoor al-Hoveyzeh marshes to cut the road between Basra and Baghdad. Iranian forces captured the Majnoon Islands, artificial islands built over a major oil field. Iraq answered with air strikes, artillery and chemical weapons dropped on Iranian troops in the reeds and on the causeways. Wounded soldiers flown to hospitals in Europe brought the attacks to international attention, and in March 1984 a United Nations team found that Iraq had used mustard gas and the nerve agent tabun. Majnoon became one of the first battlefields where Iraq's chemical weapons were confirmed by outside experts."
 },
 {
  "id": "faw-1986",
  "agent": "sulfur-mustard",
  "site": [
   30.05,
   48.35
  ],
  "wind": {
   "fromDeg": null,
   "kmh": null,
   "text": "Delivered by aircraft and artillery during the rainy season; local wind was not recorded"
  },
  "photos": [
   {
    "src": "/assets/history/chembio/faw-1986-1.webp",
    "caption": "Map of Operation Dawn 8 and the al-Faw Peninsula, February 1986",
    "credit": "AnonMoos and Gire 3pich2005, Wikimedia Commons (CC BY 3.0)"
   },
   {
    "src": "/assets/history/chembio/faw-1986-2.webp",
    "caption": "An Iranian soldier in a gas mask during the Iran–Iraq War, 1985",
    "credit": "Mahmoud Badrfar / Public Domain"
   },
   {
    "src": "/assets/history/chembio/faw-1986-3.webp",
    "caption": "The al-Faw Peninsula between the Shatt al-Arab and Umm Qasr from satellite imagery",
    "credit": "UNEP satellite imagery / Public Domain"
   }
  ],
  "name": "al-Faw Peninsula (Operation Dawn 8)",
  "sub": "Iran–Iraq War, southern Iraq · February 1986",
  "date": "Operation Dawn 8 began 9–10 February 1986; Iraqi counterattacks with chemicals continued into March. Iraq retook al-Faw on 17–18 April 1988",
  "location": "Al-Faw Peninsula between the Shatt al-Arab and Khor Abdullah, Basra Governorate, Iraq (about 30.05° N, 48.35° E)",
  "agentText": "Sulfur mustard and tabun nerve agent",
  "release": "Repeated air and artillery chemical strikes on Iranian positions and supply crossings; total quantity not published",
  "casualties": "About 8,000–10,000 Iranian chemical casualties during the 1986 battle",
  "impact": "Iranian troops crossed the Shatt al-Arab at night and captured al-Faw, cutting Iraq off from the Gulf. Heavy rain and marshy ground limited Iraq's armor, and chemical strikes became its main tool for containing the bridgehead.",
  "outcome": "Iran held the peninsula for two years. On 17–18 April 1988 Iraq retook al-Faw in about 35 hours in Operation Ramadan Mubarak (the Second Battle of al-Faw), using heavy mustard and nerve agent barrages, one of the turning points that led to the August 1988 ceasefire.",
  "summary": "On the night of 9–10 February 1986 Iranian forces crossed the wide Shatt al-Arab in boats and seized the al-Faw Peninsula, Iraq's narrow outlet to the Gulf, in a surprise offensive called Dawn 8. Iraq counterattacked for weeks through mud and rain, relying heavily on aircraft and artillery delivering mustard gas and tabun against Iranian trenches and river crossings. Iranian chemical casualties ran into the thousands, overwhelming field hospitals. The bridgehead held, but in April 1988 Iraq returned with a carefully prepared offensive that opened with massive nerve and mustard agent bombardments and recaptured the peninsula in about a day and a half."
 },
 {
  "id": "halabja-1988",
  "agent": "sarin",
  "site": [
   35.178,
   45.986
  ],
  "wind": {
   "fromDeg": null,
   "kmh": null,
   "text": "Dropped by aircraft over the town on a calm afternoon; the heavier-than-air gas sank into streets and cellars where families sheltered"
  },
  "photos": [
   {
    "src": "/assets/history/chembio/halabja-1988-1.webp",
    "caption": "The Halabja Monument and museum built to remember the victims",
    "credit": "Enno Lenze (CC BY 2.0)"
   },
   {
    "src": "/assets/history/chembio/halabja-1988-2.webp",
    "caption": "The Halabja chemical attack monument, 2018",
    "credit": "Aya sh. yusuf, Wikimedia Commons (CC BY-SA 4.0)"
   },
   {
    "src": "/assets/history/chembio/halabja-1988-3.webp",
    "caption": "Iranian commemorative stamp for the victims of Halabja, 1988",
    "credit": "National Post Company of Iran, photo by Mehdi Jamshidi / Public Domain"
   }
  ],
  "name": "Halabja Chemical Attack",
  "sub": "Halabja, Iraqi Kurdistan · 16 March 1988",
  "date": "16 March 1988, beginning in the late morning and lasting about five hours",
  "location": "Halabja town, Halabja Governorate, Kurdistan Region of Iraq, near the Iranian border (about 35.18° N, 45.99° E)",
  "agentText": "Sulfur mustard and nerve agents, including sarin and possibly tabun and VX",
  "release": "Chemical bombs dropped by Iraqi aircraft in repeated waves over the town; total quantity not published",
  "casualties": "About 3,200–5,000 people killed, most of them civilians including many women and children, and about 7,000–10,000 injured; many survivors still suffer lung, eye and skin damage and cancers",
  "impact": "Halabja had been taken by Iranian forces and Kurdish peshmerga a day earlier in Operation Zafar 7. The attack, part of the wider Anfal campaign against Iraqi Kurds, killed the town's civilians rather than soldiers.",
  "outcome": "It is the deadliest chemical attack on a civilian population in history. Iraqi courts later convicted Ali Hassan al-Majid (\"Chemical Ali\") over it, Iraq's parliament recognized it as genocide in 2010, and 16 March is remembered each year in Kurdistan.",
  "summary": "On 15 March 1988, near the end of the Iran–Iraq War, Iranian troops and Kurdish fighters captured Halabja, a Kurdish town of about 70,000 people close to the Iranian border. The next day Iraqi aircraft bombed the town, first with conventional weapons and then with chemical munitions containing mustard gas and nerve agents. Many families had taken shelter in basements, where the heavy gas collected. Thousands died within minutes or hours in the streets and in their homes; thousands more were burned, blinded or poisoned. Journalists brought in by Iran recorded the aftermath, and the images shocked people everywhere. Halabja became a symbol of the Anfal campaign and of the danger of chemical weapons, and it helped spur the 1993 Chemical Weapons Convention."
 }
];
})(typeof window !== "undefined" ? window : globalThis);
