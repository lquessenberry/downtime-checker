/* globalbiblehistory.app only — Bruce Gore "Church History" & "Highlights from the History of God's People" Step 5 (GS-281):
 *   Early Church, Fathers & Councils (AD 100–600)               -> AD 100 – Present · Church History (bible-era-7)
 *   Medieval Church, Monasteries & Pre-Reformers (AD 600–1500)  -> AD 100 – Present · Church History (bible-era-7)
 *   Reformation, Awakenings & Global Missions (AD 1500–1900)    -> AD 100 – Present · Church History (bible-era-7)
 *   Modern Church, Bible Translation & Israel (AD 1900–Present) -> AD 100 – Present · Church History (bible-era-7)
 * Dated pins, dated territories and dated routes, each pairing
 * "Scripture / Theological Context" with "What Happened (Historical Context)".
 * Self-registers the new bible-era-7 category. Zero outbound links.
 */
(function (root) {
  "use strict";
  var REG = root.GSX_REGISTRY || (root.GSX_REGISTRY = { layers: [], newGroups: [] });
  if (!REG.layers) return;

  var KIND = "bible-church-history";
  var GROUP = "bible-era-7";
  var GROUP_LABEL = "AD 100 – Present · Church History";
  var SUB = "Church History";
  var K1 = "bch-early-church-councils";
  var K2 = "bch-medieval-pre-reformers";
  var K3 = "bch-reformation-missions";
  var K4 = "bch-modern-church";

  // New era category right after AD 30 – AD 100 · Early Church & Revelation (bible-era-6).
  if (!REG.newGroups) REG.newGroups = [];
  if (!REG.newGroups.some(function (g) { return g.id === GROUP; })) {
    var at = -1;
    REG.newGroups.forEach(function (g, i) { if (g.id === "bible-era-6") at = i; });
    var grp = { id: GROUP, label: GROUP_LABEL };
    if (at >= 0) REG.newGroups.splice(at + 1, 0, grp); else REG.newGroups.push(grp);
  }

  var LAYERS = {};
  LAYERS[K1] = {
    key: K1, name: "Early Church, Fathers & Councils (AD 100–600)", group: GROUP, sub: SUB, color: "#f59e0b",
    episodes: "Bruce Gore, Church History & Highlights from the History of God's People (the Apostolic Fathers, the apologists, the councils and Augustine)",
    desc: "Dated Early Christian World territory across the Roman Empire with dated routes of Ignatius's journey to Rome, the spread of the gospel and Patrick's mission to Ireland, and 17 dated pins: Antioch & Ignatius (c. AD 107), Smyrna & Polycarp (AD 155), Rome & Justin Martyr (c. AD 155–165), Lyon & Irenaeus (c. AD 180), Carthage & Tertullian and Cyprian (c. AD 197–258), Alexandria & Origen, Athanasius and the canon (c. AD 230–367), Decius & Diocletian Great Persecutions (AD 250–311), Antony of Egypt & Desert Monasticism (c. AD 285–356), the Edict of Milan (AD 313), Nicaea (AD 325), Constantinople (AD 381), Bethlehem & Jerome's Vulgate (AD 382–405), Hippo & Augustine (AD 395–430), the Pelagian Controversy & Council of Carthage (AD 418), Chalcedon (AD 451), Armagh & Patrick (c. AD 432–461) and Gregory the Great & the Mission to England (AD 590–604). Each pin pairs Scripture / Theological Context with What Happened (Historical Context).",
    fly: [18.0, 40.0, 9000000]
  };
  LAYERS[K2] = {
    key: K2, name: "Medieval Church, Monasteries & Pre-Reformers (AD 600–1500)", group: GROUP, sub: SUB, color: "#a855f7",
    episodes: "Bruce Gore, Church History & Highlights from the History of God's People (the medieval church, the monasteries and the pre-reformers)",
    desc: "Dated Medieval Christendom & Pre-Reformer Centers territory with dated routes of the Celtic monasteries, Boniface's mission to Germany and the pre-reformers from Oxford to Prague to Constance, and 17 dated pins: Iona & Lindisfarne (AD 563–793), the Rise of Islam & Battle of Tours (AD 632–732), Boniface (AD 723–754), Charlemagne at Aachen (AD 800), Alfred the Great (AD 871–899), the Great Schism (AD 1054), Anselm, Bernard of Clairvaux & Francis of Assisi (AD 1093–1226), the Crusades (AD 1095–1291), Peter Waldo & the Waldenses (c. AD 1173–1500), Thomas Aquinas (AD 1252–1274), the Avignon Papacy & Great Western Schism (AD 1309–1417), John Wycliffe & the first English Bible (AD 1382), Jan Hus in Prague (AD 1402–1414), Hus at Constance (AD 1415), Gutenberg's Bible (AD 1455), Savonarola (AD 1490–1498) and Erasmus's Greek New Testament (AD 1516). Each pin pairs Scripture / Theological Context with What Happened (Historical Context).",
    fly: [8.0, 50.0, 6500000]
  };
  LAYERS[K3] = {
    key: K3, name: "Reformation, Awakenings & Global Missions (AD 1500–1900)", group: GROUP, sub: SUB, color: "#ef4444",
    episodes: "Bruce Gore, Church History & Highlights from the History of God's People (the Reformation, the Puritans, the awakenings and the modern missionary movement)",
    desc: "Dated Reformation Europe & Atlantic Awakening territory with dated routes of the Reformation across Europe, the Pilgrims' Atlantic crossing and the global missions from London to India, Burma and China, and 19 dated pins: Luther at Wittenberg (AD 1517–1534), the Diet of Worms (AD 1521), Zwingli at Zurich (AD 1519–1531), Tyndale at Vilvoorde (AD 1526–1536), Calvin & the Geneva Bible (AD 1536–1564), the Oxford Martyrs Cranmer, Latimer & Ridley (AD 1555–1556), Knox at Edinburgh (AD 1560), the French Huguenots & Edict of Nantes (AD 1572–1598), the King James Bible (AD 1611), the Thirty Years War & Peace of Westphalia (AD 1618–1648), the Pilgrims at Plymouth (AD 1620), John Bunyan & the English Puritans (AD 1660–1678), Edwards & Whitefield and the First Great Awakening (AD 1734–1744), Wesley, Newton & Brainerd (AD 1738–1779), William Carey at Serampore (AD 1793–1834), Adoniram Judson in Burma (AD 1813–1850), David Livingstone in Africa (AD 1841–1873), Hudson Taylor & the China Inland Mission (AD 1854–1905) and Spurgeon in London (AD 1854–1892). Each pin pairs Scripture / Theological Context with What Happened (Historical Context).",
    fly: [-30.0, 40.0, 14000000]
  };
  LAYERS[K4] = {
    key: K4, name: "Modern Church, Bible Translation & Israel (AD 1900–Present)", group: GROUP, sub: SUB, color: "#0ea5e9",
    episodes: "Bruce Gore, Church History & Highlights from the History of God's People (the modern church, world missions and the return of Israel)",
    desc: "Dated Global South Christianity territories (Sub-Saharan Africa and Latin America) with dated global mission routes from Korea, North America and Europe to the Global South, and 11 dated pins: Azusa Street (AD 1906), the Edinburgh World Missionary Conference (AD 1910), the Confessing Church & Bonhoeffer (AD 1934–1945), the Dead Sea Scrolls (AD 1947), the modern State of Israel (AD 1948), Billy Graham (AD 1949–2005), Wycliffe Bible Translators (AD 1942–Present), the Chinese house church (AD 1949–Present), the Korean church (AD 1953–Present), Sub-Saharan African Christianity (AD 1960–Present) and Latin American evangelical growth (AD 1970–Present). Each pin pairs Scripture / Theological Context with What Happened (Historical Context).",
    fly: [10.0, 15.0, 22000000]
  };
  var CREDIT = "Sources: Bruce Gore, Church History and Highlights from the History of God's People; the New Testament and Old Testament; Ignatius, Polycarp, Justin Martyr, Irenaeus, Tertullian, Cyprian, Origen, Athanasius (Festal Letter 39), Eusebius, Jerome, Augustine, Patrick; Bede; the Nicene and Chalcedonian creeds; the writings of the Reformers and pre-reformers; mission histories. Dates are approximate and follow the standard chronology. Zero outbound links.";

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
  SHAPES[K1] = [
    { id: "early-christian-world", type: "territory", color: "#f59e0b", alpha: 0.18, date: "AD 100–600",
      label: "Early Christian World across the Roman Empire (AD 100–600)", center: [17.0, 41.5],
      ring: [[-9.5, 37.0], [-9.0, 43.3], [-1.8, 43.4], [3.0, 42.4], [6.0, 43.2], [8.8, 44.4], [10.0, 42.9], [12.4, 41.7], [14.0, 40.8], [15.6, 38.0], [16.1, 38.9], [17.2, 40.8], [18.5, 40.1], [16.0, 41.9], [13.6, 43.6], [12.3, 45.4], [13.6, 45.7], [16.0, 43.3], [19.0, 42.1], [19.4, 40.1], [20.0, 39.2], [21.7, 36.8], [23.0, 36.4], [24.0, 37.6], [22.6, 38.5], [23.0, 39.1], [22.9, 40.3], [24.0, 40.6], [26.0, 40.7], [26.2, 38.3], [27.3, 37.0], [28.2, 36.7], [30.5, 36.3], [32.5, 36.1], [34.0, 36.3], [35.9, 36.6], [35.5, 35.5], [35.8, 34.4], [35.1, 33.1], [34.6, 31.5], [34.2, 31.3], [32.3, 31.2], [29.9, 31.0], [27.0, 31.3], [25.1, 31.6], [23.0, 32.1], [20.1, 32.1], [19.0, 30.3], [16.6, 31.2], [15.2, 32.4], [13.2, 32.7], [11.1, 33.3], [10.2, 33.8], [11.1, 34.5], [11.1, 35.5], [10.3, 36.8], [9.0, 37.3], [8.2, 36.9], [6.2, 37.1], [3.2, 36.8], [1.0, 36.5], [-0.1, 35.9], [-2.1, 35.4], [-2.9, 35.3], [-5.3, 35.9], [-6.0, 35.4], [-6.9, 34.0], [-7.7, 33.4], [-9.3, 32.5], [-9.8, 31.4], [-9.7, 29.9], [-10.4, 30.5], [-9.6, 32.8], [-9.4, 35.0]],
      sRef: "Matthew 28:19–20; Acts 1:8",
      sQuote: "“Go ye therefore, and teach all nations, baptizing them in the name of the Father, and of the Son, and of the Holy Ghost.” (Matt 28:19) · “And ye shall be witnesses unto me… unto the uttermost part of the earth.” (Acts 1:8)",
      sNote: "The risen Christ's commission sent the church from Jerusalem across the Roman world and beyond its frontiers.",
      hText: "Between AD 100 and 600 Christian communities spread along the roads and sea lanes of the Roman Empire, from Britain and Spain to Egypt and Mesopotamia. After the legalization of AD 313 the church held empire-wide councils, and by AD 600 missionaries such as Patrick had carried the faith to peoples outside the old imperial borders.",
      witnesses: "Bruce Gore, Church History; Eusebius, Ecclesiastical History; Acts of the Apostles" },
    { id: "celtic-britain-ireland", type: "area", color: "#22c55e", alpha: 0.22, date: "c. AD 432–600",
      label: "Celtic mission lands: Ireland & Britain (c. AD 432–600)", center: [-4.5, 54.3],
      ring: [[-4.2, 53.3], [-3.1, 53.4], [-3.6, 54.6], [-4.8, 54.8], [-5.6, 55.4], [-6.3, 56.3], [-5.7, 56.5], [-5.1, 56.7], [-5.8, 57.8], [-5.0, 58.6], [-4.0, 57.6], [-3.0, 57.7], [-1.8, 57.6], [-2.0, 57.0], [-3.1, 56.0], [-2.5, 56.0], [-2.1, 55.8], [-1.3, 54.6], [0.1, 54.1], [-0.2, 53.6], [0.3, 53.1], [1.7, 52.5], [1.4, 51.1], [-1.0, 50.7], [-3.5, 50.6], [-5.0, 50.2], [-5.6, 50.0], [-9.8, 51.5], [-8.3, 51.5], [-7.38, 51.86], [-5.2, 51.9], [-5.19, 51.89], [-4.7, 52.8]],
      sRef: "Isaiah 49:6; Romans 15:19",
      sQuote: "“I will also give thee for a light to the Gentiles, that thou mayest be my salvation unto the end of the earth.” (Isa 49:6)",
      sNote: "The promise that God's salvation would reach the ends of the earth was read by missionaries as a call to lands beyond Rome.",
      hText: "Patrick, a Romano-British Christian taken to Ireland as a slave, returned as a missionary about AD 432 and preached across the island. Irish and British churches grew into monastic centers that later sent missionaries back to Britain and the continent.",
      witnesses: "Bruce Gore, Church History; Patrick, Confession" }
  ];
  SHAPES[K2] = [
    { id: "medieval-christendom", type: "territory", color: "#a855f7", alpha: 0.16, date: "AD 600–1500",
      label: "Medieval Christendom & Pre-Reformer Centers (AD 600–1500)", center: [10.0, 50.0],
      ring: [[-9.5, 37.0], [-9.3, 38.7], [-8.9, 40.0], [-8.7, 41.7], [-9.3, 43.0], [-7.7, 43.8], [-5.0, 43.6], [-1.8, 43.4], [-1.2, 44.5], [-1.1, 46.0], [-2.2, 47.2], [-4.5, 48.0], [-4.8, 48.5], [-3.0, 48.8], [-1.9, 48.6], [-1.5, 49.4], [0.2, 49.4], [1.6, 50.2], [1.6, 50.9], [2.5, 51.1], [3.5, 51.4], [4.1, 52.0], [4.7, 53.0], [6.0, 53.4], [7.0, 53.4], [8.1, 53.6], [8.5, 54.0], [8.1, 55.0], [8.1, 56.0], [8.6, 56.6], [8.1, 56.9], [9.4, 57.1], [10.0, 57.6], [10.6, 57.7], [10.3, 56.6], [9.8, 55.5], [10.9, 55.3], [10.6, 54.5], [12.1, 54.2], [13.5, 54.4], [14.2, 53.9], [16.5, 54.5], [18.6, 54.4], [19.6, 54.4], [21.0, 55.3], [21.1, 56.0], [22.5, 56.5], [21.5, 57.4], [22.5, 57.9], [23.5, 58.3], [24.0, 57.0], [23.6, 56.5], [24.0, 54.0], [24.0, 52.0], [23.5, 51.5], [24.1, 50.5], [22.8, 49.1], [22.1, 48.4], [20.5, 46.2], [21.4, 45.2], [22.7, 44.6], [23.0, 43.8], [26.0, 43.8], [27.5, 44.5], [28.6, 45.1], [29.7, 45.2], [28.6, 44.3], [28.7, 41.0], [28.0, 41.3], [27.2, 40.6], [26.3, 40.1], [26.0, 38.7], [24.1, 38.0], [23.2, 37.4], [23.0, 36.4], [21.7, 36.8], [21.0, 37.0], [21.3, 38.3], [20.0, 39.0], [19.4, 40.2], [19.4, 41.9], [18.5, 42.4], [16.5, 43.0], [15.2, 44.3], [13.6, 45.7], [12.3, 45.4], [13.5, 44.5], [14.5, 42.1], [15.9, 41.9], [16.2, 41.4], [17.9, 40.6], [18.5, 40.1], [17.2, 40.8], [16.0, 39.0], [15.6, 38.0], [16.1, 37.9], [15.6, 37.9], [12.4, 37.8], [12.6, 38.2], [14.0, 38.2], [15.3, 38.0], [15.6, 38.2], [14.0, 40.8], [12.4, 41.7], [10.5, 42.9], [8.8, 44.4], [7.5, 43.8], [6.0, 43.2], [4.8, 43.4], [3.2, 42.4], [3.2, 41.9], [0.7, 41.2], [0.0, 39.9], [-0.3, 38.7], [-0.7, 37.8], [-2.1, 36.7], [-4.4, 36.7], [-5.3, 36.0], [-6.2, 36.2], [-6.9, 37.0], [-7.4, 37.2], [-8.9, 37.0]],
      sRef: "Psalm 119:105; 2 Timothy 3:16–17",
      sQuote: "“Thy word is a lamp unto my feet, and a light unto my path.” (Ps 119:105) · “All scripture is given by inspiration of God, and is profitable for doctrine, for reproof, for correction, for instruction in righteousness.” (2 Tim 3:16)",
      sNote: "Through the medieval centuries Scripture was copied, studied and, by the pre-reformers, translated so ordinary people could read it.",
      hText: "After the fall of the Western Empire, monasteries preserved and copied the Bible. Missionaries such as Boniface carried the gospel into Germany, Charlemagne promoted biblical learning, and the church split between East and West in AD 1054. From the 12th century the Waldenses, Wycliffe and Hus called for preaching and Scripture in the language of the people, and Gutenberg's press (AD 1455) and Erasmus's Greek New Testament (AD 1516) prepared the way for the Reformation.",
      witnesses: "Bruce Gore, Church History; Bede; writings of Wycliffe and Hus" },
    { id: "british-isles-medieval", type: "area", color: "#22c55e", alpha: 0.18, date: "AD 600–1500",
      label: "Britain & Ireland in Medieval Christendom (AD 600–1500)", center: [-3.5, 54.5],
      ring: [[-4.2, 53.3], [-3.1, 53.4], [-3.6, 54.6], [-4.8, 54.8], [-5.6, 55.4], [-6.3, 56.3], [-5.7, 56.5], [-5.1, 56.7], [-5.8, 57.8], [-5.0, 58.6], [-4.0, 57.6], [-3.0, 57.7], [-1.8, 57.6], [-2.0, 57.0], [-3.1, 56.0], [-2.5, 56.0], [-2.1, 55.8], [-1.3, 54.6], [0.1, 54.1], [-0.2, 53.6], [0.3, 53.1], [1.7, 52.5], [1.4, 51.1], [-1.0, 50.7], [-3.5, 50.6], [-5.0, 50.2], [-5.6, 50.0], [-9.8, 51.5], [-8.3, 51.5], [-7.38, 51.86], [-5.2, 51.9], [-5.19, 51.89], [-4.7, 52.8]],
      sRef: "Psalm 119:105; Romans 10:17",
      sQuote: "“Thy word is a lamp unto my feet, and a light unto my path.” (Ps 119:105) · “So then faith cometh by hearing, and hearing by the word of God.” (Rom 10:17)",
      sNote: "The British Isles received the gospel early and later gave the church missionaries, reformers and English Bibles.",
      hText: "Ireland, Britain and Scotland were part of medieval Christendom, home to the Celtic monasteries, Wycliffe and the Lollards, and later to Tyndale's English New Testament, the Scottish Reformation under Knox and the King James Bible of AD 1611.",
      witnesses: "Bruce Gore, Church History; Bede" }
  ];
  SHAPES[K3] = [
    { id: "reformation-europe", type: "territory", color: "#ef4444", alpha: 0.16, date: "AD 1517–1800",
      label: "Reformation Europe (AD 1517–1800)", center: [9.0, 51.0],
      ring: [[-9.5, 37.0], [-9.3, 38.7], [-8.9, 40.0], [-8.7, 41.7], [-9.3, 43.0], [-7.7, 43.8], [-5.0, 43.6], [-1.8, 43.4], [-1.2, 44.5], [-1.1, 46.0], [-2.2, 47.2], [-4.5, 48.0], [-4.8, 48.5], [-3.0, 48.8], [-1.9, 48.6], [-1.5, 49.4], [0.2, 49.4], [1.6, 50.2], [1.6, 50.9], [2.5, 51.1], [3.5, 51.4], [4.1, 52.0], [4.7, 53.0], [6.0, 53.4], [7.0, 53.4], [8.1, 53.6], [8.5, 54.0], [8.1, 55.0], [8.1, 56.0], [8.6, 56.6], [8.1, 56.9], [9.4, 57.1], [10.0, 57.6], [10.6, 57.7], [10.3, 56.6], [9.8, 55.5], [10.9, 55.3], [10.6, 54.5], [12.1, 54.2], [13.5, 54.4], [14.2, 53.9], [16.5, 54.5], [18.6, 54.4], [19.6, 54.4], [21.0, 55.3], [21.1, 56.0], [22.5, 56.5], [21.5, 57.4], [22.5, 57.9], [23.5, 58.3], [24.0, 57.0], [23.6, 56.5], [24.0, 54.0], [24.0, 52.0], [23.5, 51.5], [24.1, 50.5], [22.8, 49.1], [22.1, 48.4], [20.5, 46.2], [21.4, 45.2], [22.7, 44.6], [23.0, 43.8], [26.0, 43.8], [27.5, 44.5], [28.6, 45.1], [29.7, 45.2], [28.6, 44.3], [28.7, 41.0], [28.0, 41.3], [27.2, 40.6], [26.3, 40.1], [26.0, 38.7], [24.1, 38.0], [23.2, 37.4], [23.0, 36.4], [21.7, 36.8], [21.0, 37.0], [21.3, 38.3], [20.0, 39.0], [19.4, 40.2], [19.4, 41.9], [18.5, 42.4], [16.5, 43.0], [15.2, 44.3], [13.6, 45.7], [12.3, 45.4], [13.5, 44.5], [14.5, 42.1], [15.9, 41.9], [16.2, 41.4], [17.9, 40.6], [18.5, 40.1], [17.2, 40.8], [16.0, 39.0], [15.6, 38.0], [16.1, 37.9], [15.6, 37.9], [12.4, 37.8], [12.6, 38.2], [14.0, 38.2], [15.3, 38.0], [15.6, 38.2], [14.0, 40.8], [12.4, 41.7], [10.5, 42.9], [8.8, 44.4], [7.5, 43.8], [6.0, 43.2], [4.8, 43.4], [3.2, 42.4], [3.2, 41.9], [0.7, 41.2], [0.0, 39.9], [-0.3, 38.7], [-0.7, 37.8], [-2.1, 36.7], [-4.4, 36.7], [-5.3, 36.0], [-6.2, 36.2], [-6.9, 37.0], [-7.4, 37.2], [-8.9, 37.0]],
      sRef: "Romans 1:17; Ephesians 2:8–9",
      sQuote: "“For therein is the righteousness of God revealed from faith to faith: as it is written, The just shall live by faith.” (Rom 1:17) · “For by grace are ye saved through faith… not of works, lest any man should boast.” (Eph 2:8–9)",
      sNote: "Luther's study of Romans 1:17 became the heart of the Reformation teaching of justification by faith alone.",
      hText: "From Luther's 95 Theses at Wittenberg (AD 1517) the Reformation spread through Germany, Switzerland, France, the Low Countries, England and Scotland. Vernacular Bibles by Luther, Tyndale and the Geneva translators, and the King James Bible of AD 1611, put Scripture into the hands of ordinary believers.",
      witnesses: "Bruce Gore, Church History; Luther; Calvin, Institutes" },
    { id: "atlantic-awakening", type: "area", color: "#f59e0b", alpha: 0.2, date: "AD 1620–1800",
      label: "Atlantic Awakening: Puritan New England & the First Great Awakening (AD 1620–1800)", center: [-72.0, 42.5],
      ring: [[-72.0, 41.2], [-73.5, 41.1], [-73.7, 41.0], [-73.6, 41.4], [-73.3, 42.7], [-73.4, 44.0], [-73.3, 45.0], [-72.5, 45.0], [-71.5, 45.0], [-71.1, 45.3], [-70.3, 45.9], [-70.0, 46.4], [-69.2, 47.4], [-67.8, 47.1], [-67.0, 45.2], [-67.0, 44.5], [-68.2, 44.3], [-69.0, 43.8], [-70.2, 43.7], [-70.7, 43.7], [-70.5, 43.1], [-70.8, 42.9], [-70.6, 42.6], [-70.2, 42.0], [-69.9, 41.7], [-70.21, 41.57], [-71.9, 41.3]],
      sRef: "Habakkuk 2:14; Acts 2:17",
      sQuote: "“For the earth shall be filled with the knowledge of the glory of the LORD, as the waters cover the sea.” (Hab 2:14)",
      sNote: "Jonathan Edwards and others saw the revivals of the 1730s and 1740s as a work of the Spirit spreading the knowledge of God.",
      hText: "The Pilgrims landed at Plymouth in AD 1620 seeking to worship according to Scripture. A century later Jonathan Edwards in Northampton, Massachusetts (from AD 1734) and the itinerant George Whitefield (AD 1739–1740) preached in the revivals known as the First Great Awakening, which reshaped colonial church life.",
      witnesses: "Bruce Gore, Church History; Edwards, A Faithful Narrative of the Surprising Work of God" }
  ];
  SHAPES[K4] = [
    { id: "africa-christianity", type: "territory", color: "#0ea5e9", alpha: 0.16, date: "AD 1960–Present",
      label: "Sub-Saharan African Christianity (AD 1960–Present)", center: [20.0, 0.0],
      ring: [[-16.5, 12.0], [-16.7, 13.5], [-16.5, 15.5], [-15.0, 16.5], [-12.0, 17.0], [-10.0, 15.5], [-8.0, 14.5], [-5.0, 13.5], [-2.0, 13.5], [2.0, 13.5], [6.0, 13.0], [10.0, 13.0], [13.0, 13.5], [15.0, 14.0], [18.0, 15.0], [21.0, 15.5], [24.0, 16.0], [27.0, 15.5], [30.0, 15.6], [33.0, 15.6], [36.0, 14.5], [37.5, 13.5], [38.5, 15.5], [39.5, 15.0], [41.0, 13.5], [43.0, 12.5], [43.3, 11.5], [45.0, 11.0], [47.5, 11.0], [49.0, 11.5], [51.3, 11.8], [50.0, 10.0], [48.5, 8.0], [46.5, 5.5], [44.0, 2.0], [42.0, -1.0], [40.5, -3.5], [39.7, -6.0], [40.5, -9.0], [40.5, -11.0], [40.0, -14.5], [38.5, -16.5], [36.5, -18.5], [35.5, -21.0], [35.0, -23.5], [33.5, -25.5], [32.5, -27.5], [31.0, -29.8], [28.5, -32.5], [26.0, -33.9], [23.0, -34.0], [20.0, -34.8], [18.4, -33.9], [18.0, -31.5], [16.5, -28.5], [15.0, -26.5], [14.3, -22.5], [13.5, -18.0], [12.5, -15.0], [12.0, -11.0], [12.5, -6.5], [11.5, -4.0], [9.5, -1.5], [9.7, 1.0], [9.8, 3.0], [8.5, 4.4], [6.0, 4.3], [4.0, 5.5], [3.4, 6.4], [1.0, 6.0], [-1.5, 5.0], [-4.0, 5.2], [-6.0, 4.7], [-7.7, 4.4], [-9.0, 5.0], [-11.0, 6.5], [-13.0, 8.3], [-14.5, 10.0], [-15.5, 11.0]],
      sRef: "Revelation 7:9; Psalm 68:31",
      sQuote: "“After this I beheld, and, lo, a great multitude, which no man could number, of all nations, and kindreds, and people, and tongues, stood before the throne.” (Rev 7:9) · “Ethiopia shall soon stretch out her hands unto God.” (Ps 68:31)",
      sNote: "The vision of every nation before the throne has been seen in the rapid growth of the church across Africa.",
      hText: "As African nations gained independence from about AD 1960, Christianity grew rapidly across Sub-Saharan Africa, with major centers such as Lagos and Nairobi. African churches became mission-sending churches in their own right.",
      witnesses: "Bruce Gore, Highlights from the History of God's People; modern mission histories" },
    { id: "latin-america-christianity", type: "territory", color: "#f472b6", alpha: 0.16, date: "AD 1970–Present",
      label: "Evangelical Growth Across Latin America (AD 1970–Present)", center: [-58.0, -15.0],
      ring: [[-75.5, 9.5], [-74.8, 10.9], [-72.0, 12.2], [-71.0, 12.0], [-70.0, 11.4], [-68.3, 10.6], [-66.0, 10.6], [-64.0, 10.4], [-62.0, 10.7], [-60.5, 8.6], [-58.5, 6.8], [-56.0, 5.9], [-54.0, 5.5], [-52.0, 4.3], [-51.0, 2.0], [-50.0, 0.0], [-48.5, -0.7], [-46.0, -1.0], [-44.5, -2.4], [-41.5, -2.8], [-38.5, -3.7], [-35.2, -5.5], [-34.8, -7.1], [-35.5, -9.5], [-37.0, -11.0], [-39.0, -14.0], [-39.0, -17.5], [-40.0, -20.5], [-41.8, -22.5], [-43.2, -23.0], [-45.0, -23.8], [-48.0, -25.5], [-48.6, -27.0], [-50.0, -29.0], [-52.0, -32.0], [-53.4, -33.7], [-55.0, -34.9], [-56.7, -36.9], [-57.5, -38.2], [-62.3, -38.8], [-62.0, -40.5], [-63.8, -42.0], [-65.0, -44.5], [-66.0, -47.0], [-67.5, -49.5], [-67.77, -50.45], [-68.0, -50.0], [-72.0, -48.0], [-73.5, -45.0], [-74.0, -42.0], [-73.5, -39.5], [-73.0, -37.0], [-71.6, -33.0], [-71.5, -30.0], [-70.3, -23.0], [-70.4, -18.3], [-72.0, -17.0], [-75.0, -15.0], [-76.3, -13.8], [-77.5, -11.0], [-78.5, -9.0], [-79.5, -7.0], [-81.1, -6.1], [-80.5, -3.5], [-80.0, -2.2], [-80.9, -1.0], [-80.0, 0.5], [-78.8, 1.8], [-77.5, 4.0], [-77.5, 6.5], [-78.5, 8.0], [-79.31, 8.19], [-79.0, 8.5], [-77.5, 7.5], [-77.0, 8.0]],
      sRef: "Acts 1:8; Romans 10:14–15",
      sQuote: "“And how shall they hear without a preacher? And how shall they preach, except they be sent?” (Rom 10:14–15)",
      sNote: "Evangelical growth across Latin America was driven by preaching, Bible translation and local church planting.",
      hText: "From about AD 1970 evangelical and Pentecostal churches grew rapidly across Latin America, with São Paulo, Guatemala and other cities becoming major centers. Bible translation work begun by Wycliffe translators in Guatemala and Mexico supported churches among indigenous peoples.",
      witnesses: "Bruce Gore, Highlights from the History of God's People; modern mission histories" }
  ];

  // ------------------------------------------------------------------ routes ([lat, lon])
  var ROUTES = {};
  ROUTES[K1] = [
    { id: "ignatius-rome", kind: "campaign", date: "c. AD 107", label: "Ignatius's journey to martyrdom: Antioch → Smyrna → Troas → Philippi → Rome (c. AD 107)",
      path: [[36.20, 36.16], [36.8, 30.7], [38.42, 27.14], [39.75, 26.16], [41.01, 24.29], [40.64, 22.94], [41.31, 19.45], [40.63, 17.94], [41.89, 12.48]] },
    { id: "gospel-spread", kind: "corridor", date: "AD 100–325", label: "Spread of the gospel & councils: Jerusalem → Antioch → Ephesus → Corinth → Rome → Lyon → Carthage (AD 100–325)",
      path: [[31.78, 35.23], [36.20, 36.16], [37.94, 27.34], [37.91, 22.88], [41.89, 12.48], [45.76, 4.83]] },
    { id: "patrick-ireland", kind: "revolt", date: "c. AD 432–461", dashed: true, label: "Patrick's mission to Ireland: Britain → Ireland → Armagh (c. AD 432–461)",
      path: [[51.5, -3.0], [53.3, -4.6], [54.0, -5.9], [54.35, -6.65]] }
  ];
  ROUTES[K2] = [
    { id: "celtic-monasteries", kind: "campaign", date: "AD 563–793", label: "Celtic monasteries: Ireland → Iona → Lindisfarne (AD 563–793)",
      path: [[54.35, -6.65], [55.2, -6.2], [56.33, -6.39], [55.9, -4.5], [55.68, -1.80]] },
    { id: "boniface-germany", kind: "corridor", date: "AD 716–754", label: "Boniface's mission: England → Frisia → Geismar → Fulda (AD 716–754)",
      path: [[50.9, -1.4], [51.3, 1.5], [52.5, 4.8], [53.2, 5.8], [51.16, 9.25], [50.55, 9.68]] },
    { id: "pre-reformers", kind: "revolt", date: "AD 1382–1415", dashed: true, label: "Pre-reformers: Oxford (Wycliffe) → Prague (Hus) → Constance (AD 1382–1415)",
      path: [[51.75, -1.26], [51.2, 2.5], [50.9, 6.9], [50.1, 8.7], [50.09, 14.42], [49.0, 12.0], [47.66, 9.18]] }
  ];
  ROUTES[K3] = [
    { id: "reformation-spread", kind: "campaign", date: "AD 1517–1560", label: "Reformation across Europe: Wittenberg → Worms → Zurich → Geneva → Edinburgh (AD 1517–1560)",
      path: [[51.87, 12.65], [49.63, 8.36], [47.37, 8.54], [46.20, 6.14], [48.86, 2.35], [51.1, 1.3], [51.51, -0.13], [53.5, -1.5], [55.95, -3.19]] },
    { id: "pilgrims-atlantic", kind: "corridor", date: "AD 1620", label: "Pilgrims' Atlantic crossing: England → Plymouth, Massachusetts (AD 1620)",
      path: [[50.37, -4.14], [49.0, -10.0], [46.0, -30.0], [43.0, -50.0], [41.8, -65.0], [41.96, -70.67]] },
    { id: "global-missions", kind: "revolt", date: "AD 1793–1905", dashed: true, label: "Global missions: London → Serampore, India → Rangoon, Burma → Shanghai & inland China (AD 1793–1905)",
      path: [[51.51, -0.13], [36.0, -6.0], [30.0, 32.5], [12.6, 43.4], [12.0, 60.0], [22.75, 88.34], [16.87, 96.20], [20.0, 110.0], [31.23, 121.47], [34.75, 113.62]] }
  ];
  ROUTES[K4] = [
    { id: "korea-missions", kind: "campaign", date: "AD 1953–Present", label: "Korean mission sending: Seoul → China → Africa & Latin America (AD 1953–Present)",
      path: [[37.57, 126.98], [34.75, 113.62], [22.0, 100.0], [10.0, 80.0], [-1.29, 36.82]] },
    { id: "wycliffe-translation", kind: "corridor", date: "AD 1942–Present", label: "Wycliffe Bible translation: Dallas → Guatemala → Latin America, Africa & Asia (AD 1942–Present)",
      path: [[32.78, -96.80], [25.0, -93.0], [14.63, -90.51], [-5.0, -75.0], [-23.55, -46.63]] },
    { id: "graham-crusades", kind: "revolt", date: "AD 1949–2005", dashed: true, label: "Billy Graham crusades: Los Angeles → London → worldwide (AD 1949–2005)",
      path: [[34.05, -118.24], [40.7, -74.0], [51.51, -0.13], [48.0, 10.0], [-1.29, 36.82]] }
  ];
  var ROUTE_COLORS = { campaign: "#ef4444", corridor: "#facc15", revolt: "#22c55e" };
  var ROUTE_LEGEND = {};
  ROUTE_LEGEND[K1] = [["campaign", "Ignatius's journey to Rome (c. AD 107)"], ["corridor", "Spread of the gospel & councils (AD 100–325)"], ["revolt", "Patrick's mission to Ireland (c. AD 432–461, dashed)"]];
  ROUTE_LEGEND[K2] = [["campaign", "Celtic monasteries: Iona & Lindisfarne (AD 563–793)"], ["corridor", "Boniface's mission to Germany (AD 716–754)"], ["revolt", "Pre-reformers: Oxford → Prague → Constance (AD 1382–1415, dashed)"]];
  ROUTE_LEGEND[K3] = [["campaign", "Reformation across Europe (AD 1517–1560)"], ["corridor", "Pilgrims' Atlantic crossing (AD 1620)"], ["revolt", "Global missions: London → India → Burma → China (AD 1793–1905, dashed)"]];
  ROUTE_LEGEND[K4] = [["campaign", "Korean mission sending to the Global South (AD 1953–Present)"], ["corridor", "Wycliffe Bible translation (AD 1942–Present)"], ["revolt", "Billy Graham crusades worldwide (AD 1949–2005, dashed)"]];

  // ------------------------------------------------------------------ pins
  function P(id, short, lat, lon, color, name, date, place, sRef, sQuote, sNote, hText, witnesses, extra) {
    var o = { id: id, short: short, lat: lat, lon: lon, color: color, name: name, date: date, place: place, sRef: sRef, sQuote: sQuote, sNote: sNote, hText: hText, witnesses: witnesses };
    if (extra) Object.keys(extra).forEach(function (k) { o[k] = extra[k]; });
    return o;
  }
  var PINS = {};
  var C1 = "#f59e0b", C2 = "#a855f7", C3 = "#ef4444", C4 = "#0ea5e9";
  PINS[K1] = [
    P("antioch-ignatius", "Antioch · Ignatius", 36.20, 36.16, C1, "Antioch — Ignatius & the Apostolic Fathers", "c. AD 107", "Antioch on the Orontes, Syria (modern Antakya, Turkey)",
      "Acts 11:26; Philippians 1:21", "“And the disciples were called Christians first in Antioch.” (Acts 11:26) · “For to me to live is Christ, and to die is gain.” (Phil 1:21)",
      "Antioch, where believers were first called Christians, became a leading center of the post-apostolic church.",
      "Ignatius, bishop of Antioch, was arrested and taken under guard to Rome, writing seven letters to churches along the way. He urged unity around the bishop, warned against false teaching, and welcomed martyrdom. He is counted among the Apostolic Fathers, with Clement of Rome and Polycarp.",
      "Bruce Gore, Church History; Ignatius, Letters; Eusebius"),
    P("smyrna-polycarp", "Smyrna · Polycarp martyred", 38.42, 27.14, C1, "Smyrna — Martyrdom of Polycarp", "AD 155", "Smyrna, Asia Minor (modern İzmir, Turkey)",
      "Revelation 2:8, 10", "“Fear none of those things which thou shalt suffer… be thou faithful unto death, and I will give thee a crown of life.” (Rev 2:10)",
      "Christ's letter to the church in Smyrna promised a crown of life to those faithful unto death.",
      "Polycarp, bishop of Smyrna and a disciple of the apostle John, was burned at the stake in Smyrna at about 86 years of age after refusing to curse Christ, saying he had served Him 86 years. The Martyrdom of Polycarp is the earliest surviving account of a Christian martyrdom outside the New Testament.",
      "Bruce Gore, Church History; Martyrdom of Polycarp; Irenaeus"),
    P("rome-justin", "Rome · Justin Martyr", 41.89, 12.48, C1, "Rome — Justin Martyr & Early Apologetics", "c. AD 155–165", "Rome, Italy",
      "1 Peter 3:15; John 1:1", "“But sanctify the Lord God in your hearts: and be ready always to give an answer to every man that asketh you a reason of the hope that is in you.” (1 Pet 3:15)",
      "The apostles' call to give a reasoned defense of the faith shaped the early Christian apologists.",
      "Justin, a philosopher converted to Christ, taught in Rome and wrote the First and Second Apology addressed to the emperors, and the Dialogue with Trypho. He described Christian worship, including the reading of the memoirs of the apostles, and was beheaded in Rome about AD 165.",
      "Bruce Gore, Church History; Justin Martyr, First Apology"),
    P("lyon-irenaeus", "Lyon · Irenaeus", 45.76, 4.83, C1, "Lyon — Irenaeus & the Defense of the Four Gospels", "c. AD 180", "Lugdunum (Lyon), Gaul, France",
      "Luke 1:1–4; John 20:31", "“But these are written, that ye might believe that Jesus is the Christ, the Son of God.” (John 20:31)",
      "The apostolic writings were treasured as the trustworthy record of Christ.",
      "After the persecution at Lyon and Vienne in AD 177, Irenaeus became bishop of Lyon. In Against Heresies (c. AD 180) he defended the four Gospels, comparing them to the four winds and the four living creatures, and upheld the rule of faith handed down from the apostles against Gnostic teaching.",
      "Bruce Gore, Church History; Irenaeus, Against Heresies 3.11.8"),
    P("carthage-tertullian-cyprian", "Carthage · Tertullian & Cyprian", 36.85, 10.32, C1, "Carthage — Tertullian & Cyprian", "c. AD 197–258", "Carthage, near modern Tunis, Tunisia",
      "Matthew 16:18; Ephesians 4:4–5", "“There is one body, and one Spirit… one Lord, one faith, one baptism.” (Eph 4:4–5)",
      "The unity of the church and the one faith were central questions for the North African church.",
      "Tertullian of Carthage wrote the Apology (c. AD 197), coining the phrase that the blood of the martyrs is the seed of the church, and defended the Trinity. Cyprian, bishop of Carthage, wrote On the Unity of the Church (AD 251) amid persecution and controversy over the lapsed, and was martyred in AD 258.",
      "Bruce Gore, Church History; Tertullian, Apology; Cyprian, On the Unity of the Church"),
    P("alexandria-canon", "Alexandria · Origen & Athanasius", 31.20, 29.92, C1, "Alexandria — Origen, Athanasius & the New Testament Canon", "c. AD 230–367", "Alexandria, Egypt",
      "2 Peter 3:15–16; 1 Timothy 5:18", "“As also in all his epistles… as they do also the other scriptures.” (2 Pet 3:16)",
      "Peter already referred to Paul's letters alongside the other Scriptures.",
      "Origen taught at the catechetical school of Alexandria and wrote the Hexapla and extensive commentaries. Athanasius, bishop of Alexandria, defended the Nicene faith against Arianism and was exiled five times. In his Festal Letter of AD 367 he listed exactly the 27 books of the New Testament.",
      "Bruce Gore, Church History; Athanasius, Festal Letter 39 (AD 367); Origen"),
    P("decius-diocletian", "Nicomedia / Rome · Great Persecutions", 40.76, 29.92, C1, "Nicomedia / Rome — Decius & Diocletian Great Persecutions", "AD 250–311", "Nicomedia, Bithynia (modern İzmit, Turkey) and Rome, Italy",
      "Revelation 2:10; Acts 8:1, 4", "“Be thou faithful unto death, and I will give thee a crown of life.” (Rev 2:10) · “Therefore they that were scattered abroad went every where preaching the word.” (Acts 8:4)", "Scripture warned believers that faithfulness to Christ could cost their lives, and showed that persecution often spread the gospel rather than silencing it.",
      "In AD 250 the emperor Decius ordered every inhabitant of the empire to sacrifice to the Roman gods and receive a libellus, a certificate proving compliance. Many Christians refused and were imprisoned or killed, while others sacrificed or bought certificates, raising later disputes over how the lapsed could be restored. The last and fiercest imperial assault, the Great Persecution begun by Diocletian at Nicomedia in AD 303, ordered churches destroyed, Scriptures burned and clergy arrested. It ended when the dying Galerius issued the Edict of Toleration in AD 311, allowing Christians to exist and asking them to pray for the state. Tertullian's saying that the blood of the martyrs is the seed of the Church captured how the church kept growing through these trials.",
      "Bruce Gore, Church History; surviving libelli certificates; Lactantius, On the Deaths of the Persecutors; Eusebius"),
    P("antony-monasticism", "Egyptian Desert · Antony & monasticism", 28.92, 32.35, C1, "Egyptian Desert (Mt. Colzim / Wadi El Natrun) — Antony of Egypt & the Birth of Desert Monasticism", "c. AD 285–356", "Mount Colzim near the Red Sea, and the desert of Scetis (Wadi El Natrun), Egypt",
      "Matthew 19:21; Hebrews 11:38", "“If thou wilt be perfect, go and sell that thou hast, and give to the poor, and thou shalt have treasure in heaven: and come and follow me.” (Matt 19:21)", "Antony took Christ's words to the rich young ruler as a personal call, and the desert fathers sought God in solitude as Scripture describes those who wandered in deserts and mountains.",
      "About AD 285 Antony, a young Egyptian Christian, gave away his family's land and withdrew into the desert, eventually living near Mount Colzim by the Red Sea. Disciples gathered around him as hermits, and the desert of Scetis (Wadi El Natrun) became a famous center of monastic life. Athanasius's Life of Antony, written soon after Antony's death in AD 356, spread his example across the empire. Meanwhile Pachomius organized monks into communal monasteries along the Nile with shared rules, work and worship, giving rise to cenobitic monasticism that later shaped Benedictine life in the West.",
      "Bruce Gore, Church History; Athanasius, Life of Antony; Sayings of the Desert Fathers"),
    P("milan-edict", "Milan · Edict of Milan", 45.46, 9.19, C1, "Milan — Edict of Milan Legalizing Christianity", "AD 313", "Mediolanum (Milan), Italy",
      "1 Timothy 2:1–2; Acts 5:29", "“I exhort therefore, that, first of all, supplications, prayers, intercessions, and giving of thanks, be made for all men; for kings, and for all that are in authority; that we may lead a quiet and peaceable life.” (1 Tim 2:1–2)",
      "Christians prayed for rulers so that the church might live in peace.",
      "After the Great Persecution under Diocletian (AD 303–311), Constantine and Licinius agreed at Milan in AD 313 to grant Christians and all others freedom to follow their religion, and to restore confiscated church property. Christianity moved from a persecuted faith to a legal and soon favored one.",
      "Bruce Gore, Church History; Lactantius, On the Deaths of the Persecutors; Eusebius"),
    P("nicaea-council", "Nicaea · First Council", 40.43, 29.72, C1, "Nicaea — First Council of Nicaea & the Nicene Creed", "AD 325", "Nicaea, Bithynia (modern İznik, Turkey)",
      "John 1:1, 14; Colossians 2:9", "“In the beginning was the Word, and the Word was with God, and the Word was God.” (John 1:1)",
      "The church confessed Christ as the eternal Word who was God and became flesh.",
      "Constantine summoned bishops from across the empire to Nicaea in AD 325 to settle the teaching of Arius, who said the Son was a created being. The council affirmed that the Son is of one substance (homoousios) with the Father and issued the Nicene Creed; Athanasius became its great defender.",
      "Bruce Gore, Church History; Nicene Creed (AD 325); Eusebius, Life of Constantine"),
    P("constantinople-council", "Constantinople · Council", 41.01, 28.98, C1, "Constantinople — First Council of Constantinople", "AD 381", "Constantinople (modern Istanbul, Turkey)",
      "Matthew 28:19; 2 Corinthians 13:14", "“The grace of the Lord Jesus Christ, and the love of God, and the communion of the Holy Ghost, be with you all.” (2 Cor 13:14)",
      "The apostolic blessing names Father, Son and Holy Spirit together.",
      "The emperor Theodosius I convened the council at Constantinople in AD 381. It reaffirmed Nicaea, confessed the full deity of the Holy Spirit, who proceeds from the Father and is worshiped and glorified with the Father and the Son, and gave the Nicene-Constantinopolitan Creed its familiar form.",
      "Bruce Gore, Church History; Nicene-Constantinopolitan Creed (AD 381)"),
    P("bethlehem-jerome", "Bethlehem · Jerome's Vulgate", 31.705, 35.202, C1, "Bethlehem — Jerome Translates the Latin Vulgate", "AD 382–405", "Bethlehem, Judea (West Bank)",
      "Psalm 119:160; 2 Timothy 3:15", "“Thy word is true from the beginning: and every one of thy righteous judgments endureth for ever.” (Ps 119:160)",
      "Careful translation aimed to give the church the Scriptures faithfully in its own language.",
      "Jerome, commissioned by Pope Damasus in AD 382 to revise the Latin Gospels, settled in Bethlehem about AD 386. There he translated the Old Testament from the Hebrew and completed the Latin Vulgate about AD 405, which became the standard Bible of the Western church for a thousand years.",
      "Bruce Gore, Church History; Jerome, prefaces to the Vulgate"),
    P("hippo-augustine", "Hippo · Augustine", 36.90, 7.75, C1, "Hippo Regius — Augustine of Hippo (Confessions & City of God)", "AD 395–430", "Hippo Regius (modern Annaba, Algeria)",
      "Romans 13:13–14; Psalm 46:1", "“Thou hast made us for thyself, and our heart is restless until it rests in thee.” (Augustine, Confessions 1.1) · “God is our refuge and strength, a very present help in trouble.” (Ps 46:1)",
      "Augustine's conversion turned on Romans 13, and his theology of grace shaped Western Christianity.",
      "Augustine, converted in Milan in AD 386, became bishop of Hippo in AD 395. He wrote the Confessions (c. AD 397–400), defended grace against Pelagius, and wrote The City of God (AD 413–426) after the sack of Rome in AD 410. He died in AD 430 as the Vandals besieged Hippo.",
      "Bruce Gore, Church History; Augustine, Confessions and City of God"),
    P("carthage-pelagian", "Carthage · Pelagian Controversy", 36.9, 10.25, C1, "Carthage — Pelagian Controversy & Council of Carthage", "AD 418", "Carthage, near modern Tunis, Tunisia",
      "Romans 5:12–21; Ephesians 2:8–9", "“Wherefore, as by one man sin entered into the world, and death by sin; and so death passed upon all men, for that all have sinned.” (Rom 5:12) · “For by grace are ye saved through faith; and that not of yourselves: it is the gift of God: not of works, lest any man should boast.” (Eph 2:8–9)", "The debate turned on whether Adam's fall left every person in need of God's sovereign grace, or whether people could begin to turn to God by their own free will.",
      "Pelagius, a British ascetic teacher in Rome, stressed human free will and moral effort and denied that Adam's sin was inherited by his descendants. Augustine of Hippo answered that all people are born in original sin and can be saved only by God's grace. After earlier councils, a council of African bishops at Carthage in AD 418 condemned Pelagian teaching, affirming original sin, the necessity of grace even for good works, and infant baptism. Its canons shaped Western theology of sin and grace, and later Reformers such as Luther and Calvin appealed to Augustine against Pelagian views.",
      "Bruce Gore, Church History; Augustine, anti-Pelagian writings; Canons of the Council of Carthage (AD 418)"),
    P("chalcedon-council", "Chalcedon · Council", 40.99, 29.03, C1, "Chalcedon — Council of Chalcedon", "AD 451", "Chalcedon (modern Kadıköy, Istanbul, Turkey)",
      "John 1:14; Philippians 2:6–7", "“And the Word was made flesh, and dwelt among us.” (John 1:14)",
      "The church confessed one Christ who is truly God and truly man.",
      "The Council of Chalcedon in AD 451, attended by over 500 bishops, rejected both Nestorian division and Eutychian confusion of Christ's natures. Its Definition confessed one and the same Christ in two natures, without confusion, change, division or separation. Some Eastern churches did not accept it.",
      "Bruce Gore, Church History; Definition of Chalcedon (AD 451)"),
    P("armagh-patrick", "Armagh · Patrick", 54.35, -6.65, C1, "Armagh, Ireland — Patrick & the Celtic Missions", "c. AD 432–461", "Armagh, Northern Ireland",
      "Acts 16:9; Romans 10:14", "“And a vision appeared to Paul in the night; There stood a man of Macedonia, and prayed him, saying, Come over into Macedonia, and help us.” (Acts 16:9)",
      "Patrick described a vision calling him back to Ireland, much like Paul's Macedonian call.",
      "Patrick, born in Roman Britain, was carried to Ireland as a slave at about 16, escaped, and later returned as a missionary about AD 432. He preached, baptized and ordained clergy across Ireland, and Armagh became a leading church center. His Confession tells of his calling.",
      "Bruce Gore, Church History; Patrick, Confession"),
    P("gregory-canterbury", "Rome / Canterbury · Gregory the Great", 51.28, 1.08, C1, "Rome / Canterbury — Pope Gregory the Great & the Mission to Anglo-Saxon England", "AD 590–604", "Rome, Italy, and Canterbury, Kent, England",
      "Romans 10:14–15; 1 Peter 5:2–3", "“How then shall they call on him in whom they have not believed? and how shall they believe in him of whom they have not heard? and how shall they hear without a preacher?” (Rom 10:14)", "Gregory saw the bishop as a pastor and servant charged with sending preachers to peoples who had not yet heard the gospel.",
      "Gregory I, pope from AD 590 to 604, guided Rome through plague, famine and Lombard threats, organized relief for the poor, and shaped Western worship and chant. In AD 596 he sent Augustine, prior of his monastery in Rome, with a band of monks to evangelize the Anglo-Saxons; they landed in Kent in AD 597. King Ethelbert of Kent, whose wife Bertha was a Christian Frankish princess, received them, was baptized, and gave them a church in Canterbury, which became the mother church of English Christianity. Gregory's Pastoral Care set out the duties of pastors and was later translated into Old English by King Alfred.",
      "Bruce Gore, Church History; Bede, Ecclesiastical History of the English People; Gregory the Great, Pastoral Care and letters")
  ];
  PINS[K2] = [
    P("iona-lindisfarne", "Iona & Lindisfarne · monasteries", 56.33, -6.39, C2, "Iona & Lindisfarne — Celtic Monasteries Preserving Scripture", "AD 563–793", "Iona, Inner Hebrides, Scotland; Lindisfarne, Northumberland, England",
      "Psalm 119:11; Matthew 5:14", "“Thy word have I hid in mine heart, that I might not sin against thee.” (Ps 119:11) · “A city that is set on an hill cannot be hid.” (Matt 5:14)",
      "Monastic communities treasured Scripture and became lights to the surrounding peoples.",
      "Columba founded the monastery on Iona in AD 563, from which missionaries evangelized the Picts and northern Britain. Aidan founded Lindisfarne in AD 635. These monasteries copied and illuminated Scripture, including the Lindisfarne Gospels (c. AD 715–720); Viking raids struck Lindisfarne in AD 793 and Iona in AD 795.",
      "Bruce Gore, Church History; Bede, Ecclesiastical History"),
    P("tours-islam", "Tours / Poitiers · Battle of Tours", 46.98, 0.52, C2, "Tours / Poitiers, France — Rise of Islam & the Battle of Tours", "AD 632–732", "Between Tours and Poitiers, France",
      "Daniel 2:44; Matthew 16:18", "“And in the days of these kings shall the God of heaven set up a kingdom, which shall never be destroyed.” (Dan 2:44)", "Christians read the sudden rise of a new religious empire against God's promise that His kingdom would outlast every earthly power.",
      "After Muhammad's death in AD 632, Arab Muslim armies rapidly conquered the Levant, Persia, Egypt and North Africa, taking Jerusalem in AD 638 and crossing into Spain in AD 711. Many ancient Christian centers, including Antioch, Alexandria and Carthage, came under Muslim rule. In AD 732 an Umayyad force from Spain advanced into Frankish Gaul, and Charles Martel, mayor of the palace of the Franks, defeated it between Tours and Poitiers. The battle checked further Umayyad expansion into western Europe and helped prepare the way for the Carolingian dynasty of Charles's grandson Charlemagne.",
      "Bruce Gore, Church History; Chronicle of 754; Continuations of the Chronicle of Fredegar"),
    P("fulda-boniface", "Fulda / Geismar · Boniface", 50.55, 9.68, C2, "Fulda / Geismar — Boniface & Gospel Missions to Germany", "AD 723–754", "Geismar and Fulda, Hesse, Germany",
      "Matthew 28:19; Isaiah 44:14–17", "“Go ye therefore, and teach all nations, baptizing them in the name of the Father, and of the Son, and of the Holy Ghost.” (Matt 28:19)",
      "Boniface carried the Great Commission to the Germanic peoples.",
      "The English monk Boniface began missionary work among the Frisians and Germans. About AD 723 he felled the sacred oak of Thor at Geismar, and in AD 744 his disciple founded the monastery of Fulda, which became a center of learning. Boniface was martyred in Frisia in AD 754.",
      "Bruce Gore, Church History; Willibald, Life of Boniface"),
    P("aachen-charlemagne", "Aachen · Charlemagne", 50.78, 6.08, C2, "Aachen — Charlemagne & Carolingian Biblical Literacy", "AD 800", "Aachen (Aix-la-Chapelle), Germany",
      "Deuteronomy 6:6–7; Nehemiah 8:8", "“So they read in the book in the law of God distinctly, and gave the sense, and caused them to understand the reading.” (Neh 8:8)",
      "The call to teach God's word carefully guided efforts to educate clergy and correct Bible texts.",
      "Charlemagne was crowned emperor in Rome on Christmas Day, AD 800. From his court at Aachen he promoted education, invited scholars such as Alcuin of York, ordered corrected copies of the Bible, and required clergy to be able to teach the faith.",
      "Bruce Gore, Church History; Einhard, Life of Charlemagne"),
    P("winchester-alfred", "Winchester · Alfred the Great", 51.06, -1.31, C2, "Winchester, Wessex — Alfred the Great & Christian Learning", "AD 871–899", "Winchester, Hampshire, England",
      "Psalm 119:105; Deuteronomy 17:18–19", "“Thy word is a lamp unto my feet, and a light unto my path.” (Ps 119:105)", "Alfred believed a Christian people needed the Scriptures and wise teaching in their own language, and he began his law code with the Ten Commandments.",
      "Alfred became king of Wessex in AD 871 during the Viking invasions. After defeats that drove him into the marshes of Athelney, he rallied his forces, defeated the Danish leader Guthrum at Edington in AD 878, and secured peace that left a Danelaw in the north and east. He fortified towns, built a navy and worked to restore learning, gathering scholars at his court in Winchester. He translated, or oversaw the translation of, Gregory the Great's Pastoral Care and parts of Scripture such as the Psalms into Old English, and issued a law code rooted in biblical law.",
      "Bruce Gore, Church History; Asser, Life of King Alfred; Anglo-Saxon Chronicle"),
    P("great-schism", "Constantinople & Rome · Great Schism", 41.01, 28.98, C2, "Constantinople & Rome — Great Schism Between East and West", "AD 1054", "Constantinople (Istanbul, Turkey) and Rome, Italy",
      "John 17:21; Ephesians 4:3", "“That they all may be one; as thou, Father, art in me, and I in thee.” (John 17:21) · “Endeavouring to keep the unity of the Spirit in the bond of peace.” (Eph 4:3)",
      "Christ prayed for the unity of His people, a unity the divided church struggled to keep.",
      "Long disputes over authority, worship and the wording of the creed (the filioque) came to a head in AD 1054, when the papal legate Cardinal Humbert laid a bull of excommunication on the altar of Hagia Sophia and Patriarch Michael Cerularius excommunicated the legates. The Eastern Orthodox and Roman Catholic churches went their separate ways.",
      "Bruce Gore, Church History; medieval church histories"),
    P("anselm-bernard-francis", "Clairvaux · Anselm, Bernard & Francis", 48.15, 4.79, C2, "Canterbury / Clairvaux / Assisi — Anselm, Bernard of Clairvaux & Francis of Assisi", "AD 1093–1226", "Canterbury, England; Clairvaux, France; Assisi, Italy",
      "Romans 3:24–26; Matthew 10:7–9", "“Being justified freely by his grace through the redemption that is in Christ Jesus.” (Rom 3:24) · “And as ye go, preach, saying, The kingdom of heaven is at hand.” (Matt 10:7)", "These teachers joined careful thought about Christ's atoning work with heartfelt devotion to Jesus and a simple, preaching life of poverty.",
      "Anselm, archbishop of Canterbury from AD 1093 to 1109, wrote Cur Deus Homo (Why God Became Man), explaining the atonement through Christ's satisfaction for human sin. Bernard, abbot of Clairvaux from AD 1115 to 1153, led the Cistercian renewal and wrote deeply devotional sermons on the Song of Songs; hymns such as Jesus, the Very Thought of Thee and O Sacred Head, Now Wounded are traditionally linked with him. Francis of Assisi renounced wealth about AD 1206 and founded the Franciscan friars, who embraced apostolic poverty and preached to ordinary people; he died in AD 1226.",
      "Bruce Gore, Church History; Anselm, Cur Deus Homo; Bernard, Sermons on the Song of Songs; early lives of Francis"),
    P("crusades", "Clermont / Jerusalem · The Crusades", 45.78, 3.08, C2, "Clermont / Jerusalem — The Crusades", "AD 1095–1291", "Clermont (Clermont-Ferrand), France, and Jerusalem",
      "Psalm 122:6; Matthew 26:52", "“Pray for the peace of Jerusalem: they shall prosper that love thee.” (Ps 122:6) · “Put up again thy sword into his place: for all they that take the sword shall perish with the sword.” (Matt 26:52)", "Christians longed to pray at the holy places, yet Jesus' words about the sword raised lasting questions about waging war in His name.",
      "In AD 1095, after the Byzantine emperor asked the West for help against the Seljuk Turks, Pope Urban II preached at the Council of Clermont calling knights to free Jerusalem and protect Eastern Christians and pilgrims. The First Crusade captured Jerusalem in AD 1099 with great bloodshed and set up Crusader states. Later Crusades had mixed results: the Fourth Crusade sacked Christian Constantinople in AD 1204, and Crusaders sometimes attacked Jewish communities in Europe. The last mainland Crusader stronghold, Acre, fell in AD 1291. Historians weigh both the motives of defense and pilgrimage and the tragic excesses committed along the way.",
      "Bruce Gore, Church History; Fulcher of Chartres; chronicles of the Crusades"),
    P("lyon-waldo", "Piedmont / Lyon · Waldenses", 45.76, 4.83, C2, "Piedmont / Lyon — Peter Waldo & the Waldenses", "c. AD 1173–1500", "Lyon, France, and the valleys of Piedmont, Italy",
      "Matthew 10:7–9; Romans 10:15", "“And as ye go, preach, saying, The kingdom of heaven is at hand.” (Matt 10:7)",
      "Waldo took Christ's sending of the disciples as a pattern for lay preaching.",
      "About AD 1173 Peter Waldo, a wealthy merchant of Lyon, gave away his goods and had the Gospels translated into the vernacular. His followers, the Poor of Lyon or Waldenses, preached and memorized Scripture; condemned at the Council of Verona (AD 1184), many took refuge in the Alpine valleys of Piedmont, where they endured persecution into the Reformation era.",
      "Bruce Gore, Church History; medieval chronicles"),
    P("paris-aquinas", "Paris · Thomas Aquinas", 48.856, 2.352, C2, "Paris — Thomas Aquinas & Medieval Scholasticism", "AD 1252–1274", "University of Paris, France",
      "1 Peter 3:15; Romans 1:20", "“For the invisible things of him from the creation of the world are clearly seen, being understood by the things that are made.” (Rom 1:20)",
      "Scholastic theology sought to show the harmony of faith and reason.",
      "Thomas Aquinas, a Dominican friar, taught at the University of Paris (AD 1252–1259 and 1268–1272). He wrote the Summa Theologiae and commentaries on Scripture and Aristotle, bringing together Christian doctrine and philosophy. He died in AD 1274 on his way to the Council of Lyon.",
      "Bruce Gore, Church History; Aquinas, Summa Theologiae"),
    P("avignon-schism", "Avignon / Constance · Schism", 43.95, 4.81, C2, "Avignon, France / Constance — Avignon Papacy & the Great Western Schism", "AD 1309–1417", "Avignon, France, and Constance, Germany",
      "John 17:21; 1 Corinthians 1:12–13", "“That they all may be one; as thou, Father, art in me, and I in thee.” (John 17:21) · “Is Christ divided?” (1 Cor 1:13)", "Christ's prayer for the unity of His people stood in sharp contrast to a divided papacy, and calls for reform of the church grew louder.",
      "In AD 1309 the French pope Clement V settled the papal court at Avignon, where it remained until AD 1377 under strong French influence, a period critics later called the Babylonian Captivity of the Papacy. When Gregory XI returned to Rome and died, rival elections in AD 1378 produced competing popes in Rome and Avignon, and later a third claimant, dividing Western Christendom in the Great Western Schism. The Council of Constance (AD 1414–1418) ended the schism by AD 1417 with the election of Martin V, but it also condemned and burned Jan Hus in AD 1415, and the unresolved calls for reform helped set the stage for the Reformation.",
      "Bruce Gore, Church History; Petrarch's letters; records of the Council of Constance"),
    P("oxford-wycliffe", "Oxford · Wycliffe & English Bible", 51.752, -1.257, C2, "Oxford — John Wycliffe, the Lollards & the First Full English Bible", "AD 1382", "Oxford, England",
      "Romans 10:17; Psalm 119:130", "“So then faith cometh by hearing, and hearing by the word of God.” (Rom 10:17) · “The entrance of thy words giveth light; it giveth understanding unto the simple.” (Ps 119:130)",
      "Wycliffe held that every person should be able to hear and read Scripture in their own tongue.",
      "John Wycliffe, an Oxford scholar, taught the authority of Scripture over church tradition and sent out poor preachers, the Lollards. His followers produced the first complete English Bible from the Latin Vulgate about AD 1382. Wycliffe died in AD 1384; the Council of Constance later condemned his writings.",
      "Bruce Gore, Church History; Wycliffe Bible"),
    P("prague-hus", "Prague · Jan Hus", 50.088, 14.421, C2, "Prague — Jan Hus Preaching Scripture in the Vernacular", "AD 1402–1414", "Bethlehem Chapel, Prague, Bohemia (Czech Republic)",
      "Acts 2:6, 8; 2 Timothy 4:2", "“Preach the word; be instant in season, out of season; reprove, rebuke, exhort with all longsuffering and doctrine.” (2 Tim 4:2)",
      "Hus preached that Scripture, not church authority alone, is the final rule of faith.",
      "Jan Hus, influenced by Wycliffe's writings, preached in Czech at the Bethlehem Chapel in Prague from AD 1402, calling for reform and for communion in both kinds. He was excommunicated and left Prague in AD 1412, continuing to preach in the countryside.",
      "Bruce Gore, Church History; letters of Jan Hus"),
    P("constance-hus", "Constance · Hus martyred", 47.66, 9.18, C2, "Constance — Trial & Martyrdom of Jan Hus", "AD 1415", "Constance (Konstanz), on Lake Constance, Germany",
      "John 8:32; Acts 5:29", "“And ye shall know the truth, and the truth shall make you free.” (John 8:32) · “We ought to obey God rather than men.” (Acts 5:29)",
      "Hus appealed to the truth of Scripture and to obedience to God above human authority.",
      "Hus traveled to the Council of Constance under a promise of safe conduct from Emperor Sigismund, but was imprisoned. Refusing to recant teachings he did not hold or that he believed Scripture supported, he was condemned and burned at the stake on July 6, AD 1415.",
      "Bruce Gore, Church History; Peter of Mladoňovice, account of Hus's trial"),
    P("mainz-gutenberg", "Mainz · Gutenberg Bible", 50.00, 8.27, C2, "Mainz — Johannes Gutenberg Prints the First Bible", "AD 1455", "Mainz, Germany",
      "Habakkuk 2:2; Isaiah 40:8", "“Write the vision, and make it plain upon tables, that he may run that readeth it.” (Hab 2:2) · “The word of our God shall stand for ever.” (Isa 40:8)",
      "Printing multiplied copies of the unchanging word of God.",
      "Johannes Gutenberg developed movable metal type at Mainz, and about AD 1455 completed the Gutenberg Bible, the first major book printed in the West, in Latin. About 180 copies were printed. The printing press made Bibles far cheaper and prepared the way for vernacular Bibles of the Reformation.",
      "Bruce Gore, Church History; Gutenberg Bible"),
    P("florence-savonarola", "Florence · Savonarola", 43.77, 11.26, C2, "Florence — Girolamo Savonarola & Calls for Church Renewal", "AD 1490–1498", "San Marco, Florence, Italy",
      "Amos 5:24; Jeremiah 7:3", "“But let judgment run down as waters, and righteousness as a mighty stream.” (Amos 5:24)",
      "Savonarola preached the prophets' call to repentance and righteousness.",
      "The Dominican friar Girolamo Savonarola preached fiery sermons for repentance and reform in Florence from AD 1490, and after the Medici were expelled in AD 1494 became the city's leading voice. Opposed by Pope Alexander VI, he was excommunicated, and was hanged and burned in Florence in AD 1498.",
      "Bruce Gore, Church History; sermons of Savonarola"),
    P("basel-erasmus", "Rotterdam / Basel · Erasmus Greek NT", 47.56, 7.59, C2, "Rotterdam / Basel — Erasmus Publishes the Greek New Testament", "AD 1516", "Basel, Switzerland; Erasmus born in Rotterdam, Netherlands",
      "2 Timothy 2:15; Acts 17:11", "“Study to shew thyself approved unto God, a workman that needeth not to be ashamed, rightly dividing the word of truth.” (2 Tim 2:15)",
      "Returning to the original Greek text let scholars and translators test the Latin Bible.",
      "Desiderius Erasmus of Rotterdam published the first printed Greek New Testament, the Novum Instrumentum, at Basel in AD 1516, with a revised Latin translation. Luther used it for his German New Testament (AD 1522) and Tyndale for his English New Testament (AD 1526).",
      "Bruce Gore, Church History; Erasmus, Novum Instrumentum (AD 1516)")
  ];
  PINS[K3] = [
    P("wittenberg-luther", "Wittenberg · Luther's 95 Theses", 51.87, 12.65, C3, "Wittenberg — Martin Luther's 95 Theses & German Bible", "AD 1517–1534", "Wittenberg, Saxony, Germany",
      "Romans 1:17; Romans 3:28", "“The just shall live by faith.” (Rom 1:17) · “Therefore we conclude that a man is justified by faith without the deeds of the law.” (Rom 3:28)",
      "Luther's discovery of justification by faith alone became the heart of the Reformation.",
      "On October 31, AD 1517, Martin Luther posted his 95 Theses against the sale of indulgences at Wittenberg. He translated the New Testament into German at the Wartburg (AD 1522) and completed the whole German Bible in AD 1534.",
      "Bruce Gore, Church History; Luther, 95 Theses; Luther Bible (AD 1534)"),
    P("worms-diet", "Worms · Diet of Worms", 49.63, 8.36, C3, "Worms — Diet of Worms (“Here I Stand”)", "AD 1521", "Worms, on the Rhine, Germany",
      "Acts 4:19–20; Psalm 119:46", "“For we cannot but speak the things which we have seen and heard.” (Acts 4:20) · “I will speak of thy testimonies also before kings, and will not be ashamed.” (Ps 119:46)",
      "Luther stood before emperor and church bound by Scripture and conscience.",
      "At the Diet of Worms in April AD 1521 Luther refused to recant unless convinced by Scripture and plain reason, declaring his conscience captive to the Word of God. The traditional words “Here I stand” sum up his stand. He was declared an outlaw, and friends hid him at the Wartburg.",
      "Bruce Gore, Church History; records of the Diet of Worms"),
    P("zurich-zwingli", "Zurich · Zwingli", 47.37, 8.54, C3, "Zurich — Ulrich Zwingli & the Swiss Reformation", "AD 1519–1531", "Grossmünster, Zurich, Switzerland",
      "John 6:63; 2 Timothy 3:16", "“It is the spirit that quickeneth; the flesh profiteth nothing: the words that I speak unto you, they are spirit, and they are life.” (John 6:63)",
      "Zwingli preached straight through the books of the Bible and stressed the authority of Scripture.",
      "Ulrich Zwingli began preaching through the Gospel of Matthew at the Grossmünster in Zurich in AD 1519. The city council backed reforms, the Mass was replaced by a communion service in AD 1525, and Zurich scholars produced the Zurich Bible. Zwingli died at the Battle of Kappel in AD 1531.",
      "Bruce Gore, Church History; Zwingli's writings"),
    P("vilvoorde-tyndale", "Vilvoorde · Tyndale", 50.93, 4.43, C3, "Vilvoorde, Belgium — William Tyndale's English New Testament & Martyrdom", "AD 1526–1536", "Vilvoorde, near Brussels, Belgium",
      "Psalm 119:105; 2 Timothy 2:9", "“Thy word is a lamp unto my feet, and a light unto my path.” (Ps 119:105) · “But the word of God is not bound.” (2 Tim 2:9)",
      "Tyndale labored so that even a ploughboy could know the Scriptures.",
      "William Tyndale published the first printed English New Testament translated from Greek at Worms in AD 1526. Hunted across Europe, he was betrayed and imprisoned at Vilvoorde, and was strangled and burned there in October AD 1536, praying that the Lord would open the King of England's eyes. Much of his wording lives on in the King James Bible.",
      "Bruce Gore, Church History; Tyndale New Testament (AD 1526); Foxe"),
    P("geneva-calvin", "Geneva · Calvin & Geneva Bible", 46.20, 6.14, C3, "Geneva — John Calvin, Institutes & the Geneva Bible", "AD 1536–1564", "Geneva, Switzerland",
      "Isaiah 42:8; Romans 11:36", "“I am the LORD: that is my name: and my glory will I not give to another.” (Isa 42:8) · “For of him, and through him, and to him, are all things: to whom be glory for ever.” (Rom 11:36)",
      "Calvin's theology centered on the glory and sovereignty of God.",
      "John Calvin published the first edition of the Institutes of the Christian Religion in AD 1536 and, persuaded by Guillaume Farel, settled in Geneva, serving there from AD 1541 until his death in AD 1564. English exiles in Geneva produced the Geneva Bible in AD 1560, later carried by the Pilgrims.",
      "Bruce Gore, Church History; Calvin, Institutes; Geneva Bible (AD 1560)"),
    P("oxford-martyrs", "Oxford · Cranmer, Latimer & Ridley", 51.756, -1.262, C3, "Oxford, England — English Reformation Martyrs: Cranmer, Latimer & Ridley", "AD 1555–1556", "Oxford, England",
      "Acts 7:59–60; 2 Timothy 4:7", "“I have fought a good fight, I have finished my course, I have kept the faith.” (2 Tim 4:7)", "The Oxford martyrs died confessing Christ and the authority of Scripture, trusting Him as Stephen did.",
      "Under Queen Mary I, who restored Roman Catholicism, the Protestant leaders Hugh Latimer and Nicholas Ridley were burned at the stake in Oxford on October 16, AD 1555. Latimer encouraged Ridley with the words: Play the man, Master Ridley; we shall this day light such a candle, by God's grace, in England, as I trust shall never be put out. Thomas Cranmer, architect of the Book of Common Prayer, was burned in Oxford on March 21, AD 1556, thrusting first into the fire the hand that had signed his recantations. John Foxe's Book of Martyrs recorded their deaths, and under Elizabeth I the Protestant settlement endured.",
      "Bruce Gore, Church History; John Foxe, Acts and Monuments; Book of Common Prayer (AD 1552)"),
    P("edinburgh-knox", "Edinburgh · John Knox", 55.95, -3.19, C3, "Edinburgh — John Knox & the Scottish Reformation", "AD 1560", "St Giles' Cathedral, Edinburgh, Scotland",
      "Galatians 1:8; Acts 20:27", "“For I have not shunned to declare unto you all the counsel of God.” (Acts 20:27)",
      "Knox preached the whole counsel of God and the gospel of grace.",
      "John Knox, who had spent time in Geneva with Calvin, returned to Scotland in AD 1559. In AD 1560 the Scottish Parliament adopted the Scots Confession and rejected papal authority, and Knox served as minister of St Giles' in Edinburgh. He died in AD 1572.",
      "Bruce Gore, Church History; Knox, History of the Reformation in Scotland"),
    P("huguenots-nantes", "Paris / Nantes · Huguenots", 47.22, -1.55, C3, "Paris / Nantes, France — French Huguenots, St. Bartholomew's Day & the Edict of Nantes", "AD 1572–1598", "Paris and Nantes, France",
      "Psalm 46:1; Hebrews 11:37–38", "“God is our refuge and strength, a very present help in trouble.” (Ps 46:1)", "The French Reformed churches, shaped by Calvin's teaching, held to Scripture through persecution, exile and war.",
      "The French Reformed Protestants, called Huguenots, grew rapidly in the mid-1500s despite persecution. During the French Wars of Religion, thousands of Huguenots were killed in Paris beginning on St. Bartholomew's Day, August 24, AD 1572, and the violence spread across France. Henry IV, a former Huguenot, issued the Edict of Nantes in AD 1598, granting the Huguenots limited rights of worship and fortified towns. Louis XIV revoked the edict in AD 1685, and hundreds of thousands of Huguenots fled to England, the Netherlands, Prussia, Switzerland and the American colonies.",
      "Bruce Gore, Church History; Edict of Nantes (AD 1598); Huguenot records"),
    P("london-kjv", "Hampton Court / London · KJV", 51.51, -0.13, C3, "Hampton Court / London — King James Bible Published", "AD 1611", "Hampton Court Palace and London, England",
      "Psalm 12:6; 1 Thessalonians 2:13", "“The words of the LORD are pure words: as silver tried in a furnace of earth, purified seven times.” (Ps 12:6)",
      "The translators sought to render the pure words of Scripture faithfully into English.",
      "At the Hampton Court Conference of AD 1604 King James I agreed to a new English translation. About fifty scholars worked in six companies at Westminster, Oxford and Cambridge, drawing on Tyndale and earlier English Bibles. The King James Bible was published in AD 1611 and became the most influential English Bible.",
      "Bruce Gore, Church History; King James Bible (AD 1611), translators' preface"),
    P("thirty-years-war", "Prague / Münster · Thirty Years War", 51.96, 7.63, C3, "Prague / Münster — Thirty Years War & the Peace of Westphalia", "AD 1618–1648", "Prague, Bohemia (Czech Republic), and Münster, Westphalia, Germany",
      "Psalm 46:9; Isaiah 2:4", "“He maketh wars to cease unto the end of the earth; he breaketh the bow, and cutteth the spear in sunder.” (Ps 46:9)", "After decades of religious war, Christians longed for the peace that Scripture promises God will one day bring.",
      "On May 23, AD 1618, Protestant nobles in Prague threw two Catholic imperial officials from a castle window, the Defenestration of Prague, sparking the Thirty Years War between Catholic and Protestant powers in the Holy Roman Empire. The war drew in Denmark, Sweden under Gustavus Adolphus, who won at Breitenfeld in AD 1631 and died at Lützen in AD 1632, and Catholic France. Famine, disease and armies devastated German lands. The Peace of Westphalia in AD 1648, negotiated at Münster and Osnabrück, recognized Calvinists alongside Lutherans and Catholics and left each ruler's territory largely settled in its religion, reshaping Protestant and Catholic Europe.",
      "Bruce Gore, Church History; Peace of Westphalia treaties (AD 1648)"),
    P("plymouth-pilgrims", "Plymouth · Pilgrims", 41.96, -70.67, C3, "Plymouth, Massachusetts — Pilgrims & Puritan New England", "AD 1620", "Plymouth, Massachusetts, USA",
      "Hebrews 11:8–10, 13–16", "“By faith Abraham, when he was called to go out into a place which he should after receive for an inheritance, obeyed.” (Heb 11:8)",
      "The Pilgrims saw themselves as seekers of a better, heavenly country, free to worship by Scripture.",
      "The Pilgrims, English Separatists who had lived in Leiden, sailed on the Mayflower and signed the Mayflower Compact before landing at Plymouth in December AD 1620. Puritans settled Massachusetts Bay from AD 1630, founding churches, schools and Harvard College (AD 1636).",
      "Bruce Gore, Church History; Bradford, Of Plymouth Plantation"),
    P("bedford-bunyan", "Bedford · John Bunyan", 52.14, -0.47, C3, "Bedford, England — John Bunyan & the English Puritans", "AD 1660–1678", "Bedford, England",
      "Hebrews 11:13, 16; Philippians 3:14", "“I press toward the mark for the prize of the high calling of God in Christ Jesus.” (Phil 3:14)", "Bunyan pictured the Christian life as a pilgrim journey toward the Celestial City, echoing Scripture's description of believers as strangers and pilgrims seeking a better country.",
      "The English Puritans sought to purify the Church of England according to Scripture, and their heritage was expressed in the Westminster Confession of Faith (AD 1646). John Bunyan, a tinker and Baptist preacher in Bedford, was jailed in AD 1660 for preaching without a license and spent about 12 years in prison, where he wrote much of his spiritual autobiography, Grace Abounding to the Chief of Sinners. After his release he wrote The Pilgrim's Progress, published in AD 1678, which became one of the most widely read Christian books in English.",
      "Bruce Gore, Church History; Bunyan, Grace Abounding and The Pilgrim's Progress; Westminster Confession of Faith"),
    P("northampton-awakening", "Northampton · First Great Awakening", 42.32, -72.63, C3, "Northampton & New England — Jonathan Edwards, George Whitefield & the First Great Awakening", "AD 1734–1744", "Northampton, Massachusetts, and New England, USA",
      "Ezekiel 37:9–10; Habakkuk 3:2", "“O LORD, revive thy work in the midst of the years, in the midst of the years make known.” (Hab 3:2)",
      "The awakenings were understood as the Spirit reviving God's people through the preaching of the new birth.",
      "A revival began under Jonathan Edwards in Northampton in AD 1734–1735. George Whitefield's preaching tours of AD 1739–1740 spread the First Great Awakening through the colonies, and Edwards wrote A Faithful Narrative and Religious Affections. A second wave followed in the early 1740s.",
      "Bruce Gore, Church History; Edwards, A Faithful Narrative"),
    P("wesley-newton-brainerd", "London / Olney · Wesley, Newton & Brainerd", 52.153, -0.704, C3, "London / Olney / New Jersey — John Wesley, John Newton & David Brainerd", "AD 1738–1779", "Aldersgate Street, London, and Olney, England; New Jersey, USA",
      "Ephesians 2:8; 1 Chronicles 16:24", "“For by grace are ye saved through faith.” (Eph 2:8) · “Declare his glory among the heathen, his marvellous works among all nations.” (1 Chr 16:24)", "The evangelical revival stressed salvation by grace through faith and stirred preaching, hymn writing and missions to unreached peoples.",
      "On May 24, AD 1738, John Wesley felt his heart strangely warmed at a meeting on Aldersgate Street in London while Luther's preface to Romans was read, and he went on to lead the Methodist revival, preaching outdoors across Britain. John Newton, a former slave-ship captain converted to Christ, became curate of Olney, wrote Amazing Grace (published AD 1779) with William Cowper, and later mentored William Wilberforce in the fight against the slave trade. David Brainerd, a missionary to Native Americans in New Jersey and Pennsylvania, kept a diary that, edited by Jonathan Edwards, inspired later missionaries including William Carey and Henry Martyn; Brainerd died in AD 1747.",
      "Bruce Gore, Church History; Wesley, Journal; Newton, Olney Hymns; Edwards, Life of David Brainerd"),
    P("serampore-carey", "Serampore · William Carey", 22.75, 88.34, C3, "Serampore, India — William Carey & Modern Protestant Missions", "AD 1793–1834", "Serampore, Bengal, India",
      "Isaiah 54:2–3; Matthew 28:19", "“Enlarge the place of thy tent… spare not, lengthen thy cords, and strengthen thy stakes.” (Isa 54:2)",
      "Carey's sermon “Expect great things from God; attempt great things for God” was drawn from Isaiah 54.",
      "William Carey published An Enquiry into the Obligations of Christians (AD 1792) and sailed for India in AD 1793. With Joshua Marshman and William Ward he formed the Serampore Trio in AD 1800, translating Scripture into Bengali and many other Indian languages, and founded Serampore College in AD 1818. Carey died in AD 1834.",
      "Bruce Gore, Church History; Carey, An Enquiry (AD 1792)"),
    P("burma-judson", "Rangoon / Ava · Judson", 16.87, 96.20, C3, "Rangoon / Ava, Burma — Adoniram Judson & Burmese Bible Translation", "AD 1813–1850", "Rangoon (Yangon) and Ava, Burma (Myanmar)",
      "Isaiah 49:6; Acts 13:47", "“I will also give thee for a light to the Gentiles, that thou mayest be my salvation unto the end of the earth.” (Isa 49:6)",
      "Judson gave his life to bring the light of the gospel to Burma.",
      "Adoniram and Ann Judson arrived in Rangoon in AD 1813. Judson was imprisoned at Ava during the First Anglo-Burmese War (AD 1824–1826), and Ann died in AD 1826. He completed the Burmese Bible in AD 1834 and a Burmese-English dictionary, and died in AD 1850.",
      "Bruce Gore, Church History; Judson, Burmese Bible (AD 1834)"),
    P("livingstone-africa", "Victoria Falls / Chitambo · Livingstone", -17.92, 25.86, C3, "Victoria Falls / Chitambo, Africa — David Livingstone & Interior African Missions", "AD 1841–1873", "Victoria Falls, on the Zambezi River (Zambia / Zimbabwe), and Chitambo, Zambia",
      "Matthew 28:19; Isaiah 61:1", "“Go ye therefore, and teach all nations, baptizing them in the name of the Father, and of the Son, and of the Holy Ghost.” (Matt 28:19)", "Livingstone saw exploration, the Gospel and the fight against the slave trade as joined callings to bring Christ's good news to the interior of Africa.",
      "David Livingstone, a Scottish medical missionary, arrived in southern Africa in AD 1841 with the London Missionary Society. He crossed the Kalahari, in AD 1855 became the first European to see Victoria Falls, and crossed the continent from west to east. His journeys and writings exposed the East African slave trade and stirred Britain to act against it, while opening Central Africa to missionaries and legitimate trade. Searching for the source of the Nile, he died at Chitambo in present-day Zambia on May 1, AD 1873; his heart was buried there and his body taken to Westminster Abbey.",
      "Bruce Gore, Highlights from the History of God's People; Livingstone, Missionary Travels"),
    P("china-taylor", "Shanghai / inland China · Hudson Taylor", 31.23, 121.47, C3, "Shanghai / Inland China — Hudson Taylor & the China Inland Mission", "AD 1854–1905", "Shanghai and inland provinces of China",
      "Mark 16:15; Romans 15:20", "“Go ye into all the world, and preach the gospel to every creature.” (Mark 16:15) · “Yea, so have I strived to preach the gospel, not where Christ was named.” (Rom 15:20)",
      "Taylor sought to take the gospel to the inland provinces where Christ had not been named.",
      "Hudson Taylor arrived in Shanghai in AD 1854 and founded the China Inland Mission in AD 1865, a faith mission whose missionaries adopted Chinese dress and went inland. By AD 1905 the mission had over 800 missionaries. Taylor died in Changsha in AD 1905.",
      "Bruce Gore, Church History; Taylor, China's Spiritual Need and Claims"),
    P("london-spurgeon", "London · Spurgeon", 51.507, -0.10, C3, "London — Charles Spurgeon & the Metropolitan Tabernacle", "AD 1854–1892", "Metropolitan Tabernacle, London, England",
      "Isaiah 45:22; 1 Corinthians 2:2", "“Look unto me, and be ye saved, all the ends of the earth.” (Isa 45:22) · “For I determined not to know any thing among you, save Jesus Christ, and him crucified.” (1 Cor 2:2)",
      "Spurgeon's first sermon as a teenager was on Isaiah 45:22, and he preached Christ crucified.",
      "Charles Spurgeon became pastor of the New Park Street Chapel in London in AD 1854 at age 19. The Metropolitan Tabernacle opened in AD 1861, seating thousands. He founded a pastors' college and orphanage, published thousands of sermons, and died in AD 1892.",
      "Bruce Gore, Church History; Spurgeon, sermons")
  ];
  PINS[K4] = [
    P("azusa-street", "Los Angeles · Azusa Street", 34.05, -118.24, C4, "Los Angeles — Azusa Street Revival & Global Pentecostal Movement", "AD 1906", "312 Azusa Street, Los Angeles, California, USA",
      "Acts 2:4, 17", "“And they were all filled with the Holy Ghost, and began to speak with other tongues, as the Spirit gave them utterance.” (Acts 2:4)",
      "Pentecostals saw the revival as a renewal of the outpouring of the Spirit at Pentecost.",
      "In April AD 1906 meetings led by William J. Seymour, a Holiness preacher, began in Los Angeles and moved to a former church on Azusa Street. The interracial revival continued for years, and missionaries carried Pentecostal teaching around the world.",
      "Bruce Gore, Church History; The Apostolic Faith (Azusa Street paper)"),
    P("edinburgh-1910", "Edinburgh · World Missionary Conference", 55.95, -3.19, C4, "Edinburgh — World Missionary Conference", "AD 1910", "Edinburgh, Scotland",
      "Matthew 24:14; Mark 16:15", "“And this gospel of the kingdom shall be preached in all the world for a witness unto all nations; and then shall the end come.” (Matt 24:14)",
      "The conference took up the goal of the evangelization of the world.",
      "The World Missionary Conference met in Edinburgh in June AD 1910, with about 1,200 delegates from Protestant missionary societies, to coordinate world evangelization. It is often seen as a starting point of the modern ecumenical movement.",
      "Bruce Gore, Church History; reports of the Edinburgh conference"),
    P("barmen-bonhoeffer", "Barmen / Flossenbürg · Bonhoeffer", 51.27, 7.20, C4, "Barmen / Flossenbürg, Germany — Confessing Church & Dietrich Bonhoeffer", "AD 1934–1945", "Barmen (Wuppertal) and Flossenbürg, Germany",
      "John 14:6; Acts 5:29", "“Jesus saith unto him, I am the way, the truth, and the life: no man cometh unto the Father, but by me.” (John 14:6)",
      "The Confessing Church confessed Jesus Christ as the one Word of God against Nazi control of the church.",
      "In May AD 1934 the Confessing Church adopted the Barmen Declaration, drafted largely by Karl Barth, rejecting the German Christian movement. Dietrich Bonhoeffer taught at the Confessing Church seminary at Finkenwalde and wrote The Cost of Discipleship (AD 1937). He was executed at Flossenbürg on April 9, AD 1945.",
      "Bruce Gore, Church History; Barmen Declaration (AD 1934); Bonhoeffer"),
    P("qumran-scrolls", "Qumran · Dead Sea Scrolls", 31.74, 35.46, C4, "Qumran, West Bank — Discovery of the Dead Sea Scrolls Confirming OT Text", "AD 1947", "Qumran caves, northwest shore of the Dead Sea, West Bank",
      "Isaiah 40:8; Psalm 119:89", "“The grass withereth, the flower fadeth: but the word of our God shall stand for ever.” (Isa 40:8) · “For ever, O LORD, thy word is settled in heaven.” (Ps 119:89)",
      "The scrolls showed how carefully the Old Testament text had been preserved.",
      "In AD 1947 Bedouin shepherds found ancient scrolls in caves near Qumran. Discoveries continued until AD 1956, yielding hundreds of manuscripts, including a complete Isaiah scroll about a thousand years older than previously known Hebrew manuscripts, largely confirming the traditional text.",
      "Bruce Gore, Highlights from the History of God's People; Dead Sea Scrolls"),
    P("israel-1948", "Tel Aviv / Jerusalem · Israel", 32.08, 34.78, C4, "Tel Aviv / Jerusalem — Establishment of the Modern State of Israel", "AD 1948", "Tel Aviv and Jerusalem, Israel",
      "Ezekiel 37:21; Jeremiah 31:10", "“Behold, I will take the children of Israel from among the heathen… and bring them into their own land.” (Ezek 37:21)",
      "Many Christians saw the return of the Jewish people to the land in light of the prophets' promises.",
      "On May 14, AD 1948, David Ben-Gurion proclaimed the establishment of the State of Israel in Tel Aviv, as the British Mandate ended. War with neighboring states followed, and Jerusalem was divided until AD 1967.",
      "Bruce Gore, Highlights from the History of God's People; Israeli Declaration of Independence"),
    P("billy-graham", "Los Angeles / London · Billy Graham", 34.07, -118.30, C4, "Los Angeles / London / Worldwide — Billy Graham Crusades", "AD 1949–2005", "Los Angeles, California, USA; London, England; worldwide",
      "John 3:16; 2 Corinthians 5:20", "“For God so loved the world, that he gave his only begotten Son, that whosoever believeth in him should not perish, but have everlasting life.” (John 3:16)",
      "Graham's crusades centered on the simple gospel call to repent and believe.",
      "Billy Graham's Los Angeles tent crusade in AD 1949 brought him national attention. His London crusade at Harringay Arena in AD 1954 lasted three months, and he preached to live audiences of millions on every continent, closing with the Greater New York Crusade in AD 2005. He died in AD 2018.",
      "Bruce Gore, Church History; Billy Graham Evangelistic Association records"),
    P("wycliffe-translators", "Guatemala / Dallas · Wycliffe", 32.78, -96.80, C4, "Guatemala / Dallas / Worldwide — Wycliffe Bible Translators & 3,700+ Language Translations", "AD 1942–Present", "Dallas, Texas, USA; Guatemala; worldwide",
      "Revelation 7:9; Romans 10:17", "“A great multitude… of all nations, and kindreds, and people, and tongues, stood before the throne, and before the Lamb.” (Rev 7:9)",
      "Bible translation aims for every people to hear God's word in their own tongue.",
      "Cameron Townsend began translation work in Guatemala and started a summer linguistics camp in Arkansas in AD 1934. Wycliffe Bible Translators was organized in AD 1942. With partner organizations it has helped begin or complete translation work in thousands of languages, with Scripture now available in whole or part in over 3,700 languages.",
      "Bruce Gore, Highlights from the History of God's People; Wycliffe histories"),
    P("china-house-church", "Beijing / Henan · house churches", 34.75, 113.62, C4, "Beijing / Henan, China — Growth of the Chinese House Church Movement", "AD 1949–Present", "Henan province and cities across China",
      "Matthew 16:18; Acts 2:46", "“Upon this rock I will build my church; and the gates of hell shall not prevail against it.” (Matt 16:18)",
      "The church in China grew despite pressure, as believers met in homes.",
      "After AD 1949 foreign missionaries left China and churches came under state control. Many believers formed unregistered house churches, especially in provinces such as Henan, and the Chinese church grew to tens of millions.",
      "Bruce Gore, Highlights from the History of God's People; modern church histories"),
    P("seoul-korea", "Seoul · Korean church", 37.57, 126.98, C4, "Seoul, South Korea — Korean Church Revival & Global Mission Sending", "AD 1953–Present", "Seoul, South Korea",
      "Acts 1:8; Acts 12:24", "“But the word of God grew and multiplied.” (Acts 12:24)",
      "Early morning prayer and revival marked the growth of the Korean church.",
      "After the Korean War ended in AD 1953, the Korean church grew rapidly, with large congregations and prayer movements in Seoul. From the late 20th century South Korea became one of the world's leading senders of missionaries.",
      "Bruce Gore, Highlights from the History of God's People; modern mission histories"),
    P("africa-growth", "Lagos / Nairobi · African Christianity", 6.52, 3.38, C4, "Lagos / Nairobi, Africa — Rapid Growth of Sub-Saharan African Christianity", "AD 1960–Present", "Lagos, Nigeria, and Nairobi, Kenya",
      "Psalm 68:31; Revelation 7:9", "“Princes shall come out of Egypt; Ethiopia shall soon stretch out her hands unto God.” (Ps 68:31)",
      "The growth of African Christianity reflects the gathering of all nations to God.",
      "From about AD 1960 Christianity grew rapidly across Sub-Saharan Africa, including independent African churches and Pentecostal and evangelical movements centered in cities such as Lagos and Nairobi. Africa became one of the largest centers of world Christianity.",
      "Bruce Gore, Highlights from the History of God's People; modern church histories"),
    P("latin-america-growth", "São Paulo · Latin America", -23.55, -46.63, C4, "São Paulo / Latin America — Evangelical Growth Across Latin America", "AD 1970–Present", "São Paulo, Brazil, and Latin America",
      "Acts 1:8; Romans 10:15", "“How beautiful are the feet of them that preach the gospel of peace, and bring glad tidings of good things!” (Rom 10:15)",
      "Evangelical preaching and church planting spread across Latin America.",
      "From about AD 1970 evangelical and Pentecostal churches grew rapidly across Latin America, in Brazil, Guatemala and beyond, with São Paulo a major center. Latin American churches increasingly send missionaries abroad.",
      "Bruce Gore, Highlights from the History of God's People; modern church histories")
  ];
  // ------------------------------------------------------------------ GS-324: Crusades & Christian–Islamic Conflicts (AD 636–1683)
  var K5 = "bch-crusades-conflicts";
  var C5 = "#b91c1c";
  LAYERS[K5] = {
    key: K5, name: "Crusades & Christian–Islamic Conflicts (AD 636–1683)", group: GROUP, sub: SUB, color: C5,
    episodes: "Church history sources on the Crusades and the long Christian–Islamic conflicts, set alongside Bruce Gore's Church History",
    desc: "Dated territory of the lands where Christian and Muslim powers met, four dated campaign routes (the early Islamic conquests, the First Crusade, the Third Crusade and the Ottoman advance into Europe), and 16 dated pins: the Battle of Yarmouk (AD 636), the Fall of Jerusalem to Caliph Umar (AD 638), the Siege of Constantinople (AD 717–718), the Battle of Tours / Poitiers (AD 732), the Council of Clermont (Nov 1095), the Siege of Antioch (AD 1097–1098), the First Crusade captures Jerusalem (Jul 15, 1099), the Battle of Hattin & Saladin retakes Jerusalem (AD 1187), the Third Crusade at Acre & Arsuf (AD 1189–1192), the Fourth Crusade sacks Constantinople (Apr 1204), the Fall of Acre (May 1291), the Reconquista from Covadonga to Granada (AD 718–1492), the Fall of Constantinople (May 29, 1453), the First Siege of Vienna (Sep–Oct 1529), the Battle of Lepanto (Oct 7, 1571) and the Battle of Vienna (Sep 12, 1683). Each pin pairs Historical / Biblical Context with What Happened (Historical Context).",
    fly: [20.0, 40.0, 9500000]
  };
  REG.layers.push({ key: K5, name: LAYERS[K5].name, group: GROUP, sub: SUB, kind: KIND, color: C5, count: 0, desc: LAYERS[K5].desc, credit: CREDIT });

  SHAPES[K5] = [
    { id: "crusades-conflicts-lands", type: "territory", color: "#b91c1c", alpha: 0.12, date: "AD 636–1683",
      label: "Lands of the Crusades & Christian–Islamic Conflicts (AD 636–1683)", center: [18.0, 40.0],
      ring: [[-9.5, 37.0], [-9.0, 43.0], [-2.0, 43.4], [3.0, 42.5], [9.0, 44.0], [13.5, 45.6], [16.5, 48.5], [19.0, 48.3], [22.0, 46.0], [26.0, 44.0], [29.0, 41.5], [33.0, 36.5], [36.2, 36.6], [35.8, 33.0], [34.5, 31.3], [32.0, 31.0], [25.0, 32.0], [19.0, 30.5], [11.0, 33.5], [10.0, 37.0], [3.0, 36.8], [-5.3, 35.9], [-6.5, 36.8]],
      sRef: "Ecclesiastes 3:8; Psalm 46:9",
      sQuote: "“A time of war, and a time of peace.” (Eccl 3:8) · “He maketh wars to cease unto the end of the earth.” (Ps 46:9)",
      sNote: "Across these lands, from Spain and France through Italy, the Balkans and Anatolia to Syria, Palestine and Egypt, Christian and Muslim powers contended for more than a thousand years.",
      hText: "From the Arab conquests of the 7th century through the Crusades, the Reconquista and the Ottoman advance into Europe, control of Jerusalem, Constantinople, the Mediterranean and the frontiers of Europe shifted repeatedly. The story includes sieges and battles, but also treaties, trade, pilgrimage and the exchange of learning.",
      witnesses: "William of Tyre; Anna Komnene, Alexiad; Ibn al-Athir; chronicles of the Crusades; standard histories of Byzantium and the Ottoman Empire" }
  ];

  ROUTES[K5] = [
    { id: "early-islamic-conquests", kind: "campaign", date: "AD 632–732", label: "Early Islamic Conquests: Medina → Damascus → Jerusalem → Alexandria → Carthage → Spain → Tours (AD 632–732)",
      path: [[24.47, 39.61], [33.51, 36.29], [31.78, 35.23], [31.20, 29.92], [32.10, 20.07], [36.85, 10.32], [35.8, -5.6], [37.88, -4.78], [41.65, -0.88], [43.3, -1.9], [46.58, 0.34]] },
    { id: "first-crusade-route", kind: "corridor", date: "AD 1096–1099", label: "First Crusade Route: Clermont → Constantinople → Nicaea → Antioch → Jerusalem (AD 1096–1099)",
      path: [[45.78, 3.08], [45.76, 4.83], [47.5, 19.04], [44.79, 20.45], [42.70, 23.32], [41.01, 28.98], [40.43, 29.72], [39.75, 30.52], [37.87, 32.49], [36.20, 36.16], [34.9, 35.9], [33.9, 35.5], [32.5, 34.89], [31.78, 35.23]] },
    { id: "third-crusade-route", kind: "revolt", date: "AD 1189–1192", dashed: true, label: "Third Crusade Route: England/France → Sicily → Cyprus → Acre → Arsuf/Jaffa (AD 1189–1192)",
      path: [[51.2, 1.4], [49.49, 0.11], [45.0, -3.0], [38.5, -9.3], [36.0, -5.6], [38.19, 15.55], [35.5, 23.0], [34.68, 33.04], [32.92, 35.07], [32.20, 34.81], [32.05, 34.75]] },
    { id: "ottoman-advance-europe", kind: "campaign", date: "AD 1326–1683", label: "Ottoman Advance into Europe: Bursa → Constantinople → Belgrade → Mohács → Vienna (AD 1326–1683)",
      path: [[40.18, 29.06], [40.4, 26.7], [41.01, 28.98], [41.7, 26.6], [42.70, 23.32], [43.32, 21.90], [44.79, 20.45], [45.99, 18.68], [47.50, 19.04], [48.21, 16.37]] }
  ];
  ROUTE_LEGEND[K5] = [
    ["campaign", "Early Islamic Conquests: Medina → Spain → Tours (AD 632–732)"],
    ["corridor", "First Crusade Route: Clermont → Constantinople → Antioch → Jerusalem (AD 1096–1099)"],
    ["revolt", "Third Crusade Route: England/France → Sicily → Cyprus → Acre → Jaffa (AD 1189–1192, dashed)"],
    ["campaign", "Ottoman Advance into Europe: Bursa → Constantinople → Belgrade → Mohács → Vienna (AD 1326–1683)"]
  ];

  PINS[K5] = [
    P("crus-yarmouk", "Yarmouk · Battle of Yarmouk", 32.72, 35.95, C5, "Yarmouk River Valley (Syria/Jordan) — Battle of Yarmouk", "AD 636", "Yarmouk River valley, on the border of modern Syria, Jordan and Israel",
      "Psalm 33:16–17", "“There is no king saved by the multitude of an host: a mighty man is not delivered by much strength.” (Ps 33:16)",
      "The Byzantine army was larger and better equipped, yet the battle ended Byzantine rule in Syria and opened Palestine to the new Arab power.",
      "In August AD 636, during the reign of the emperor Heraclius, a Byzantine army met the Rashidun army led by Khalid ibn al-Walid near the Yarmouk River. After several days of fighting, a dust storm and the collapse of the Byzantine lines turned the battle into a decisive defeat. Syria and Palestine were lost to Byzantium, and the road to Jerusalem lay open. The battle reshaped the Christian East: the ancient patriarchates of Antioch and Jerusalem soon came under Muslim rule.",
      "Theophanes the Confessor, Chronicle; al-Baladhuri, Futuh al-Buldan; standard histories of the early Islamic conquests"),
    P("crus-jerusalem-umar", "Jerusalem · Caliph Umar", 31.79, 35.21, C5, "Jerusalem — Fall of Jerusalem to Caliph Umar", "AD 638", "Jerusalem, Judea",
      "Psalm 122:6; Luke 21:24", "“Pray for the peace of Jerusalem: they shall prosper that love thee.” (Ps 122:6)",
      "Jerusalem, holy to Christians, passed from Byzantine to Muslim rule, and Christian worship in the city continued under new terms.",
      "After Yarmouk, Arab forces besieged Jerusalem. In AD 638 (some sources give AD 637) Patriarch Sophronius agreed to surrender the city on condition that Caliph Umar ibn al-Khattab come in person. Umar entered Jerusalem, and the terms of surrender, often called the Pact of Umar, promised the Christians safety for their lives, churches and worship in exchange for tribute. Byzantine rule over the Holy City ended, and within decades the Dome of the Rock was built on the Temple Mount (completed c. AD 691).",
      "Theophanes the Confessor; Eutychius of Alexandria; al-Tabari; standard histories of Jerusalem"),
    P("crus-constantinople-717", "Constantinople · Siege 717–718", 41.03, 28.95, C5, "Constantinople — Siege of Constantinople", "AD 717–718", "Constantinople (modern Istanbul, Turkey)",
      "Psalm 127:1", "“Except the LORD keep the city, the watchman waketh but in vain.” (Ps 127:1)",
      "The survival of Constantinople kept the Byzantine Empire, the largest Christian state of the East, standing for more than seven centuries longer.",
      "In AD 717 the Umayyad caliphate sent a great army under Maslama ibn Abd al-Malik and a large fleet against Constantinople. The new emperor Leo III used the city's massive Theodosian Walls, the chain across the Golden Horn and Greek fire against the fleet, while a harsh winter and disease wore down the besiegers. Bulgarian forces under Khan Tervel attacked the Arab army from the rear. In August AD 718 the siege was lifted. Historians often compare its importance for Eastern Christendom with the later battle of Tours in the West.",
      "Theophanes the Confessor, Chronicle; Nikephoros, Short History; standard histories of Byzantium"),
    P("crus-tours", "Tours / Poitiers · Battle of Tours", 47.05, 0.60, C5, "Tours / Poitiers, France — Battle of Tours", "AD 732", "Between Tours and Poitiers, France",
      "Daniel 2:21", "“He removeth kings, and setteth up kings.” (Dan 2:21)",
      "The battle checked the Umayyad advance into Frankish Gaul and helped prepare the rise of the Carolingian dynasty.",
      "After crossing into Spain in AD 711, Umayyad forces raided north across the Pyrenees. In AD 732 an army under Abd al-Rahman al-Ghafiqi, governor of al-Andalus, advanced toward Tours. Charles Martel, mayor of the palace of the Franks, met it between Tours and Poitiers. The Frankish infantry held firm, Abd al-Rahman was killed, and the Umayyad army withdrew. Muslim rule continued in much of Spain for centuries, but the battle marked the limit of Umayyad expansion into western Europe and strengthened Charles's family, whose grandson Charlemagne was crowned emperor in AD 800.",
      "Chronicle of 754; Continuations of the Chronicle of Fredegar; Bruce Gore, Church History"),
    P("crus-clermont", "Clermont · Council of Clermont", 45.78, 3.08, C5, "Clermont-Ferrand, France — Council of Clermont & the Call of the First Crusade", "Nov 1095", "Clermont, Auvergne, France",
      "Psalm 122:1", "“I was glad when they said unto me, Let us go into the house of the LORD.” (Ps 122:1)",
      "The call joined the older Christian practice of pilgrimage to Jerusalem with armed expedition, and drew on concern for Eastern Christians and pilgrims.",
      "In 1095 the Byzantine emperor Alexios I Komnenos, whose lands in Anatolia had been lost to the Seljuk Turks after the Battle of Manzikert (AD 1071), appealed to the West for military help. At the Council of Clermont in November 1095, Pope Urban II called on the knights of western Europe to aid the Eastern Christians and to secure the holy places of Jerusalem for pilgrims. Many answered, and the First Crusade set out in 1096.",
      "Fulcher of Chartres; Robert the Monk; Anna Komnene, Alexiad; standard histories of the Crusades"),
    P("crus-antioch", "Antioch · Siege 1097–1098", 36.20, 36.16, C5, "Antioch on the Orontes — Siege of Antioch", "AD 1097–1098", "Antioch (modern Antakya, Turkey)",
      "Acts 11:26", "“And the disciples were called Christians first in Antioch.” (Acts 11:26)",
      "Antioch, one of the oldest centers of Christianity, was the key gateway on the road from Anatolia to the Levant.",
      "The First Crusade reached Antioch in October AD 1097 and besieged the city, which was held by the Seljuk governor Yaghi-Siyan. The siege lasted through a hard winter of hunger and disease. In June 1098 the Crusaders entered the city through a tower betrayed by a guard, but days later a relief army under Kerbogha of Mosul besieged them inside. Weakened but rallied, the Crusaders marched out and defeated Kerbogha's army in late June 1098. Bohemond of Taranto kept Antioch, founding the Principality of Antioch, and the road south to Jerusalem was secured.",
      "Gesta Francorum; Raymond of Aguilers; Fulcher of Chartres; standard histories of the Crusades"),
    P("crus-jerusalem-1099", "Jerusalem · First Crusade 1099", 31.76, 35.25, C5, "Jerusalem — First Crusade Captures Jerusalem", "Jul 15, 1099", "Jerusalem, Judea",
      "Lamentations 1:1", "“How doth the city sit solitary, that was full of people!” (Lam 1:1)",
      "Jerusalem, the city of Christ's death and resurrection, became the capital of a Latin Christian kingdom, but the conquest came with great bloodshed that later generations of Christians have lamented.",
      "After Antioch, the Crusaders marched south along the coast and reached Jerusalem in June 1099. The city was held by the Fatimids of Egypt, who had taken it from the Seljuks the year before. On July 15, 1099, the Crusaders broke through the northern walls with siege towers. The capture was followed by a massacre of many of the city's Muslim and Jewish inhabitants, recorded by both Christian and Muslim chroniclers. Godfrey of Bouillon was chosen ruler, and after his death his brother Baldwin became the first king of the Kingdom of Jerusalem in 1100.",
      "Gesta Francorum; Raymond of Aguilers; Fulcher of Chartres; Ibn al-Athir; standard histories of the Crusades"),
    P("crus-hattin", "Horns of Hattin · Saladin 1187", 32.80, 35.45, C5, "Horns of Hattin (near Tiberias) — Battle of Hattin & Saladin Retakes Jerusalem", "AD 1187", "Horns of Hattin, west of Tiberias, Galilee",
      "Psalm 20:7", "“Some trust in chariots, and some in horses: but we will remember the name of the LORD our God.” (Ps 20:7)",
      "The loss of the Crusader field army led to the loss of Jerusalem, which prompted the Third Crusade.",
      "Saladin, sultan of Egypt and Syria, united much of the Muslim Near East and challenged the Crusader states. In July 1187 he besieged Tiberias. King Guy of Jerusalem marched to relieve it, and on July 4, 1187, Saladin's army trapped the thirsty Crusader army near the twin hills called the Horns of Hattin and destroyed it. Most of the kingdom's castles then fell. Jerusalem surrendered to Saladin on October 2, 1187; unlike 1099, the inhabitants were allowed to ransom themselves. News of the loss led Pope Gregory VIII to call the Third Crusade.",
      "William of Tyre (continuation); Baha al-Din ibn Shaddad; Ibn al-Athir; standard histories of the Crusades"),
    P("crus-acre-arsuf", "Acre / Arsuf · Third Crusade", 32.925, 35.07, C5, "Acre & Arsuf — Third Crusade, Siege of Acre & Battle of Arsuf", "AD 1189–1192", "Acre (Akko) and Arsuf, Mediterranean coast of the Levant",
      "Psalm 34:14", "“Seek peace, and pursue it.” (Ps 34:14)",
      "The Third Crusade ended in a negotiated peace that restored Christian pilgrimage to Jerusalem without restoring Crusader rule over the city.",
      "The Third Crusade (AD 1189–1192) was led by King Richard I of England, King Philip II of France and, at first, Emperor Frederick Barbarossa, who drowned in Anatolia in 1190. The Crusaders besieged Acre from 1189 and took it in July 1191. Richard then marched south along the coast and defeated Saladin at the Battle of Arsuf in September 1191. Richard came within sight of Jerusalem twice but judged he could not hold it, and neither side could win decisively. The Treaty of Jaffa (September 1192) left the coast from Tyre to Jaffa in Crusader hands and allowed unarmed Christian pilgrims to visit Jerusalem.",
      "Itinerarium Peregrinorum; Ambroise; Baha al-Din ibn Shaddad; standard histories of the Crusades"),
    P("crus-constantinople-1204", "Constantinople · Fourth Crusade 1204", 40.99, 29.00, C5, "Constantinople — Fourth Crusade Sacks Constantinople", "Apr 1204", "Constantinople (modern Istanbul, Turkey)",
      "Matthew 12:25", "“Every kingdom divided against itself is brought to desolation.” (Matt 12:25)",
      "A Crusade called to recover Jerusalem instead attacked the greatest Christian city of the East, deepening the division between Eastern and Western Christians.",
      "The Fourth Crusade (1202–1204) was diverted from Egypt and the Holy Land by debts to Venice and by the appeal of the Byzantine prince Alexios, who promised money and help if the Crusaders restored his father to the throne. After Alexios was overthrown and the promised payment failed, the Crusaders and Venetians attacked Constantinople and captured it on April 13, 1204. The city was sacked for three days, and churches, relics and treasures were plundered. A Latin Empire ruled Constantinople until 1261. The Byzantine Empire never fully recovered, and the sack left lasting bitterness between the Greek East and the Latin West.",
      "Geoffrey of Villehardouin; Robert of Clari; Niketas Choniates; standard histories of Byzantium"),
    P("crus-acre-1291", "Acre · Fall of Acre 1291", 32.905, 35.09, C5, "Acre — Fall of Acre & End of the Mainland Crusader States", "May 1291", "Acre (Akko), Mediterranean coast of the Levant",
      "Ecclesiastes 3:1, 8", "“To every thing there is a season, and a time to every purpose under the heaven.” (Eccl 3:1)",
      "The fall of Acre ended nearly two centuries of Crusader rule on the mainland of the Levant.",
      "After the loss of Jerusalem in 1187, Acre became the capital of the shrunken Kingdom of Jerusalem. The Mamluk sultans of Egypt steadily captured Crusader strongholds, including Antioch in 1268 and Tripoli in 1289. In April 1291 Sultan al-Ashraf Khalil besieged Acre with a large army and siege engines. On May 18, 1291, the walls were breached and the city fell after fierce fighting. The remaining coastal towns were abandoned soon after, and the Crusader kingdom survived only on the island of Cyprus.",
      "Templar of Tyre; Abu al-Fida; standard histories of the Crusades"),
    P("crus-reconquista", "Granada · Reconquista 718–1492", 37.18, -3.60, C5, "Granada, Spain — The Reconquista from Covadonga to Granada", "AD 718–1492", "Granada, Andalusia, Spain (with Covadonga, Asturias)",
      "Psalm 33:12", "“Blessed is the nation whose God is the LORD.” (Ps 33:12)",
      "Over nearly eight centuries the Christian kingdoms of northern Spain gradually recovered the Iberian Peninsula.",
      "After the Muslim conquest of most of Iberia beginning in AD 711, a small Christian kingdom survived in the mountains of Asturias. Tradition dates its first victory to the Battle of Covadonga (c. AD 718 or 722) under Pelagius. Over the following centuries the kingdoms of León, Castile, Navarre, Aragon and Portugal expanded southward, taking Toledo in 1085. A decisive Christian victory at Las Navas de Tolosa in 1212 opened Andalusia, and Córdoba (1236) and Seville (1248) fell soon after. The last Muslim state, the Emirate of Granada, surrendered to Ferdinand and Isabella on January 2, 1492. Later expulsions of Jews (1492) and Muslims (1609) are also part of this history.",
      "Chronicle of Alfonso III; chronicles of the reign of Ferdinand and Isabella; standard histories of medieval Spain"),
    P("crus-constantinople-1453", "Constantinople · Fall 1453", 41.015, 28.965, C5, "Constantinople (Istanbul) — Fall of Constantinople", "May 29, 1453", "Constantinople (modern Istanbul, Turkey)",
      "2 Timothy 2:9", "“The word of God is not bound.” (2 Tim 2:9)",
      "The fall of the thousand-year Byzantine Empire ended Christian rule in Constantinople, while Greek scholars fleeing west helped spread Greek learning and the study of the Greek New Testament.",
      "By 1453 the Byzantine Empire had shrunk to Constantinople and a few territories. The Ottoman sultan Mehmed II surrounded the city in April with a large army and powerful cannon that battered the ancient Theodosian Walls. On May 29, 1453, the Ottomans broke through, Emperor Constantine XI died in the fighting, and the city became the Ottoman capital, later known as Istanbul. Many Greek scholars had already moved west or fled after the fall, bringing Greek manuscripts and teachers to Italy. Their work supported Renaissance Greek studies and, later, printed Greek New Testaments such as Erasmus's edition of 1516.",
      "Doukas; Kritoboulos; George Sphrantzes; standard histories of Byzantium and the Renaissance"),
    P("crus-vienna-1529", "Vienna · First Siege 1529", 48.215, 16.36, C5, "Vienna, Austria — First Siege of Vienna", "Sep–Oct 1529", "Vienna, Austria",
      "Psalm 46:1", "“God is our refuge and strength, a very present help in trouble.” (Ps 46:1)",
      "The Ottoman advance reached the gates of central Europe, and Vienna's survival halted it for a time.",
      "After defeating King Louis II of Hungary at Mohács in 1526, the Ottoman Empire under Sultan Suleiman the Magnificent pushed into central Europe. In 1529 Suleiman marched on Vienna, capital of the Habsburg lands. The siege began in late September. The defenders, led by Niklas Graf Salm, held the walls and repelled assaults, including mining attacks. Heavy autumn rains, supply problems and the approach of winter forced Suleiman to withdraw in mid-October 1529. Much of Hungary remained under Ottoman control, and the frontier stayed contested for more than 150 years.",
      "Ottoman campaign journals of Suleiman; Habsburg siege accounts; standard histories of the Ottoman Empire"),
    P("crus-lepanto", "Lepanto · Battle of Lepanto", 38.25, 21.73, C5, "Gulf of Patras / Lepanto, Greece — Battle of Lepanto", "Oct 7, 1571", "Gulf of Patras, near Lepanto (Nafpaktos), western Greece",
      "Psalm 107:23–24", "“They that go down to the sea in ships, that do business in great waters; these see the works of the LORD.” (Ps 107:23–24)",
      "The battle ended the sense that Ottoman naval power in the Mediterranean could not be beaten, though Ottoman fleets were rebuilt afterward.",
      "After the Ottomans captured Cyprus from Venice in 1571, Pope Pius V organized the Holy League, a fleet of Venice, Spain, the Papal States and other Italian states, commanded by Don John of Austria. On October 7, 1571, the Holy League met the Ottoman fleet under Ali Pasha in the Gulf of Patras near Lepanto. In a few hours of close fighting, most of the Ottoman galleys were sunk or captured and Ali Pasha was killed. It was one of the largest galley battles in history. The Ottomans rebuilt their fleet and took Cyprus, but Lepanto showed that Ottoman sea power could be defeated.",
      "Venetian and Spanish battle reports; standard histories of the Mediterranean in the 16th century"),
    P("crus-vienna-1683", "Vienna · Battle of Vienna 1683", 48.20, 16.385, C5, "Vienna, Austria — Battle of Vienna", "Sep 12, 1683", "Vienna, Austria, and the Kahlenberg heights",
      "Psalm 124:7–8", "“Our help is in the name of the LORD, who made heaven and earth.” (Ps 124:8)",
      "The relief of Vienna marked the permanent turning point of Ottoman expansion in Europe.",
      "In 1683 the Ottoman grand vizier Kara Mustafa Pasha led a large army to besiege Vienna for a second time. The siege began in July, and the defenders under Ernst Rüdiger von Starhemberg held out as the walls were undermined. On September 12, 1683, a relief army of Polish, Austrian and German troops under King Jan III Sobieski of Poland attacked from the Kahlenberg heights. Sobieski's Polish winged hussars led a great cavalry charge, and the Ottoman army was routed. The victory led to the formation of the Holy League and the Great Turkish War, and by the Treaty of Karlowitz (1699) the Ottomans gave up most of Hungary.",
      "Letters of Jan III Sobieski; Habsburg and Ottoman accounts; standard histories of the Ottoman Empire")
  ];

  var pinIndex = {};
  Object.keys(PINS).forEach(function (k) {
    PINS[k].forEach(function (p, i) { p.layerKey = k; p.n = i + 1; pinIndex[k + "|" + p.id] = p; });
    (SHAPES[k] || []).forEach(function (s) { s.layerKey = k; pinIndex[k + "|shape:" + s.id] = s; });
  });

  function compareHtml(p) {
    var out = [];
    out.push('<div class="bch-compare">');
    out.push('<div class="bch-box bch-scripture"><div class="bch-box-title">&#128220; ' + (p.layerKey === K5 ? "Historical / Biblical Context" : "Scripture / Theological Context") + '</div><div class="bch-ref">' + esc(p.sRef) + '</div><div class="bch-quote">' + esc(p.sQuote) + '</div>' + (p.sNote ? '<div class="bch-note">' + esc(p.sNote) + '</div>' : "") + '</div>');
    out.push('<div class="bch-box bch-history"><div class="bch-box-title">&#127963; What Happened (Historical Context)</div><div class="bch-hdate">' + esc(p.date) + '</div><div class="bch-htext">' + esc(p.hText) + '</div><div class="bch-wit"><b>Witnesses:</b> ' + esc(p.witnesses) + '</div></div>');
    out.push('</div>');
    return out.join("");
  }

  function legendHtml(k) {
    var out = ['<div class="bch-legend">'];
    (SHAPES[k] || []).forEach(function (s) {
      out.push('<span><i class="' + (s.type === "area" ? "bch-swatch" : "bch-swatch") + '" style="background:' + s.color + '"></i>' + esc(s.label) + '</span>');
    });
    (ROUTE_LEGEND[k] || []).forEach(function (r) {
      out.push('<span><i class="bch-line" style="background:' + ROUTE_COLORS[r[0]] + '"></i>' + esc(r[1]) + '</span>');
    });
    out.push('</div>');
    return out.join("");
  }

  function cardHtml(p) {
    var k = p.layerKey;
    var list = PINS[k];
    var out = ['<div class="bch-card" data-bch-layer="' + esc(k) + '">'];
    if (p.type) {
      out.push('<div class="bch-top"><span class="bch-step">' + (p.type === "area" ? "Dated area" : "Dated territory") + '</span><span class="bch-date">' + esc(p.date) + '</span></div>');
    } else {
      out.push('<div class="bch-top"><span class="bch-step">Pin ' + p.n + ' of ' + list.length + '</span><span class="bch-date">' + esc(p.date) + '</span></div>');
    }
    if (p.place) out.push('<div class="bch-place">' + esc(p.place) + '</div>');
    out.push(compareHtml(p));
    // GS-309: Batches 3-5 scene pictures (lookup in bible-pictures.js).
    if (p && p.id) out.push(root.GsaBibleScenesHtml ? root.GsaBibleScenesHtml("bch:" + (p.id)) : "");
    if (!p.type) {
      out.push('<div class="bch-nav">' + list.map(function (q) {
        return '<button type="button" class="bch-nav-btn' + (q.id === p.id ? " is-current" : "") + '" data-bch-jump="' + esc(k + "|" + q.id) + '" title="' + esc(q.name + " · " + q.date) + '">' + q.n + '</button>';
      }).join("") + '</div>');
    }
    out.push(legendHtml(k));
    out.push('<span class="bch-credit">' + esc(LAYERS[k].episodes) + '. ' + esc(CREDIT.replace(/^Sources: /, 'Other sources: ')) + '</span>');
    out.push('</div>');
    return out.join("");
  }

  function titleOf(p) { return (p.type ? p.label : p.name) + " · " + p.date; }

  // ------------------------------------------------------------------ popup chrome: minimize button
  function ensureMinButton() {
    var card = document.getElementById("selected");
    if (!card || card.querySelector(".bch-pin-min")) return;
    var b = document.createElement("button");
    b.type = "button";
    b.className = "bch-pin-min";
    b.title = "Minimize";
    b.setAttribute("aria-label", "Minimize");
    b.innerHTML = "&minus;";
    b.addEventListener("click", function (ev) {
      ev.stopPropagation();
      var min = card.classList.toggle("bch-pin-minimized");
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
    var ours = !!body.querySelector(".bch-card") && !card.hidden;
    var btn = card.querySelector(".bch-pin-min");
    if (ours) {
      ensureMinButton();
      card.classList.add("bch-pin-open");
    } else {
      if (btn) btn.remove();
      card.classList.remove("bch-pin-open", "bch-pin-minimized");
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
    var c = body.querySelector(".bch-card");
    if (c && (!k || c.getAttribute("data-bch-layer") === k)) {
      card.hidden = true;
      card.classList.remove("is-open", "bch-pin-open", "bch-pin-minimized");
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
    return { lat: p.lat, lon: p.lon, name: titleOf(p), bchId: p.id, bchLayer: key, xlKey: key, xl: true, layer: "xl:" + key, kind: kindLabel };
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
    var item = { lat: s.center[1], lon: s.center[0], name: titleOf(s), bchShape: s.id, bchLayer: key, xlKey: key, xl: true, layer: "xl:" + key, kind: LAYERS[key].name };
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
      card.classList.remove("bch-pin-minimized");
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
      var b = ev.target && ev.target.closest ? ev.target.closest("[data-bch-jump]") : null;
      if (!b) return;
      ev.preventDefault();
      openPin(b.getAttribute("data-bch-jump"));
    });
  }

  var loader = {
    add: function (Lr, s, api) {
      viewerRef = api && typeof api.viewer === "function" ? api.viewer() : root.viewer;
      var key = Lr.key;
      if (!LAYERS[key]) return { bch: false };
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
      return { bch: true, count: PINS[key].length };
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
      var key = item.bchLayer || item.xlKey;
      var p = item.bchShape ? pinIndex[key + "|shape:" + item.bchShape] : pinIndex[key + "|" + item.bchId];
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

  root.GsaBibleChurchHistory = {
    layers: LAYERS, pins: PINS, shapes: SHAPES, routes: ROUTES, cardHtml: cardHtml, openPin: openPin,
    entities: function (k) { return (entsByKey[k] || []).length; }, credit: CREDIT
  };
})(window);
