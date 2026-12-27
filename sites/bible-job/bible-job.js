/* globalbiblehistory.app only — Book of Job & Land of Uz (c. 2100–1900 BC) (GS-307):
 *   Book of Job & Land of Uz (c. 2100–1900 BC) -> Patriarchs & Egypt (bible-era-1)
 * 10 dated pins in study order through the Book of Job, from Job's homeland in Uz, the Sabean and Chaldean raids,
 * the homes of Eliphaz, Bildad, Zophar and Elihu, the LORD's answer out of the whirlwind, Behemoth and Leviathan,
 * to Job's restoration, with 4 regional arcs into Uz.
 * Each card: date badge, KJV Scripture, historical context, key people, and Prev / Next / numbered jump buttons
 * for full-screen Bible study. Zero outbound links.
 */
(function (root) {
  "use strict";
  var REG = root.GSX_REGISTRY || (root.GSX_REGISTRY = { layers: [], newGroups: [] });
  if (!REG.layers) return;

  var KIND = "bible-job";
  var KV = "bjb-job-uz";

  var LAYERS = {};
  LAYERS[KV] = {
    key: KV, name: "Book of Job & Land of Uz (c. 2100–1900 BC)", group: "bible-era-1", sub: "Patriarchs & Egypt", color: "#f2c14e",
    episodes: "The Book of Job in the Patriarchal era, from Job's estate in Uz to his restoration",
    desc: "10 dated pins (c. 2100–1900 BC): Job's homeland in the Land of Uz, the Sabean raid from Sheba, the Chaldean raid from the lower Euphrates, Eliphaz of Teman, Bildad the Shuhite, Zophar the Naamathite, Elihu the Buzite, the LORD's answer out of the whirlwind, Behemoth and Leviathan, and Job's restoration and 140 more years. Arcs trace the raiders and Job's friends converging on Uz. Prev / Next buttons step through every pin in order for full-screen Bible study.",
    fly: [37.6, 22.0, 3600000]
  };
  var CREDIT = "Sources: Scripture (KJV); Genesis 22, 25 and 36 genealogies; Lamentations 4:21; James 5:11. Job's era is placed among the Patriarchs (c. 2100–1900 BC) from his lifespan, his priestly role as head of family, and the absence of any reference to the Law of Moses; locations of Uz and of the friends' homelands are traditional and approximate.";
  Object.keys(LAYERS).forEach(function (k) {
    var def = LAYERS[k];
    if (REG.layers.some(function (x) { return x.key === def.key; })) return;
    REG.layers.push({ key: def.key, name: def.name, group: def.group, sub: def.sub, kind: KIND, color: def.color, count: 0, desc: def.desc, credit: CREDIT });
  });

  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function P(id, short, lat, lon, color, name, date, place, sRef, sQuote, kings, hText, fulfill) {
    return { id: id, short: short, lat: lat, lon: lon, color: color, name: name, date: date, place: place, sRef: sRef, sQuote: sQuote, kings: kings, hText: hText, fulfill: fulfill };
  }
  var GOLD = "#f2c14e", BLUE = "#60a5fa", PURPLE = "#c084fc", ORANGE = "#fb923c", RED = "#f87171", TEAL = "#2dd4bf";
  var D = "c. 2100–1900 BC";
  var PINS = {};
  PINS[KV] = [
    P("uz", "Land of Uz — Job's Homeland", 30.48, 35.68, GOLD,
      "Land of Uz — Job's Homeland (Northern Edom / Hauran Corridor)", D,
      "The Land of Uz, east of the Jordan along the Edom–Hauran corridor · Job's estate and flocks",
      "Job 1:1–3; Job 1:5; Lam 4:21",
      "“There was a man in the land of Uz, whose name was Job; and that man was perfect and upright, and one that feared God, and eschewed evil… His substance also was seven thousand sheep, and three thousand camels, and five hundred yoke of oxen, and five hundred she asses.” (Job 1:1, 3) “Job sent and sanctified them, and rose up early in the morning, and offered burnt offerings according to the number of them all.” (Job 1:5) “Rejoice and be glad, O daughter of Edom, that dwellest in the land of Uz.” (Lam 4:21)",
      [["Job", "Head of his household, “the greatest of all the men of the east” (Job 1:3)"], ["Family", "Seven sons and three daughters"], ["Worship", "Job offered sacrifices as family priest, before the Levitical priesthood"]],
      "Job's wealth was measured in livestock, like Abraham's and Jacob's, and he acted as priest for his own family, offering burnt offerings for his children (Job 1:5) — the pattern of the Patriarchs before the Law of Moses and the Levitical priesthood. The book never mentions the Exodus, the Law, or Israel, and Job lived 140 years after his trials, all of which fit the Patriarchal era. Lamentations 4:21 ties the land of Uz to Edom, southeast of the Dead Sea, while other traditions place Uz farther north in the Hauran east of Galilee.",
      "James 5:11: “Ye have heard of the patience of Job, and have seen the end of the Lord; that the Lord is very pitiful, and of tender mercy.” Ezekiel 14:14 names Job with Noah and Daniel as righteous men."),
    P("sabeans", "Sheba — Sabean Raiders", 15.42, 45.32, ORANGE,
      "Sabean Raid from Southern Arabia (Sheba → Uz)", D,
      "Sheba in southern Arabia · Sabean caravan raiders who struck Job's oxen and donkeys",
      "Job 1:13–15; Job 6:19",
      "“And there came a messenger unto Job, and said, The oxen were plowing, and the asses feeding beside them: And the Sabeans fell upon them, and took them away; yea, they have slain the servants with the edge of the sword; and I only am escaped alone to tell thee.” (Job 1:14–15)",
      [["Raiders", "The Sabeans, people of Sheba"], ["Loss", "500 yoke of oxen and 500 she asses, and the servants"], ["Permission", "Satan allowed to touch all that Job had, but not Job himself (Job 1:12)"]],
      "The Sabeans were the people of Sheba, the caravan peoples of southern Arabia who later grew rich on the incense trade (Job 6:19 mentions “the companies of Sheba”). In Job they appear as raiders who swept up from the desert and carried off Job's plow oxen and donkeys. This was the first of four disasters that struck in a single day, each reported by a lone survivor.",
      "Job's first response to the losses: “The LORD gave, and the LORD hath taken away; blessed be the name of the LORD.” (Job 1:21)"),
    P("chaldeans", "Chaldea — Chaldean Raiders", 30.96, 46.10, RED,
      "Chaldean Raid from Lower Euphrates (Chaldea → Uz)", D,
      "The lower Euphrates near Ur of the Chaldees · three Chaldean bands who seized Job's camels",
      "Job 1:16–17; Gen 11:31",
      "“The Chaldeans made out three bands, and fell upon the camels, and have carried them away, yea, and slain the servants with the edge of the sword; and I only am escaped alone to tell thee.” (Job 1:17)",
      [["Raiders", "Three bands of Chaldeans"], ["Loss", "3,000 camels and the servants"], ["Region", "Lower Mesopotamia, near Ur of the Chaldees, Abraham's first home (Gen 11:31)"]],
      "While the messenger was still speaking of fire from heaven on the sheep (Job 1:16), another arrived: three Chaldean bands had seized all 3,000 camels. In Job the Chaldeans are tribal raiders organized in bands, the kind of nomadic Chaldeans of the Patriarchal age, long before the Neo-Babylonian (Chaldean) empire of Nebuchadnezzar. Then a great wind from the wilderness struck the house where Job's children were feasting, and all ten died (Job 1:18–19).",
      "“In all this Job sinned not, nor charged God foolishly.” (Job 1:22)"),
    P("teman", "Teman — Eliphaz the Temanite", 30.20, 35.74, BLUE,
      "Teman — Eliphaz the Temanite (Edom)", D,
      "Teman in Edom, a region renowned for wisdom (Jer 49:7) · home of Eliphaz, the eldest friend",
      "Gen 36:10–11; Job 2:11; Job 4:7–8",
      "“Now when Job's three friends heard of all this evil that was come upon him, they came every one from his own place; Eliphaz the Temanite, and Bildad the Shuhite, and Zophar the Naamathite.” (Job 2:11) “Remember, I pray thee, who ever perished, being innocent? or where were the righteous cut off? Even as I have seen, they that plow iniquity, and sow wickedness, reap the same.” (Job 4:7–8)",
      [["Eliphaz", "The Temanite, eldest of the three friends, speaks first"], ["Lineage", "Esau's son Eliphaz, whose son was Teman (Gen 36:11)"], ["Argument", "Strict retribution: suffering must be punishment for sin"]],
      "Eliphaz bears the name of Esau's firstborn son, and Teman was Eliphaz's son and a chief of Edom (Gen 36:11, 15). Teman was famous for wise men (Jer 49:7; Obad 1:8–9). As the eldest friend, Eliphaz speaks first and most gently, but his message is that the innocent never perish, so Job must have sinned. He even appeals to a night vision (Job 4:12–21). At the end God tells Eliphaz, “ye have not spoken of me the thing that is right, as my servant Job hath” (Job 42:7).",
      "Paul quotes Eliphaz in 1 Cor 3:19 (“He taketh the wise in their own craftiness,” Job 5:13) — true words, wrongly applied to Job."),
    P("shuah", "Shuah — Bildad the Shuhite", 34.45, 40.93, PURPLE,
      "Shuah — Bildad the Shuhite (Middle Euphrates / Syrian Desert)", D,
      "Shuah on the middle Euphrates in the Syrian desert · home of Bildad, the second friend",
      "Gen 25:1–2; Job 8:8–10; Job 8:20",
      "“For enquire, I pray thee, of the former age, and prepare thyself to the search of their fathers: (For we are but of yesterday, and know nothing, because our days upon earth are a shadow:) Shall not they teach thee, and tell thee, and utter words out of their heart?” (Job 8:8–10) “Behold, God will not cast away a perfect man, neither will he help the evil doers.” (Job 8:20)",
      [["Bildad", "The Shuhite, second of the three friends"], ["Lineage", "Shuah, son of Abraham and Keturah (Gen 25:2), whose sons were sent east (Gen 25:6)"], ["Argument", "Appeal to ancient tradition and the wisdom of the fathers"]],
      "Bildad is linked to Shuah, a son of Abraham by Keturah; Abraham sent Keturah's sons eastward, away from Isaac (Gen 25:6). Assyrian records later name a land of Suhu on the middle Euphrates. Bildad rests his case on the wisdom of earlier generations and is blunter than Eliphaz, even suggesting Job's children died for their own sins (Job 8:4).",
      "Bildad asks, “How then can man be justified with God?” (Job 25:4) — a question answered in the gospel: “being justified freely by his grace through the redemption that is in Christ Jesus” (Rom 3:24)."),
    P("naamah", "Naamah — Zophar the Naamathite", 31.18, 34.95, TEAL,
      "Naamah — Zophar the Naamathite (Northwest Arabia / Negev)", D,
      "Naamah, toward the Negev and northwest Arabia · home of Zophar, the third friend",
      "Job 11:1–6; Job 20:4–5",
      "“Should not the multitude of words be answered? and should a man full of talk be justified?… Know therefore that God exacteth of thee less than thine iniquity deserveth.” (Job 11:2, 6) “Knowest thou not this of old, since man was placed upon earth, That the triumphing of the wicked is short, and the joy of the hypocrite but for a moment?” (Job 20:4–5)",
      [["Zophar", "The Naamathite, third and harshest of the friends"], ["Argument", "Job deserves even worse than he has received"], ["Speeches", "Job 11 and Job 20; he gives no third speech"]],
      "Zophar is the sharpest of the three friends. He accuses Job of empty talk and says God is punishing him less than he deserves (Job 11:6). His second speech (Job 20) describes the short-lived triumph of the wicked, implying Job is one of them. When the third round of speeches comes, Zophar falls silent, as if the friends have run out of arguments.",
      "Zophar asks, “Canst thou by searching find out God?” (Job 11:7) — God would reveal Himself to Job, and in Christ “hath declared him” (John 1:18)."),
    P("buz", "Buz — Elihu the Buzite", 29.81, 39.87, BLUE,
      "Buz — Elihu the Buzite (Northern Arabia / Hauran)", D,
      "Buz in northern Arabia · home of Elihu son of Barachel, the young fourth speaker",
      "Gen 22:20–21; Job 32:2–6; Job 33:14; Job 37:23",
      "“Then was kindled the wrath of Elihu the son of Barachel the Buzite, of the kindred of Ram: against Job was his wrath kindled, because he justified himself rather than God. Also against his three friends was his wrath kindled, because they had found no answer, and yet had condemned Job.” (Job 32:2–3) “Touching the Almighty, we cannot find him out: he is excellent in power, and in judgment.” (Job 37:23)",
      [["Elihu", "Son of Barachel the Buzite, the youngest speaker"], ["Lineage", "Buz, son of Nahor, Abraham's brother (Gen 22:21)"], ["Speeches", "Job 32–37, just before the LORD speaks"]],
      "Buz was a son of Nahor, Abraham's brother, and Jeremiah lists Buz with Dedan and Tema in northern Arabia (Jer 25:23). Elihu waited respectfully while his elders spoke, then corrected both sides: Job for justifying himself rather than God, and the friends for condemning Job without an answer. He taught that God speaks through suffering to turn a man from pride (Job 33:14–30). His closing words about God's majesty in the storm prepare for the LORD's own answer out of the whirlwind.",
      "Elihu speaks of a mediator, “an interpreter, one among a thousand… Deliver him from going down to the pit: I have found a ransom” (Job 33:23–24), pointing ahead to Christ, the “one mediator between God and men” (1 Tim 2:5–6)."),
    P("whirlwind", "Uz — The Whirlwind & Creation", 30.52, 35.72, GOLD,
      "The Whirlwind & Creation — Earth, Ice, and Constellations (Job 38–39)", D,
      "The Land of Uz · the LORD answers Job out of the whirlwind",
      "Job 26:7; Job 38:1–7; Job 38:29–30; Job 38:31–32",
      "“He stretcheth out the north over the empty place, and hangeth the earth upon nothing.” (Job 26:7) “Then the LORD answered Job out of the whirlwind… Where wast thou when I laid the foundations of the earth?” (Job 38:1, 4) “Out of whose womb came the ice? and the hoary frost of heaven, who hath gendered it? The waters are hid as with a stone, and the face of the deep is frozen.” (Job 38:29–30) “Canst thou bind the sweet influences of Pleiades, or loose the bands of Orion? Canst thou bring forth Mazzaroth in his season? or canst thou guide Arcturus with his sons?” (Job 38:31–32)",
      [["Speaker", "The LORD, out of the whirlwind"], ["Theme", "God's wisdom and power in creation"], ["Constellations", "Pleiades, Orion, Mazzaroth and Arcturus"]],
      "After all the human speeches, the LORD Himself answers Job out of the whirlwind with more than seventy questions about creation: the foundations of the earth, the sea, the dawn, snow and hail, the stars, and the animals. Job had already said that God “hangeth the earth upon nothing” (Job 26:7). God's description of ice, frost and “the face of the deep is frozen” (Job 38:29–30) fits a world still feeling the cold after the Flood — the post-Flood Ice Age. The questions about the Pleiades, Orion, Mazzaroth (the constellations of the zodiac) and Arcturus show God as the One who set and guides the stars.",
      "“For by him were all things created, that are in heaven, and that are in earth” (Col 1:16). The same Creator who spoke to Job “upholding all things by the word of his power” came in the flesh (Heb 1:2–3)."),
    P("behemoth", "Uz — Behemoth & Leviathan", 30.44, 35.64, ORANGE,
      "Behemoth & Leviathan — Great Creatures of Creation (Job 40–41)", D,
      "The Land of Uz · God's second speech from the whirlwind",
      "Job 40:15–24; Job 41:1–34; Job 40:4–5",
      "“Behold now behemoth, which I made with thee; he eateth grass as an ox… He moveth his tail like a cedar: the sinews of his stones are wrapped together… He is the chief of the ways of God.” (Job 40:15, 17, 19) “Canst thou draw out leviathan with an hook?… Upon earth there is not his like, who is made without fear. He beholdeth all high things: he is a king over all the children of pride.” (Job 41:1, 33–34)",
      [["Behemoth", "A giant grass-eating land creature with a tail like a cedar"], ["Leviathan", "A fearsome sea creature no man can tame"], ["Job's reply", "“Behold, I am vile… I will lay mine hand upon my mouth” (Job 40:4)"]],
      "In His second speech God points Job to two great creatures He made. Behemoth eats grass like an ox, yet its tail moves “like a cedar” and it is “the chief of the ways of God” — a description many creationists see as fitting a large sauropod dinosaur rather than an elephant or hippopotamus, whose tails are small. Leviathan is a powerful creature of the waters, armored and fearsome, that no man can capture. If Job cannot master these creatures, how can he contend with their Creator? The lesson humbles human pride.",
      "Leviathan, “king over all the children of pride,” recalls the dragon and serpent of Isaiah 27:1 and Revelation 12:9, whom God alone defeats."),
    P("restoration", "Uz — Job's Restoration", 30.49, 35.70, GOLD,
      "Job's Restoration & 140-Year Longevity (Land of Uz)", D,
      "The Land of Uz · Job prays for his friends and the LORD restores him",
      "Job 42:1–6; Job 42:7–10; Job 42:12–17; Jas 5:11",
      "“I have heard of thee by the hearing of the ear: but now mine eye seeth thee. Wherefore I abhor myself, and repent in dust and ashes.” (Job 42:5–6) “And the LORD turned the captivity of Job, when he prayed for his friends: also the LORD gave Job twice as much as he had before.” (Job 42:10) “After this lived Job an hundred and forty years, and saw his sons, and his sons' sons, even four generations. So Job died, being old and full of days.” (Job 42:16–17)",
      [["Restored", "14,000 sheep, 6,000 camels, 1,000 yoke of oxen, 1,000 she asses (Job 42:12)"], ["Children", "Seven sons and three daughters: Jemima, Kezia and Keren-happuch"], ["Lifespan", "140 more years — a Patriarchal lifespan"]],
      "God rebuked Eliphaz, Bildad and Zophar for not speaking rightly of Him, and told them to offer seven bullocks and seven rams while Job prayed for them (Job 42:7–9). When Job interceded for his friends, the LORD restored him and gave him twice as much as before. He had seven more sons and three daughters — Jemima, Kezia and Keren-happuch — the fairest in the land, who received an inheritance with their brothers. Job lived 140 more years, a lifespan like Terah, Abraham (175) and Isaac (180), which places him in the age of the Patriarchs.",
      "“Ye have heard of the patience of Job, and have seen the end of the Lord; that the Lord is very pitiful, and of tender mercy.” (Jas 5:11) Job's cry “I know that my redeemer liveth” (Job 19:25) finds its answer in the risen Christ.")
  ];

  var SHAPES = {};
  var UZ = [30.48, 35.68];
  var ROUTES = {};
  ROUTES[KV] = [
    { kind: "sabean", label: "Sabean Raid (c. 2100–1900 BC): Sheba → Uz", path: [[15.42, 45.32], [18.20, 44.00], [21.40, 41.50], [24.50, 39.60], [27.60, 37.60], UZ] },
    { kind: "chaldean", label: "Chaldean Raid (c. 2100–1900 BC): Lower Euphrates → Uz", path: [[30.96, 46.10], [31.30, 43.50], [31.10, 40.80], [30.80, 38.20], UZ] },
    { kind: "eliphaz", label: "Eliphaz Travels (c. 2100–1900 BC): Teman → Uz", dashed: true, path: [[30.20, 35.74], [30.34, 35.71], UZ] },
    { kind: "bildad", label: "Bildad Travels (c. 2100–1900 BC): Shuah → Uz", dashed: true, path: [[34.45, 40.93], [33.30, 39.20], [32.20, 37.60], [31.30, 36.50], UZ] }
  ];
  var ROUTE_COLORS = { sabean: "#fb923c", chaldean: "#f87171", eliphaz: "#60a5fa", bildad: "#c084fc" };
  var ROUTE_LEGEND = {};
  ROUTE_LEGEND[KV] = [
    ["sabean", "Sabean Raid: Sheba → Uz (Job 1:15)"],
    ["chaldean", "Chaldean Raid: Lower Euphrates → Uz (Job 1:17)"],
    ["eliphaz", "Eliphaz the Temanite: Teman → Uz (Job 2:11)"],
    ["bildad", "Bildad the Shuhite: Shuah → Uz (Job 2:11)"]
  ];

  var pinIndex = {};
  Object.keys(PINS).forEach(function (k) {
    PINS[k].forEach(function (p, i) { p.layerKey = k; p.n = i + 1; pinIndex[k + "|" + p.id] = p; });
  });

  function kingsHtml(p) {
    if (!p.kings || !p.kings.length) return "";
    return '<div class="bjb-box bjb-kings"><div class="bjb-box-title">&#128101; Key People &amp; Facts</div><dl>' + p.kings.map(function (r) {
      return "<dt>" + esc(r[0]) + "</dt><dd>" + esc(r[1]) + "</dd>";
    }).join("") + "</dl></div>";
  }

  function compareHtml(p) {
    var out = [];
    out.push('<div class="bjb-compare">');
    out.push('<div class="bjb-box bjb-scripture"><div class="bjb-box-title">&#128220; Scripture (KJV)</div><div class="bjb-ref gsx-card-ref">' + esc(p.sRef) + '</div><div class="bjb-quote">' + esc(p.sQuote) + '</div></div>');
    out.push('<div class="bjb-box bjb-history"><div class="bjb-box-title">&#127963; Historical Context</div><div class="bjb-hdate">' + esc(p.date) + '</div><div class="bjb-htext">' + esc(p.hText) + '</div></div>');
    out.push(kingsHtml(p));
    if (p.fulfill) out.push('<div class="bjb-box bjb-nt"><div class="bjb-box-title">&#10013;&#65039; New Testament Connection</div><div class="bjb-ntext gsx-card-ref">' + esc(p.fulfill) + '</div></div>');
    out.push('</div>');
    return out.join("");
  }

  function legendHtml(k) {
    var out = ['<div class="bjb-legend">'];
    (ROUTE_LEGEND[k] || []).forEach(function (r) {
      out.push('<span><i class="bjb-line" style="background:' + ROUTE_COLORS[r[0]] + '"></i>' + esc(r[1]) + '</span>');
    });
    out.push('</div>');
    return out.join("");
  }

  function stepBtn(k, q, label, cls) {
    if (!q) return '<button type="button" class="bjb-step-btn ' + cls + '" disabled>' + label + '</button>';
    return '<button type="button" class="bjb-step-btn ' + cls + '" data-bjb-jump="' + esc(k + "|" + q.id) + '" title="' + esc(q.name + " · " + q.date) + '">' + label + '</button>';
  }

  function cardHtml(p) {
    var k = p.layerKey;
    var list = PINS[k];
    var prev = p.n > 1 ? list[p.n - 2] : null;
    var next = p.n < list.length ? list[p.n] : null;
    var out = ['<div class="bjb-card" data-bjb-layer="' + esc(k) + '">'];
    out.push('<div class="bjb-stepnav bjb-stepnav-top">' + stepBtn(k, prev, "&#9198; Prev", "bjb-prev") + '<span class="bjb-step-pos">Stage ' + p.n + ' of ' + list.length + '</span>' + stepBtn(k, next, "Next &#9197;", "bjb-next") + '</div>');
    out.push('<div class="bjb-top"><span class="bjb-step">Pin ' + p.n + ' of ' + list.length + ' · Book of Job &amp; Land of Uz</span><span class="bjb-date">' + esc(p.date) + '</span></div>');
    if (p.place) out.push('<div class="bjb-place">' + esc(p.place) + '</div>');
    out.push(compareHtml(p));
    // GS-309: Batches 3-5 scene pictures (lookup in bible-pictures.js).
    if (p && p.id) out.push(root.GsaBibleScenesHtml ? root.GsaBibleScenesHtml("bjb:" + (p.id)) : "");
    out.push('<div class="bjb-nav">' + list.map(function (q) {
      return '<button type="button" class="bjb-nav-btn' + (q.id === p.id ? " is-current" : "") + '" data-bjb-jump="' + esc(k + "|" + q.id) + '" title="' + esc(q.name + " · " + q.date) + '">' + q.n + '</button>';
    }).join("") + '</div>');
    out.push('<div class="bjb-stepnav bjb-stepnav-bottom">' + stepBtn(k, prev, prev ? "&#9198; Prev: " + esc(prev.short.split(" — ")[1] || prev.short) : "&#9198; Prev", "bjb-prev") + stepBtn(k, next, next ? "Next: " + esc(next.short.split(" — ")[1] || next.short) + " &#9197;" : "Next &#9197;", "bjb-next") + '</div>');
    out.push(legendHtml(k));
    out.push('<span class="bjb-credit">' + esc(CREDIT) + '</span>');
    out.push('</div>');
    return out.join("");
  }

  function titleOf(p) { return p.name + " · " + p.date; }

  // ------------------------------------------------------------------ popup chrome: minimize button
  function ensureMinButton() {
    var card = document.getElementById("selected");
    if (!card || card.querySelector(".bjb-pin-min")) return;
    var b = document.createElement("button");
    b.type = "button";
    b.className = "bjb-pin-min";
    b.title = "Minimize";
    b.setAttribute("aria-label", "Minimize");
    b.innerHTML = "&minus;";
    b.addEventListener("click", function (ev) {
      ev.stopPropagation();
      var min = card.classList.toggle("bjb-pin-minimized");
      b.innerHTML = min ? "+" : "&minus;";
      b.title = min ? "Restore" : "Minimize";
      b.setAttribute("aria-label", min ? "Restore" : "Minimize");
    });
    var fs = card.querySelector(".gsa-fs-btn");
    var close = card.querySelector("#selected-close");
    if (fs) card.insertBefore(b, fs);
    else if (close) card.insertBefore(b, close);
    else card.appendChild(b);
  }

  var dockedBeforeClick = false;
  var dockScroll = 0;
  var dockWatchBound = false;
  function watchDock() {
    if (dockWatchBound) return;
    dockWatchBound = true;
    document.addEventListener("pointerdown", function () {
      var w = document.getElementById("welcome");
      dockedBeforeClick = !!(w && !w.hidden && w.classList.contains("is-docked"));
      var home = w && w.querySelector("[data-welcome-home]");
      dockScroll = home ? home.scrollTop : 0;
    }, true);
  }
  function keepDockedPanel() {
    var w = document.getElementById("welcome");
    if (!dockedBeforeClick || !w || !w.hidden) return;
    if (root.innerWidth <= 800) return;
    if (root.GsaWelcome && root.GsaWelcome.open) {
      try {
        root.GsaWelcome.open({ spin: false, noFocus: true, dock: true });
        var home = w.querySelector("[data-welcome-home]");
        if (home && dockScroll) home.scrollTop = dockScroll;
      } catch (_) {}
    }
  }

  function syncChrome() {
    var card = document.getElementById("selected");
    var body = document.getElementById("selected-body");
    if (!card || !body) return;
    var ours = !!body.querySelector(".bjb-card") && !card.hidden;
    if (ours) keepDockedPanel();
    var btn = card.querySelector(".bjb-pin-min");
    if (ours) {
      ensureMinButton();
      card.classList.add("bjb-pin-open");
    } else {
      if (btn) btn.remove();
      card.classList.remove("bjb-pin-open", "bjb-pin-minimized");
    }
  }

  var observed = false;
  function observeCard() {
    if (observed) return;
    var card = document.getElementById("selected");
    var body = document.getElementById("selected-body");
    if (!card || !body || !root.MutationObserver) return;
    observed = true;
    var mo = new MutationObserver(function () { syncChrome(); });
    mo.observe(body, { childList: true, subtree: true });
    mo.observe(card, { attributes: true, attributeFilter: ["hidden"] });
  }

  function closeOurCard(k) {
    var card = document.getElementById("selected");
    var body = document.getElementById("selected-body");
    if (!card || !body) return;
    var c = body.querySelector(".bjb-card");
    if (c && (!k || c.getAttribute("data-bjb-layer") === k)) {
      card.hidden = true;
      card.classList.remove("is-open", "bjb-pin-open", "bjb-pin-minimized");
      body.innerHTML = "";
      syncChrome();
    }
  }

  // ------------------------------------------------------------------ map
  var viewerRef = null;
  var entsByKey = {};
  var activeKeys = {};

  function viewer() {
    if (viewerRef && !viewerRef.isDestroyed()) return viewerRef;
    if (root.viewer && typeof root.viewer.isDestroyed === "function") return root.viewer;
    return null;
  }

  function addEnt(key, opts) {
    var v = viewer();
    if (!v || !root.Cesium) return null;
    var e = v.entities.add(opts);
    (entsByKey[key] = entsByKey[key] || []).push(e);
    return e;
  }

  function itemFor(key, p, kindLabel) {
    return { lat: p.lat, lon: p.lon, name: titleOf(p), bjbId: p.id, bjbLayer: key, xlKey: key, xl: true, layer: "xl:" + key, kind: kindLabel };
  }

  function drawPin(key, p) {
    var Cesium = root.Cesium;
    var item = itemFor(key, p, LAYERS[key].name);
    var col = Cesium.Color.fromCssColorString(p.color);
    var e = addEnt(key, {
      name: item.name,
      position: Cesium.Cartesian3.fromDegrees(p.lon, p.lat),
      point: { pixelSize: 12, color: col, outlineColor: Cesium.Color.WHITE, outlineWidth: 2, disableDepthTestDistance: Number.POSITIVE_INFINITY },
      label: {
        text: p.n + ". " + (p.short || p.name) + " (" + p.date + ")",
        font: "600 11px system-ui, sans-serif",
        fillColor: Cesium.Color.WHITE,
        outlineColor: Cesium.Color.BLACK, outlineWidth: 3, style: Cesium.LabelStyle.FILL_AND_OUTLINE,
        distanceDisplayCondition: new Cesium.DistanceDisplayCondition(0, 2.6e5),
        pixelOffset: new Cesium.Cartesian2(0, -18),
        horizontalOrigin: Cesium.HorizontalOrigin.CENTER,
        verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
        disableDepthTestDistance: Number.POSITIVE_INFINITY,
        scaleByDistance: new Cesium.NearFarScalar(2.0e5, 1.0, 6.0e6, 0.7)
      }
    });
    if (e) { e._xl = item; e._xlLabel = true; }
    addEnt(key, {
      position: Cesium.Cartesian3.fromDegrees(p.lon, p.lat),
      label: { text: String(p.n), font: "bold 11px system-ui, sans-serif", fillColor: Cesium.Color.WHITE, outlineColor: Cesium.Color.BLACK, outlineWidth: 3, style: Cesium.LabelStyle.FILL_AND_OUTLINE, pixelOffset: new Cesium.Cartesian2(0, -12), horizontalOrigin: Cesium.HorizontalOrigin.CENTER, verticalOrigin: Cesium.VerticalOrigin.BOTTOM, disableDepthTestDistance: Number.POSITIVE_INFINITY, distanceDisplayCondition: new Cesium.DistanceDisplayCondition(2.6e5, 4.0e7) }
    });
  }

  function drawRoute(key, r) {
    var Cesium = root.Cesium;
    var flat = [];
    r.path.forEach(function (pt) { flat.push(pt[1], pt[0]); });
    var col = Cesium.Color.fromCssColorString(ROUTE_COLORS[r.kind]).withAlpha(0.92);
    var e = addEnt(key, {
      name: r.label,
      polyline: {
        positions: Cesium.Cartesian3.fromDegreesArray(flat),
        width: r.dashed ? 4 : 6,
        clampToGround: true,
        material: r.dashed ? new Cesium.PolylineDashMaterialProperty({ color: col, dashLength: 16 }) : new Cesium.PolylineArrowMaterialProperty(col)
      }
    });
    var mid = r.path[Math.floor(r.path.length / 2)];
    addEnt(key, {
      position: Cesium.Cartesian3.fromDegrees(mid[1], mid[0]),
      label: { text: r.label, font: "600 10.5px system-ui, sans-serif", fillColor: col.withAlpha(1), outlineColor: Cesium.Color.BLACK, outlineWidth: 3, style: Cesium.LabelStyle.FILL_AND_OUTLINE, pixelOffset: new Cesium.Cartesian2(0, 14), disableDepthTestDistance: Number.POSITIVE_INFINITY, distanceDisplayCondition: new Cesium.DistanceDisplayCondition(0, 9.0e5) }
    });
    return e;
  }

  function clearKey(key) {
    var list = entsByKey[key] || [];
    var v = viewer();
    list.forEach(function (e) { if (v) { try { v.entities.remove(e); } catch (_) {} } });
    delete entsByKey[key];
  }

  function flyOverview(key) {
    var v = viewer();
    if (!v || !root.Cesium || root.__gsaTimelineStepping) return;
    var f = LAYERS[key].fly;
    try {
      v.camera.cancelFlight();
      v.camera.flyTo({
        destination: root.Cesium.Cartesian3.fromDegrees(f[0], f[1], f[2]),
        orientation: { heading: 0, pitch: root.Cesium.Math.toRadians(-88), roll: 0 },
        duration: 1.4
      });
    } catch (_) {}
  }

  function openPin(ref, noFly) {
    var p = pinIndex[ref];
    if (!p) return;
    var card = document.getElementById("selected");
    var body = document.getElementById("selected-body");
    if (card && body) {
      body.innerHTML = "<strong>" + esc(titleOf(p)) + "</strong>" + cardHtml(p);
      card.hidden = false;
      card.classList.add("is-open");
      card.classList.remove("bjb-pin-minimized");
      syncChrome();
    }
    var v = viewer();
    if (!noFly && v && root.Cesium) {
      v.camera.flyTo({
        destination: root.Cesium.Cartesian3.fromDegrees(p.lon, p.lat - 0.25, 450000),
        orientation: { heading: 0, pitch: root.Cesium.Math.toRadians(-88), roll: 0 },
        duration: 0.9
      });
    }
  }

  var clicksBound = false;
  function bindClicks() {
    if (clicksBound) return;
    clicksBound = true;
    document.addEventListener("click", function (ev) {
      var b = ev.target && ev.target.closest ? ev.target.closest("[data-bjb-jump]") : null;
      if (!b) return;
      ev.preventDefault();
      openPin(b.getAttribute("data-bjb-jump"));
    });
  }


  var loader = {
    add: function (Lr, s, api) {
      viewerRef = api && typeof api.viewer === "function" ? api.viewer() : root.viewer;
      var key = Lr.key;
      if (!LAYERS[key]) return { bjb: false };
      bindClicks();
      observeCard();
      watchDock();
      activeKeys[key] = true;
      clearKey(key);
      (ROUTES[key] || []).forEach(function (r) { drawRoute(key, r); });
      PINS[key].forEach(function (p) { drawPin(key, p); });
      s.count = PINS[key].length;
      flyOverview(key);
      openPin(key + "|" + PINS[key][0].id, true);
      var v = viewer();
      if (v && v.scene.requestRender) v.scene.requestRender();
      return { bjb: true, count: PINS[key].length };
    },
    remove: function (Lr, s, api) {
      delete activeKeys[Lr.key];
      clearKey(Lr.key);
      closeOurCard(Lr.key);
      if (api && api.removePins) { try { api.removePins(Lr); } catch (_) {} }
      var v = viewer();
      if (v && v.scene.requestRender) v.scene.requestRender();
    },
    popupHtml: function (item) {
      var key = item.bjbLayer || item.xlKey;
      var p = pinIndex[key + "|" + item.bjbId];
      return p ? cardHtml(p) : "";
    }
  };

  var registered = false;
  function register() {
    if (registered || !root.GsaExtraLayers || !root.GsaExtraLayers.register) return;
    root.GsaExtraLayers.register(KIND, loader);
    registered = true;
  }
  register();
  document.addEventListener("DOMContentLoaded", function () { register(); observeCard(); });

  root.GsaBibleJob = {
    layers: LAYERS, pins: PINS, routes: ROUTES, cardHtml: cardHtml, openPin: openPin,
    entities: function (k) { return (entsByKey[k] || []).length; }, credit: CREDIT
  };
})(window);
