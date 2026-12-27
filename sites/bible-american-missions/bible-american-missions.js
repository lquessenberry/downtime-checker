/* globalbiblehistory.app only — Bruce Gore "Highlights from the History of God's People" (Eps. 26–27) and "Church History" (Eps. 42–51) (GS-291):
 *   American & Frontier Missions (1607–1900) -> AD 100 – Present · Church History (bible-era-7)
 * 16 dated pins and the dated Oregon Trail / Whitman & Spalding Frontier Mission Route (1836), each pin pairing
 * "Scripture / Theological Context" with "What Happened (Historical Context)".
 * Zero outbound links.
 */
(function (root) {
  "use strict";
  var REG = root.GSX_REGISTRY || (root.GSX_REGISTRY = { layers: [], newGroups: [] });
  if (!REG.layers) return;

  var KIND = "bible-american-missions";
  var KV = "bam-american-frontier-missions";

  var LAYERS = {};
  LAYERS[KV] = {
    key: KV, name: "American & Frontier Missions (1607–1900)", group: "bible-era-7", sub: "Church History", color: "#38bdf8",
    episodes: "Bruce Gore, Highlights from the History of God's People (Eps. 26–27: Roots of the American Republic, colonial denominations, revivals) and Church History (Eps. 42–51: American frontier churches, Great Awakenings, Oregon Trail and the Pacific Northwest)",
    desc: "16 dated pins from colonial America through the Great Awakenings to the Pacific Northwest frontier and urban revival: Jamestown (1607), Plymouth & the Mayflower Compact (1620), Massachusetts Bay & City Upon a Hill (1630), Providence & Roger Williams (1636), Pennsylvania & William Penn (1682), Jonathan Edwards at Northampton (1734–1741), George Whitefield (1739–1770), the Black Robe Regiment & Roots of the American Republic (1775–1787), Cane Ridge (1801), the Haystack Prayer Meeting (1806), Circuit Riders & Francis Asbury (1784–1830), the Nez Perce & Flathead delegation to St. Louis (1831), Jason Lee in the Willamette Valley (1834), Marcus & Narcissa Whitman at Waiilatpu (1836–1847), Henry & Eliza Spalding at Lapwai (1836), and D. L. Moody in Chicago (1873–1889); with the Oregon Trail / Whitman & Spalding Frontier Mission Route (1836) from St. Louis and Independence through South Pass to Waiilatpu and Lapwai. Every pin pairs Scripture / Theological Context with What Happened (Historical Context).",
    fly: [-97.5, 39.5, 6200000]
  };
  var CREDIT = "Sources: Bruce Gore, Highlights from the History of God's People and Church History; Scripture (KJV); Captain John Smith; William Bradford; the Mayflower Compact; John Winthrop; Roger Williams; William Penn; Jonathan Edwards; George Whitefield; Benjamin Franklin; John Witherspoon; Barton W. Stone; Samuel J. Mills; Francis Asbury; the Christian Advocate and Journal (1833); Jason Lee; Narcissa Whitman; Henry and Eliza Spalding; D. L. Moody. Dates follow the standard chronology. Zero outbound links.";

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

  // ------------------------------------------------------------------ routes ([lat, lon])
  var ROUTES = {};
  ROUTES[KV] = [
    { id: "oregon-trail-whitman-spalding", kind: "trail", date: "1836", shortLabel: "Oregon Trail / Whitman & Spalding Mission Route (1836)",
      label: "Oregon Trail / Whitman & Spalding Frontier Mission Route (1836): St. Louis → Independence → South Pass → Fort Hall → Waiilatpu & Lapwai",
      path: [[38.6270, -90.1994], [38.95, -91.60], [39.05, -92.90], [39.09, -94.42], [39.30, -95.60], [39.85, -96.70], [40.35, -97.90], [40.65, -99.00], [40.90, -100.30], [41.13, -101.70], [41.45, -102.90], [41.70, -103.35], [42.05, -104.05], [42.21, -104.52], [42.45, -105.60], [42.55, -106.70], [42.49, -107.13], [42.37, -108.91], [42.10, -109.60], [41.80, -110.20], [42.30, -110.80], [42.65, -111.60], [43.02, -112.44], [42.95, -113.60], [42.85, -114.90], [43.10, -115.90], [43.60, -116.90], [44.05, -117.20], [44.60, -117.90], [45.30, -118.10], [45.75, -118.30], [46.0440, -118.4630], [46.15, -118.10], [46.30, -117.60], [46.4040, -116.8040]] }
  ];
  var ROUTE_COLORS = { trail: "#facc15" };
  var ROUTE_LEGEND = {};
  ROUTE_LEGEND[KV] = [["trail", "Oregon Trail / Whitman & Spalding Frontier Mission Route (1836)"]];

  // ------------------------------------------------------------------ pins
  function P(id, short, lat, lon, color, name, date, place, sRef, sQuote, sNote, hText, witnesses, extra) {
    var o = { id: id, short: short, lat: lat, lon: lon, color: color, name: name, date: date, place: place, sRef: sRef, sQuote: sQuote, sNote: sNote, hText: hText, witnesses: witnesses };
    if (extra) Object.keys(extra).forEach(function (k) { o[k] = extra[k]; });
    return o;
  }
  var C = "#38bdf8";
  var PINS = {};
  PINS[KV] = [
    P("jamestown", "Jamestown — First Anglican Worship", 37.2087, -76.7770, C, "Jamestown Church & First Anglican Worship", "1607", "Jamestown, Virginia · James River",
      "Psalm 107:23–24, 30–31; Matthew 28:19",
      "“They that go down to the sea in ships, that do business in great waters; these see the works of the LORD… Then are they glad because they be quiet; so he bringeth them unto their desired haven. Oh that men would praise the LORD for his goodness.” (Ps 107:23–24, 30–31)",
      "The Jamestown settlers gave thanks for a safe crossing, and the Church of England carried the Great Commission into the new colony.",
      "On April 26, 1607 the three ships of the Virginia Company reached the Chesapeake, and on May 14 the settlers began Jamestown. Their chaplain, the Rev. Robert Hunt, led worship; at first the congregation met under an old sail stretched between trees, and later in a rough timber church. This was the first permanent English settlement in America and the beginning of Anglican worship in the colonies. Hunt's church burned in the fire of January 1608 and was rebuilt.",
      "Bruce Gore, Highlights from the History of God's People (Roots of the American Republic); Captain John Smith, A True Relation (1608) and The Generall Historie of Virginia (1624); William Strachey"),
    P("plymouth", "Plymouth — Mayflower Compact", 41.9584, -70.6673, C, "Plymouth Colony & the Mayflower Compact", "1620", "Plymouth, Massachusetts · Cape Cod Bay",
      "Hebrews 11:13–16",
      "“These all died in faith, not having received the promises, but having seen them afar off… and confessed that they were strangers and pilgrims on the earth… But now they desire a better country, that is, an heavenly.” (Heb 11:13, 16)",
      "The Separatist Pilgrims saw themselves as pilgrims seeking a place where they could worship God according to Scripture.",
      "The Mayflower, carrying Separatists from Scrooby and Leiden with other colonists, anchored at Cape Cod in November 1620. On November 11, 1620 (Old Style) the men signed the Mayflower Compact, agreeing to form a civil body politic and enact just laws for the general good of the colony, “for the glory of God, and advancement of the Christian faith.” They settled at Plymouth in December. About half the colonists died in the first winter. William Bradford later governed the colony and wrote Of Plymouth Plantation.",
      "Bruce Gore, Highlights from the History of God's People; William Bradford, Of Plymouth Plantation; the Mayflower Compact (1620)", { labelOffset: [10, 14], labelV: "TOP" }),
    P("boston", "Boston — City Upon a Hill", 42.3601, -71.0589, C, "Massachusetts Bay Colony & “A City Upon a Hill”", "1630", "Boston, Massachusetts · Massachusetts Bay",
      "Matthew 5:14–16",
      "“Ye are the light of the world. A city that is set on an hill cannot be hid… Let your light so shine before men, that they may see your good works, and glorify your Father which is in heaven.” (Matt 5:14, 16)",
      "Governor John Winthrop applied Christ's words to the new Puritan colony: its life together would be watched by the world.",
      "In 1630 the Massachusetts Bay Company, led by John Winthrop, brought about a thousand Puritan settlers to New England in the Winthrop Fleet. Before or during the voyage Winthrop preached “A Model of Christian Charity,” urging the colonists to live in love and justice so that “we shall be as a city upon a hill, the eyes of all people are upon us.” Boston was founded in September 1630 and became the center of Puritan New England, with Congregational churches, town covenants and, in 1636, Harvard College, founded to train ministers.",
      "Bruce Gore, Highlights from the History of God's People (Roots of the American Republic); John Winthrop, A Model of Christian Charity (1630); John Winthrop's journal", { labelOffset: [-12, -18], labelH: "RIGHT" }),
    P("providence", "Providence — Roger Williams", 41.8240, -71.4128, C, "Providence & Religious Liberty — Roger Williams", "1636", "Providence, Rhode Island · Narragansett Bay",
      "Romans 14:4–5; James 4:12",
      "“Who art thou that judgest another man's servant? to his own master he standeth or falleth… Let every man be fully persuaded in his own mind.” (Rom 14:4–5) · “There is one lawgiver, who is able to save and to destroy.” (Jas 4:12)",
      "Williams argued that the civil magistrate has no authority over the conscience in matters of worship, because God alone is Lord of the conscience.",
      "Roger Williams, a Separatist minister, was banished from Massachusetts Bay in 1635 for teaching that the state must not enforce worship and that the colony's land patents were unjust to the Native peoples. In 1636 he founded Providence on land obtained from the Narragansett sachems, as a refuge for people of differing consciences. Rhode Island's 1663 charter guaranteed religious liberty. Williams helped form the first Baptist church in America at Providence (c. 1638) and wrote The Bloudy Tenent of Persecution (1644).",
      "Bruce Gore, Highlights from the History of God's People; Roger Williams, The Bloudy Tenent of Persecution (1644); Rhode Island Royal Charter (1663)", { labelOffset: [-12, 16], labelH: "RIGHT", labelV: "TOP" }),
    P("philadelphia", "Philadelphia — Penn's Holy Experiment", 39.9526, -75.1652, C, "Pennsylvania & the Holy Experiment — William Penn", "1682", "Philadelphia, Pennsylvania · Delaware River",
      "Micah 4:3–4; Matthew 5:9",
      "“Nation shall not lift up a sword against nation, neither shall they learn war any more. But they shall sit every man under his vine and under his fig tree; and none shall make them afraid.” (Mic 4:3–4)",
      "Penn, a Quaker, hoped to build a colony of peace, fair dealing with the Native peoples, and liberty of conscience.",
      "In 1681 King Charles II granted William Penn the land that became Pennsylvania, in payment of a debt owed to Penn's father. Penn called it his “Holy Experiment”: a colony founded on religious toleration and representative government. He arrived in October 1682, laid out Philadelphia (“brotherly love”), and issued the Frame of Government. His 1682 treaty of friendship with the Lenape was long remembered, and Pennsylvania welcomed Quakers, Mennonites, German Pietists and other persecuted believers.",
      "Bruce Gore, Highlights from the History of God's People; William Penn, Frame of Government of Pennsylvania (1682); Penn's letters to the Native peoples", { labelOffset: [12, 16], labelH: "LEFT", labelV: "TOP" }),
    P("northampton", "Northampton — Jonathan Edwards", 42.3251, -72.6412, C, "First Great Awakening — Jonathan Edwards at Northampton", "1734–1741", "Northampton, Massachusetts · Connecticut River Valley",
      "Habakkuk 3:2; Acts 2:37",
      "“O LORD, revive thy work in the midst of the years, in the midst of the years make known; in wrath remember mercy.” (Hab 3:2) · “Now when they heard this, they were pricked in their heart, and said unto Peter and to the rest of the apostles, Men and brethren, what shall we do?” (Acts 2:37)",
      "Edwards saw the revival as a sovereign work of the Holy Spirit, marked by conviction of sin and new love for Christ.",
      "In late 1734 and 1735 a revival broke out in Northampton under Jonathan Edwards, who succeeded his grandfather Solomon Stoddard as pastor. Edwards described it in A Faithful Narrative of the Surprising Work of God (1737), which spread news of revival across the Atlantic. In 1740–1742 the awakening spread through New England and the middle colonies. On July 8, 1741 Edwards preached “Sinners in the Hands of an Angry God” at Enfield, Connecticut. He later wrote Religious Affections (1746), testing true conversion by its fruit.",
      "Bruce Gore, Highlights from the History of God's People and Church History (Great Awakenings); Jonathan Edwards, A Faithful Narrative (1737), Religious Affections (1746)", { labelOffset: [0, -20] }),
    P("whitefield", "Whitefield — Colonial Preaching Tours", 39.9490, -75.1500, C, "George Whitefield's Colonial Preaching Tours", "1739–1770", "Philadelphia, Pennsylvania (also Boston and Newburyport, Massachusetts)",
      "Mark 16:15; 1 Corinthians 1:23",
      "“And he said unto them, Go ye into all the world, and preach the gospel to every creature.” (Mark 16:15) · “But we preach Christ crucified, unto the Jews a stumblingblock, and unto the Greeks foolishness.” (1 Cor 1:23)",
      "Whitefield preached the new birth to crowds of every denomination, in fields and streets when churches closed their doors.",
      "George Whitefield, an Anglican evangelist and friend of the Wesleys, made seven journeys to America between 1738 and 1770. Beginning in 1739 he preached in the open air to thousands in Philadelphia, Boston and along the coast, and Benjamin Franklin measured how far his voice carried. His preaching tied the colonies together in the First Great Awakening and encouraged the “New Light” revival. He died at Newburyport, Massachusetts, on September 30, 1770, and is buried beneath the pulpit of the Old South Presbyterian Church there.",
      "Bruce Gore, Church History (Great Awakening); George Whitefield, Journals; Benjamin Franklin, Autobiography", { labelOffset: [14, -6], labelH: "LEFT" }),
    P("black-robe", "Black Robe Regiment & the Republic", 39.9489, -75.1500, C, "Black Robe Regiment & Roots of the American Republic", "1775–1787", "Philadelphia, Pennsylvania · Independence Hall",
      "Galatians 5:1; Romans 13:1–4",
      "“Stand fast therefore in the liberty wherewith Christ hath made us free, and be not entangled again with the yoke of bondage.” (Gal 5:1) · “For he is the minister of God to thee for good.” (Rom 13:4)",
      "Colonial pastors preached that liberty is a gift of God and that government is God's servant, accountable to His law, not a master over conscience.",
      "During the Revolution many colonial ministers, especially Presbyterians, Congregationalists and Baptists, preached that resistance to tyranny could be a Christian duty. The British called them the “Black Regiment” or “Black Robe Regiment” for their black preaching gowns. John Witherspoon, Presbyterian minister and president of the College of New Jersey (Princeton), signed the Declaration of Independence in 1776, the only clergyman to do so. In 1787 the Constitutional Convention met in Philadelphia and framed a republic with limited powers and, in the First Amendment (ratified 1791), freedom of religion.",
      "Bruce Gore, Highlights from the History of God's People, Episodes 26–27 (Roots of the American Republic); John Witherspoon, The Dominion of Providence over the Passions of Men (1776); the Declaration of Independence (1776); the U.S. Constitution (1787)", { labelOffset: [-14, 30], labelH: "RIGHT", labelV: "TOP" }),
    P("cane-ridge", "Cane Ridge Revival", 38.2817, -84.0480, C, "Cane Ridge Revival & the Second Great Awakening", "1801", "Cane Ridge Meeting House, Bourbon County, Kentucky",
      "Joel 2:28–29; Acts 2:17",
      "“And it shall come to pass afterward, that I will pour out my spirit upon all flesh; and your sons and your daughters shall prophesy.” (Joel 2:28)",
      "Frontier believers prayed for an outpouring of the Spirit, and the camp meeting became a hallmark of the Second Great Awakening.",
      "In August 1801 a huge sacramental meeting gathered at the Cane Ridge meeting house of Presbyterian pastor Barton W. Stone. Estimates of the crowd range from 10,000 to 20,000 people, who camped on the grounds for days while Presbyterian, Methodist and Baptist ministers preached from wagons and stumps. The revival spread across Kentucky, Tennessee and the frontier and helped launch the Second Great Awakening. Stone and others later formed the Christian movement (the “Christians” or Restoration Movement), seeking unity on the Bible alone.",
      "Bruce Gore, Church History (American frontier churches, Second Great Awakening); Barton W. Stone; contemporary revival accounts from Kentucky (1801–1803)"),
    P("haystack", "Haystack Prayer Meeting", 42.7126, -73.2037, C, "Haystack Prayer Meeting & the Birth of American Foreign Missions", "1806", "Williamstown, Massachusetts · Williams College",
      "Matthew 28:19–20; Isaiah 6:8",
      "“Go ye therefore, and teach all nations, baptizing them in the name of the Father, and of the Son, and of the Holy Ghost.” (Matt 28:19) · “Also I heard the voice of the Lord, saying, Whom shall I send, and who will go for us? Then said I, Here am I; send me.” (Isa 6:8)",
      "Students praying for the world took up the Great Commission and gave rise to America's first foreign mission society.",
      "In the summer of 1806 a group of Williams College students, led by Samuel J. Mills, were caught in a thunderstorm during a prayer meeting and took shelter by a haystack. There they prayed and pledged themselves to carry the gospel to Asia. Their appeal led to the founding of the American Board of Commissioners for Foreign Missions (ABCFM) in 1810. In 1812 the first missionaries, including Adoniram and Ann Judson and Samuel and Harriet Newell, sailed for India; the Judsons went on to Burma.",
      "Bruce Gore, Church History (American missions); Samuel J. Mills; records of the ABCFM (1810); Adoniram Judson"),
    P("circuit-riders", "Circuit Riders & Camp Meetings", 39.2904, -76.6122, C, "Circuit Riders & Frontier Camp Meetings — Francis Asbury", "1784–1830", "Baltimore, Maryland (Lovely Lane Chapel, Christmas Conference) · spreading to the Ohio Valley",
      "2 Timothy 4:2, 5; Mark 6:7",
      "“Preach the word; be instant in season, out of season; reprove, rebuke, exhort with all longsuffering and doctrine.” (2 Tim 4:2) · “And he called unto him the twelve, and began to send them forth by two and two.” (Mark 6:7)",
      "Methodist preachers carried the gospel on horseback to scattered frontier settlements, following Wesley's pattern of itinerant preaching.",
      "At the Christmas Conference in Baltimore in December 1784, the Methodist Episcopal Church was organized and Francis Asbury and Thomas Coke were set apart as superintendents (bishops). Asbury traveled thousands of miles a year on horseback, organizing circuits across the Appalachians and into the Ohio Valley, Kentucky and Tennessee. Circuit riders followed assigned routes every few weeks, preaching in cabins, barns and camp meetings. By 1830 Methodism had become one of the largest churches in America.",
      "Bruce Gore, Church History (American frontier churches); Francis Asbury, Journal; Methodist Episcopal Church conference records"),
    P("nez-perce-delegation", "Nez Perce & Flathead Delegation", 38.6270, -90.1994, C, "Nez Perce & Flathead Delegation to St. Louis — Seeking the “Book of Heaven”", "1831", "St. Louis, Missouri · office of William Clark",
      "Romans 10:14–15",
      "“How then shall they call on him in whom they have not believed? and how shall they believe in him of whom they have not heard? and how shall they hear without a preacher? And how shall they preach, except they be sent?” (Rom 10:14–15)",
      "The delegation's request for teachers of God's Word was heard by churches in the East as a call to send missionaries.",
      "In the autumn of 1831 four men from the Nez Perce and Flathead (Salish) peoples traveled from the Pacific Northwest to St. Louis and met William Clark, superintendent of Indian affairs. They sought instruction in the white man's religion and the “Book of Heaven.” Two of them died in St. Louis. In March 1833 the Methodist Christian Advocate and Journal published a letter describing their visit, and churches responded by sending missionaries west, beginning with Jason Lee in 1834 and the Whitmans and Spaldings in 1836.",
      "Bruce Gore, Church History (Oregon Trail, Pacific Northwest missions); Christian Advocate and Journal (March 1833); William Walker letter"),
    P("jason-lee", "Jason Lee — Willamette Mission", 44.9429, -123.0351, C, "Jason Lee's Willamette Valley Mission", "1834", "Willamette Valley near Salem, Oregon",
      "Isaiah 52:7",
      "“How beautiful upon the mountains are the feet of him that bringeth good tidings, that publisheth peace; that bringeth good tidings of good, that publisheth salvation.” (Isa 52:7)",
      "Lee's mission was the first Protestant mission in the Oregon Country.",
      "Jason Lee, a Canadian-born Methodist, was appointed in 1833 in response to the Macedonian call from the Northwest. In 1834 he traveled overland with Nathaniel Wyeth's fur-trading party, crossed the Rockies and reached Fort Vancouver in September. He established a mission in the Willamette Valley, north of present-day Salem, in 1834–1835. The mission became a center for American settlers, and in 1842 Lee helped found the Oregon Institute, which became Willamette University.",
      "Bruce Gore, Church History (Oregon Trail / Pacific Northwest); Jason Lee; Methodist mission records"),
    P("whitman", "Whitman Mission — Waiilatpu", 46.0440, -118.4630, C, "Marcus & Narcissa Whitman — Waiilatpu Mission", "1836–1847", "Waiilatpu (“place of the rye grass”), near Walla Walla, Washington · Cayuse country",
      "John 12:24; Isaiah 6:8",
      "“Verily, verily, I say unto you, Except a corn of wheat fall into the ground and die, it abideth alone: but if it die, it bringeth forth much fruit.” (John 12:24)",
      "The Whitmans gave their lives in missionary service; Narcissa Whitman and Eliza Spalding were among the first white women to cross the Rockies.",
      "In 1836 Dr. Marcus Whitman and his wife Narcissa, with Henry and Eliza Spalding, traveled west with the American Fur Company caravan over the Oregon Trail, through South Pass and Fort Hall. The Whitmans settled at Waiilatpu among the Cayuse, building a mission, school and farm, and Narcissa kept a journal and letters. In the early 1840s Marcus rode east to urge continued mission support, and in 1843 he helped guide a large wagon train on the Oregon Trail. After a measles epidemic killed many Cayuse children, on November 29, 1847 the Whitmans and eleven others were killed at the mission.",
      "Bruce Gore, Church History (Oregon Trail / Pacific Northwest and the Marcus and Narcissa Whitman Mission at Waiilatpu); Narcissa Whitman, journals and letters; Clifford Drury", { labelOffset: [-12, 16], labelH: "RIGHT", labelV: "TOP" }),
    P("spalding", "Spalding — Lapwai Mission", 46.4040, -116.8040, C, "Henry & Eliza Spalding — Lapwai Mission & the First Printing Press in the Pacific Northwest", "1836–1847", "Lapwai, Idaho · Clearwater River, Nez Perce country",
      "Romans 10:17; Psalm 119:130",
      "“So then faith cometh by hearing, and hearing by the word of God.” (Rom 10:17) · “The entrance of thy words giveth light; it giveth understanding unto the simple.” (Ps 119:130)",
      "The Spaldings translated Scripture and printed books so the Nez Perce could read God's Word in their own language.",
      "Henry Harmon Spalding and his wife Eliza established the Lapwai mission among the Nez Perce in 1836. Eliza taught school, and Henry preached and farmed. In 1839 a printing press sent by Hawaiian missionaries arrived at Lapwai, the first printing press in the Pacific Northwest. With Nez Perce helpers the Spaldings printed primers, hymnals and portions of Scripture, including the Gospel of Matthew in the Nez Perce language (1845). The mission closed after the 1847 tragedy at Waiilatpu.",
      "Bruce Gore, Church History (Oregon Trail / Pacific Northwest); Lapwai mission press imprints (1839–1846); Henry and Eliza Spalding letters", { labelOffset: [12, -18], labelH: "LEFT" }),
    P("moody", "D. L. Moody — Chicago Revival", 41.8967, -87.6320, C, "D. L. Moody & Urban Revival / the Bible Institute", "1873–1889", "Chicago, Illinois · Moody Church and the Bible Institute",
      "John 3:16; 2 Timothy 2:15",
      "“For God so loved the world, that he gave his only begotten Son, that whosoever believeth in him should not perish, but have everlasting life.” (John 3:16) · “Study to shew thyself approved unto God, a workman that needeth not to be ashamed, rightly dividing the word of truth.” (2 Tim 2:15)",
      "Moody preached the love of God and the new birth to the growing cities, and trained lay workers to teach the Bible.",
      "Dwight L. Moody, a former shoe salesman, built a Sunday school and church in Chicago. After the Great Chicago Fire of 1871 he devoted himself fully to evangelism. From 1873 to 1875 he and singer Ira Sankey held campaigns across Britain and Ireland, and afterward filled halls in American cities. In 1886 Moody founded the Chicago Evangelization Society, which opened in 1889 as the Bible Institute for Home and Foreign Missions (later Moody Bible Institute) to train evangelists, pastors' helpers and missionaries.",
      "Bruce Gore, Church History (later awakenings and urban revival); D. L. Moody sermons; Moody Bible Institute records")
  ];

  // ------------------------------------------------------------------ cards
  var pinIndex = {};
  Object.keys(PINS).forEach(function (k) {
    PINS[k].forEach(function (p, i) { p.layerKey = k; p.n = i + 1; pinIndex[k + "|" + p.id] = p; });
    (SHAPES[k] || []).forEach(function (s) { s.layerKey = k; pinIndex[k + "|shape:" + s.id] = s; });
  });

  function compareHtml(p) {
    var out = [];
    out.push('<div class="bam-compare">');
    out.push('<div class="bam-box bam-scripture"><div class="bam-box-title">&#128220; Scripture / Theological Context</div><div class="bam-ref">' + esc(p.sRef) + '</div><div class="bam-quote">' + esc(p.sQuote) + '</div>' + (p.sNote ? '<div class="bam-note">' + esc(p.sNote) + '</div>' : "") + '</div>');
    out.push('<div class="bam-box bam-history"><div class="bam-box-title">&#127963; What Happened (Historical Context)</div><div class="bam-hdate">' + esc(p.date) + '</div><div class="bam-htext">' + esc(p.hText) + '</div><div class="bam-wit"><b>Witnesses:</b> ' + esc(p.witnesses) + '</div></div>');
    out.push('</div>');
    return out.join("");
  }

  function legendHtml(k) {
    var out = ['<div class="bam-legend">'];
    (SHAPES[k] || []).forEach(function (s) {
      out.push('<span><i class="' + (s.type === "area" ? "bam-swatch" : "bam-swatch") + '" style="background:' + s.color + '"></i>' + esc(s.label) + '</span>');
    });
    (ROUTE_LEGEND[k] || []).forEach(function (r) {
      out.push('<span><i class="bam-line" style="background:' + ROUTE_COLORS[r[0]] + '"></i>' + esc(r[1]) + '</span>');
    });
    out.push('</div>');
    return out.join("");
  }

  function cardHtml(p) {
    var k = p.layerKey;
    var list = PINS[k];
    var out = ['<div class="bam-card" data-bam-layer="' + esc(k) + '">'];
    if (p.type) {
      out.push('<div class="bam-top"><span class="bam-step">' + (p.type === "area" ? "Dated area" : "Dated territory") + '</span><span class="bam-date">' + esc(p.date) + '</span></div>');
    } else {
      out.push('<div class="bam-top"><span class="bam-step">Pin ' + p.n + ' of ' + list.length + '</span><span class="bam-date">' + esc(p.date) + '</span></div>');
    }
    if (p.place) out.push('<div class="bam-place">' + esc(p.place) + '</div>');
    out.push(compareHtml(p));
    // GS-309: Batches 3-5 scene pictures (lookup in bible-pictures.js).
    if (p && p.id) out.push(root.GsaBibleScenesHtml ? root.GsaBibleScenesHtml("bam:" + (p.id)) : "");
    if (!p.type) {
      out.push('<div class="bam-nav">' + list.map(function (q) {
        return '<button type="button" class="bam-nav-btn' + (q.id === p.id ? " is-current" : "") + '" data-bam-jump="' + esc(k + "|" + q.id) + '" title="' + esc(q.name + " · " + q.date) + '">' + q.n + '</button>';
      }).join("") + '</div>');
    }
    out.push(legendHtml(k));
    out.push('<span class="bam-credit">' + esc(LAYERS[k].episodes) + '. ' + esc(CREDIT.replace(/^Sources: /, 'Other sources: ')) + '</span>');
    out.push('</div>');
    return out.join("");
  }

  function titleOf(p) { return (p.type ? p.label : p.name) + " · " + p.date; }

  // ------------------------------------------------------------------ popup chrome: minimize button
  function ensureMinButton() {
    var card = document.getElementById("selected");
    if (!card || card.querySelector(".bam-pin-min")) return;
    var b = document.createElement("button");
    b.type = "button";
    b.className = "bam-pin-min";
    b.title = "Minimize";
    b.setAttribute("aria-label", "Minimize");
    b.innerHTML = "&minus;";
    b.addEventListener("click", function (ev) {
      ev.stopPropagation();
      var min = card.classList.toggle("bam-pin-minimized");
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
    var ours = !!body.querySelector(".bam-card") && !card.hidden;
    var btn = card.querySelector(".bam-pin-min");
    if (ours) {
      ensureMinButton();
      card.classList.add("bam-pin-open");
    } else {
      if (btn) btn.remove();
      card.classList.remove("bam-pin-open", "bam-pin-minimized");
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
    var c = body.querySelector(".bam-card");
    if (c && (!k || c.getAttribute("data-bam-layer") === k)) {
      card.hidden = true;
      card.classList.remove("is-open", "bam-pin-open", "bam-pin-minimized");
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
    return { lat: p.lat, lon: p.lon, name: titleOf(p), bamId: p.id, bamLayer: key, xlKey: key, xl: true, layer: "xl:" + key, kind: kindLabel };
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
    var item = { lat: s.center[1], lon: s.center[0], name: titleOf(s), bamShape: s.id, bamLayer: key, xlKey: key, xl: true, layer: "xl:" + key, kind: LAYERS[key].name };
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
      card.classList.remove("bam-pin-minimized");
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
      var b = ev.target && ev.target.closest ? ev.target.closest("[data-bam-jump]") : null;
      if (!b) return;
      ev.preventDefault();
      openPin(b.getAttribute("data-bam-jump"));
    });
  }

  var loader = {
    add: function (Lr, s, api) {
      viewerRef = api && typeof api.viewer === "function" ? api.viewer() : root.viewer;
      var key = Lr.key;
      if (!LAYERS[key]) return { bam: false };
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
      return { bam: true, count: PINS[key].length };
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
      var key = item.bamLayer || item.xlKey;
      var p = item.bamShape ? pinIndex[key + "|shape:" + item.bamShape] : pinIndex[key + "|" + item.bamId];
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

  root.GsaBibleAmericanMissions = {
    layers: LAYERS, pins: PINS, shapes: SHAPES, routes: ROUTES, cardHtml: cardHtml, openPin: openPin,
    entities: function (k) { return (entsByKey[k] || []).length; }, credit: CREDIT
  };
})(window);
