/* globalbiblehistory.app only — The Life of David & United Kingdom (GS-295):
 *   The Life of David & United Kingdom (c. 1040–930 BC) -> 1050–930 BC · United Kingdom (bible-era-3)
 * 18 dated pins in chronological order following Bruce Gore's 24-episode series "The Life of David"
 * (1 Samuel 16 through 2 Samuel 22), plus Solomon's United Kingdom and the Tel Dan “House of David” stele.
 * Route polylines: David's Flight from Saul, and Solomon's Timber & Red Sea Trade Routes.
 * Each card: date badge, Scripture reference (built-in KJV reader buttons), Historical & Bruce Gore
 * Series Context, Archaeological Evidence, and Psalms / Wisdom connection.
 * Zero outbound links.
 */
(function (root) {
  "use strict";
  var REG = root.GSX_REGISTRY || (root.GSX_REGISTRY = { layers: [], newGroups: [] });
  if (!REG.layers) return;

  var KIND = "bible-life-of-david";
  var KV = "bld-life-of-david";

  var LAYERS = {};
  LAYERS[KV] = {
    key: KV, name: "The Life of David & United Kingdom (c. 1040–930 BC)", group: "bible-era-3", sub: "United Kingdom", color: "#f2c14e",
    episodes: "Bruce Gore, The Life of David (24-episode series)",
    desc: "18 dated pins in chronological order from Samuel anointing David at Bethlehem (c. 1025 BC) through David and Goliath, David's flight from Saul, Hebron, Jerusalem and the Davidic Covenant, Bathsheba, Absalom's rebellion, Solomon's anointing, wisdom, Temple, Phoenician timber and Red Sea trade, to the Tel Dan “House of David” stele (c. 840 BC). Follows Bruce Gore's Life of David series. Route lines trace David's Flight from Saul and Solomon's Timber & Red Sea Trade Routes.",
    fly: [34.55, 31.45, 720000]
  };
  var CREDIT = "Sources: Bruce Gore, The Life of David; Scripture (KJV); Khirbet Qeiyafa excavations (Garfinkel & Ganor); Tell el-Ful (Albright); City of David excavations (Warren, Kenyon, Shiloh, Mazar); Gibeon excavations (Pritchard); Tel Dan Stele (Biran & Naveh, 1993–1994). Dates are approximate and follow the standard biblical chronology.";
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

  // ------------------------------------------------------------------ pins
  function P(id, short, lat, lon, color, name, date, place, sRef, sQuote, gore, hText, arch, wisdom, extra) {
    var o = { id: id, short: short, lat: lat, lon: lon, color: color, name: name, date: date, place: place, sRef: sRef, sQuote: sQuote, gore: gore, hText: hText, arch: arch, wisdom: wisdom };
    if (extra) Object.keys(extra).forEach(function (k) { o[k] = extra[k]; });
    return o;
  }
  var GOLD = "#f2c14e";
  var BLUE = "#60a5fa";
  var TEAL = "#2dd4bf";
  var PINS = {};
  PINS[KV] = [
    P("bethlehem-anointing", "Bethlehem — Samuel Anoints David", 31.7054, 35.2024, GOLD,
      "Bethlehem — Samuel Anoints David, the Youngest Son of Jesse", "c. 1025 BC",
      "Bethlehem of Judah, hill country south of Jerusalem · home of Jesse and his sons",
      "1 Sam 16:1–13; Ruth 4:17–22",
      "“And the LORD said, Arise, anoint him: for this is he. Then Samuel took the horn of oil, and anointed him in the midst of his brethren: and the Spirit of the LORD came upon David from that day forward.” (1 Sam 16:12–13)",
      "Bruce Gore, The Life of David, episode 1 “Samuel anoints David (1 Sam. 16)”",
      "After Saul was rejected as king, the LORD sent the prophet Samuel to Bethlehem to anoint one of the sons of Jesse. Samuel looked at the tall eldest son Eliab, but the LORD told him, “man looketh on the outward appearance, but the LORD looketh on the heart.” Seven sons passed by before the youngest, David, was brought in from keeping the sheep, and Samuel anointed him. From that day the Spirit of the LORD came upon David, while an evil spirit troubled Saul, and David was brought to court to play the harp for the king. Gore opens the series by contrasting God's choice of the heart with Israel's earlier choice of a king “like all the nations.”",
      "Bethlehem (“House of Bread”) is a small hill-country town about 8 km south of Jerusalem. Ruth 4 names Jesse's grandfather Obed as the son of Boaz and Ruth, rooting David's family in Bethlehem generations earlier. Iron Age remains on the Bethlehem ridge are modest, fitting a farming and shepherding village rather than a royal city.",
      "Psalm 78:70–72: “He chose David also his servant, and took him from the sheepfolds… So he fed them according to the integrity of his heart.” David the shepherd became the model for the LORD as shepherd in Psalm 23, traditionally ascribed to David."),
    P("elah-goliath", "Valley of Elah — David & Goliath", 31.6905, 34.9500, GOLD,
      "Valley of Elah — David and Goliath & the Khirbet Qeiyafa Fortress", "c. 1024 BC",
      "Valley of Elah, western Shephelah between Socoh and Azekah · Khirbet Qeiyafa overlooks the valley",
      "1 Sam 17:1–54",
      "“Then said David to the Philistine, Thou comest to me with a sword, and with a spear, and with a shield: but I come to thee in the name of the LORD of hosts.” (1 Sam 17:45)",
      "Bruce Gore, The Life of David, episode 2 “David and Goliath (1 Samuel 17)”",
      "The Philistines camped between Socoh and Azekah and sent out their champion Goliath of Gath, who defied Israel's armies for forty days. David, bringing food to his brothers, volunteered to fight, refused Saul's armor, and killed Goliath with a sling and a stone, then took the giant's own sword. Israel pursued the Philistines to Gath and Ekron. Gore's long lecture on this chapter treats the battle as a contest of faith: the victory belonged to the LORD, not to weapons.",
      "Khirbet Qeiyafa, excavated by Yosef Garfinkel and Saar Ganor from 2007, is a fortified hilltop city with massive casemate walls and two gates overlooking the Valley of Elah. Radiocarbon dates place its main occupation around 1025–975 BC, the time of Saul and David. A pottery sherd with five lines of early alphabetic writing (the Qeiyafa ostracon) was found there in 2008. The site shows that Judah already had organized, fortified towns in David's day; some scholars link it with Shaaraim (1 Sam 17:52), though that identification is debated.",
      "Psalm 144:1, a psalm of David: “Blessed be the LORD my strength, which teacheth my hands to war, and my fingers to fight.”"),
    P("gibeah-nob", "Gibeah & Nob — Saul's Court & Jonathan", 31.8230, 35.2310, GOLD,
      "Gibeah & Nob — Saul's Court, Jonathan's Covenant & the Showbread", "c. 1020 BC",
      "Gibeah of Saul (Tell el-Ful), Benjamin · Nob, the priests' town near Jerusalem",
      "1 Sam 18:1–4; 1 Sam 19:1–7; 1 Sam 20:1–42; 1 Sam 21:1–9",
      "“Then Jonathan and David made a covenant, because he loved him as his own soul.” (1 Sam 18:3)",
      "Bruce Gore, The Life of David, episodes 3 “David, Jonathan, and Saul (1 Samuel 18, 19, 20)” and 4 “David Escapes to Gath (1 Sam. 20:18 – 21:15)”",
      "David's victories made him loved by the people and envied by Saul. Saul's son Jonathan loved David as his own soul and gave him his robe, sword, bow and belt. Saul tried to kill David with a spear and sent men to watch his house, but Michal let David escape through a window. Jonathan warned David with the arrows-and-lad covenant in the field. David then fled to Nob, where the priest Ahimelech gave him the holy showbread and Goliath's sword; Doeg the Edomite saw it, and Saul later had 85 priests of Nob killed. Gore traces how Saul's jealousy turned a loyal servant into a fugitive, while Jonathan chose covenant loyalty over his own claim to the throne.",
      "Tell el-Ful, about 5 km north of Jerusalem, is widely identified as Gibeah of Saul. W. F. Albright excavated there in 1922–1933 and found a small Iron Age fortress with casemate-style walls, often linked to Saul's stronghold. Nob, the “city of the priests,” lay close to Jerusalem; its exact site is uncertain, with candidates on the northern ridge near Mount Scopus.",
      "Psalm 59 carries the heading “when Saul sent, and they watched the house to kill him,” matching Michal's rescue in 1 Sam 19:11–17."),
    P("adullam", "Cave of Adullam — David's Mighty Men", 31.6500, 35.0000, GOLD,
      "Cave of Adullam & the Forest of Hereth — David's Mighty Men Gather", "c. 1018 BC",
      "Adullam, western Shephelah of Judah · Forest of Hereth in the hill country",
      "1 Sam 22:1–5; 1 Chr 11:15",
      "“David therefore departed thence, and escaped to the cave Adullam… And every one that was in distress, and every one that was in debt, and every one that was discontented, gathered themselves unto him; and he became a captain over them.” (1 Sam 22:1–2)",
      "Bruce Gore, The Life of David, episode 5 “David and Saul Finally Meet (1 Samuel 22 – 24)”",
      "After escaping Gath by feigning madness, David took refuge in the cave of Adullam. About four hundred men in distress, debt or discontent gathered to him, and he became their captain. He brought his parents to Mizpeh of Moab for safety, then, warned by the prophet Gad, returned to the forest of Hereth in Judah. From this band grew David's “mighty men.” Gore shows David learning to lead and to wait on God while hunted by Saul.",
      "Adullam was a Canaanite royal city (Josh 12:15) in the Shephelah; the site is usually placed at Khirbet esh-Sheikh Madhkur, near the modern Adullam region, where caves cut into the soft limestone hills are common. The limestone cave country of the Judean foothills fits the refuge described in 1 Samuel 22.",
      "Psalm 57 and Psalm 142 are headed as prayers of David “when he fled from Saul in the cave”: “I cried unto the LORD with my voice… I poured out my complaint before him” (Ps 142:1–2)."),
    P("engedi-abigail", "En-Gedi & Carmel — Sparing Saul & Abigail", 31.4614, 35.3886, GOLD,
      "En-Gedi & the Wilderness of Maon/Carmel — David Spares Saul & Meets Abigail", "c. 1016 BC",
      "En-Gedi oasis on the western shore of the Dead Sea · Carmel and Maon in the southern Judean wilderness",
      "1 Sam 24:1–22; 1 Sam 25:1–42",
      "“The LORD judge between me and thee, and the LORD avenge me of thee: but mine hand shall not be upon thee.” (1 Sam 24:12)",
      "Bruce Gore, The Life of David, episodes 5 “David and Saul Finally Meet (1 Samuel 22 – 24)” and 6 “David meets Abigail (1 Samuel 25)”",
      "Saul hunted David with three thousand men among the rocks of the wild goats at En-Gedi. Saul went into a cave where David and his men were hiding, and David cut off the skirt of Saul's robe but refused to kill “the LORD's anointed,” then called out to Saul, who wept and admitted David would be king. After Samuel died, David protected the flocks of Nabal of Carmel, but Nabal insulted him. Nabal's wife Abigail rode out with food, pleaded wisely for David not to shed blood, and after Nabal's death became David's wife. Gore contrasts David's restraint toward Saul with his near-vengeance on Nabal, and Abigail's wisdom that kept him from guilt.",
      "En-Gedi is a spring-fed oasis on the steep western shore of the Dead Sea, with caves in the surrounding cliffs. Chalcolithic and later remains are known there, and a synagogue of the Roman-Byzantine period with a famous mosaic was excavated at the site. Carmel of Judah (1 Sam 25:2) is a village in the southern hills, today Khirbet el-Kirmil, south of Hebron.",
      "Psalm 57 and Psalm 142 (the cave psalms) and Psalm 63, “when he was in the wilderness of Judah,” belong to David's wilderness years: “my soul thirsteth for thee… in a dry and thirsty land” (Ps 63:1)."),
    P("ziklag", "Ziklag — Exile Among the Philistines", 31.3800, 34.6800, GOLD,
      "Ziklag (Philistine Territory) — Exile Among the Philistines & the Amalekite Raid", "c. 1012 BC",
      "Ziklag, northern Negev on the edge of Philistine territory · given to David by Achish of Gath",
      "1 Sam 27:1–12; 1 Sam 29:1–11; 1 Sam 30:1–31",
      "“And David was greatly distressed; for the people spake of stoning him… but David encouraged himself in the LORD his God.” (1 Sam 30:6)",
      "Bruce Gore, The Life of David, episodes 7 “David with a Philistine and Saul with a Witch (1 Samuel 26–28)” and 8 “David is renewed while Saul is destroyed (1 Samuel 29 – 31)”",
      "Worn down by Saul's pursuit, David crossed to Achish king of Gath with six hundred men, and Achish gave him Ziklag. For sixteen months David raided the Geshurites, Girzites and Amalekites while telling Achish he raided Judah. When the Philistine lords marched against Israel, they refused to let David fight with them. Meanwhile Amalekites burned Ziklag and carried off the women and children. David pursued, recovered everyone and all the spoil, and shared it with the elders of Judah. Gore presents this as David's lowest and most compromised season, followed by God's restoration.",
      "Ziklag's location is debated. Leading candidates in the northern Negev include Tel Sera (Tell esh-Shari'a) and Khirbet er-Ra'i, where excavations have uncovered Iron Age remains from the early monarchic period. Both lie on the frontier between Philistine territory and Judah, matching the biblical setting.",
      "Psalm 34 is headed “when he changed his behaviour before Abimelech,” recalling David's escape to Gath: “I sought the LORD, and he heard me, and delivered me from all my fears” (Ps 34:4)."),
    P("gilboa", "Mount Gilboa — Death of Saul & Jonathan", 32.5000, 35.4100, GOLD,
      "Mount Gilboa — Death of Saul and Jonathan", "c. 1010 BC",
      "Mount Gilboa, overlooking the eastern Jezreel Valley",
      "1 Sam 31:1–13; 2 Sam 1:1–27; 1 Chr 10:1–14",
      "“The beauty of Israel is slain upon thy high places: how are the mighty fallen!” (2 Sam 1:19)",
      "Bruce Gore, The Life of David, episodes 8 “David is renewed while Saul is destroyed (1 Samuel 29 – 31)” and 9 “David returns to Judah (2 Samuel 1 – 3)”",
      "The Philistines fought Israel on Mount Gilboa. Saul's sons Jonathan, Abinadab and Malchishua were killed, Saul was badly wounded by archers, and he fell on his own sword. The men of Jabesh-gilead rescued the bodies from the wall of Beth-shan and buried them. An Amalekite brought Saul's crown to David at Ziklag; David executed him for claiming to have killed the LORD's anointed and sang a lament for Saul and Jonathan. Gore highlights David's grief and honor toward Saul even after years of persecution.",
      "Mount Gilboa is a ridge rising above the Jezreel Valley, a natural battlefield between the coastal plain and the Jordan Valley. Beth-shan (Tel Beth-Shean), where the Philistines hung the bodies, has been extensively excavated and shows a strong Canaanite and later Philistine-influenced city at the valley crossroads.",
      "David's lament, “the song of the bow,” is recorded in 2 Sam 1:19–27: “Saul and Jonathan were lovely and pleasant in their lives, and in their death they were not divided.”"),
    P("hebron", "Hebron — King of Judah (7½ Years)", 31.5326, 35.0998, GOLD,
      "Hebron — David Crowned King of Judah for Seven and a Half Years", "1010–1003 BC",
      "Hebron (Tel Rumeida), hill country of Judah · burial place of the patriarchs",
      "2 Sam 2:1–11; 2 Sam 3:1–39; 2 Sam 4:1–12; 2 Sam 5:1–5",
      "“And the men of Judah came, and there they anointed David king over the house of Judah.” (2 Sam 2:4)",
      "Bruce Gore, The Life of David, episodes 9 “David returns to Judah (2 Samuel 1 – 3)” and 10 “David Rules All Israel (2 Samuel 4 – 5)”",
      "David asked the LORD where to go and was told “Unto Hebron.” The men of Judah anointed him king there, and he reigned in Hebron seven years and six months, while Abner made Saul's son Ish-bosheth king over Israel at Mahanaim. After a long war, Abner and Ish-bosheth were killed, and the elders of all Israel came to Hebron and anointed David king over all Israel. Gore follows David's patient rise and his refusal to seize the throne by violence.",
      "Hebron is one of the oldest cities in the hill country and the burial place of Abraham, Sarah and the patriarchs at Machpelah. Excavations at Tel Rumeida, the ancient mound, have found Bronze and Iron Age fortifications. Large stone walls there show Hebron was a substantial town in the early Iron Age.",
      "Psalm 27, a psalm of David, speaks of waiting on the LORD: “Wait on the LORD: be of good courage, and he shall strengthen thine heart” (Ps 27:14), a fitting theme for David's years of waiting in Hebron."),
    P("jerusalem-city-of-david", "Jerusalem — City of David & Davidic Covenant", 31.7717, 35.2354, GOLD,
      "Jerusalem (City of David / Jebus) — Conquest, the Ark Brought Up & the Davidic Covenant", "c. 1003 BC",
      "City of David ridge, south of the Temple Mount, Jerusalem · the Jebusite stronghold of Zion",
      "2 Sam 5:6–12; 2 Sam 6:1–19; 2 Sam 7:1–29; 1 Chr 11:4–9; 1 Chr 17:1–27",
      "“And thine house and thy kingdom shall be established for ever before thee: thy throne shall be established for ever.” (2 Sam 7:16)",
      "Bruce Gore, The Life of David, episodes 10 “David Rules All Israel (2 Samuel 4 – 5)”, 11 “A Young King Faces Hard Decisions (2 Samuel 6, 21)” and 12 “The Davidic Covenant (2 Samuel 7)”",
      "David took the stronghold of Zion from the Jebusites and lived there; it was called the City of David. Hiram king of Tyre sent cedar, carpenters and masons to build David's house. David brought the Ark of the Covenant up to Jerusalem with shouting and dancing. When David wished to build a house for the LORD, the prophet Nathan brought God's promise: the LORD would make David a house, raise up his offspring, and establish his throne forever. Gore devotes a full lecture to the Davidic Covenant as the foundation of the messianic hope.",
      "The City of David is the narrow ridge south of the Temple Mount, excavated by Charles Warren (1867), Kathleen Kenyon, Yigal Shiloh and Eilat Mazar. Warren's Shaft, a deep vertical shaft linked to a water tunnel from the Gihon Spring, was long thought to be the “gutter” (tsinnor) of 2 Sam 5:8, though many archaeologists now date the shaft system later. The massive Stepped Stone Structure supported buildings on the ridge, and Eilat Mazar identified a “Large Stone Structure” at its top as a possible palace of David; that identification is debated.",
      "Psalm 132 remembers the Ark's journey: “Arise, O LORD, into thy rest; thou, and the ark of thy strength” (Ps 132:8), and repeats the covenant: “The LORD hath sworn in truth unto David… Of the fruit of thy body will I set upon thy throne” (Ps 132:11).",
      { labelOffset: [-10, 20], labelH: "RIGHT", labelV: "TOP" }),
    P("rabbah-bathsheba", "Rabbah & Jerusalem — Bathsheba & Nathan", 31.9539, 35.9340, GOLD,
      "Rabbah (Ammon) & Jerusalem — Bathsheba, Nathan's Rebuke & Psalm 51", "c. 995 BC",
      "Rabbah of the Ammonites (Amman citadel, Jordan) · David's palace in Jerusalem",
      "2 Sam 11:1–27; 2 Sam 12:1–25; 1 Chr 20:1–3",
      "“And Nathan said to David, Thou art the man.” (2 Sam 12:7)",
      "Bruce Gore, The Life of David, episodes 14 “David and Bathsheba (2 Samuel 10 – 11)” and 15 “Thou art the man! (2 Samuel 12)”",
      "While Joab besieged Rabbah of Ammon, David stayed in Jerusalem. From his roof he saw Bathsheba, the wife of Uriah the Hittite, and took her. When she conceived, David brought Uriah home from the war, and when Uriah refused to go to his house, David sent him back with a letter ordering Joab to put him in the front line, where he was killed. The prophet Nathan told David the parable of the rich man and the poor man's lamb, then declared “Thou art the man.” David confessed, “I have sinned against the LORD.” The child died, and afterward Solomon was born. Gore treats this as the turning point of David's reign, where sin brought lasting trouble into his house.",
      "Rabbah, capital of the Ammonites, is the citadel hill (Jabal al-Qal'a) in modern Amman, Jordan. Excavations there have found Ammonite fortifications and Iron Age remains. The Ammonite kingdom is also known from inscriptions such as the Amman Citadel Inscription.",
      "Psalm 51, David's prayer of repentance, is headed “when Nathan the prophet came unto him, after he had gone in to Bathsheba”: “Create in me a clean heart, O God; and renew a right spirit within me” (Ps 51:10)."),
    P("mahanaim-absalom", "Mahanaim — Absalom's Rebellion", 32.2400, 35.6400, GOLD,
      "Mahanaim & the Wood of Ephraim — Absalom's Rebellion", "c. 980 BC",
      "Mahanaim, east of the Jordan in Gilead · David's refuge during Absalom's revolt",
      "2 Sam 15:1–37; 2 Sam 16:1–23; 2 Sam 17:24–29; 2 Sam 18:1–33",
      "“And the king was much moved, and went up to the chamber over the gate, and wept: and as he went, thus he said, O my son Absalom, my son, my son Absalom! would God I had died for thee.” (2 Sam 18:33)",
      "Bruce Gore, The Life of David, episodes 16–21: “Amnon and Tamar (2 Samuel 13)”, “Absalom returns to Jerusalem (2 Samuel 14)”, “Absalom Rebels (2 Samuel 15 – 16)”, “David Escapes while Absalom Hesitates (2 Samuel 16–17)”, “The Defeat of Absalom (2 Samuel 18)” and “David Returns to Jerusalem (2 Sam. 19:9–43)”",
      "After Amnon's crime against Tamar and Absalom's revenge, Absalom spent years winning the hearts of Israel. He proclaimed himself king at Hebron, and David fled Jerusalem barefoot and weeping over the Mount of Olives. Absalom's counselor Ahithophel advised a night attack, but Hushai's counsel delayed it, giving David time to cross the Jordan to Mahanaim. In the battle in the wood of Ephraim, Absalom was caught by his hair in an oak and killed by Joab, and David mourned his son. Gore follows the family tragedy that Nathan had foretold.",
      "Mahanaim, where Jacob met the angels (Gen 32:2) and where Ish-bosheth ruled, lay in Gilead east of the Jordan. It is often identified with Tell edh-Dhahab on the Jabbok River, though the identification is not certain. Excavations in the area show fortified settlement in the Iron Age.",
      "Psalm 3 is headed “when he fled from Absalom his son”: “But thou, O LORD, art a shield for me; my glory, and the lifter up of mine head” (Ps 3:3)."),
    P("araunah-threshing-floor", "Araunah's Threshing Floor — Future Temple Site", 31.7781, 35.2354, GOLD,
      "Threshing Floor of Araunah (Mount Moriah) — David Purchases the Future Temple Site", "c. 975 BC",
      "Mount Moriah, Jerusalem · the threshing floor of Araunah the Jebusite",
      "2 Sam 24:18–25; 1 Chr 21:18–30; 1 Chr 22:1",
      "“Nay; but I will surely buy it of thee at a price: neither will I offer burnt offerings unto the LORD my God of that which doth cost me nothing.” (2 Sam 24:24)",
      "Bruce Gore, The Life of David, episode 22 “David's Song of Praise (2 Samuel 22)” closes the series on David's worship; the census and altar on Araunah's threshing floor follow in 2 Samuel 24",
      "David ordered a census of Israel, then repented. The prophet Gad offered him a choice of judgments, and a plague struck the land. When the angel stood by the threshing floor of Araunah the Jebusite, David prayed, and Gad told him to build an altar there. David insisted on paying Araunah for the threshing floor and oxen, and built an altar to the LORD. Chronicles records that David said, “This is the house of the LORD God, and this is the altar of the burnt offering for Israel” (1 Chr 22:1), marking the site where Solomon would build the Temple.",
      "Mount Moriah is identified with the Temple Mount in Jerusalem (2 Chr 3:1), where Abraham was told to offer Isaac (Gen 22:2). The large exposed bedrock at the center of the platform, traditionally associated with the Foundation Stone, is often thought to have served as a threshing floor, though the Temple itself cannot be excavated.",
      "Psalm 30, “A Psalm and Song at the dedication of the house of David,” and David's song of praise in 2 Samuel 22 (paralleled in Psalm 18) celebrate the LORD as “my rock, and my fortress, and my deliverer.”",
      { labelOffset: [12, -18], labelH: "LEFT" }),
    P("gihon-solomon", "Gihon Spring — Solomon Anointed King", 31.7728, 35.2369, BLUE,
      "Gihon Spring — Solomon Anointed King & David's Final Charge", "c. 970 BC",
      "Gihon Spring, Kidron Valley on the east side of the City of David, Jerusalem",
      "1 Kgs 1:28–40; 1 Kgs 2:1–12; 1 Chr 29:22–28",
      "“And let Zadok the priest and Nathan the prophet anoint him there king over Israel: and blow ye with the trumpet, and say, God save king Solomon.” (1 Kgs 1:34)",
      "Solomon's accession follows David's life; it continues the United Kingdom story after Bruce Gore's Life of David series",
      "When David's son Adonijah tried to make himself king, Bathsheba and Nathan reminded David of his oath that Solomon would reign. David ordered Zadok the priest, Nathan the prophet and Benaiah to bring Solomon down to Gihon, anoint him, and proclaim him king. The people rejoiced so loudly that “the earth rent with the sound.” David charged Solomon to keep the law of Moses, and David died and was buried in the City of David after reigning forty years.",
      "The Gihon Spring is the only major perennial spring in ancient Jerusalem and the reason the city was settled on the ridge above it. Its waters were later channeled by Hezekiah's Tunnel (c. 701 BC) to the Pool of Siloam, showing how central the spring was to Jerusalem's water supply for centuries.",
      "Psalm 72, “for Solomon,” prays for the king's righteous rule: “Give the king thy judgments, O God, and thy righteousness unto the king's son” (Ps 72:1).",
      { labelOffset: [12, 22], labelH: "LEFT", labelV: "TOP" }),
    P("gibeon-wisdom", "Gibeon — Solomon's Prayer for Wisdom", 31.8472, 35.1833, BLUE,
      "Gibeon — Solomon's Dream & Prayer for Wisdom", "c. 969 BC",
      "Gibeon (el-Jib), Benjamin, about 9 km northwest of Jerusalem · the great high place",
      "1 Kgs 3:4–15; 2 Chr 1:3–13",
      "“Give therefore thy servant an understanding heart to judge thy people, that I may discern between good and bad.” (1 Kgs 3:9)",
      "Solomon's reign continues the United Kingdom story beyond Bruce Gore's Life of David series",
      "Solomon went to Gibeon, “the great high place,” and offered a thousand burnt offerings. In a dream the LORD said, “Ask what I shall give thee.” Solomon asked for an understanding heart to judge God's people, and the LORD was pleased, giving him wisdom and also riches and honor. Soon afterward Solomon judged between two women who both claimed the same baby, and all Israel saw that the wisdom of God was in him.",
      "Gibeon is identified with the village of el-Jib. James Pritchard's excavations (1956–1962) uncovered a great circular rock-cut pool about 11 m across and 25 m deep, reached by a spiral staircase, often compared with the “pool of Gibeon” where Abner's and Joab's men met (2 Sam 2:13). Dozens of jar handles stamped “gb'n” (Gibeon) confirmed the site's name.",
      "Solomon is credited with much of the wisdom literature: “he spake three thousand proverbs: and his songs were a thousand and five” (1 Kgs 4:32). Proverbs opens, “The proverbs of Solomon the son of David, king of Israel” (Prov 1:1)."),
    P("solomons-temple", "Mount Moriah — Solomon's Temple", 31.7780, 35.2353, BLUE,
      "Mount Moriah, Jerusalem — Building & Dedication of Solomon's Temple", "966–959 BC",
      "Mount Moriah, Temple Mount, Jerusalem · built on the threshing floor David bought from Araunah",
      "1 Kgs 6:1–38; 1 Kgs 7:13–51; 1 Kgs 8:1–66; 2 Chr 3:1–7:10",
      "“And it came to pass, when the priests were come out of the holy place, that the cloud filled the house of the LORD.” (1 Kgs 8:10)",
      "Solomon's Temple fulfills David's desire to build a house for the LORD (2 Sam 7); Bruce Gore's series ends with David's song of praise",
      "In the fourth year of his reign, 480 years after the Exodus, Solomon began building the Temple, using cedar and cypress from Lebanon and stone cut at the quarry. After seven years it was finished. At its dedication during the Feast of Tabernacles, the priests brought the Ark into the Most Holy Place, the glory of the LORD filled the house, and Solomon prayed a long prayer of dedication asking God to hear his people when they prayed toward this place. The LORD answered that his eyes and heart would be there perpetually.",
      "The Temple Mount has not been excavated, so the Temple itself is known from the biblical description. Temples with a similar three-part plan (porch, main hall and inner sanctuary) have been found at Ain Dara in northern Syria and at Tel Tayinat, supporting the architectural world described in 1 Kings 6. In 1979 a small ivory pomegranate inscribed “Holy to the priests, belonging to the House of the LORD” came to light; many scholars think it may have adorned a priestly staff from the Temple, though its authenticity has been debated.",
      "Psalms 120–134, the “Songs of degrees,” were sung by pilgrims going up to the Temple: “I was glad when they said unto me, Let us go into the house of the LORD” (Ps 122:1).",
      { labelOffset: [-12, -30], labelH: "RIGHT" }),
    P("tyre-lebanon", "Tyre & Lebanon — Hiram's Cedar Route", 33.2705, 35.1960, TEAL,
      "Tyre & Lebanon (Hiram's Cedar Route) — Phoenician Alliance & Timber Supply", "966–959 BC",
      "Tyre, Phoenician coast of Lebanon · cedar forests of Mount Lebanon",
      "1 Kgs 5:1–18; 2 Chr 2:3–16",
      "“Now therefore command thou that they hew me cedar trees out of Lebanon.” (1 Kgs 5:6)",
      "Solomon's Phoenician alliance continues the friendship Hiram of Tyre showed David (2 Sam 5:11)",
      "Hiram king of Tyre had been a friend of David, and when Solomon became king, Hiram sent messengers. Solomon asked for cedar and cypress from Lebanon for the Temple. Hiram agreed, and his servants brought logs down from Lebanon to the sea, floated them in rafts to the place Solomon chose, and delivered them there. In return Solomon gave Hiram wheat and oil each year. Hiram also sent Hiram-abi, a craftsman skilled in bronze, who made the Temple's pillars and bronze furnishings.",
      "Tyre was a major Phoenician port city, partly on an island, famous for its seafarers, purple dye and trade. The cedars of Lebanon grew in the mountain forests east of the coast; ancient Egyptian and Mesopotamian records also describe importing Lebanese cedar for temples and palaces. Floating logs in rafts along the coast was the usual way to move heavy timber.",
      "Psalm 92:12: “The righteous shall flourish like the palm tree: he shall grow like a cedar in Lebanon.” Psalm 104:16 speaks of “the cedars of Lebanon, which he hath planted.”"),
    P("ezion-geber-sheba", "Ezion-Geber & Sheba — Ophir Gold & Wisdom", 29.5450, 34.9800, TEAL,
      "Ezion-Geber (Gulf of Aqaba) & the Queen of Sheba Trade Route — Ophir Gold Fleet & the Wisdom Books", "c. 950 BC",
      "Ezion-Geber, near Elath at the head of the Gulf of Aqaba · Red Sea route toward Ophir and Arabia",
      "1 Kgs 9:26–28; 1 Kgs 10:1–13; 1 Kgs 10:22; 2 Chr 8:17–18; 2 Chr 9:1–12",
      "“And when the queen of Sheba heard of the fame of Solomon concerning the name of the LORD, she came to prove him with hard questions.” (1 Kgs 10:1)",
      "Solomon's wealth and wisdom close the United Kingdom's golden age, after the reign of David",
      "Solomon built a fleet of ships at Ezion-Geber beside Elath on the shore of the Red Sea. Hiram sent his sailors, and the fleet brought gold from Ophir, as well as algum wood and precious stones. The queen of Sheba came to Jerusalem with camels bearing spices, gold and precious stones, tested Solomon with hard questions, and blessed the LORD who set him on the throne. Solomon's navy also brought gold, silver, ivory, apes and peacocks.",
      "Tell el-Kheleifeh, at the northern end of the Gulf of Aqaba, was excavated by Nelson Glueck (1938–1940), who identified it as Ezion-Geber; later study dated most of its fortress remains to the 8th–6th centuries BC, so the identification is debated. Sheba (Saba) was a wealthy kingdom in southwest Arabia (Yemen) that controlled the incense trade; Sabaean inscriptions and temples are well known from Marib.",
      "Solomon's wisdom books: Proverbs, the Song of Songs (“The song of songs, which is Solomon's,” Song 1:1) and, by tradition, Ecclesiastes (“the Preacher, the son of David, king in Jerusalem,” Eccl 1:1)."),
    P("tel-dan-stele", "Tel Dan — “House of David” Stele", 33.2489, 35.6525, TEAL,
      "Tel Dan (Northern Israel) — Tel Dan Stele, “House of David” Inscription", "c. 840 BC",
      "Tel Dan, at the foot of Mount Hermon near the springs of the Jordan · northern border city of Israel",
      "2 Sam 7:16; 1 Kgs 12:28–30",
      "“And thine house and thy kingdom shall be established for ever before thee: thy throne shall be established for ever.” (2 Sam 7:16)",
      "Archaeological confirmation of David's dynasty, about a century after Solomon; background to the divided kingdom that follows the United Kingdom",
      "After Solomon's death the kingdom split, and Jeroboam set up golden calves at Dan and Bethel. About a century later, an Aramean king of Damascus, probably Hazael, set up a victory monument at Dan boasting of defeating the kings of Israel and of the “House of David.” It is the earliest known mention of David outside the Bible and shows that neighboring kingdoms knew Judah's royal dynasty by David's name.",
      "Fragments of a black basalt stele written in Aramaic were found at Tel Dan by Avraham Biran and Joseph Naveh in 1993 and 1994. One line reads “House of David” (bytdwd), and the text mentions the king of Israel and the “king of the House of David.” The fragments are displayed in the Israel Museum. Most scholars accept the reading “House of David,” which confirms that David was remembered as the founder of Judah's royal line.",
      "Psalm 89 celebrates the Davidic covenant: “My covenant will I not break… His seed shall endure for ever, and his throne as the sun before me” (Ps 89:34–36).")
  ];

  var SHAPES = {};
  var ROUTES = {};
  ROUTES[KV] = [
    { kind: "flight", label: "David's Flight from Saul (c. 1020–1010 BC)", path: [
      [31.7054, 35.2024], [31.8230, 35.2310], [31.7950, 35.2450], [31.6500, 35.0000], [31.4614, 35.3886],
      [31.3800, 34.6800], [31.5326, 35.0998], [31.7717, 35.2354]
    ] },
    { kind: "timber", label: "Solomon's Timber Route: Tyre → Jerusalem (966–959 BC)", path: [
      [33.2705, 35.1960], [33.0500, 35.1000], [32.8200, 34.9600], [32.5000, 34.8900], [32.0500, 34.7500],
      [31.9000, 34.8000], [31.8000, 35.0000], [31.7780, 35.2353]
    ] },
    { kind: "redsea", label: "Solomon's Red Sea Trade Route: Jerusalem → Ezion-Geber (c. 950 BC)", dashed: true, path: [
      [31.7717, 35.2354], [31.5326, 35.0998], [31.1800, 35.0200], [30.8500, 35.0000], [30.3300, 35.4400],
      [29.9500, 35.0600], [29.5450, 34.9800]
    ] }
  ];
  var ROUTE_COLORS = { flight: "#f97316", timber: "#2dd4bf", redsea: "#a78bfa" };
  var ROUTE_LEGEND = {};
  ROUTE_LEGEND[KV] = [
    ["flight", "David's Flight from Saul: Bethlehem → Gibeah → Nob → Adullam → En-Gedi → Ziklag → Hebron → Jerusalem"],
    ["timber", "Solomon's Timber Route: Tyre & Lebanon → Jerusalem"],
    ["redsea", "Solomon's Red Sea Trade Route: Jerusalem → Ezion-Geber (Queen of Sheba / Ophir)"]
  ];

  var pinIndex = {};
  Object.keys(PINS).forEach(function (k) {
    PINS[k].forEach(function (p, i) { p.layerKey = k; p.n = i + 1; pinIndex[k + "|" + p.id] = p; });
    (SHAPES[k] || []).forEach(function (s) { s.layerKey = k; pinIndex[k + "|shape:" + s.id] = s; });
  });

  function compareHtml(p) {
    var out = [];
    out.push('<div class="bld-compare">');
    out.push('<div class="bld-box bld-scripture"><div class="bld-box-title">&#128220; Scripture</div><div class="bld-ref gsx-card-ref">' + esc(p.sRef) + '</div><div class="bld-quote">' + esc(p.sQuote) + '</div></div>');
    out.push('<div class="bld-box bld-history"><div class="bld-box-title">&#127963; Historical &amp; Bruce Gore Series Context</div><div class="bld-hdate">' + esc(p.date) + '</div><div class="bld-htext">' + esc(p.hText) + '</div><div class="bld-wit"><b>Series:</b> ' + esc(p.gore) + '</div></div>');
    if (p.arch) out.push('<div class="bld-box bld-arch"><div class="bld-box-title">&#9935;&#65039; Archaeological Evidence</div><div class="bld-atext">' + esc(p.arch) + '</div></div>');
    if (p.wisdom) out.push('<div class="bld-box bld-wisdom"><div class="bld-box-title">&#127925; Psalms &amp; Wisdom Connection</div><div class="bld-wtext gsx-card-ref">' + esc(p.wisdom) + '</div></div>');
    out.push('</div>');
    return out.join("");
  }

  function legendHtml(k) {
    var out = ['<div class="bld-legend">'];
    (SHAPES[k] || []).forEach(function (s) {
      out.push('<span><i class="' + (s.type === "area" ? "bld-swatch" : "bld-swatch") + '" style="background:' + s.color + '"></i>' + esc(s.label) + '</span>');
    });
    (ROUTE_LEGEND[k] || []).forEach(function (r) {
      out.push('<span><i class="bld-line" style="background:' + ROUTE_COLORS[r[0]] + '"></i>' + esc(r[1]) + '</span>');
    });
    out.push('</div>');
    return out.join("");
  }

  // GS-302: Will's original Batch 1 illustrations (copyright-free), via the shared Bible Scene Pictures helper.
  function scenePicHtml(p) {
    var one = root.GsaBibleScenePicHtml;
    if (!one || !p) return "";
    if (p.id === "elah-goliath") {
      return one({ src: "david-goliath-elah.jpg", title: "David & Goliath in the Valley of Elah",
        ref: "1 Samuel 17:40\u201350",
        caption: "Young shepherd David took his sling and a stone from the brook and struck down the Philistine champion Goliath, while the armies of Israel and the Philistines watched from the hillsides." });
    }
    if (p.id === "solomons-temple") {
      return one({ src: "solomons-temple-jerusalem.jpg", title: "Solomon's Temple on Mount Moriah, Jerusalem",
        ref: "1 Kings 6\u20138; 2 Chronicles 7:1\u20133",
        caption: "Solomon built the First Temple with its two bronze pillars and the bronze Sea in the courtyard; at its dedication the glory of the LORD filled the house." });
    }
    // GS-309: Batches 3-5 scene pictures.
    if (root.GsaBibleScenesHtml && p.id) return root.GsaBibleScenesHtml("bld:" + p.id);
    return "";
  }

  function cardHtml(p) {
    var k = p.layerKey;
    var list = PINS[k];
    var out = ['<div class="bld-card" data-bld-layer="' + esc(k) + '">'];
    if (p.type) {
      out.push('<div class="bld-top"><span class="bld-step">' + (p.type === "area" ? "Dated area" : "Dated territory") + '</span><span class="bld-date">' + esc(p.date) + '</span></div>');
    } else {
      out.push('<div class="bld-top"><span class="bld-step">Pin ' + p.n + ' of ' + list.length + '</span><span class="bld-date">' + esc(p.date) + '</span></div>');
    }
    if (p.place) out.push('<div class="bld-place">' + esc(p.place) + '</div>');
    out.push(compareHtml(p));
    out.push(scenePicHtml(p));
    if (!p.type) {
      out.push('<div class="bld-nav">' + list.map(function (q) {
        return '<button type="button" class="bld-nav-btn' + (q.id === p.id ? " is-current" : "") + '" data-bld-jump="' + esc(k + "|" + q.id) + '" title="' + esc(q.name + " · " + q.date) + '">' + q.n + '</button>';
      }).join("") + '</div>');
    }
    out.push(legendHtml(k));
    out.push('<span class="bld-credit">' + esc(LAYERS[k].episodes) + '. ' + esc(CREDIT.replace(/^Sources: /, 'Other sources: ')) + '</span>');
    out.push('</div>');
    return out.join("");
  }

  function titleOf(p) { return (p.type ? p.label : p.name) + " · " + p.date; }

  // ------------------------------------------------------------------ popup chrome: minimize button
  function ensureMinButton() {
    var card = document.getElementById("selected");
    if (!card || card.querySelector(".bld-pin-min")) return;
    var b = document.createElement("button");
    b.type = "button";
    b.className = "bld-pin-min";
    b.title = "Minimize";
    b.setAttribute("aria-label", "Minimize");
    b.innerHTML = "&minus;";
    b.addEventListener("click", function (ev) {
      ev.stopPropagation();
      var min = card.classList.toggle("bld-pin-minimized");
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
    var ours = !!body.querySelector(".bld-card") && !card.hidden;
    if (ours) keepDockedPanel();
    var btn = card.querySelector(".bld-pin-min");
    if (ours) {
      ensureMinButton();
      card.classList.add("bld-pin-open");
    } else {
      if (btn) btn.remove();
      card.classList.remove("bld-pin-open", "bld-pin-minimized");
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
    var c = body.querySelector(".bld-card");
    if (c && (!k || c.getAttribute("data-bld-layer") === k)) {
      card.hidden = true;
      card.classList.remove("is-open", "bld-pin-open", "bld-pin-minimized");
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
    return { lat: p.lat, lon: p.lon, name: titleOf(p), bldId: p.id, bldLayer: key, xlKey: key, xl: true, layer: "xl:" + key, kind: kindLabel };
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
        pixelOffset: new Cesium.Cartesian2(p.labelOffset ? p.labelOffset[0] : 0, p.labelOffset ? p.labelOffset[1] : -18),
        horizontalOrigin: Cesium.HorizontalOrigin[p.labelH || "CENTER"],
        verticalOrigin: Cesium.VerticalOrigin[p.labelV || "BOTTOM"],
        disableDepthTestDistance: Number.POSITIVE_INFINITY,
        scaleByDistance: new Cesium.NearFarScalar(2.0e5, 1.0, 6.0e6, 0.7)
      }
    });
    if (e) { e._xl = item; e._xlLabel = true; }
    addEnt(key, {
      position: Cesium.Cartesian3.fromDegrees(p.lon, p.lat),
      label: { text: String(p.n), font: "bold 11px system-ui, sans-serif", fillColor: Cesium.Color.WHITE, outlineColor: Cesium.Color.BLACK, outlineWidth: 3, style: Cesium.LabelStyle.FILL_AND_OUTLINE, pixelOffset: new Cesium.Cartesian2(p.farOffset ? p.farOffset[0] : 0, p.farOffset ? p.farOffset[1] : -12), horizontalOrigin: Cesium.HorizontalOrigin[p.farH || "CENTER"], verticalOrigin: Cesium.VerticalOrigin[p.farV || "BOTTOM"], disableDepthTestDistance: Number.POSITIVE_INFINITY, distanceDisplayCondition: new Cesium.DistanceDisplayCondition(2.6e5, 4.0e7) }
    });
  }

  function drawShape(key, s) {
    var Cesium = root.Cesium;
    var flat = [];
    s.ring.forEach(function (pt) { flat.push(pt[0], pt[1]); });
    var positions = Cesium.Cartesian3.fromDegreesArray(flat);
    var base = Cesium.Color.fromCssColorString(s.color);
    var item = { lat: s.center[1], lon: s.center[0], name: titleOf(s), bldShape: s.id, bldLayer: key, xlKey: key, xl: true, layer: "xl:" + key, kind: LAYERS[key].name };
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

  function openPin(ref, noFly) {
    var p = pinIndex[ref];
    if (!p) return;
    var card = document.getElementById("selected");
    var body = document.getElementById("selected-body");
    if (card && body) {
      body.innerHTML = "<strong>" + esc(titleOf(p)) + "</strong>" + cardHtml(p);
      card.hidden = false;
      card.classList.add("is-open");
      card.classList.remove("bld-pin-minimized");
      syncChrome();
    }
    var v = viewer();
    if (!noFly && v && root.Cesium && !p.type) {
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
      var b = ev.target && ev.target.closest ? ev.target.closest("[data-bld-jump]") : null;
      if (!b) return;
      ev.preventDefault();
      openPin(b.getAttribute("data-bld-jump"));
    });
  }

  var loader = {
    add: function (Lr, s, api) {
      viewerRef = api && typeof api.viewer === "function" ? api.viewer() : root.viewer;
      var key = Lr.key;
      if (!LAYERS[key]) return { bld: false };
      bindClicks();
      observeCard();
      watchDock();
      activeKeys[key] = true;
      clearKey(key);
      (SHAPES[key] || []).forEach(function (sh) { drawShape(key, sh); });
      (ROUTES[key] || []).forEach(function (r) { drawRoute(key, r); });
      PINS[key].forEach(function (p) { drawPin(key, p); });
      s.count = PINS[key].length;
      flyOverview(key);
      // GS-295: open Pin 1 cleanly beside the docked Layers panel, keeping the overview flight.
      openPin(key + "|" + PINS[key][0].id, true);
      var v = viewer();
      if (v && v.scene.requestRender) v.scene.requestRender();
      return { bld: true, count: PINS[key].length };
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
      var key = item.bldLayer || item.xlKey;
      var p = item.bldShape ? pinIndex[key + "|shape:" + item.bldShape] : pinIndex[key + "|" + item.bldId];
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

  root.GsaBibleLifeOfDavid = {
    layers: LAYERS, pins: PINS, shapes: SHAPES, routes: ROUTES, cardHtml: cardHtml, openPin: openPin,
    entities: function (k) { return (entsByKey[k] || []).length; }, credit: CREDIT
  };
})(window);
