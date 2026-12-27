/* globalbiblehistory.app only — Bruce Gore "Law and Legal Theory in America" (6-part series, 2026) (GS-299):
 *   Law & Legal Theory in America -> AD 100 – Present · Church History (bible-era-7)
 * 17 dated pins tracing the Biblical and Christian roots of Western and American law, from Sinai to Washington, D.C.,
 * and the turn-of-the-20th-century shift in American legal theory that Bruce Gore describes, with lineage arcs
 * Sinai → Jerusalem → Constantinople → Winchester → Runnymede → Geneva → Leiden → Plymouth → Philadelphia → Washington.
 * Every pin pairs "Scripture / Biblical Foundation" with "Law & History (Bruce Gore & Primary Sources)".
 * Zero outbound links.
 */
(function (root) {
  "use strict";
  var REG = root.GSX_REGISTRY || (root.GSX_REGISTRY = { layers: [], newGroups: [] });
  if (!REG.layers) return;

  var KIND = "bible-law-america";
  var KV = "bla-law-legal-theory";

  var LAYERS = {};
  LAYERS[KV] = {
    key: KV, name: "Law & Legal Theory in America (c. 1446 BC–Present)", group: "bible-era-7", sub: "Church History", color: "#f59e0b",
    episodes: "Bruce Gore, Law and Legal Theory in America (6 parts: 1. Biblical Perspectives on Law and the American Legal System; 2. How to Think Like a Lawyer; 3. Legal Education in America: Jurisdiction; 4. Equality under the Law; 5. Vow, Dominion, Restitution; 6. The Idea of Fault in American Legal Theory)",
    desc: "17 dated pins tracing the Biblical and Christian roots of Western and American law: Mount Sinai & the Ten Commandments (c. 1446 BC), Jerusalem & the courts at the gate (Deuteronomy 16–17), Constantinople & Justinian's Corpus Juris Civilis (AD 529–534), Alfred the Great's Doom Book at Winchester (c. AD 893), Magna Carta at Runnymede (1215), Calvin & limited jurisdiction in Geneva (1536–1564), Rutherford's Lex Rex in Scotland (1644), the Pilgrims in Leiden (1609–1620), Blackstone's Commentaries at Oxford (1765–1769), the Mayflower Compact at Plymouth (1620), the Fundamental Orders of Connecticut (1639), the Massachusetts Body of Liberties (1641), the Declaration of Independence (1776) and the U.S. Constitution (1787) in Philadelphia, Langdell's case method at Harvard (1870), Holmes's The Common Law (1881), and the U.S. Supreme Court & its lawgiver friezes in Washington, D.C.; with golden lineage arcs from Sinai to Washington. Every pin pairs Scripture / Biblical Foundation with Law & History.",
    fly: [-28.0, 40.0, 13500000]
  };
  var CREDIT = "Sources: Bruce Gore, Law and Legal Theory in America (6-part series); Scripture (KJV); Justinian, Corpus Juris Civilis; Alfred the Great, Doom Book (Domboc); Magna Carta (1215); John Calvin, Institutes of the Christian Religion (IV.20); Samuel Rutherford, Lex, Rex (1644); William Bradford, Of Plymouth Plantation; the Mayflower Compact (1620); Fundamental Orders of Connecticut (1639); Massachusetts Body of Liberties (1641); William Blackstone, Commentaries on the Laws of England (1765–1769); Jesse Root, Reports (1798); Declaration of Independence (1776); U.S. Constitution (1787); James Madison, The Federalist No. 51; Joseph Story; Christopher Columbus Langdell; Oliver Wendell Holmes Jr., The Common Law (1881) and The Path of the Law (1897); Charles Finney, Memoirs. Dates follow the standard chronology. Zero outbound links.";

  // ------------------------------------------------------------------ GS-323: Biblical Roots of American Liberty & the Constitution
  var KV2 = "bla-biblical-roots-liberty";
  LAYERS[KV2] = {
    key: KV2, name: "Biblical Roots of American Liberty & the Constitution (1540s–1791)", group: "bible-era-7", sub: "Church History", color: "#2563eb",
    episodes: "Bruce Gore, historical lectures on the American Revolution and the roots of the American Constitution (presented here around biblical principles, Christian liberty, covenant government, the rule of law and Scripture)",
    desc: "11 dated pins tracing the biblical and historical roots of American liberty and constitutional government: Geneva & biblical covenant government (1540s–1550s), Edinburgh & Lex, Rex (1644), the Mayflower Compact at Plymouth (1620), the Fundamental Orders of Connecticut at Hartford (1639), the Great Awakening at Northampton (1734–1744), colonial pastors preaching liberty in Boston (1760s–1775), Lexington & Concord (1775), the Mecklenburg Resolves at Charlotte (1775), the Declaration of Independence (1776) and the Constitution & separation of powers (1787) in Philadelphia, and the Bill of Rights & freedom of conscience (1789–1791); with a liberty lineage arc from Geneva to New York. Every pin pairs Scripture / Biblical Foundation with Liberty & History.",
    fly: [-28.0, 40.0, 13500000],
    credit: "Sources: Bruce Gore, historical lectures on the American Revolution and the roots of the American Constitution; Scripture (KJV); John Calvin, Institutes of the Christian Religion (IV.20); Samuel Rutherford, Lex, Rex (1644); the Mayflower Compact (1620); Fundamental Orders of Connecticut (1639); Jonathan Edwards; colonial election sermons; Mecklenburg Resolves (1775); Declaration of Independence (1776); U.S. Constitution (1787); James Madison, The Federalist No. 51; U.S. Bill of Rights (1791). Dates follow the standard chronology. Zero outbound links."
  };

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

  // ------------------------------------------------------------------ territories ([lon, lat])
  var SHAPES = {};
  SHAPES[KV] = [];

  // ------------------------------------------------------------------ lineage arcs ([lat, lon])
  function arc(a, b, n, bend) {
    var pts = [];
    for (var i = 0; i <= n; i++) {
      var t = i / n;
      var lat = a[0] + (b[0] - a[0]) * t;
      var lon = a[1] + (b[1] - a[1]) * t;
      lat += Math.sin(Math.PI * t) * (bend || 0);
      pts.push([lat, lon]);
    }
    return pts;
  }
  var SINAI = [28.5394, 33.9750], JERUS = [31.7767, 35.2345], CONST = [41.0086, 28.9802], WINCH = [51.0605, -1.3130];
  var RUNNY = [51.4444, -0.5650], GENEVA = [46.2044, 6.1432], LEIDEN = [52.1601, 4.4970], PLYM = [41.9584, -70.6673];
  var PHILA = [39.9489, -75.1500], DC = [38.8907, -77.0044];
  var ROUTES = {};
  ROUTES[KV] = [
    { id: "lineage-old-world", kind: "lineage", date: "c. 1446 BC–AD 1620", shortLabel: "Lineage of Law: Sinai → Jerusalem → Constantinople → Winchester → Runnymede → Geneva → Leiden",
      label: "Lineage of Law (c. 1446 BC–AD 1620): Mount Sinai → Jerusalem → Constantinople → Winchester → Runnymede → Geneva → Leiden",
      path: [SINAI].concat(arc(SINAI, JERUS, 8, 0.3).slice(1), arc(JERUS, CONST, 16, 1.5).slice(1), arc(CONST, WINCH, 24, 3.0).slice(1), arc(WINCH, RUNNY, 6, 0.1).slice(1), arc(RUNNY, GENEVA, 12, 0.4).slice(1), arc(GENEVA, LEIDEN, 12, 0.3).slice(1)) },
    { id: "lineage-atlantic", kind: "atlantic", date: "1620", shortLabel: "Atlantic Crossing of Covenant Law: Leiden → Plymouth (1620)",
      label: "Atlantic Crossing of Covenant Law (1620): Leiden → Southampton → Plymouth, Massachusetts",
      path: arc(LEIDEN, PLYM, 30, 6.0) },
    { id: "lineage-america", kind: "lineage", date: "1620–1789", shortLabel: "American Founding: Plymouth → Philadelphia → Washington, D.C.",
      label: "American Founding (1620–1789): Plymouth → Hartford → Boston → Philadelphia → Washington, D.C.",
      path: [PLYM, [41.7658, -72.6734], [42.3601, -71.0589], [41.30, -72.90], [40.7128, -74.0060], PHILA, [39.2904, -76.6122], DC] },
    { id: "branch-scotland", kind: "branch", date: "1644", shortLabel: "Lex Rex branch: Scotland (1644)",
      label: "Lex Rex branch: Runnymede / London → St. Andrews, Scotland (Samuel Rutherford, 1644)", dashed: true,
      path: arc(RUNNY, [56.3398, -2.7967], 12, 0.2) },
    { id: "branch-oxford", kind: "branch", date: "1765–1769", shortLabel: "Blackstone branch: Oxford (1765–1769)",
      label: "Blackstone branch: Runnymede → Oxford (Commentaries, 1765–1769)", dashed: true,
      path: arc(RUNNY, [51.7548, -1.2544], 6, 0.05) }
  ];
  var ROUTE_COLORS = { lineage: "#f59e0b", atlantic: "#fde68a", branch: "#a78bfa" };
  var ROUTE_LEGEND = {};
  ROUTE_LEGEND[KV] = [["lineage", "Lineage of Biblical law: Sinai → Jerusalem → Constantinople → Winchester → Runnymede → Geneva → Leiden, and Plymouth → Philadelphia → Washington"], ["atlantic", "Atlantic crossing: Leiden → Plymouth (1620)"], ["branch", "Branches: Scotland (Lex Rex, 1644) and Oxford (Blackstone, 1765–1769)"]];


  // GS-323: liberty lineage arc for the Biblical Roots of American Liberty layer.
  var EDIN = [55.9533, -3.1883], HART = [41.7658, -72.6734], NORTH = [42.3251, -72.6412], BOS = [42.3601, -71.0589];
  var LEX = [42.4473, -71.2245], CHAR = [35.2271, -80.8431], NYC = [40.7074, -74.0103];
  SHAPES[KV2] = [];
  ROUTES[KV2] = [
    { id: "liberty-atlantic", kind: "atlantic", date: "1540s–1620", shortLabel: "Covenant Liberty Crosses the Atlantic: Geneva → Edinburgh → Plymouth",
      label: "Covenant Liberty Crosses the Atlantic (1540s–1620): Geneva → Edinburgh → Plymouth, Massachusetts",
      path: arc(GENEVA, EDIN, 14, 0.6).concat(arc(EDIN, PLYM, 30, 6.0).slice(1)) },
    { id: "liberty-america", kind: "lineage", date: "1620–1791", shortLabel: "American Liberty: Plymouth → Hartford → Northampton → Boston → Philadelphia → New York",
      label: "American Liberty (1620–1791): Plymouth → Hartford → Northampton → Boston → Lexington → Charlotte → Philadelphia → New York",
      path: [PLYM, HART, NORTH, BOS, LEX, CHAR, PHILA, NYC] }
  ];
  ROUTE_LEGEND[KV2] = [["atlantic", "Covenant liberty crosses the Atlantic: Geneva → Edinburgh → Plymouth (1540s–1620)"], ["lineage", "American liberty: Plymouth → Hartford → Boston → Philadelphia → New York (1620–1791)"]];

  // ------------------------------------------------------------------ pins
  function P(id, short, lat, lon, color, name, date, place, sRef, sQuote, sNote, hText, witnesses, extra) {
    var o = { id: id, short: short, lat: lat, lon: lon, color: color, name: name, date: date, place: place, sRef: sRef, sQuote: sQuote, sNote: sNote, hText: hText, witnesses: witnesses };
    if (extra) Object.keys(extra).forEach(function (k) { o[k] = extra[k]; });
    return o;
  }
  var G = "#f59e0b", B = "#38bdf8", R = "#f87171";
  var PINS = {};
  PINS[KV] = [
    P("sinai", "Mount Sinai — Ten Commandments", 28.5394, 33.9750, G, "Mount Sinai — Mosaic Law & the Ten Commandments", "c. 1446 BC", "Mount Sinai (traditional Jebel Musa), Sinai Peninsula",
      "Exodus 20:1–17; Exodus 19:5–6; Leviticus 19:15",
      "“And God spake all these words, saying, I am the LORD thy God, which have brought thee out of the land of Egypt, out of the house of bondage. Thou shalt have no other gods before me…” (Ex 20:1–3) · “Ye shall do no unrighteousness in judgment: thou shalt not respect the person of the poor, nor honour the person of the mighty: but in righteousness shalt thou judge thy neighbour.” (Lev 19:15)",
      "God gave Israel covenant law: moral absolutes (“Thou shalt”) that are not put to a vote, and equal justice for poor and mighty alike.",
      "At Sinai the LORD made a covenant with Israel and gave the Ten Commandments and the judgments of Exodus 21–23. Bruce Gore (Part 2) calls the Ten Commandments “apodictic” law — commands spoken from authority, fixed in the nature of things — and (Part 6) notes that Exodus 21 onward gives “casuistic” case law that applies those commands to real situations, distinguishing, for example, degrees of homicide. He presents vow (keeping promises), dominion (property: “thou shalt not steal” presupposes ownership) and restitution (fair compensation, “an eye for an eye” as the measure of damages) as biblical principles carried into the common law. This is the starting point of the lineage traced by this layer.",
      "Bruce Gore, Law and Legal Theory in America, Parts 2, 5 and 6; Exodus 20–23; Deuteronomy 5"),
    P("jerusalem", "Jerusalem — Courts at the Gate", 31.7767, 35.2345, G, "Jerusalem — Biblical Jurisprudence, Courts at the Gate & the King under God's Law", "c. 1406 BC (law of Moses); kingdom c. 1000 BC", "Jerusalem, City of David & Temple Mount · gates of the cities of Israel",
      "Deuteronomy 16:18–20; Deuteronomy 17:14–20; Deuteronomy 1:16–17",
      "“Judges and officers shalt thou make thee in all thy gates… and they shall judge the people with just judgment.” (Deut 16:18) · “He shall write him a copy of this law in a book… that his heart be not lifted up above his brethren.” (Deut 17:18, 20)",
      "Justice was local and public, at the city gate; even the king had to copy and keep God's law, so the law stood above the ruler.",
      "Moses set judges in every town and required honest judgment without partiality or bribes (Deut 16:18–20; 1:16–17). Bruce Gore (Part 3, Jurisdiction) highlights Deuteronomy 17:14–20, the “king's law”: Israel's king was, in some ways, less free than anyone else, because he was bound by a special law and had to write out his own copy of it. Gore traces from this the biblical idea of limited jurisdiction — every authority, including rulers, receives its authority from God and is limited by Him (Romans 13:1) — which later shaped Lex Rex, Calvinist political thought and the American founders.",
      "Bruce Gore, Law and Legal Theory in America, Part 3 (Jurisdiction); Deuteronomy 16–17; 2 Chronicles 19:5–7 (Jehoshaphat's judges)"),
    P("constantinople", "Constantinople — Justinian's Corpus Juris", 41.0086, 28.9802, G, "Constantinople — Justinian's Corpus Juris Civilis & Christian Roman Law", "AD 529–534", "Constantinople (Istanbul) · Great Palace of the Byzantine emperors",
      "Romans 13:1–4; Romans 2:14–15",
      "“Let every soul be subject unto the higher powers. For there is no power but of God: the powers that be are ordained of God.” (Rom 13:1) · “Which shew the work of the law written in their hearts, their conscience also bearing witness.” (Rom 2:15)",
      "Paul taught that governing authority comes from God and that God's law is written on human hearts — the root of natural law.",
      "Emperor Justinian I ordered the collection and reform of Roman law. The Codex (529, revised 534), the Digest and Institutes (533) and later the Novels formed the Corpus Juris Civilis, which opens by invoking God and treats justice as “the constant and perpetual wish to render to each his due.” Roman legal ideas also shaped Christian theology: Bruce Gore (Part 1) notes that Tertullian, trained as a Roman lawyer, used Roman legal categories such as persona to give early expression to the doctrine of the Trinity. Justinian's code preserved Roman jurisprudence for medieval Europe and influenced both civil law and canon law.",
      "Bruce Gore, Law and Legal Theory in America, Part 1; Justinian, Institutes 1.1 and Digest 1.1 (Ulpian); Codex Justinianus"),
    P("winchester", "Winchester — Alfred's Doom Book", 51.0605, -1.3130, G, "Winchester — Alfred the Great's Doom Book", "c. AD 893", "Winchester, Wessex, England · capital of King Alfred",
      "Exodus 20–23; Matthew 7:12",
      "“Therefore all things whatsoever ye would that men should do to you, do ye even so to them: for this is the law and the prophets.” (Matt 7:12)",
      "Alfred opened English law with the Ten Commandments and the laws God gave Moses, and closed its introduction with the Golden Rule.",
      "King Alfred the Great (reigned 871–899) issued his law code, the Doom Book (Domboc), around AD 893. Its introduction translates the Ten Commandments and much of Exodus 21–23, recounts the apostolic council of Acts 15, and ends with Christ's Golden Rule, followed by Alfred's own laws and those of earlier English kings. Alfred thus grounded English law openly in Mosaic and Christian law. Bruce Gore (Part 1) describes the roughly 1,800 years of Western legal thought in which law was understood to rest on transcendent, God-given standards — the tradition Alfred's code represents.",
      "Bruce Gore, Law and Legal Theory in America, Part 1; Alfred the Great, Domboc (Liebermann edition); Exodus 20–23"),
    P("runnymede", "Runnymede — Magna Carta", 51.4444, -0.5650, G, "Runnymede — Magna Carta & the Higher Law above the King", "June 15, 1215", "Runnymede meadow, River Thames, between Windsor and Staines, England",
      "Deuteronomy 17:18–20; Acts 5:29",
      "“Then Peter and the other apostles answered and said, We ought to obey God rather than men.” (Acts 5:29)",
      "God's law stands above every human ruler; rulers are accountable, not absolute.",
      "On June 15, 1215 King John sealed Magna Carta at Runnymede under pressure from the barons, with Archbishop Stephen Langton of Canterbury as a leading mediator. Its opening clause declared that the English church “shall be free,” and clause 39 promised that no free man would be imprisoned or dispossessed “except by the lawful judgment of his peers or by the law of the land.” Magna Carta became a foundation of the rule of law and of due process, later cited by English and American lawyers against arbitrary power. It prepared the way for the later claim, argued by Samuel Rutherford, that the law is king.",
      "Magna Carta (1215), clauses 1 and 39; Bruce Gore, Law and Legal Theory in America, Part 3 (limited jurisdiction and higher law)"),
    P("geneva", "Geneva — Calvin & Limited Jurisdiction", 46.2044, 6.1432, G, "Geneva — John Calvin, Limited Jurisdiction & the Separation of Powers", "1536–1564", "Geneva, Republic of Geneva · St. Pierre Cathedral",
      "Romans 13:1; Acts 5:29; Isaiah 33:22",
      "“For the LORD is our judge, the LORD is our lawgiver, the LORD is our king; he will save us.” (Isa 33:22)",
      "God alone is Judge, Lawgiver and King; human authorities hold only delegated, limited power.",
      "John Calvin, trained as a lawyer, ministered in Geneva from 1536. In the Institutes (IV.20) he treated civil government as ordained by God yet limited, and defended the role of magistrates who restrain kings. Bruce Gore (Part 3) calls Calvin “a towering political theorist” and says Calvinist political theory gave rise to “this whole notion of a separation of powers being worked out in a body politic,” rooted in the conviction that conscience is finally answerable to God and cannot be violated by any human institution. Gore (Part 4) traces the line from Calvin to English Puritanism and then to the American colonies.",
      "Bruce Gore, Law and Legal Theory in America, Parts 1, 3 and 4; John Calvin, Institutes of the Christian Religion IV.20"),
    P("scotland", "Scotland — Rutherford's Lex Rex", 56.3398, -2.7967, G, "St. Andrews, Scotland — Samuel Rutherford's Lex, Rex (1644)", "1644", "St. Andrews, Fife, Scotland · University of St. Andrews",
      "Deuteronomy 17:18–20; 1 Samuel 10:25",
      "“And it shall be, when he sitteth upon the throne of his kingdom, that he shall write him a copy of this law in a book…” (Deut 17:18)",
      "The king is under the law, not above it.",
      "Samuel Rutherford, a Scottish Presbyterian minister and professor at St. Andrews, published Lex, Rex (“The Law and the Prince”) in 1644 during the English Civil Wars. Bruce Gore (Part 3) explains that Rutherford reversed the old formula Rex Lex (“the king is law”) into Lex Rex (“the law is king”): even the king is answerable to a higher law. Gore notes that Rutherford, a Calvinist of the Reformation, came before Locke and offered “a more thoroughly Christian philosophy.” Lex Rex was condemned and burned after the Restoration, but its ideas flowed into Presbyterian and colonial thinking about limited government.",
      "Bruce Gore, Law and Legal Theory in America, Part 3 (Jurisdiction); Samuel Rutherford, Lex, Rex (London, 1644)", { labelOffset: [12, -18], labelH: "LEFT" }),
    P("leiden", "Leiden — Pilgrims' Covenant Community", 52.1601, 4.4970, G, "Leiden — The Pilgrims' Covenant Community before the Mayflower", "1609–1620", "Leiden, Holland · Pieterskerk quarter",
      "Hebrews 11:13–16; Exodus 19:8",
      "“These all died in faith, not having received the promises, but having seen them afar off… and confessed that they were strangers and pilgrims on the earth.” (Heb 11:13)",
      "The Separatist congregation lived as pilgrims under a church covenant, governing themselves under God's Word.",
      "The English Separatists led by John Robinson and William Brewster settled in Leiden in 1609, worshiping and working there for about eleven years. Their church covenant bound members to walk together under Scripture. In 1620 part of the congregation sailed for America, carrying this covenant ideal, which took civil form in the Mayflower Compact. Bruce Gore (Parts 1 and 4) stresses that the Puritans and Separatists were among “the finest thinkers in the history of the West” and brought a biblical view of covenant, equality and limited authority to New England.",
      "Bruce Gore, Law and Legal Theory in America, Parts 1 and 4; William Bradford, Of Plymouth Plantation", { labelOffset: [-12, -18], labelH: "RIGHT" }),
    P("oxford", "Oxford — Blackstone's Commentaries", 51.7548, -1.2544, G, "Oxford — Sir William Blackstone's Commentaries on the Laws of England", "1765–1769", "Oxford, England · All Souls College, Vinerian Chair of English Law",
      "Romans 2:14–15; Psalm 19:7",
      "“The law of the LORD is perfect, converting the soul: the testimony of the LORD is sure, making wise the simple.” (Ps 19:7)",
      "Blackstone taught that human laws must conform to the law of nature, which is the will of God.",
      "Sir William Blackstone, first Vinerian Professor at Oxford, published his four-volume Commentaries on the Laws of England in 1765–1769. He wrote that the law of nature is “binding over all the globe, in all countries, and at all times,” that no human laws are valid if contrary to it, and that it is dictated by God Himself; he distinguished the revealed law in the Scriptures as part of that divine law. Bruce Gore (Part 1) says that at the American Revolution, and up to the Civil War, Blackstone's Commentaries “really represented the most sophisticated expression” of the older legal philosophy, and (Part 1) recalls how the law student Charles Finney was drawn to buy a Bible because “the old authors frequently quoting the scriptures.” Gore (Part 4) adds that Blackstone held natural law binding on all people, king included.",
      "Bruce Gore, Law and Legal Theory in America, Parts 1 and 4; William Blackstone, Commentaries, Introduction, Section II (1765)", { labelOffset: [-12, 16], labelH: "RIGHT", labelV: "TOP" }),
    P("plymouth", "Plymouth — Mayflower Compact", 41.9584, -70.6673, B, "Plymouth — The Mayflower Compact", "November 11, 1620", "Cape Cod Harbor (Provincetown) & Plymouth Colony, Massachusetts",
      "Joshua 24:24; Deuteronomy 29:10–13",
      "“And the people said unto Joshua, The LORD our God will we serve, and his voice will we obey.” (Josh 24:24)",
      "A covenant people bind themselves together under God to keep just laws.",
      "On November 11, 1620 (Old Style), 41 men signed the Mayflower Compact aboard the ship at Cape Cod. It begins, “In the name of God, Amen,” states that the voyage was undertaken “for the glory of God, and advancement of the Christian faith,” and forms a “civil body politic” covenanting to enact “just and equal laws” for the general good. It is one of the earliest written frameworks of self-government in America and a model of government by covenant and consent under God. Bruce Gore (Part 5) describes covenant as the broad biblical principle behind contract and vow.",
      "William Bradford, Of Plymouth Plantation; Mayflower Compact (1620); Bruce Gore, Law and Legal Theory in America, Parts 4 and 5"),
    P("hartford", "Hartford — Fundamental Orders", 41.7658, -72.6734, B, "Hartford — Fundamental Orders of Connecticut", "January 14, 1639", "Hartford, Connecticut Colony",
      "Deuteronomy 1:13; Exodus 18:21",
      "“Take you wise men, and understanding, and known among your tribes, and I will make them rulers over you.” (Deut 1:13)",
      "The people chose able, God-fearing rulers and set the limits of their authority in writing.",
      "On January 14, 1639 (Old Style) the Connecticut towns of Hartford, Windsor and Wethersfield adopted the Fundamental Orders. The preamble says the people joined together “to maintain and preserve the liberty and purity of the gospel of our Lord Jesus,” and it set up an elected government with a governor and magistrates, limited terms and written rules. Often called an early written constitution, it shows covenant self-government in New England. Bruce Gore (Part 4) notes the Connecticut jurist Jesse Root, compiler of the first Connecticut law reports, who defended the common law as grounded in “the book of divine revelations.”",
      "Fundamental Orders of Connecticut (1639); Jesse Root, Reports of Cases Adjudged in the Superior Court… of Connecticut (1798); Bruce Gore, Law and Legal Theory in America, Part 4", { labelOffset: [-12, 16], labelH: "RIGHT", labelV: "TOP" }),
    P("boston", "Boston — Body of Liberties", 42.3601, -71.0589, B, "Boston — Massachusetts Body of Liberties", "December 1641", "Boston, Massachusetts Bay Colony · General Court",
      "Exodus 21–22; Leviticus 24:22; Deuteronomy 19:15",
      "“Ye shall have one manner of law, as well for the stranger, as for one of your own country: for I am the LORD your God.” (Lev 24:22)",
      "One law for all, with liberties protected and capital laws tied expressly to Scripture.",
      "In December 1641 the Massachusetts General Court adopted the Body of Liberties, drafted largely by the minister Nathaniel Ward. Its first liberty guaranteed that no one's life, liberty, property or family would be taken except by law, and it protected equal justice, jury trial and due process. Its list of capital laws cites the Mosaic texts for each offense, such as Exodus 21 for murder. It is an early American bill of rights rooted directly in biblical law. Bruce Gore (Part 1) points to the Bill of Rights tradition as protection for minorities against majorities.",
      "Massachusetts Body of Liberties (1641), Liberties 1–2 and the Capital Laws; Bruce Gore, Law and Legal Theory in America, Parts 1 and 4", { labelOffset: [12, -18], labelH: "LEFT" }),
    P("declaration", "Philadelphia — Declaration of Independence", 39.9489, -75.1500, B, "Philadelphia — The Declaration of Independence", "July 4, 1776", "Philadelphia, Pennsylvania · Pennsylvania State House (Independence Hall)",
      "Genesis 1:27; Acts 17:26",
      "“So God created man in his own image, in the image of God created he him.” (Gen 1:27)",
      "Human dignity and rights come from the Creator, not from government.",
      "On July 4, 1776 the Continental Congress adopted the Declaration of Independence, appealing to “the Laws of Nature and of Nature's God” and declaring that all men “are endowed by their Creator with certain unalienable Rights.” Bruce Gore (Part 2) points out that even Thomas Jefferson, whom Gore describes as hostile to Christianity, used the language of natural law and the Creator. Gore (Part 4) stresses that equality — “all men are created equal” — was “a remarkable novelty” when the founding documents were written, and traces it to the biblical teaching that God is no respecter of persons (Romans 2:11) and that all share the same fallen nature.",
      "Declaration of Independence (1776); Bruce Gore, Law and Legal Theory in America, Parts 2 and 4", { labelOffset: [-12, -18], labelH: "RIGHT" }),
    P("constitution", "Philadelphia — U.S. Constitution", 39.9526, -75.1440, B, "Philadelphia — The U.S. Constitution & Separation of Powers", "September 17, 1787", "Philadelphia, Pennsylvania · Independence Hall, Constitutional Convention",
      "Jeremiah 17:9; Isaiah 33:22",
      "“The heart is deceitful above all things, and desperately wicked: who can know it?” (Jer 17:9)",
      "Because human nature is fallen, power must be divided and checked so that no one rules without limits.",
      "The Constitutional Convention met in Philadelphia from May to September 1787 and signed the Constitution on September 17, 1787. It divides power among legislative, executive and judicial branches and between federal and state governments, and Article I, Section 9 forbids titles of nobility. James Madison wrote in Federalist No. 51 that government must first enable itself to control the governed and then oblige it to control itself, because men are not angels. Bruce Gore (Part 3) highlights Madison and The Federalist as the philosophical background of the Constitution and the biblical and Reformed idea of limited jurisdiction; (Part 1) calls the problem of protecting minorities from majorities “the Madisonian dilemma,” resolved by a republic ruled by law; and (Part 4) notes the Constitution's rejection of titles of nobility as part of equality under the law.",
      "U.S. Constitution (1787); James Madison, The Federalist No. 51 (1788); Bruce Gore, Law and Legal Theory in America, Parts 1, 3 and 4", { labelOffset: [12, 16], labelH: "LEFT", labelV: "TOP" }),
    P("harvard", "Cambridge — Langdell's Case Method", 42.3779, -71.1189, R, "Harvard Law School, Cambridge — Christopher Columbus Langdell & the Case Method", "1870", "Cambridge, Massachusetts · Harvard Law School",
      "Isaiah 33:22; Malachi 3:6",
      "“For I am the LORD, I change not.” (Mal 3:6)",
      "Biblical law rests on the unchanging character of God; the new method treated law as always evolving.",
      "In 1870 Christopher Columbus Langdell became dean of Harvard Law School and introduced the case method, teaching from collections of appellate cases rather than from fixed rules and treatises such as Blackstone. Bruce Gore (Part 1) describes this as a dramatic change in legal education: the case method treated law as “an evolutionary science,” modeled on Darwin in biology and similar evolutionary thinking in other fields, so that cases became the law itself rather than evidence of a common law grounded outside the cases. Gore notes that Harvard had been founded by the Puritans, who were committed to Christian scholarship, and that the older approach taught fundamental principles of law and how to apply them.",
      "Bruce Gore, Law and Legal Theory in America, Parts 1 and 2; C. C. Langdell, A Selection of Cases on the Law of Contracts (1871)", { labelOffset: [12, -18], labelH: "LEFT" }),
    P("holmes", "Washington — Holmes & Legal Realism", 38.8907, -77.0044, R, "Washington, D.C. — Oliver Wendell Holmes Jr., Legal Positivism & Realism", "1881–1932", "Washington, D.C. · Supreme Court of the United States (Holmes served 1902–1932)",
      "Psalm 119:89; Isaiah 5:20",
      "“For ever, O LORD, thy word is settled in heaven.” (Ps 119:89) · “Woe unto them that call evil good, and good evil.” (Isa 5:20)",
      "Scripture presents God's law as settled and fixed; Holmes argued law could no longer rest on such fixed moral norms.",
      "Oliver Wendell Holmes Jr. published The Common Law in 1881 and served on the U.S. Supreme Court from 1902 to 1932. Its opening declares, “The life of the law has not been logic: it has been experience,” and Holmes wrote that it is no longer possible to base law on “metaphysical norms.” Bruce Gore (Parts 1 and 2) presents Holmes as a central force in the shift away from the classical common law: law came to follow “the values of the contemporary community,” changing gradually through precedent (stare decisis) without reference back to fixed principles. Gore (Part 1) warns that law reduced to “what the people want” threatens ordered liberty, and (Part 3) describes the later rise of statism, in which rights are seen as granted by government rather than endowed by the Creator.",
      "Bruce Gore, Law and Legal Theory in America, Parts 1, 2 and 3; Oliver Wendell Holmes Jr., The Common Law (1881) and The Path of the Law (1897)", { labelOffset: [-12, 18], labelH: "RIGHT", labelV: "TOP" }),
    P("scotus", "Supreme Court — Lawgivers & Ten Commandments", 38.8907, -77.0044, B, "U.S. Supreme Court — Moses, the Ten Commandments & the Lawgiver Friezes", "1935 (building); courtroom friezes", "Washington, D.C. · 1 First Street NE, Supreme Court Building",
      "Exodus 31:18; Deuteronomy 4:8",
      "“And he gave unto Moses, when he had made an end of communing with him upon mount Sinai, two tables of testimony, tables of stone, written with the finger of God.” (Ex 31:18)",
      "The nation's highest court displays Moses and the Ten Commandments among the great lawgivers of history.",
      "The Supreme Court Building, completed in 1935, honors the history of law in its art. On the east pediment, Moses holds two tablets, with Commandments VI through X visible in Roman numerals. Inside the courtroom, the south wall frieze shows historic lawgivers including Moses holding the Ten Commandments, and the oak doors of the courtroom carry carved panels of the Ten Commandments. These images reflect the older view, described by Bruce Gore, that American law grew from biblical and natural-law foundations. Gore (Part 6) also discusses how the idea of fault — personal moral responsibility for wrongdoing — has been eroded in modern legal thinking, and (Part 2) lists fault among the biblical principles behind the common law.",
      "U.S. Supreme Court Building architecture (Cass Gilbert, 1935); Adolph Weinman courtroom friezes; Bruce Gore, Law and Legal Theory in America, Parts 2 and 6", { labelOffset: [14, 30], labelH: "LEFT", labelV: "TOP", farOffset: [10, 10] })
  ];


  // GS-323: Biblical Roots of American Liberty & the Constitution — 11 dated pins.
  var LG = "#2563eb", LR = "#dc2626", LT = "#0d9488";
  PINS[KV2] = [
    P("lib-geneva", "Geneva — Biblical Covenant Government", 46.2044, 6.1432, LG, "Geneva — Biblical Covenant Government & Limited Civil Authority", "1540s–1550s", "Geneva, on Lake Geneva, Switzerland · a free city governed by its councils",
      "Exodus 18:21; Romans 13:1–4; Deuteronomy 17:18–20",
      "“Moreover thou shalt provide out of all the people able men, such as fear God, men of truth, hating covetousness; and place such over them, to be rulers of thousands, and rulers of hundreds, rulers of fifties, and rulers of tens.” (Ex 18:21)",
      "God's pattern for government is able, God-fearing rulers who serve under His law, with authority shared and limited rather than gathered into one man's hands.",
      "In the 1540s and 1550s Geneva was a small self-governing city whose pastors and magistrates taught that civil government is ordained by God but limited by His Word. John Calvin, trained as a lawyer, taught in his Institutes (Book IV, chapter 20) that magistrates are God's servants who must rule justly, and he defended lesser magistrates who could lawfully restrain a ruler who became a tyrant. Geneva also modeled covenant government: rulers and citizens alike were bound by oath to keep God's law and to govern for the good of the people. Students and refugees carried these biblical ideas of limited authority, rule of law and covenant duty to Scotland, England and, later, the American colonies, where they helped shape the belief that government rests on consent and stands under a higher law.",
      "Bruce Gore, historical lectures on the American Revolution and the roots of the American Constitution; John Calvin, Institutes of the Christian Religion IV.20; Exodus 18:13–26"),
    P("lib-edinburgh", "Edinburgh — Lex, Rex: The Law Is King", 55.9533, -3.1883, LG, "Edinburgh — Lex, Rex, “The Law Is King”", "1644", "Edinburgh, Scotland · St. Giles and the Scottish capital",
      "Deuteronomy 17:18–20; 1 Samuel 10:25; Acts 5:29",
      "“Then Peter and the other apostles answered and said, We ought to obey God rather than men.” (Acts 5:29)",
      "God's law stands above every king and parliament; rulers are servants of the law, not its masters.",
      "In 1644 Samuel Rutherford, a Scottish minister and professor, published Lex, Rex (“The Law and the Prince”). Drawing on Deuteronomy 17, 1 Samuel 8–10 and Romans 13, he argued that the king is under the law, not above it, and that government is a trust given for the good of the people. If a ruler broke God's law and the covenant with his people, Rutherford taught, the people and their lesser magistrates could lawfully resist tyranny. His title summed up the principle: the law is king. Lex, Rex was later treasured by Americans who believed that no government may rule without limits, and its biblical case for the rule of law became part of the foundation of constitutional liberty.",
      "Bruce Gore, historical lectures on the American Revolution; Samuel Rutherford, Lex, Rex (1644); Deuteronomy 17:14–20"),
    P("lib-plymouth", "Plymouth — Mayflower Compact", 41.9584, -70.6673, LT, "Plymouth — The Mayflower Compact", "November 11, 1620", "Cape Cod Harbor (Provincetown) & Plymouth Colony, Massachusetts",
      "Joshua 24:15–24; Deuteronomy 29:10–13",
      "“And the people said unto Joshua, The LORD our God will we serve, and his voice will we obey.” (Josh 24:24)",
      "A covenant people bind themselves together before God to live under just laws.",
      "On November 11, 1620 (Old Style), the Mayflower anchored at Cape Cod, far north of its intended destination. Before going ashore, 41 men signed the Mayflower Compact in the ship's cabin. It begins, “In the name of God, Amen,” and says the signers “solemnly and mutually in the presence of God and one another, covenant and combine ourselves together into a civil body politic” to make “just and equal laws” for the good of the colony. The Pilgrims and the other passengers thus formed a government by voluntary covenant, promising to obey the laws they would make together. The Compact became an early American example of self-government under God by the consent of the governed.",
      "Mayflower Compact (1620); William Bradford, Of Plymouth Plantation; Bruce Gore, historical lectures on the roots of the American Constitution"),
    P("lib-hartford", "Hartford — Fundamental Orders of Connecticut", 41.7658, -72.6734, LT, "Hartford — The Fundamental Orders of Connecticut", "January 14, 1639", "Hartford, Connecticut Colony · meeting house of the river towns",
      "Deuteronomy 1:13; Exodus 18:21",
      "“Take you wise men, and understanding, and known among your tribes, and I will make them rulers over you.” (Deut 1:13)",
      "The people chose wise, God-fearing leaders and set the limits of their authority in writing.",
      "On January 14, 1639 (Old Style), the Connecticut towns of Hartford, Windsor and Wethersfield adopted the Fundamental Orders, often called the first written constitution in America. The year before, on May 31, 1638, the pastor Thomas Hooker preached an election sermon in Hartford on Deuteronomy 1:13, teaching that the choice of public magistrates belongs to the people by God's own allowance, and that those who choose magistrates must also set the bounds and limits of their power. The Orders created a government elected by the freemen, with a governor and magistrates chosen yearly and laws made by a general court. This written frame of government, rooted in Scripture, became a model for later American constitutions.",
      "Fundamental Orders of Connecticut (1639); Thomas Hooker's election sermon (1638); Bruce Gore, historical lectures on the roots of the American Constitution", { labelOffset: [12, 16], labelH: "LEFT", labelV: "TOP" }),
    P("lib-northampton", "Northampton — The Great Awakening", 42.3251, -72.6412, LG, "Northampton & Colonial America — The Great Awakening", "1734–1744", "Northampton, Massachusetts · meeting house on the Connecticut River, and revival across the colonies",
      "Psalm 85:6; Acts 2:17; Galatians 3:28",
      "“Wilt thou not revive us again: that thy people may rejoice in thee?” (Ps 85:6)",
      "Revival turned hearts back to God and reminded people that every soul, rich or poor, stands equal before Him.",
      "In 1734–1735 a spiritual awakening began in Northampton, Massachusetts, under the preaching of its pastor Jonathan Edwards, who described many in the town coming under deep conviction of sin and joy in Christ. From about 1739 to 1744 the revival spread through all the colonies as traveling preachers such as George Whitefield preached to great crowds in fields and town squares. Because the Awakening crossed colony borders, it gave Americans a shared experience and shared Christian convictions before they were a nation. It stressed the new birth, personal responsibility before God, and the equal worth of every person before Him, and many historians see it as helping prepare the colonies to act together in the years leading to independence.",
      "Jonathan Edwards, A Faithful Narrative of the Surprising Work of God (1737); Bruce Gore, historical lectures on the American Revolution; Acts 2"),
    P("lib-boston", "Boston — Colonial Pastors Preaching Liberty", 42.3601, -71.0589, LR, "Boston & Colonial Pulpits — Colonial Pastors Preaching Liberty", "1760s–1775", "Boston, Massachusetts · Old South Meeting House and pulpits across the colonies",
      "Galatians 5:1; 2 Corinthians 3:17; Isaiah 10:1–2",
      "“Stand fast therefore in the liberty wherewith Christ hath made us free, and be not entangled again with the yoke of bondage.” (Gal 5:1) · “Where the Spirit of the Lord is, there is liberty.” (2 Cor 3:17)",
      "Christian liberty is first freedom in Christ, and it teaches that God-given rights must not be taken away by tyranny.",
      "In the 1760s and 1770s, as disputes grew over taxation without representation and the rights of the colonies, many colonial pastors preached on biblical freedom, moral duty and the limits of government. Election sermons, preached each year before colonial legislatures, often taught from Romans 13 and 1 Peter 2 that rulers are God's ministers for good, and that obedience to God comes before obedience to unjust commands. Pastors in Boston and across New England warned against tyranny and called the people to defend their God-given liberties lawfully. Because so many ministers wore black preaching robes, they were later nicknamed the “Black Robe Regiment.” Their sermons helped ordinary colonists see the struggle for liberty as a matter of conscience before God.",
      "Colonial election sermons (1760s–1770s); Bruce Gore, historical lectures on the American Revolution; Galatians 5:1", { labelOffset: [12, -18], labelH: "LEFT" }),
    P("lib-lexington", "Lexington & Concord — Shot Heard 'Round the World", 42.4473, -71.2245, LR, "Lexington & Concord — The Shot Heard 'Round the World", "April 19, 1775", "Lexington Green & Concord's North Bridge, Massachusetts",
      "Nehemiah 4:14; Judges 5:2",
      "“Be not ye afraid of them: remember the Lord, which is great and terrible, and fight for your brethren, your sons, and your daughters, your wives, and your houses.” (Neh 4:14)",
      "God's people have a duty to defend their families, their neighbors and their lawful freedoms.",
      "Before dawn on April 19, 1775, British troops marched from Boston to seize colonial military supplies at Concord and to arrest patriot leaders. At Lexington Green the colonial militia, many of them members of local churches, stood on the common when a shot was fired and eight militiamen were killed. At Concord's North Bridge the colonists drove the troops back, and militia from surrounding towns harried the British column all the way back to Boston. The poet Ralph Waldo Emerson later called it “the shot heard round the world.” Colonial citizens were defending local self-government, their town meetings and the God-given rights they believed no king could take away. The American Revolution had begun.",
      "Eyewitness depositions of Lexington and Concord (1775); Bruce Gore, historical lectures on the American Revolution"),
    P("lib-charlotte", "Charlotte — Mecklenburg Resolves", 35.2271, -80.8431, LR, "Charlotte, North Carolina — The Mecklenburg Resolves", "May 31, 1775", "Charlotte, Mecklenburg County, North Carolina",
      "Joshua 24:15; Romans 13:1–4",
      "“Choose you this day whom ye will serve.” (Josh 24:15)",
      "When lawful authority breaks its duty, a covenant people may govern themselves under God.",
      "In May 1775, news of the fighting at Lexington and Concord reached the Carolina backcountry. On May 31, 1775, representatives of the militia companies of Mecklenburg County met at Charlotte and adopted the Mecklenburg Resolves. They declared that the crown's authority was suspended and that all laws and commissions derived from it were void, and they set up local committees to govern and keep order until the Continental Congress provided otherwise. Many of the county's settlers were Scots-Irish families whose churches taught covenant principles of self-government under God. The Resolves were one of the earliest local declarations of self-government in the colonies, more than a year before the Declaration of Independence.",
      "Mecklenburg Resolves (May 31, 1775); Bruce Gore, historical lectures on the American Revolution"),
    P("lib-declaration", "Philadelphia — Declaration of Independence", 39.9489, -75.1500, LT, "Philadelphia — The Declaration of Independence & the Liberty Bell", "July 4, 1776", "Pennsylvania State House (Independence Hall), Philadelphia",
      "Genesis 1:27; Leviticus 25:10; Acts 17:26",
      "“So God created man in his own image, in the image of God created he him.” (Gen 1:27) · “Proclaim liberty throughout all the land unto all the inhabitants thereof.” (Lev 25:10)",
      "Human dignity and rights come from the Creator, not from government.",
      "On July 4, 1776, the Continental Congress adopted the Declaration of Independence. It appealed to “the Laws of Nature and of Nature's God” and declared: “We hold these truths to be self-evident, that all men are created equal, that they are endowed by their Creator with certain unalienable Rights, that among these are Life, Liberty and the pursuit of Happiness.” It closed by appealing “to the Supreme Judge of the world” and relying on “the protection of divine Providence.” The bell in the State House, later called the Liberty Bell, carries the inscription from Leviticus 25:10, “Proclaim liberty throughout all the land unto all the inhabitants thereof,” the words of the Year of Jubilee. The Declaration grounded American liberty in the Creator and made government accountable to the rights God gives.",
      "Declaration of Independence (1776); Liberty Bell inscription (Leviticus 25:10); Bruce Gore, historical lectures on the American Revolution", { labelOffset: [-12, -18], labelH: "RIGHT" }),
    P("lib-constitution", "Philadelphia — Constitution & Separation of Powers", 39.9526, -75.1440, LT, "Philadelphia — The Constitutional Convention & Separation of Powers", "May–September 1787", "Pennsylvania State House (Independence Hall), Philadelphia",
      "Jeremiah 17:9; Isaiah 33:22; Exodus 18:21",
      "“The heart is deceitful above all things, and desperately wicked: who can know it?” (Jer 17:9) · “For the LORD is our judge, the LORD is our lawgiver, the LORD is our king; he will save us.” (Isa 33:22)",
      "Because human nature is fallen, power must be divided and checked; God alone holds all three offices of Judge, Lawgiver and King.",
      "The Constitutional Convention met in Philadelphia from May 25 to September 17, 1787, and signed the Constitution on September 17. The framers took a realistic view of human nature: James Madison wrote in The Federalist No. 51, “If men were angels, no government would be necessary,” and “you must first enable the government to control the governed; and in the next place oblige it to control itself.” So the Constitution divides power among the legislative, executive and judicial branches, reflecting the three offices of Isaiah 33:22, and sets checks and balances so that no one branch or person can rule without limits. It begins “We the People,” resting government on the consent of the governed, and its framers drew on the long tradition of written covenants and charters that began in Scripture and continued through the colonial compacts.",
      "U.S. Constitution (1787); James Madison, The Federalist No. 51 (1788); Bruce Gore, historical lectures on the roots of the American Constitution", { labelOffset: [12, 16], labelH: "LEFT", labelV: "TOP" }),
    P("lib-bill-of-rights", "New York — Bill of Rights & Freedom of Conscience", 40.7074, -74.0103, LG, "New York — The Bill of Rights & Freedom of Conscience", "1789–1791", "Federal Hall, New York City, seat of the First Congress · ratified by the states, 1791",
      "Acts 5:29; Romans 14:5; 1 Peter 2:16",
      "“Let every man be fully persuaded in his own mind.” (Rom 14:5) · “As free, and not using your liberty for a cloke of maliciousness, but as the servants of God.” (1 Pet 2:16)",
      "Faith and conscience belong to God, and true liberty is used in service to Him and to others.",
      "The First Congress met at Federal Hall in New York City, where George Washington was inaugurated as the first President on April 30, 1789. Many Americans feared the new Constitution did not clearly protect basic freedoms, so on September 25, 1789, Congress proposed twelve amendments. Ten were ratified by the states on December 15, 1791, and became the Bill of Rights. The First Amendment protects the free exercise of religion, freedom of speech and of the press, the right to assemble peaceably, and the right to petition the government. These freedoms reflect the biblical conviction that conscience is accountable first to God (Acts 5:29) and that liberty is a gift to be used responsibly as servants of God.",
      "U.S. Bill of Rights (proposed 1789, ratified 1791); George Washington's letter to the Hebrew Congregation in Newport (1790); Bruce Gore, historical lectures on the roots of the American Constitution")
  ];

  // ------------------------------------------------------------------ cards
  var pinIndex = {};
  Object.keys(PINS).forEach(function (k) {
    PINS[k].forEach(function (p, i) { p.layerKey = k; p.n = i + 1; pinIndex[k + "|" + p.id] = p; });
    (SHAPES[k] || []).forEach(function (s) { s.layerKey = k; pinIndex[k + "|shape:" + s.id] = s; });
  });

  function compareHtml(p) {
    var out = [];
    out.push('<div class="bla-compare">');
    out.push('<div class="bla-box bla-scripture"><div class="bla-box-title">&#128220; Scripture / Theological Context</div><div class="bla-ref">' + esc(p.sRef) + '</div><div class="bla-quote">' + esc(p.sQuote) + '</div>' + (p.sNote ? '<div class="bla-note">' + esc(p.sNote) + '</div>' : "") + '</div>');
    out.push('<div class="bla-box bla-history"><div class="bla-box-title">&#127963; What Happened (Historical Context)</div><div class="bla-hdate">' + esc(p.date) + '</div><div class="bla-htext">' + esc(p.hText) + '</div><div class="bla-wit"><b>Witnesses:</b> ' + esc(p.witnesses) + '</div></div>');
    out.push('</div>');
    return out.join("");
  }

  function legendHtml(k) {
    var out = ['<div class="bla-legend">'];
    (SHAPES[k] || []).forEach(function (s) {
      out.push('<span><i class="' + (s.type === "area" ? "bla-swatch" : "bla-swatch") + '" style="background:' + s.color + '"></i>' + esc(s.label) + '</span>');
    });
    (ROUTE_LEGEND[k] || []).forEach(function (r) {
      out.push('<span><i class="bla-line" style="background:' + ROUTE_COLORS[r[0]] + '"></i>' + esc(r[1]) + '</span>');
    });
    out.push('</div>');
    return out.join("");
  }

  function cardHtml(p) {
    var k = p.layerKey;
    var list = PINS[k];
    var out = ['<div class="bla-card" data-bla-layer="' + esc(k) + '">'];
    if (p.type) {
      out.push('<div class="bla-top"><span class="bla-step">' + (p.type === "area" ? "Dated area" : "Dated territory") + '</span><span class="bla-date">' + esc(p.date) + '</span></div>');
    } else {
      out.push('<div class="bla-top"><span class="bla-step">Pin ' + p.n + ' of ' + list.length + '</span><span class="bla-date">' + esc(p.date) + '</span></div>');
    }
    if (p.place) out.push('<div class="bla-place">' + esc(p.place) + '</div>');
    out.push(compareHtml(p));
    // GS-309: Batches 3-5 scene pictures (lookup in bible-pictures.js).
    if (p && p.id) out.push(root.GsaBibleScenesHtml ? root.GsaBibleScenesHtml((k === KV2 ? "blr:" : "bla:") + (p.id)) : "");
    if (root.GsaBibleScenePicHtml && p.id === "sinai") {
      // GS-306: Will's original Batch 2 illustration (copyright-free).
      out.push(root.GsaBibleScenePicHtml({ src: "mount-sinai-ten-commandments.jpg", title: "Mount Sinai \u00b7 The Ten Commandments & the Beginning of Biblical Law",
        ref: "Exodus 19:16\u201320; 20:1\u201317; 31:18",
        caption: "At Sinai the LORD descended in fire and gave Moses the Ten Commandments, written with the finger of God \u2014 the foundation of the biblical law that later shaped Western and American law." }));
    }
    if (root.GsaBibleScenePicHtml && p.id === "runnymede") {
      // GS-306: Will's original Batch 2 illustration (copyright-free).
      out.push(root.GsaBibleScenePicHtml({ src: "magna-carta-runnymede.jpg", title: "Magna Carta Sealed at Runnymede, June 15, 1215",
        ref: "Magna Carta (1215), clauses 1 & 39",
        caption: "King John sealed Magna Carta at Runnymede beside the Thames, with Archbishop Stephen Langton mediating. It affirmed that the king is under the law \u2014 a principle rooted in the biblical higher law given at Sinai." }));
    }
    if (!p.type) {
      out.push('<div class="bla-nav">' + list.map(function (q) {
        return '<button type="button" class="bla-nav-btn' + (q.id === p.id ? " is-current" : "") + '" data-bla-jump="' + esc(k + "|" + q.id) + '" title="' + esc(q.name + " · " + q.date) + '">' + q.n + '</button>';
      }).join("") + '</div>');
    }
    out.push(legendHtml(k));
    out.push('<span class="bla-credit">' + esc(LAYERS[k].episodes) + '. ' + esc((LAYERS[k].credit || CREDIT).replace(/^Sources: /, 'Other sources: ')) + '</span>');
    out.push('</div>');
    return out.join("");
  }

  function titleOf(p) { return (p.type ? p.label : p.name) + " · " + p.date; }

  // ------------------------------------------------------------------ popup chrome: minimize button
  function ensureMinButton() {
    var card = document.getElementById("selected");
    if (!card || card.querySelector(".bla-pin-min")) return;
    var b = document.createElement("button");
    b.type = "button";
    b.className = "bla-pin-min";
    b.title = "Minimize";
    b.setAttribute("aria-label", "Minimize");
    b.innerHTML = "&minus;";
    b.addEventListener("click", function (ev) {
      ev.stopPropagation();
      var min = card.classList.toggle("bla-pin-minimized");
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

  function syncChrome() {
    var card = document.getElementById("selected");
    var body = document.getElementById("selected-body");
    if (!card || !body) return;
    var ours = !!body.querySelector(".bla-card") && !card.hidden;
    var btn = card.querySelector(".bla-pin-min");
    if (ours) {
      ensureMinButton();
      card.classList.add("bla-pin-open");
    } else {
      if (btn) btn.remove();
      card.classList.remove("bla-pin-open", "bla-pin-minimized");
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
    var c = body.querySelector(".bla-card");
    if (c && (!k || c.getAttribute("data-bla-layer") === k)) {
      card.hidden = true;
      card.classList.remove("is-open", "bla-pin-open", "bla-pin-minimized");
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
    return { lat: p.lat, lon: p.lon, name: titleOf(p), blaId: p.id, blaLayer: key, xlKey: key, xl: true, layer: "xl:" + key, kind: kindLabel };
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
    addEnt(key, {
      position: Cesium.Cartesian3.fromDegrees(p.lon, p.lat),
      label: { text: String(p.n), font: "bold 11px system-ui, sans-serif", fillColor: Cesium.Color.WHITE, outlineColor: Cesium.Color.BLACK, outlineWidth: 3, style: Cesium.LabelStyle.FILL_AND_OUTLINE, pixelOffset: new Cesium.Cartesian2(p.farOffset ? p.farOffset[0] : 0, p.farOffset ? p.farOffset[1] : -12), horizontalOrigin: Cesium.HorizontalOrigin[p.farH || "CENTER"], verticalOrigin: Cesium.VerticalOrigin[p.farV || "BOTTOM"], disableDepthTestDistance: Number.POSITIVE_INFINITY, distanceDisplayCondition: new Cesium.DistanceDisplayCondition(7.0e5, 4.0e7) }
    });
  }

  function drawShape(key, s) {
    var Cesium = root.Cesium;
    var flat = [];
    s.ring.forEach(function (pt) { flat.push(pt[0], pt[1]); });
    var positions = Cesium.Cartesian3.fromDegreesArray(flat);
    var base = Cesium.Color.fromCssColorString(s.color);
    var item = { lat: s.center[1], lon: s.center[0], name: titleOf(s), blaShape: s.id, blaLayer: key, xlKey: key, xl: true, layer: "xl:" + key, kind: LAYERS[key].name };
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
      label: { text: r.shortLabel || r.label, font: "600 10.5px system-ui, sans-serif", fillColor: col.withAlpha(1), outlineColor: Cesium.Color.BLACK, outlineWidth: 3, style: Cesium.LabelStyle.FILL_AND_OUTLINE, pixelOffset: new Cesium.Cartesian2(0, 14), disableDepthTestDistance: Number.POSITIVE_INFINITY, distanceDisplayCondition: new Cesium.DistanceDisplayCondition(0, 9.0e6) }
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
      card.classList.remove("bla-pin-minimized");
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
      var b = ev.target && ev.target.closest ? ev.target.closest("[data-bla-jump]") : null;
      if (!b) return;
      ev.preventDefault();
      openPin(b.getAttribute("data-bla-jump"));
    });
  }

  var loader = {
    add: function (Lr, s, api) {
      viewerRef = api && typeof api.viewer === "function" ? api.viewer() : root.viewer;
      var key = Lr.key;
      if (!LAYERS[key]) return { bla: false };
      bindClicks();
      observeCard();
      activeKeys[key] = true;
      clearKey(key);
      (SHAPES[key] || []).forEach(function (sh) { drawShape(key, sh); });
      (ROUTES[key] || []).forEach(function (r) { drawRoute(key, r); });
      PINS[key].forEach(function (p) { drawPin(key, p); });
      s.count = PINS[key].length;
      flyOverview(key);
      var v = viewer();
      if (v && v.scene.requestRender) v.scene.requestRender();
      return { bla: true, count: PINS[key].length };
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
      var key = item.blaLayer || item.xlKey;
      var p = item.blaShape ? pinIndex[key + "|shape:" + item.blaShape] : pinIndex[key + "|" + item.blaId];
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

  root.GsaBibleLawAmerica = {
    layers: LAYERS, pins: PINS, shapes: SHAPES, routes: ROUTES, cardHtml: cardHtml, openPin: openPin,
    entities: function (k) { return (entsByKey[k] || []).length; }, credit: CREDIT
  };
})(window);
