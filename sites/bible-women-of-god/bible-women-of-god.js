/* globalbiblehistory.app only — Bruce Gore "Women of God who Shaped History" (GS-290):
 *   Women of God Who Shaped History (AD 326 – 1940) -> AD 100 – Present · Church History (bible-era-7)
 * 12 dated pins, one for each episode of Bruce Gore's 12-part series: Helena, Monica, Clotilde,
 * Hildegard of Bingen, Elizabeth of Hungary, Idelette de Bure, Renée of France, Jeanne d'Albret,
 * Sarah Pierrepont Edwards, Sarah Osborn, Abigail Adams and Gladys Aylward. Every pin is dated and placed,
 * and pairs "Scripture / Theological Context" with "What Happened (Historical Context)".
 * Zero outbound links.
 */
(function (root) {
  "use strict";
  var REG = root.GSX_REGISTRY || (root.GSX_REGISTRY = { layers: [], newGroups: [] });
  if (!REG.layers) return;

  var KIND = "bible-women-of-god";
  var KV = "bwg-women-of-god";

  var LAYERS = {};
  LAYERS[KV] = {
    key: KV, name: "Women of God Who Shaped History (AD 326–1940)", group: "bible-era-7", sub: "Church History", color: "#ec4899",
    episodes: "Bruce Gore, Women of God who Shaped History (12-part series)",
    desc: "12 dated pins following the 12 episodes of Bruce Gore's Women of God who Shaped History: Helena (Jerusalem, c. AD 326), Monica (Milan, AD 386–387), Clotilde (Reims, c. AD 496–508), Hildegard of Bingen (Rupertsberg, AD 1150–1179), Elizabeth of Hungary (Marburg, AD 1228–1231), Idelette de Bure (Geneva, AD 1541–1549), Renée of France (Ferrara, AD 1536), Jeanne d'Albret (Pau, AD 1560–1572), Sarah Pierrepont Edwards (Northampton, AD 1742), Sarah Osborn (Newport, AD 1766–1767), Abigail Adams (Braintree, AD 1776) and Gladys Aylward (Yangcheng, AD 1932–1940). Every pin pairs Scripture / Theological Context with What Happened (Historical Context).",
    fly: [45.0, 38.0, 19000000]
  };
  var CREDIT = "Sources: Bruce Gore, Women of God who Shaped History; Eusebius, Life of Constantine; Augustine, Confessions; Gregory of Tours, History of the Franks; Hildegard of Bingen, Scivias; Dietrich of Apolda, Life of St. Elizabeth; John Calvin's letters; the correspondence of Renée of France and Jeanne d'Albret; Jonathan Edwards; Sarah Osborn's memoirs; the Adams family letters; Gladys Aylward's accounts. Dates are approximate and follow the standard chronology.";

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
  function P(id, short, lat, lon, color, name, date, place, sRef, sQuote, sNote, hText, witnesses, extra) {
    var o = { id: id, short: short, lat: lat, lon: lon, color: color, name: name, date: date, place: place, sRef: sRef, sQuote: sQuote, sNote: sNote, hText: hText, witnesses: witnesses };
    if (extra) Object.keys(extra).forEach(function (k) { o[k] = extra[k]; });
    return o;
  }
  var ROSE = "#ec4899";
  var PINS = {};
  PINS[KV] = [
    P("helena", "Helena — Power of Grace", 31.7784, 35.2297, ROSE, "Helena — Mother of Constantine & the Power of Grace", "c. AD 326–328", "Jerusalem, Roman province of Syria Palaestina · site of the Church of the Holy Sepulchre",
      "1 Timothy 2:1–4; Galatians 3:28", "“I exhort therefore, that, first of all, supplications, prayers, intercessions, and giving of thanks, be made for all men; for kings, and for all that are in authority.” (1 Tim 2:1–2) · “There is neither Jew nor Greek… for ye are all one in Christ Jesus.” (Gal 3:28)",
      "Helena shows how God can use a believer close to the throne: her faith reached the emperor's household, and her pilgrimage honored the places where Christ died and rose.",
      "Helena (c. AD 246/250–c. 330), mother of Constantine the Great, was a Christian whom her son honored as Augusta. Around AD 326–328, late in life, she made a pilgrimage to the Holy Land. Eusebius records that she worshiped at the places of Christ's birth and ascension and that Constantine built churches at Bethlehem and on the Mount of Olives; church building over the tomb of Christ in Jerusalem began in these years. Later tradition credited her with finding the True Cross. Her story is remembered as grace at work in an imperial family that had once persecuted the church.",
      "Bruce Gore, Women of God who Shaped History, episode 1 “Helena and the power of Grace”; Eusebius, Life of Constantine 3.41–47; Socrates and Sozomen, Church History"),
    P("monica", "Monica — Stubborn Prayer", 45.4642, 9.1900, ROSE, "Monica — Mother of Augustine & Stubborn Prayer", "AD 386–387", "Milan (Mediolanum), Roman Italy · where Augustine was converted and baptized",
      "Luke 18:1; James 5:16", "“Men ought always to pray, and not to faint.” (Luke 18:1) · “The effectual fervent prayer of a righteous man availeth much.” (James 5:16)",
      "Monica prayed for her son's conversion for many years, and she did not give up. Her persistence is a picture of the persevering prayer Jesus taught.",
      "Monica (c. AD 331–387) of Thagaste in North Africa was a devout Christian married to the pagan Patricius, who was baptized near the end of his life. She followed her brilliant but wayward son Augustine to Italy. In Milan she sat under the preaching of Bishop Ambrose, and in AD 386 Augustine was converted in a garden there; Ambrose baptized him at Easter AD 387. Soon afterward, at Ostia, Monica and Augustine shared a vision of heaven, and she died a few days later. Augustine's Confessions remembers her tears and prayers as the means God used to bring him home.",
      "Bruce Gore, Women of God who Shaped History, episode 2 “Monica, Stubborn Prayer”; Augustine, Confessions, Books 3, 8 and 9"),
    P("clotilde", "Clotilde — Humility & Confidence", 49.2537, 4.0340, ROSE, "Clotilde — Queen of the Franks & the Baptism of Clovis", "c. AD 496–508", "Reims, Kingdom of the Franks (northern Gaul) · cathedral city where Clovis was baptized",
      "1 Peter 3:1–4", "“Likewise, ye wives, be in subjection to your own husbands; that, if any obey not the word, they also may without the word be won by the conversation of the wives; while they behold your chaste conversation coupled with fear.” (1 Pet 3:1–2)",
      "Clotilde's humble, faithful witness in her own household became the doorway for the conversion of a kingdom.",
      "Clotilde (c. AD 474–545), a Burgundian princess and Nicene Catholic, married Clovis, the pagan king of the Franks, around AD 493. Gregory of Tours tells how she urged her husband to turn from idols to the God who made heaven and earth. After Clovis cried out to Christ in battle against the Alamanni, Bishop Remigius baptized him at Reims, traditionally on Christmas Day (dated by historians between about AD 496 and 508). The Franks became a Catholic kingdom, which shaped the future of western Europe. After Clovis died, Clotilde withdrew to Tours, near the tomb of St. Martin, and spent her last years in prayer and charity.",
      "Bruce Gore, Women of God who Shaped History, episode 3 “Clothilde, Humility and Confidence”; Gregory of Tours, History of the Franks 2.28–31"),
    P("hildegard", "Hildegard of Bingen", 49.9686, 7.8990, ROSE, "Hildegard of Bingen — Visionary, Preacher & Reformer", "AD 1150–1179", "Rupertsberg, near Bingen on the Rhine, Holy Roman Empire · Hildegard's abbey",
      "Joel 2:28; 1 Corinthians 1:27", "“And it shall come to pass afterward, that I will pour out my spirit upon all flesh; and your sons and your daughters shall prophesy.” (Joel 2:28) · “God hath chosen the weak things of the world to confound the things which are mighty.” (1 Cor 1:27)",
      "Hildegard understood her visions as gifts from the living Light, given to call the church back to faithfulness.",
      "Hildegard of Bingen (AD 1098–1179), offered to a religious life as a child, became magistra of the nuns at Disibodenberg and in AD 1150 moved her community to a new abbey at Rupertsberg near Bingen. She wrote down her visions in Scivias, which Pope Eugenius III encouraged at the Synod of Trier (AD 1147–1148). She composed music, wrote on medicine and nature, corresponded with popes and emperors, and went on preaching tours along the Rhine and Main, rebuking corruption among clergy and warning against the Cathars. She is honored as a Doctor of the Church.",
      "Bruce Gore, Women of God who Shaped History, episode 4 “Hildegard of Bingen: Preacher and Reformer”; Hildegard, Scivias; Vita Sanctae Hildegardis"),
    P("elizabeth", "Elizabeth of Hungary", 50.8125, 8.7700, ROSE, "Elizabeth of Hungary — Servant to the Poor", "AD 1228–1231", "Marburg, Landgraviate of Thuringia (Hesse) · hospital Elizabeth founded for the poor and sick",
      "Matthew 25:35–40; James 1:27", "“For I was an hungred, and ye gave me meat: I was thirsty, and ye gave me drink: I was a stranger, and ye took me in.” (Matt 25:35) · “Pure religion and undefiled before God and the Father is this, To visit the fatherless and widows in their affliction.” (James 1:27)",
      "Elizabeth took Christ's words about serving “the least of these” literally, giving her wealth and finally her own strength to the poor.",
      "Elizabeth (AD 1207–1231), daughter of King Andrew II of Hungary, was married to Louis IV, Landgrave of Thuringia, and lived at the Wartburg. She was known for feeding the hungry, especially during the famine of AD 1226. When Louis died on crusade in AD 1227, Elizabeth left the court, joined the Franciscan Third Order under the direction of Conrad of Marburg, and in AD 1228 founded a hospital at Marburg, where she cared for the sick herself. She died there on 17 November 1231, at about 24, and was canonized in AD 1235. The great Elisabethkirche in Marburg was built over her grave.",
      "Bruce Gore, Women of God who Shaped History, episode 5 “Elizabeth of Hungary, Servant to the Poor”; Dietrich of Apolda, Life of St. Elizabeth; Libellus de dictis quatuor ancillarum"),
    P("renee", "Renée of France — Ferrara", 44.8355, 11.6197, ROSE, "Renée of France — Duchess of Ferrara, Protector of Reformers", "AD 1535–1536", "Ferrara, Duchy of Ferrara (northern Italy) · the Este court at the Castello Estense",
      "Hebrews 13:2–3; Psalm 146:7–9", "“Be not forgetful to entertain strangers: for thereby some have entertained angels unawares. Remember them that are in bonds, as bound with them.” (Heb 13:2–3)",
      "Renée used her rank to shelter believers who were hunted for the gospel, counting the cost to herself.",
      "Renée of France (AD 1510–1574), daughter of King Louis XII, married Ercole II d'Este, Duke of Ferrara, in AD 1528. Her court welcomed French evangelicals and reformers, and in AD 1536 John Calvin visited Ferrara, probably under an assumed name, and later kept up a long correspondence with her. The Inquisition pressed her, and in AD 1554 she was confined and pressured to recant. After Ercole died she returned to France in AD 1560 and made her castle at Montargis a refuge for Huguenots during the Wars of Religion.",
      "Bruce Gore, Women of God who Shaped History, episode 7 “Renée of Ferrara”; John Calvin, letters to the Duchess of Ferrara; contemporary accounts of the Ferrara court"),
    P("idelette", "Idelette — Quiet Encourager", 46.2017, 6.1466, ROSE, "Idelette de Bure — Wife of John Calvin & Quiet Encourager", "AD 1540–1549", "Geneva, Republic of Geneva · Calvin's home church, St. Pierre Cathedral",
      "Proverbs 31:10–12; Romans 16:1–2", "“Who can find a virtuous woman? for her price is far above rubies. The heart of her husband doth safely trust in her.” (Prov 31:10–11) · “I commend unto you Phebe our sister, which is a servant of the church.” (Rom 16:1)",
      "Idelette's quiet faithfulness shows how God often strengthens His servants through a godly helper who stays out of the spotlight.",
      "Idelette de Bure (died AD 1549), from Liège, was a widow of the Anabaptist convert Jean Stordeur when she married John Calvin in Strasbourg in August AD 1540. She came with Calvin to Geneva in AD 1541 and shared his exile-like labors, nursing him through illness and caring for refugees. Their children died in infancy. When she died in March AD 1549, Calvin wrote to friends that she had been a faithful helper in his ministry and had never been a hindrance to him. She is remembered as a quiet encourager behind one of the Reformation's greatest teachers.",
      "Bruce Gore, Women of God who Shaped History, episode 6 “Idelette, Quiet Encourager”; John Calvin, letters to Pierre Viret and Guillaume Farel (April 1549)"),
    P("jeanne", "Jeanne d'Albret — Navarre", 43.2951, -0.3708, ROSE, "Jeanne d'Albret — Queen of Navarre & Defender of the Reformed Faith", "AD 1560–1572", "Pau, Béarn, Kingdom of Navarre · the royal château of the Albret kings",
      "Joshua 24:15; Acts 4:19–20", "“As for me and my house, we will serve the LORD.” (Josh 24:15) · “Whether it be right in the sight of God to hearken unto you more than unto God, judge ye. For we cannot but speak the things which we have seen and heard.” (Acts 4:19–20)",
      "Jeanne openly confessed the Reformed faith and used her authority to protect Protestant worship and the preaching of Scripture in her lands.",
      "Jeanne d'Albret (AD 1528–1572), daughter of Marguerite of Navarre, became Queen of Navarre in AD 1555. On Christmas Day AD 1560 she publicly declared herself a Protestant, and in the following years she established Reformed worship in Béarn, supported Bible translation into Béarnese, and protected Huguenot churches and schools. During the third War of Religion she joined the Protestant stronghold of La Rochelle in AD 1568. She died in Paris on 9 June 1572, two months before the St. Bartholomew's Day massacre. Her son became Henry IV of France.",
      "Bruce Gore, Women of God who Shaped History, episode 8 “Jeanne d'Albret, Queen of Navarre”; Jeanne d'Albret, Mémoires; Theodore Beza, Histoire ecclésiastique"),
    P("sarah-edwards", "Sarah Edwards — Northampton", 42.3195, -72.6310, ROSE, "Sarah Pierrepont Edwards — Mother Extraordinaire of the Great Awakening", "AD 1742", "Northampton, Massachusetts Bay Colony · home of Jonathan Edwards during the Great Awakening",
      "Proverbs 31:26–28; Psalm 34:8", "“She openeth her mouth with wisdom; and in her tongue is the law of kindness… Her children arise up, and call her blessed.” (Prov 31:26, 28) · “O taste and see that the LORD is good.” (Ps 34:8)",
      "Sarah's deep, joyful sense of God's love, and her faithful nurture of her children, made her home a testimony during the Awakening.",
      "Sarah Pierrepont (AD 1710–1758) of New Haven married Jonathan Edwards in AD 1727, and they raised eleven children in Northampton, Massachusetts. During the revival of the early 1740s she experienced remarkable seasons of spiritual joy; Edwards described such experiences, without naming her, in Some Thoughts Concerning the Present Revival of Religion (AD 1742). After Edwards died in March 1758, Sarah traveled to Philadelphia to care for her orphaned grandchildren and died there of dysentery in October 1758. Many later Christian leaders and educators were among her descendants.",
      "Bruce Gore, Women of God who Shaped History, episode 9 “Sarah Pierrepont Edwards, mother extraordinaire”; Jonathan Edwards, Some Thoughts Concerning the Present Revival (1742)"),
    P("sarah-osborn", "Sarah Osborn — Newport", 41.4901, -71.3128, ROSE, "Sarah Osborn — Newport Schoolmistress, Prayer Meetings & Revival", "AD 1766–1767", "Newport, Colony of Rhode Island · seaport town where Osborn kept her school and prayer meetings",
      "Acts 12:12; 1 Timothy 2:8", "“Many were gathered together praying.” (Acts 12:12) · “I will therefore that men pray every where, lifting up holy hands, without wrath and doubting.” (1 Tim 2:8)",
      "Sarah Osborn's life joined humility with bold prayer: though a woman in a day when women rarely led public meetings, she opened her home for prayer and saw God work.",
      "Sarah Osborn (AD 1714–1796) came to Newport, Rhode Island, as a girl, was widowed young, and supported herself by keeping a school. After a spiritual renewal in the Great Awakening under Gilbert Tennent in AD 1741, she led women's prayer meetings. In AD 1766–1767 her Sunday evening meetings grew to include many people, among them enslaved Africans, sometimes numbering in the hundreds. She kept diaries and memoirs of God's dealings with her and carried on a wide correspondence, becoming one of the most influential evangelical women in colonial New England.",
      "Bruce Gore, Women of God who Shaped History, episode 10 “Sarah Osborn, Power and Humility”; Sarah Osborn, memoirs and diaries; Samuel Hopkins, Memoirs of the Life of Mrs. Sarah Osborn (1799)"),
    P("abigail", "Abigail Adams — Braintree", 42.2529, -71.0030, ROSE, "Abigail Adams — Quiet Counselor of the American Founding", "AD 1776", "Braintree (now Quincy), Massachusetts · the Adams family home during the Revolution",
      "Proverbs 31:26; Micah 6:8", "“She openeth her mouth with wisdom; and in her tongue is the law of kindness.” (Prov 31:26) · “What doth the LORD require of thee, but to do justly, and to love mercy, and to walk humbly with thy God?” (Micah 6:8)",
      "Abigail's letters show a mind shaped by Scripture, urging justice, virtue and faith in God's providence in the middle of war.",
      "Abigail Smith (AD 1744–1818), daughter of a Congregational minister in Weymouth, married John Adams in AD 1764. While John served in the Continental Congress, Abigail managed the farm in Braintree, raised their children, and wrote him hundreds of letters. In March 1776 she urged him to “remember the ladies” in the new code of laws, and she wrote of liberty, education and virtue. A devout Christian all her life, she later served as First Lady and remained her husband's trusted counselor until her death in 1818.",
      "Bruce Gore, Women of God who Shaped History, episode 11 “Abigail Adams, Quiet Counselor”; Abigail Adams to John Adams, 31 March 1776, and the Adams family letters"),
    P("gladys", "Gladys Aylward — Yangcheng", 35.4861, 112.4147, ROSE, "Gladys Aylward — Missionary to China & Unrelenting Love", "AD 1932–1940", "Yangcheng, Shanxi Province, China · mountain town where Aylward served at the Inn of Eight Happinesses",
      "Isaiah 6:8; Mark 10:14", "“Also I heard the voice of the Lord, saying, Whom shall I send, and who will go for us? Then said I, Here am I; send me.” (Isa 6:8) · “Suffer the little children to come unto me, and forbid them not: for of such is the kingdom of God.” (Mark 10:14)",
      "Gladys answered God's call with very little money or training, and her love for the children of China did not give up in war or danger.",
      "Gladys Aylward (AD 1902–1970), a parlormaid from London, felt called to China but was turned down by a mission society. She saved her wages and traveled alone by train across Europe and Siberia, reaching China in AD 1930 and settling in Yangcheng, Shanxi, in AD 1932. With the older missionary Jeannie Lawson she ran the Inn of Eight Happinesses, telling mule drivers the gospel, and she served as a foot inspector ending foot-binding. In AD 1940, during the Japanese invasion, she led about 100 orphans over the mountains to safety at Sian (Xi'an). She later worked in Taiwan, where she died in 1970.",
      "Bruce Gore, Women of God who Shaped History, episode 12 “Gladys Aylward, Unrelenting Love”; Gladys Aylward with Christine Hunter, Gladys Aylward: The Little Woman (1970)")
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
    out.push('<div class="bwg-compare">');
    out.push('<div class="bwg-box bwg-scripture"><div class="bwg-box-title">&#128220; Scripture / Theological Context</div><div class="bwg-ref">' + esc(p.sRef) + '</div><div class="bwg-quote">' + esc(p.sQuote) + '</div>' + (p.sNote ? '<div class="bwg-note">' + esc(p.sNote) + '</div>' : "") + '</div>');
    out.push('<div class="bwg-box bwg-history"><div class="bwg-box-title">&#127963; What Happened (Historical Context)</div><div class="bwg-hdate">' + esc(p.date) + '</div><div class="bwg-htext">' + esc(p.hText) + '</div><div class="bwg-wit"><b>Witnesses:</b> ' + esc(p.witnesses) + '</div></div>');
    out.push('</div>');
    return out.join("");
  }

  function legendHtml(k) {
    var out = ['<div class="bwg-legend">'];
    (SHAPES[k] || []).forEach(function (s) {
      out.push('<span><i class="' + (s.type === "area" ? "bwg-swatch" : "bwg-swatch") + '" style="background:' + s.color + '"></i>' + esc(s.label) + '</span>');
    });
    (ROUTE_LEGEND[k] || []).forEach(function (r) {
      out.push('<span><i class="bwg-line" style="background:' + ROUTE_COLORS[r[0]] + '"></i>' + esc(r[1]) + '</span>');
    });
    out.push('</div>');
    return out.join("");
  }

  function cardHtml(p) {
    var k = p.layerKey;
    var list = PINS[k];
    var out = ['<div class="bwg-card" data-bwg-layer="' + esc(k) + '">'];
    if (p.type) {
      out.push('<div class="bwg-top"><span class="bwg-step">' + (p.type === "area" ? "Dated area" : "Dated territory") + '</span><span class="bwg-date">' + esc(p.date) + '</span></div>');
    } else {
      out.push('<div class="bwg-top"><span class="bwg-step">Pin ' + p.n + ' of ' + list.length + '</span><span class="bwg-date">' + esc(p.date) + '</span></div>');
    }
    if (p.place) out.push('<div class="bwg-place">' + esc(p.place) + '</div>');
    out.push(compareHtml(p));
    // GS-309: Batches 3-5 scene pictures (lookup in bible-pictures.js).
    if (p && p.id) out.push(root.GsaBibleScenesHtml ? root.GsaBibleScenesHtml("bwg:" + (p.id)) : "");
    if (!p.type) {
      out.push('<div class="bwg-nav">' + list.map(function (q) {
        return '<button type="button" class="bwg-nav-btn' + (q.id === p.id ? " is-current" : "") + '" data-bwg-jump="' + esc(k + "|" + q.id) + '" title="' + esc(q.name + " · " + q.date) + '">' + q.n + '</button>';
      }).join("") + '</div>');
    }
    out.push(legendHtml(k));
    out.push('<span class="bwg-credit">' + esc(LAYERS[k].episodes) + '. ' + esc(CREDIT.replace(/^Sources: /, 'Other sources: ')) + '</span>');
    out.push('</div>');
    return out.join("");
  }

  function titleOf(p) { return (p.type ? p.label : p.name) + " · " + p.date; }

  // ------------------------------------------------------------------ popup chrome: minimize button
  function ensureMinButton() {
    var card = document.getElementById("selected");
    if (!card || card.querySelector(".bwg-pin-min")) return;
    var b = document.createElement("button");
    b.type = "button";
    b.className = "bwg-pin-min";
    b.title = "Minimize";
    b.setAttribute("aria-label", "Minimize");
    b.innerHTML = "&minus;";
    b.addEventListener("click", function (ev) {
      ev.stopPropagation();
      var min = card.classList.toggle("bwg-pin-minimized");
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
    var ours = !!body.querySelector(".bwg-card") && !card.hidden;
    if (ours) keepDockedPanel();
    var btn = card.querySelector(".bwg-pin-min");
    if (ours) {
      ensureMinButton();
      card.classList.add("bwg-pin-open");
    } else {
      if (btn) btn.remove();
      card.classList.remove("bwg-pin-open", "bwg-pin-minimized");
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
    var c = body.querySelector(".bwg-card");
    if (c && (!k || c.getAttribute("data-bwg-layer") === k)) {
      card.hidden = true;
      card.classList.remove("is-open", "bwg-pin-open", "bwg-pin-minimized");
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
    return { lat: p.lat, lon: p.lon, name: titleOf(p), bwgId: p.id, bwgLayer: key, xlKey: key, xl: true, layer: "xl:" + key, kind: kindLabel };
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
    var item = { lat: s.center[1], lon: s.center[0], name: titleOf(s), bwgShape: s.id, bwgLayer: key, xlKey: key, xl: true, layer: "xl:" + key, kind: LAYERS[key].name };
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
      card.classList.remove("bwg-pin-minimized");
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
      var b = ev.target && ev.target.closest ? ev.target.closest("[data-bwg-jump]") : null;
      if (!b) return;
      ev.preventDefault();
      openPin(b.getAttribute("data-bwg-jump"));
    });
  }

  var loader = {
    add: function (Lr, s, api) {
      viewerRef = api && typeof api.viewer === "function" ? api.viewer() : root.viewer;
      var key = Lr.key;
      if (!LAYERS[key]) return { bwg: false };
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
      var v = viewer();
      if (v && v.scene.requestRender) v.scene.requestRender();
      return { bwg: true, count: PINS[key].length };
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
      var key = item.bwgLayer || item.xlKey;
      var p = item.bwgShape ? pinIndex[key + "|shape:" + item.bwgShape] : pinIndex[key + "|" + item.bwgId];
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

  root.GsaBibleWomenOfGod = {
    layers: LAYERS, pins: PINS, shapes: SHAPES, routes: ROUTES, cardHtml: cardHtml, openPin: openPin,
    entities: function (k) { return (entsByKey[k] || []).length; }, credit: CREDIT
  };
})(window);
