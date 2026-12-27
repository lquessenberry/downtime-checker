/* globalbiblehistory.app only — False Gods & Idols of the Bible (GS-328).
 * 14 dated pins across the Ancient Near East and Mediterranean, from the Golden Calf at Sinai
 * (1446 BC) to Artemis of the Ephesians (c. AD 54–56). Zero outbound links.
 */
(function (root) {
  "use strict";
  var REG = root.GSX_REGISTRY || (root.GSX_REGISTRY = { layers: [], newGroups: [] });
  if (!REG.layers) return;

  var KIND = "bible-false-gods";
  var KV = "bfg-false-gods";

  var LAYERS = {};
  LAYERS[KV] = {
    key: KV, name: "False Gods & Idols of the Bible", group: "bible-events", sub: "Events by Type", color: "#c084fc",
    episodes: "Exodus 20:3–5; Exodus 12:12; Isaiah 44:6–20; 1 John 5:21",
    desc: "14 dated pins (1446 BC – c. AD 56) showing where false gods named in Scripture were worshiped, from Sinai and Egypt to Babylon, Athens and Ephesus. Each pin gives the nation and cult, the Scripture confrontation, and how the LORD proved His supremacy.",
    fly: [34.0, 34.0, 4800000]
  };
  var CREDIT = "Sources: the Old and New Testaments, as cited on each pin. The LORD alone is God (Isaiah 45:5). Zero outbound links.";

  Object.keys(LAYERS).forEach(function (k) {
    var def = LAYERS[k];
    if (REG.layers.some(function (x) { return x.key === def.key; })) return;
    REG.layers.push({ key: def.key, name: def.name, group: def.group, sub: def.sub, kind: KIND, color: def.color, count: 14, desc: def.desc, credit: CREDIT });
  });

  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  var PINS = {};
  PINS[KV] = [
    {"id": "golden-calf-sinai", "short": "Golden Calf", "lat": 28.539, "lon": 33.975, "color": "#f59e0b", "name": "Golden Calf at Mount Sinai", "date": "1446 BC", "place": "Mount Sinai (traditional Jabal Musa)", "cult": "Israel at Sinai; a calf image echoing the bull worship of Egypt, often compared with the Egyptian Apis bull", "sRef": "Exodus 32:1–35", "sQuote": "“And he received them at their hand, and fashioned it with a graving tool, after he had made it a molten calf: and they said, These be thy gods, O Israel, which brought thee up out of the land of Egypt.” (Exodus 32:4, KJV)", "sNote": "While Moses was on the mountain, Aaron made a molten calf from the people's golden earrings. The people offered sacrifices, ate, drank, and rose up to play, breaking the covenant they had just received.", "hText": "Moses came down, burned the calf, ground it to powder, and scattered it on the water. He interceded for Israel, and the LORD renewed the covenant and wrote the Ten Commandments again (Exodus 32:20, 31–32; 34:1, 28).", "witnesses": "Exodus 20:3–5; Exodus 32; Exodus 34; Acts 7:39–41"},
    {"id": "baal-peor", "short": "Baal-Peor", "lat": 31.768, "lon": 35.726, "color": "#ef4444", "name": "Baal-Peor (Moab)", "date": "c. 1406 BC", "place": "Mount Peor and the Plains of Moab, east of the Jordan (approximate)", "cult": "Moabites and Midianites; the Baal worshiped at Peor, with sexual immorality and sacrificial feasts", "sRef": "Numbers 25:1–13", "sQuote": "“And Israel joined himself unto Baal-peor: and the anger of the LORD was kindled against Israel.” (Numbers 25:3, KJV)", "sNote": "After Balaam could not curse Israel, the Moabites and Midianites drew Israel into immorality and the worship of Baal-peor on the plains of Moab, just before Israel entered Canaan (Numbers 25:1–3; 31:16).", "hText": "A plague came upon Israel and stopped when Phinehas acted in zeal for the LORD. Moses later reminded Israel that those who followed Baal-peor perished, while those who held fast to the LORD remained alive (Deuteronomy 4:3–4).", "witnesses": "Numbers 22–25; Numbers 31:16; Deuteronomy 4:3–4; Psalm 106:28–31"},
    {"id": "dagon-ashdod", "short": "Dagon", "lat": 31.756, "lon": 34.656, "color": "#a855f7", "name": "Dagon at Ashdod (Philistia)", "date": "c. 1070 BC", "place": "Ashdod, Philistia", "cult": "Philistines; Dagon, chief god of the Philistines, worshiped at Ashdod and Gaza", "sRef": "1 Samuel 5:1–7", "sQuote": "“And when they arose early on the morrow morning, behold, Dagon was fallen upon his face to the ground before the ark of the LORD ; and the head of Dagon and both the palms of his hands were cut off upon the threshold; only the stump of Dagon was left to him.” (1 Samuel 5:4, KJV)", "sNote": "The Philistines captured the Ark of the Covenant and set it in the house of Dagon at Ashdod, as though their god had defeated the God of Israel.", "hText": "The next morning Dagon lay face-down before the Ark. The following day he had fallen again, his head and hands broken off. The hand of the LORD was heavy on the Philistines, and they sent the Ark back (1 Samuel 5–6).", "witnesses": "Judges 16:23–30; 1 Samuel 5:1–6:16"},
    {"id": "ashtoreth-sidon", "short": "Ashtoreth", "lat": 33.563, "lon": 35.371, "color": "#ec4899", "name": "Ashtoreth / Astarte at Sidon & Canaan", "date": "c. 1000–930 BC", "place": "Sidon (Zidon), Phoenicia, and Canaan", "cult": "Phoenicians of Sidon and the Canaanites; Ashtoreth (Astarte), a goddess associated with fertility", "sRef": "Judges 2:11–19; 1 Kings 11:5", "sQuote": "“For Solomon went after Ashtoreth the goddess of the Zidonians, and after Milcom the abomination of the Ammonites.” (1 Kings 11:5, KJV)", "sNote": "Israel repeatedly forsook the LORD and served Baal and Ashtaroth during the days of the judges. In his old age Solomon followed Ashtoreth, the goddess of the Zidonians.", "hText": "When Israel cried to the LORD, He raised up judges to deliver them. Under Samuel, Israel put away Baalim and Ashtaroth, and the LORD defeated the Philistines at Mizpeh (1 Samuel 7:3–13). Josiah later defiled Solomon's high place for Ashtoreth (2 Kings 23:13).", "witnesses": "Judges 2:13; Judges 10:6–16; 1 Samuel 7:3–13; 1 Kings 11:5; 2 Kings 23:13"},
    {"id": "chemosh-moab", "short": "Chemosh", "lat": 31.7705, "lon": 35.2455, "color": "#f97316", "name": "Chemosh (Moab / Mount of Offence)", "date": "c. 940–622 BC", "place": "Mount of Offence, south of the Mount of Olives, Jerusalem; also worshiped throughout Moab", "cult": "Moabites; Chemosh, the national god of Moab", "sRef": "1 Kings 11:7; 2 Kings 23:13", "sQuote": "“Then did Solomon build an high place for Chemosh, the abomination of Moab, in the hill that is before Jerusalem, and for Molech, the abomination of the children of Ammon.” (1 Kings 11:7, KJV)", "sNote": "Solomon built a high place on the hill before Jerusalem for Chemosh, the abomination of Moab. The shrine remained for centuries.", "hText": "King Josiah defiled the high place in his reforms (2 Kings 23:13). Jeremiah foretold that Chemosh would go into captivity and that Moab would be ashamed of him (Jeremiah 48:7, 13).", "witnesses": "Numbers 21:29; Judges 11:24; 1 Kings 11:7, 33; 2 Kings 23:13; Jeremiah 48:7–13"},
    {"id": "molech-hinnom", "short": "Molech / Milcom", "lat": 31.766, "lon": 35.229, "color": "#dc2626", "name": "Molech / Milcom (Valley of Hinnom, Jerusalem)", "date": "c. 940–622 BC", "place": "Topheth in the Valley of Hinnom, south of Jerusalem", "cult": "Ammonites, whose worship spread into Judah; Molech, associated with child sacrifice by fire, and Milcom, the god of the Ammonites", "sRef": "Leviticus 18:21; 1 Kings 11:5–7; 2 Kings 23:10–13", "sQuote": "“And he defiled Topheth, which is in the valley of the children of Hinnom, that no man might make his son or his daughter to pass through the fire to Molech.” (2 Kings 23:10, KJV)", "sNote": "The Law forbade passing children through the fire to Molech. Solomon built high places for Molech, and later kings of Judah burned children at Topheth in the Valley of Hinnom (2 Kings 16:3; 21:6; Jeremiah 7:31).", "hText": "Josiah defiled Topheth so that no one could make his son or daughter pass through the fire to Molech, and he defiled the high place of Milcom (2 Kings 23:10, 13). Jeremiah declared that Milcom would go into captivity (Jeremiah 49:1–3).", "witnesses": "Leviticus 18:21; Leviticus 20:1–5; 1 Kings 11:5–7; 2 Kings 23:10–13; Jeremiah 7:31"},
    {"id": "golden-calves-bethel-dan", "short": "Golden Calves · Bethel & Dan", "lat": 31.927, "lon": 35.222, "color": "#eab308", "name": "Golden Calves at Bethel & Dan", "date": "930 BC", "place": "Bethel, southern border of the Northern Kingdom; the second calf stood at Dan in the far north", "cult": "Northern Kingdom of Israel; state shrines established by Jeroboam son of Nebat", "sRef": "1 Kings 12:26–33", "sQuote": "“Whereupon the king took counsel, and made two calves of gold, and said unto them, It is too much for you to go up to Jerusalem: behold thy gods, O Israel, which brought thee up out of the land of Egypt.” (1 Kings 12:28, KJV)", "sNote": "Jeroboam feared that the people would return to Jerusalem to worship, so he set up two golden calves, one at Bethel and one at Dan, and appointed his own priests and feasts.", "hText": "A man of God from Judah announced that a son of David named Josiah would burn the priests' bones on the altar of Bethel. The altar split apart that day (1 Kings 13:1–5). Josiah fulfilled this word about three centuries later (2 Kings 23:15–16).", "witnesses": "1 Kings 12:26–13:5; 2 Kings 17:16–23; 2 Kings 23:15–16; Hosea 8:5–6", "dan": true},
    {"id": "baal-asherah-carmel", "short": "Baal & Asherah", "lat": 32.728, "lon": 35.048, "color": "#f97316", "name": "Baal & Asherah at Mount Carmel", "date": "c. 870 BC", "place": "Mount Carmel, Israel", "cult": "Canaanites and Phoenicians, promoted in Israel by Ahab and Jezebel; Baal, the storm god, and Asherah, a mother goddess", "sRef": "1 Kings 18:17–40", "sQuote": "“And when all the people saw it , they fell on their faces: and they said, The LORD , he is the God; the LORD , he is the God.” (1 Kings 18:39, KJV)", "sNote": "Elijah challenged 450 prophets of Baal and 400 prophets of Asherah, asking Israel how long they would halt between two opinions. The prophets of Baal cried out all day, but no fire came.", "hText": "After Elijah repaired the altar of the LORD and soaked it with water, the fire of the LORD fell and consumed the sacrifice, the wood, the stones, and the water. The people fell on their faces and confessed that the LORD is God, and the LORD ended the drought with rain.", "witnesses": "1 Kings 16:29–33; 1 Kings 18:17–46"},
    {"id": "nisroch-nineveh", "short": "Nisroch", "lat": 36.359, "lon": 43.153, "color": "#8b5cf6", "name": "Nisroch at Nineveh (Assyria)", "date": "681 BC", "place": "Nineveh, Assyria", "cult": "Assyrians; Nisroch, a god worshiped by King Sennacherib at Nineveh", "sRef": "2 Kings 19:32–37; Isaiah 37:33–38", "sQuote": "“And it came to pass, as he was worshipping in the house of Nisroch his god, that Adrammelech and Sharezer his sons smote him with the sword: and they escaped into the land of Armenia. And Esar-haddon his son reigned in his stead.” (2 Kings 19:37, KJV)", "sNote": "Sennacherib besieged Jerusalem and mocked the LORD, saying the gods of the nations had not delivered them. Hezekiah spread the letter before the LORD and prayed.", "hText": "The angel of the LORD struck the Assyrian camp, and Sennacherib returned to Nineveh. While he worshiped in the house of Nisroch his god, his own sons killed him there (681 BC).", "witnesses": "2 Kings 18:28–19:37; Isaiah 36–37; 2 Chronicles 32"},
    {"id": "bel-nebo-babylon", "short": "Bel & Nebo", "lat": 32.536, "lon": 44.421, "color": "#6366f1", "name": "Bel / Marduk & Nebo at Babylon", "date": "c. 586–539 BC", "place": "Babylon, Mesopotamia", "cult": "Babylonians; Bel (Marduk), chief state god of Babylon, and Nebo (Nabu), god of writing", "sRef": "Isaiah 46:1–2; Daniel 3; Jeremiah 50:2", "sQuote": "“Bel boweth down, Nebo stoopeth, their idols were upon the beasts, and upon the cattle: your carriages were heavy loaden; they are a burden to the weary beast .” (Isaiah 46:1, KJV)", "sNote": "Nebuchadnezzar set up a golden image and commanded everyone to worship it. Shadrach, Meshach, and Abednego refused and were thrown into the fiery furnace, while Daniel remained faithful to the God of Israel.", "hText": "The LORD delivered the three men unharmed from the furnace, and Nebuchadnezzar blessed their God (Daniel 3:25–29). Babylon fell in 539 BC, as Isaiah and Jeremiah had foretold that Bel and Nebo would bow down (Isaiah 46:1–2; Jeremiah 50:2; Daniel 5:30–31).", "witnesses": "Isaiah 46:1–7; Jeremiah 50:2; Jeremiah 51:44; Daniel 1–5"},
    {"id": "tammuz-queen-heaven", "short": "Tammuz & Queen of Heaven", "lat": 31.778, "lon": 35.236, "color": "#d946ef", "name": "Tammuz & Queen of Heaven (Jerusalem / Egypt)", "date": "c. 592–586 BC", "place": "The Temple in Jerusalem; the Queen of Heaven was also worshiped by Judean refugees in Egypt", "cult": "Babylonian and Near Eastern cults adopted in Judah; Tammuz, a Mesopotamian god of vegetation, and the Queen of Heaven, honored with cakes and drink offerings", "sRef": "Ezekiel 8:14–18; Jeremiah 7:18; Jeremiah 44:15–28", "sQuote": "“Then he brought me to the door of the gate of the LORD’s house which was toward the north; and, behold, there sat women weeping for Tammuz.” (Ezekiel 8:14, KJV)", "sNote": "In a vision Ezekiel saw women weeping for Tammuz at the north gate of the LORD's house. Jeremiah rebuked the people for making cakes to the Queen of Heaven, both in Jerusalem and later among the refugees in Egypt.", "hText": "Ezekiel saw the glory of the LORD depart from the defiled Temple (Ezekiel 10–11), and Jerusalem fell in 586 BC. Jeremiah announced that the words of the LORD, not the words of the idolaters, would stand (Jeremiah 44:28–29).", "witnesses": "Ezekiel 8:1–18; Ezekiel 10–11; Jeremiah 7:16–20; Jeremiah 44:1–30"},
    {"id": "zeus-hermes-lystra", "short": "Zeus & Hermes", "lat": 37.598, "lon": 32.338, "color": "#0ea5e9", "name": "Zeus & Hermes at Lystra", "date": "c. AD 48", "place": "Lystra, Lycaonia (Asia Minor)", "cult": "Greeks and Romans of Lycaonia; Jupiter (Zeus), king of the gods, and Mercurius (Hermes), the messenger god", "sRef": "Acts 14:8–20", "sQuote": "“And saying, Sirs, why do ye these things? We also are men of like passions with you, and preach unto you that ye should turn from these vanities unto the living God, which made heaven, and earth, and the sea, and all things that are therein:” (Acts 14:15, KJV)", "sNote": "After Paul healed a man lame from birth, the crowd called Barnabas Jupiter and Paul Mercurius. The priest of Jupiter brought oxen and garlands to offer sacrifice to them.", "hText": "Paul and Barnabas tore their clothes and urged the crowd to turn from these vanities to the living God, who made heaven, earth, and the sea and gives rain and fruitful seasons. They later returned to Lystra to strengthen the disciples (Acts 14:21–22).", "witnesses": "Acts 14:8–22"},
    {"id": "unknown-god-athens", "short": "Unknown God", "lat": 37.976, "lon": 23.723, "color": "#14b8a6", "name": "The Unknown God & Athenian Idols at Mars Hill (Athens)", "date": "c. AD 51", "place": "Mars Hill (the Areopagus), Athens, Greece", "cult": "Athenians; many Greek gods and idols, including an altar inscribed “TO THE UNKNOWN GOD”", "sRef": "Acts 17:16–34", "sQuote": "“For as I passed by, and beheld your devotions, I found an altar with this inscription, TO THE UNKNOWN GOD. Whom therefore ye ignorantly worship, him declare I unto you.” (Acts 17:23, KJV)", "sNote": "Paul's spirit was stirred when he saw Athens wholly given to idolatry. Philosophers brought him to Mars Hill to hear his teaching.", "hText": "Paul declared the God who made the world and does not dwell in temples made with hands. He called all people to repent and proclaimed the resurrection of Jesus; some believed, including Dionysius and Damaris (Acts 17:24–34).", "witnesses": "Acts 17:16–34; 1 Thessalonians 1:9–10"},
    {"id": "artemis-ephesus", "short": "Artemis (Diana)", "lat": 37.949, "lon": 27.363, "color": "#3b82f6", "name": "Artemis (Diana) of the Ephesians (Ephesus)", "date": "c. AD 54–56", "place": "Temple of Artemis, Ephesus (Asia Minor)", "cult": "Ephesians and the Roman province of Asia; Diana (Artemis) of the Ephesians, whose silver shrines supported a large trade", "sRef": "Acts 19:23–41", "sQuote": "“Moreover ye see and hear, that not alone at Ephesus, but almost throughout all Asia, this Paul hath persuaded and turned away much people, saying that they be no gods, which are made with hands:” (Acts 19:26, KJV)", "sNote": "The silversmith Demetrius stirred up a riot because Paul's preaching threatened the trade in silver shrines of Diana. The crowd filled the theatre and shouted for about two hours.", "hText": "The word of God grew mightily and prevailed in Ephesus, and many who practiced magic burned their books (Acts 19:18–20). The town clerk dismissed the assembly, and Paul went on to Macedonia.", "witnesses": "Acts 19:11–41; Acts 20:1; Revelation 2:1–7"}
  ];

  var SHAPES = {};
  var ROUTES = {};
  var ROUTE_COLORS = {};
  var ROUTE_LEGEND = {};

  var pinIndex = {};
  Object.keys(PINS).forEach(function (k) {
    PINS[k].forEach(function (p, i) { p.layerKey = k; p.n = i + 1; pinIndex[k + "|" + p.id] = p; });
    (SHAPES[k] || []).forEach(function (s) { s.layerKey = k; pinIndex[k + "|shape:" + s.id] = s; });
  });

  function compareHtml(p) {
    var out = [];
    out.push('<div class="bfg-cult"><b>Nation &amp; cult:</b> ' + esc(p.cult) + '</div>');
    out.push('<div class="bfg-compare">');
    out.push('<div class="bfg-box bfg-scripture"><div class="bfg-box-title">&#128220; Scripture Confrontation</div><div class="bfg-ref">' + esc(p.sRef) + '</div><div class="bfg-quote">' + esc(p.sQuote) + '</div><div class="bfg-note">' + esc(p.sNote) + '</div></div>');
    out.push('<div class="bfg-box bfg-history"><div class="bfg-box-title">How the LORD Proved His Supremacy</div><div class="bfg-hdate">' + esc(p.date) + '</div><div class="bfg-htext">' + esc(p.hText) + '</div><div class="bfg-wit"><b>Read more:</b> ' + esc(p.witnesses) + '</div></div>');
    out.push('</div>');
    if (p.dan) out.push('<div class="bfg-row"><button type="button" class="bfg-dan" data-bfg-dan="1">Show Dan, the northern shrine (930 BC)</button></div>');
    return out.join("");
  }

  function legendHtml(k) {
    var out = ['<div class="bfg-legend">'];
    (SHAPES[k] || []).forEach(function (s) {
      out.push('<span><i class="' + (s.type === "area" ? "bfg-swatch" : "bfg-swatch") + '" style="background:' + s.color + '"></i>' + esc(s.label) + '</span>');
    });
    (ROUTE_LEGEND[k] || []).forEach(function (r) {
      out.push('<span><i class="bfg-line" style="background:' + ROUTE_COLORS[r[0]] + '"></i>' + esc(r[1]) + '</span>');
    });
    out.push('</div>');
    return out.join("");
  }

  function cardHtml(p) {
    var k = p.layerKey;
    var list = PINS[k];
    var out = ['<div class="bfg-card" data-bfg-layer="' + esc(k) + '">'];
    if (p.type) {
      out.push('<div class="bfg-top"><span class="bfg-step">' + (p.type === "area" ? "Dated area" : "Dated territory") + '</span><span class="bfg-date">' + esc(p.date) + '</span></div>');
    } else {
      out.push('<div class="bfg-top"><span class="bfg-step">Pin ' + p.n + ' of ' + list.length + '</span><span class="bfg-date">' + esc(p.date) + '</span></div>');
    }
    if (p.place) out.push('<div class="bfg-place">' + esc(p.place) + '</div>');
    out.push(compareHtml(p));
    // GS-309: Batches 3-5 scene pictures (lookup in bible-pictures.js).
    if (p && p.id) out.push(root.GsaBibleScenesHtml ? root.GsaBibleScenesHtml("bfg:" + (p.id)) : "");
    if (!p.type) {
      out.push('<div class="bfg-nav">' + list.map(function (q) {
        return '<button type="button" class="bfg-nav-btn' + (q.id === p.id ? " is-current" : "") + '" data-bfg-jump="' + esc(k + "|" + q.id) + '" title="' + esc(q.name + " · " + q.date) + '">' + q.n + '</button>';
      }).join("") + '</div>');
    }
    out.push(legendHtml(k));
    out.push('<span class="bfg-credit">' + esc(LAYERS[k].episodes) + '. ' + esc(CREDIT.replace(/^Sources: /, 'Other sources: ')) + '</span>');
    out.push('</div>');
    return out.join("");
  }

  function titleOf(p) { return (p.type ? p.label : p.name) + " · " + p.date; }

  // ------------------------------------------------------------------ popup chrome: minimize button
  function ensureMinButton() {
    var card = document.getElementById("selected");
    if (!card || card.querySelector(".bfg-pin-min")) return;
    var b = document.createElement("button");
    b.type = "button";
    b.className = "bfg-pin-min";
    b.title = "Minimize";
    b.setAttribute("aria-label", "Minimize");
    b.innerHTML = "&minus;";
    b.addEventListener("click", function (ev) {
      ev.stopPropagation();
      var min = card.classList.toggle("bfg-pin-minimized");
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

  // GS-290: clicking a pin runs the shared fillSelected(), which closes the docked Layers panel.
  // Remember whether the panel was docked just before the click, and put it back so our card opens beside it.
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
    var ours = !!body.querySelector(".bfg-card") && !card.hidden;
    if (ours) keepDockedPanel();
    var btn = card.querySelector(".bfg-pin-min");
    if (ours) {
      ensureMinButton();
      card.classList.add("bfg-pin-open");
    } else {
      if (btn) btn.remove();
      card.classList.remove("bfg-pin-open", "bfg-pin-minimized");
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
    var c = body.querySelector(".bfg-card");
    if (c && (!k || c.getAttribute("data-bfg-layer") === k)) {
      card.hidden = true;
      card.classList.remove("is-open", "bfg-pin-open", "bfg-pin-minimized");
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
    return { lat: p.lat, lon: p.lon, name: titleOf(p), bfgId: p.id, bfgLayer: key, xlKey: key, xl: true, layer: "xl:" + key, kind: kindLabel };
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
        distanceDisplayCondition: new Cesium.DistanceDisplayCondition(0, 7.0e5),
        pixelOffset: new Cesium.Cartesian2(p.labelOffset ? p.labelOffset[0] : 0, p.labelOffset ? p.labelOffset[1] : -18),
        horizontalOrigin: Cesium.HorizontalOrigin[p.labelH || "CENTER"],
        verticalOrigin: Cesium.VerticalOrigin[p.labelV || "BOTTOM"],
        disableDepthTestDistance: Number.POSITIVE_INFINITY,
        scaleByDistance: new Cesium.NearFarScalar(2.0e5, 1.0, 6.0e6, 0.7)
      }
    });
    if (e) { e._xl = item; e._xlLabel = true; }
    var far = addEnt(key, {
      position: Cesium.Cartesian3.fromDegrees(p.lon, p.lat),
      label: { text: String(p.n), font: "bold 11px system-ui, sans-serif", fillColor: Cesium.Color.WHITE, outlineColor: Cesium.Color.BLACK, outlineWidth: 3, style: Cesium.LabelStyle.FILL_AND_OUTLINE, pixelOffset: new Cesium.Cartesian2(p.farOffset ? p.farOffset[0] : 0, p.farOffset ? p.farOffset[1] : -12), horizontalOrigin: Cesium.HorizontalOrigin[p.farH || "CENTER"], verticalOrigin: Cesium.VerticalOrigin[p.farV || "BOTTOM"], disableDepthTestDistance: Number.POSITIVE_INFINITY, distanceDisplayCondition: new Cesium.DistanceDisplayCondition(7.0e5, 4.0e7) }
    });
    if (far) far._xl = item;
  }

  function drawDan(key, p) {
    if (!p.dan || !root.Cesium) return;
    var item = itemFor(key, p, LAYERS[key].name);
    var e = addEnt(key, {
      position: root.Cesium.Cartesian3.fromDegrees(35.652, 33.249),
      point: { pixelSize: 9, color: root.Cesium.Color.fromCssColorString(p.color), outlineColor: root.Cesium.Color.WHITE, outlineWidth: 2, disableDepthTestDistance: Number.POSITIVE_INFINITY },
      label: { text: "Dan · Golden Calf (930 BC)", font: "600 11px system-ui, sans-serif", fillColor: root.Cesium.Color.WHITE, outlineColor: root.Cesium.Color.BLACK, outlineWidth: 3, style: root.Cesium.LabelStyle.FILL_AND_OUTLINE, pixelOffset: new root.Cesium.Cartesian2(0, -16), verticalOrigin: root.Cesium.VerticalOrigin.BOTTOM, disableDepthTestDistance: Number.POSITIVE_INFINITY, distanceDisplayCondition: new root.Cesium.DistanceDisplayCondition(0, 1.5e6) }
    });
    if (e) e._xl = item;
  }

  function drawShape(key, s) {
    var Cesium = root.Cesium;
    var flat = [];
    s.ring.forEach(function (pt) { flat.push(pt[0], pt[1]); });
    var positions = Cesium.Cartesian3.fromDegreesArray(flat);
    var base = Cesium.Color.fromCssColorString(s.color);
    var item = { lat: s.center[1], lon: s.center[0], name: titleOf(s), bfgShape: s.id, bfgLayer: key, xlKey: key, xl: true, layer: "xl:" + key, kind: LAYERS[key].name };
    var e = addEnt(key, {
      name: item.name,
      position: Cesium.Cartesian3.fromDegrees(s.center[0], s.center[1]),
      polygon: { hierarchy: new Cesium.PolygonHierarchy(positions), material: base.withAlpha(s.alpha != null ? s.alpha : (s.type === "area" ? 0.38 : 0.3)) },
      polyline: { positions: positions.concat([positions[0]]), width: s.type === "area" ? 2 : 2.5, clampToGround: true, material: s.type === "area" ? new Cesium.PolylineDashMaterialProperty({ color: base.withAlpha(0.95), dashLength: 12 }) : base.brighten(0.3, new Cesium.Color()).withAlpha(0.95) },
      label: {
        text: s.label,
        font: "700 12px system-ui, sans-serif",
        fillColor: base.brighten(0.45, new Cesium.Color()),
        outlineColor: Cesium.Color.BLACK, outlineWidth: 3.5, style: Cesium.LabelStyle.FILL_AND_OUTLINE,
        disableDepthTestDistance: Number.POSITIVE_INFINITY,
        distanceDisplayCondition: new Cesium.DistanceDisplayCondition(0, 9.0e6),
        scaleByDistance: new Cesium.NearFarScalar(1.0e6, 1.0, 9.0e6, 0.7)
      }
    });
    if (e) e._xl = item;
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
        width: 6,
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

  function openPin(ref) {
    var p = pinIndex[ref];
    if (!p) return;
    var card = document.getElementById("selected");
    var body = document.getElementById("selected-body");
    if (card && body) {
      body.innerHTML = "<strong>" + esc(titleOf(p)) + "</strong>" + cardHtml(p);
      card.hidden = false;
      card.classList.add("is-open");
      card.classList.remove("bfg-pin-minimized");
      syncChrome();
    }
    var v = viewer();
    if (v && root.Cesium && !p.type) {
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
      var dan = ev.target && ev.target.closest ? ev.target.closest("[data-bfg-dan]") : null;
    if (dan) {
      ev.preventDefault();
      var dv = viewer();
      if (dv && root.Cesium) dv.camera.flyTo({ destination: root.Cesium.Cartesian3.fromDegrees(35.652, 33.249, 300000), duration: 1.0 });
      return;
    }
    var b = ev.target && ev.target.closest ? ev.target.closest("[data-bfg-jump]") : null;
      if (!b) return;
      ev.preventDefault();
      openPin(b.getAttribute("data-bfg-jump"));
    });
  }

  var loader = {
    add: function (Lr, s, api) {
      viewerRef = api && typeof api.viewer === "function" ? api.viewer() : root.viewer;
      var key = Lr.key;
      if (!LAYERS[key]) return { bfg: false };
      bindClicks();
      observeCard();
      watchDock();
      activeKeys[key] = true;
      clearKey(key);
      (SHAPES[key] || []).forEach(function (sh) { drawShape(key, sh); });
      (ROUTES[key] || []).forEach(function (r) { drawRoute(key, r); });
      PINS[key].forEach(function (p) { drawPin(key, p); drawDan(key, p); });
      s.count = PINS[key].length;
      flyOverview(key);
      var v = viewer();
      if (v && v.scene.requestRender) v.scene.requestRender();
      return { bfg: true, count: PINS[key].length };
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
      var key = item.bfgLayer || item.xlKey;
      var p = item.bfgShape ? pinIndex[key + "|shape:" + item.bfgShape] : pinIndex[key + "|" + item.bfgId];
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
  var tries = 0;
  var poll = setInterval(function () { register(); if (registered || ++tries > 400) clearInterval(poll); }, 25);
  document.addEventListener("DOMContentLoaded", function () { register(); observeCard(); });

  root.GsaBibleFalseGods = {
    layers: LAYERS, pins: PINS, shapes: SHAPES, routes: ROUTES, cardHtml: cardHtml, openPin: openPin,
    entities: function (k) { return (entsByKey[k] || []).length; }, credit: CREDIT
  };
})(window);
