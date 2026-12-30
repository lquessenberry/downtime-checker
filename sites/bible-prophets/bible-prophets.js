/* globalbiblehistory.app only — Divided Kingdom Writing Prophets (930–586 BC) (GS-304):
 *   Divided Kingdom Writing Prophets (930–586 BC) -> 930–586 BC · Divided Kingdom & Exile (bible-era-4)
 * 14 dated pins in chronological order, from Obadiah and Joel in the 9th century BC through the writing prophets
 * of the 8th century, the fall of Samaria (722 BC), the late prophets, the fall of Jerusalem (586 BC) and
 * Jeremiah carried to Tahpanhes, Egypt (c. 585 BC), with prophetic mission / oracle arcs.
 * Each card: date badge, KJV Scripture, historical context synchronized with the reigning kings of Israel,
 * Judah, Assyria and Babylon, and Prev / Next buttons to step chronologically through the prophets.
 * Zero outbound links.
 */
(function (root) {
  "use strict";
  var REG = root.GSX_REGISTRY || (root.GSX_REGISTRY = { layers: [], newGroups: [] });
  if (!REG.layers) return;

  var KIND = "bible-prophets";
  var KV = "bwp-writing-prophets";

  var LAYERS = {};
  LAYERS[KV] = {
    key: KV, name: "Divided Kingdom Writing Prophets (930–586 BC)", group: "bible-era-4", sub: "Divided Kingdom & Exile", color: "#f2c14e",
    episodes: "The writing prophets of the divided kingdom, from Obadiah (c. 845 BC) to Jeremiah in Egypt (c. 585 BC)",
    desc: "14 dated pins in chronological order: Obadiah and Edom, Joel and the Day of the LORD, Jonah's mission to Nineveh, Amos at Bethel, Hosea and Gomer in Samaria, Isaiah at the royal court in Jerusalem, Micah of Moresheth, the fall of Samaria and Assyrian exile of Israel (722 BC), Nahum's oracle against Nineveh, Zephaniah in Josiah's reform, Habakkuk and the rise of Babylon, Jeremiah of Anathoth, the fall of Jerusalem and Solomon's Temple (586 BC), and Jeremiah carried to Tahpanhes in Egypt. Mission and oracle arcs trace Jonah's journey, Amos's call north, the Assyrian deportation, the Babylonian campaigns and the flight to Egypt. Prev / Next buttons step through every pin in order for full-screen Bible study.",
    fly: [38.6, 33.3, 2900000]
  };
  var CREDIT = "Sources: Scripture (KJV); 2 Kings 14–25; 2 Chronicles 26–36; Assyrian royal inscriptions (Sargon II, Sennacherib); the Babylonian Chronicle. Dates are approximate and follow the standard chronology of the kings of Israel and Judah.";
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

  // id, short, lat, lon, color, name, date, place, scripture refs, scripture quote, kings sync, history, fulfillment / NT connection
  function P(id, short, lat, lon, color, name, date, place, sRef, sQuote, kings, hText, fulfill) {
    return { id: id, short: short, lat: lat, lon: lon, color: color, name: name, date: date, place: place, sRef: sRef, sQuote: sQuote, kings: kings, hText: hText, fulfill: fulfill };
  }
  var GOLD = "#f2c14e";
  var BLUE = "#60a5fa";
  var PURPLE = "#c084fc";
  var ORANGE = "#fb923c";
  var RED = "#f87171";
  var TEAL = "#2dd4bf";
  var PINS = {};
  PINS[KV] = [
    P("obadiah", "Edom / Petra — Obadiah's Oracle Against Edom", 30.3285, 35.4444, ORANGE,
      "Edom / Petra — Obadiah, Oracle Against Edom", "c. 845 BC (or 586 BC)",
      "Petra, the rock stronghold of Edom in the mountains of Seir, south of the Dead Sea",
      "Obad 1:3–4; Obad 1:10–15",
      "“The pride of thine heart hath deceived thee, thou that dwellest in the clefts of the rock, whose habitation is high; that saith in his heart, Who shall bring me down to the ground? Though thou exalt thyself as the eagle, and though thou set thy nest among the stars, thence will I bring thee down, saith the LORD.” (Obad 1:3–4) “For the day of the LORD is near upon all the heathen: as thou hast done, it shall be done unto thee: thy reward shall return upon thine own head.” (Obad 1:15)",
      [["Judah", "Jehoram (c. 848–841 BC) on the early dating; Zedekiah (597–586 BC) on the later dating"], ["Israel", "Jehoram / Joram (c. 852–841 BC) on the early dating"], ["Edom", "Edom revolted from Judah in the days of Jehoram (2 Kgs 8:20–22)"], ["Assyria / Babylon", "Assyria under Shalmaneser III (early dating); Babylon under Nebuchadnezzar II (later dating)"]],
      "Obadiah, the shortest book of the Old Testament, is an oracle against Edom, the descendants of Esau, Jacob's brother. Edom trusted in its mountain fortresses “in the clefts of the rock,” but had stood by and rejoiced when strangers entered Jerusalem's gates and cast lots on the city. Two datings are held: an early one, around 845 BC, tied to the Edomite revolt and the Arab and Philistine raid on Jerusalem under Jehoram (2 Chr 21:16–17), and a later one after Babylon destroyed Jerusalem in 586 BC, when Edom gloated over Judah's fall (Ps 137:7; Ezek 35). Either way, the prophet announces that the Day of the LORD is near upon all nations and that Edom's pride will be brought down. Core message: God sees pride and cruelty toward His people, even when it looks safe behind strong walls, and He will bring the proud to account; yet He promises deliverance on Mount Zion.",
      "The book closes with hope: “upon mount Zion shall be deliverance… and the kingdom shall be the LORD'S” (Obad 1:17, 21). Edom later declined, and by New Testament times the Idumeans (Edomites) were ruled by Herod the Great, an Idumean by descent."),
    P("joel", "Jerusalem — Joel, the Locust Plague & the Day of the LORD", 31.7767, 35.2345, GOLD,
      "Jerusalem, Judah — Joel, the Locust Plague and the Outpouring of the Spirit", "c. 835 BC",
      "Jerusalem, capital of Judah · the Temple, where the priests were called to weep between the porch and the altar",
      "Joel 2:12–13; Joel 2:28–29",
      "“Therefore also now, saith the LORD, turn ye even to me with all your heart, and with fasting, and with weeping, and with mourning: And rend your heart, and not your garments, and turn unto the LORD your God: for he is gracious and merciful, slow to anger, and of great kindness, and repenteth him of the evil.” (Joel 2:12–13) “And it shall come to pass afterward, that I will pour out my spirit upon all flesh; and your sons and your daughters shall prophesy, your old men shall dream dreams, your young men shall see visions.” (Joel 2:28)",
      [["Judah", "Joash (c. 835–796 BC), who came to the throne as a child under the priest Jehoiada"], ["Israel", "Jehu (c. 841–814 BC)"], ["Assyria", "Shalmaneser III, then Shamshi-Adad V"], ["Babylon", "Weak and under Assyrian pressure"]],
      "Joel son of Pethuel preached in Judah after a devastating locust plague stripped the land. He read the disaster as a warning of the Day of the LORD and called the people, the priests and the elders to a solemn fast and wholehearted repentance. On the early dating followed here (about 835 BC, in the reign of the young king Joash), Joel is among the earliest of the writing prophets. The book moves from judgment to promise: God will restore “the years that the locust hath eaten” (Joel 2:25) and pour out His Spirit on all flesh. Core message: Disaster can be a call to return to God, who asks for a torn heart rather than torn garments, and who promises restoration and His Spirit for all who call on His name.",
      "On the day of Pentecost, Peter declared, “this is that which was spoken by the prophet Joel” (Acts 2:16–21), quoting Joel 2:28–32. Paul later cites Joel 2:32: “whosoever shall call upon the name of the Lord shall be saved” (Rom 10:13)."),
    P("jonah", "Nineveh — Jonah, the Reluctant Prophet to Assyria", 36.3594, 43.1528, TEAL,
      "Nineveh, Assyria — Jonah of Gath-hepher, Sent by Way of Joppa", "c. 780–760 BC",
      "Nineveh, capital of the Assyrian Empire on the Tigris (opposite modern Mosul) · Jonah came from Gath-hepher in Zebulun and sailed from Joppa",
      "Jonah 1:1–3; Jonah 3:4–10; Matt 12:40–41",
      "“And Jonah began to enter into the city a day's journey, and he cried, and said, Yet forty days, and Nineveh shall be overthrown. So the people of Nineveh believed God, and proclaimed a fast, and put on sackcloth, from the greatest of them even to the least of them.” (Jonah 3:4–5)",
      [["Israel", "Jeroboam II (c. 793–753 BC); Jonah son of Amittai foretold the restoring of Israel's coast (2 Kgs 14:25)"], ["Judah", "Amaziah, then Uzziah (Azariah)"], ["Assyria", "Adad-nirari III or a successor; a period of Assyrian weakness before Tiglath-Pileser III (745 BC)"], ["Babylon", "Under Assyrian influence"]],
      "Jonah son of Amittai, from Gath-hepher in Galilee, was told to go to Nineveh, the great city of Assyria, and cry against its wickedness. He fled the opposite way, boarding a ship at Joppa bound for Tarshish. After the storm, the great fish and his prayer, the LORD spoke to Jonah a second time, and he went to Nineveh. The whole city, from the king down, repented in sackcloth, and God spared it. Jonah, angry at God's mercy to Israel's future enemy, was taught by the gourd that God's compassion reaches all nations. Core message: God's mercy is not limited to one nation; He welcomes repentance wherever it is found, and His people are called to share His compassion rather than resent it.",
      "Jesus gave “the sign of the prophet Jonas”: “as Jonas was three days and three nights in the whale's belly; so shall the Son of man be three days and three nights in the heart of the earth,” and said the men of Nineveh would rise in judgment, “for they repented at the preaching of Jonas; and, behold, a greater than Jonas is here” (Matt 12:39–41)."),
    P("amos", "Bethel — Amos of Tekoa Confronts the Northern Kingdom", 31.9306, 35.2219, ORANGE,
      "Bethel & Samaria — Amos, the Shepherd of Tekoa", "c. 760–750 BC",
      "Bethel, the royal sanctuary of the northern kingdom (1 Kgs 12:29) · Amos came from Tekoa in Judah, south of Bethlehem",
      "Amos 5:24; Amos 7:14–15; Amos 9:11",
      "“But let judgment run down as waters, and righteousness as a mighty stream.” (Amos 5:24) “I was no prophet, neither was I a prophet's son; but I was an herdman, and a gatherer of sycomore fruit: And the LORD took me as I followed the flock, and the LORD said unto me, Go, prophesy unto my people Israel.” (Amos 7:14–15)",
      [["Israel", "Jeroboam II (c. 793–753 BC), a time of prosperity and expansion"], ["Judah", "Uzziah (Azariah) (c. 792–740 BC); Amos dates his call “two years before the earthquake” (Amos 1:1)"], ["Assyria", "A period of weakness just before Tiglath-Pileser III (745 BC)"], ["Babylon", "Under Assyrian influence"]],
      "Amos was a shepherd and dresser of sycamore figs from Tekoa in Judah. God sent him north to Bethel, the royal shrine of Israel, during the prosperous reign of Jeroboam II. He denounced the nations around Israel and then Israel itself for selling the righteous for silver, crushing the poor, and keeping up empty religious festivals. Amaziah, the priest of Bethel, told him to flee back to Judah, but Amos answered that the LORD had taken him from the flock. He warned that Israel would “go into captivity forth of his land” (Amos 7:17), a warning fulfilled when Assyria took Samaria in 722 BC. Core message: God cares about justice for the poor, and religious festivals mean nothing without righteous living: “let judgment run down as waters, and righteousness as a mighty stream” (Amos 5:24).",
      "Amos promised that God would raise up “the tabernacle of David that is fallen” (Amos 9:11). At the Jerusalem council, James quoted this promise as fulfilled in the Gentiles turning to God (Acts 15:15–17)."),
    P("hosea", "Samaria — Hosea, Covenant Faithfulness Before the Fall", 32.2764, 35.1950, PURPLE,
      "Samaria, Northern Kingdom — Hosea and Gomer", "c. 755–715 BC",
      "Samaria, capital of the northern kingdom of Israel, on its hill in the central highlands",
      "Hos 2:19–20; Hos 6:6; Hos 11:1",
      "“And I will betroth thee unto me for ever; yea, I will betroth thee unto me in righteousness, and in judgment, and in lovingkindness, and in mercies. I will even betroth thee unto me in faithfulness: and thou shalt know the LORD.” (Hos 2:19–20) “For I desired mercy, and not sacrifice; and the knowledge of God more than burnt offerings.” (Hos 6:6)",
      [["Israel", "Jeroboam II, then Zechariah, Shallum, Menahem, Pekahiah, Pekah and Hoshea, the last king (2 Kgs 15–17)"], ["Judah", "Uzziah, Jotham, Ahaz and Hezekiah"], ["Assyria", "Tiglath-Pileser III (745–727 BC), Shalmaneser V (727–722 BC) and Sargon II (722–705 BC)"], ["Babylon", "Mostly under Assyrian control"]],
      "Hosea son of Beeri prophesied to the northern kingdom through its final, turbulent decades. God told him to marry Gomer, and his troubled marriage became a living picture of Israel's unfaithfulness to the LORD through Baal worship and foreign alliances, and of God's persistent, covenant love. Hosea pleaded with Israel to return, warned that it would be carried to Assyria, and promised that God would heal their backsliding and love them freely. He lived to see, or to foresee clearly, the fall of Samaria in 722 BC. Core message: Even when God's people are unfaithful, His covenant love does not give up; He calls them to return and promises, “I will heal their backsliding, I will love them freely” (Hos 14:4).",
      "Jesus twice quoted Hosea 6:6, “I will have mercy, and not sacrifice” (Matt 9:13; 12:7). Matthew saw Hosea 11:1, “called my son out of Egypt,” fulfilled when Joseph brought the child Jesus back from Egypt (Matt 2:15). Paul applies Hosea 2:23 and 1:10 to Gentiles called God's people (Rom 9:25–26)."),
    P("isaiah", "Jerusalem — Isaiah at the Royal Court", 31.7781, 35.2354, GOLD,
      "Jerusalem, Royal Court — Isaiah son of Amoz", "c. 740–681 BC",
      "Jerusalem, capital of Judah · the royal court and the Temple, where Isaiah saw the LORD “high and lifted up” (Isa 6)",
      "Isa 6:1–8; Isa 7:14; Isa 9:6; Isa 53:5; Isa 37:33–36",
      "“Therefore the Lord himself shall give you a sign; Behold, a virgin shall conceive, and bear a son, and shall call his name Immanuel.” (Isa 7:14) “For unto us a child is born, unto us a son is given… and his name shall be called Wonderful, Counsellor, The mighty God, The everlasting Father, The Prince of Peace.” (Isa 9:6) “But he was wounded for our transgressions, he was bruised for our iniquities: the chastisement of our peace was upon him; and with his stripes we are healed.” (Isa 53:5)",
      [["Judah", "Uzziah, Jotham, Ahaz and Hezekiah (Isa 1:1); tradition says he was martyred under Manasseh"], ["Israel", "Pekah and Hoshea, until the fall of Samaria in 722 BC"], ["Assyria", "Tiglath-Pileser III, Shalmaneser V, Sargon II and Sennacherib (705–681 BC), who besieged Jerusalem in 701 BC"], ["Babylon", "Merodach-baladan sent envoys to Hezekiah (Isa 39)"]],
      "Isaiah son of Amoz was called in the year King Uzziah died (about 740 BC) and ministered in Jerusalem under Jotham, Ahaz and Hezekiah. He confronted Ahaz during the Syro-Ephraimite war with the sign of Immanuel, warned Judah not to trust in Egypt, and stood with Hezekiah when Sennacherib of Assyria invaded Judah in 701 BC and surrounded Jerusalem. The LORD struck the Assyrian camp, and Sennacherib withdrew (Isa 36–37; 2 Kgs 18–19). Isaiah's book joins stern calls to holiness with the greatest Messianic promises of the Old Testament, including the Suffering Servant of Isaiah 53.",
      "Matthew records the virgin birth as the fulfillment of Isaiah 7:14 (Matt 1:22–23). Jesus read Isaiah 61 in the Nazareth synagogue and said, “This day is this scripture fulfilled in your ears” (Luke 4:17–21). Philip explained Isaiah 53 to the Ethiopian official as speaking of Jesus (Acts 8:32–35)."),
    P("micah", "Moresheth-gath — Micah Foretells Bethlehem", 31.608, 34.896, TEAL,
      "Moresheth-gath, Shephelah — Micah, Contemporary of Isaiah", "c. 735–700 BC",
      "Moresheth-gath, a village in the Shephelah (lowlands) of Judah, southwest of Jerusalem near Gath",
      "Mic 1:1; Mic 5:2; Mic 6:8",
      "“But thou, Bethlehem Ephratah, though thou be little among the thousands of Judah, yet out of thee shall he come forth unto me that is to be ruler in Israel; whose goings forth have been from of old, from everlasting.” (Mic 5:2) “He hath shewed thee, O man, what is good; and what doth the LORD require of thee, but to do justly, and to love mercy, and to walk humbly with thy God?” (Mic 6:8)",
      [["Judah", "Jotham, Ahaz and Hezekiah (Mic 1:1)"], ["Israel", "Pekah and Hoshea, until Samaria fell in 722 BC"], ["Assyria", "Tiglath-Pileser III, Shalmaneser V, Sargon II and Sennacherib, whose army swept through the Shephelah in 701 BC"], ["Babylon", "Micah foresaw Judah carried to Babylon (Mic 4:10)"]],
      "Micah came from Moresheth, a small town in the Judean foothills, and prophesied in the same years as Isaiah. He denounced the rulers, prophets and priests of both Samaria and Jerusalem who judged for reward, and announced that Samaria would become a heap and Zion plowed as a field. Jeremiah 26:18–19 records that Hezekiah and Judah feared the LORD and pleaded with Him because of Micah's preaching, and the LORD relented. Micah promised a remnant gathered by the LORD and a ruler born in Bethlehem. Core message: God requires justice, mercy and humility rather than empty offerings, and He promises a ruler from Bethlehem who will shepherd His people.",
      "When Herod asked where the Messiah would be born, the chief priests and scribes answered from Micah 5:2: “In Bethlehem of Judaea” (Matt 2:4–6)."),
    P("fall-samaria", "Samaria — Fall of Samaria & Assyrian Exile of Israel", 32.278, 35.198, RED,
      "Samaria — Fall of Samaria and the Assyrian Exile of Israel", "722 BC",
      "Samaria, capital of the northern kingdom · taken after a three-year siege; the ten tribes carried into Assyria",
      "2 Kgs 17:6–23; 2 Kgs 18:9–12",
      "“In the ninth year of Hoshea the king of Assyria took Samaria, and carried Israel away into Assyria, and placed them in Halah and in Habor by the river of Gozan, and in the cities of the Medes.” (2 Kgs 17:6) “For so it was, that the children of Israel had sinned against the LORD their God… Therefore the LORD was very angry with Israel, and removed them out of his sight.” (2 Kgs 17:7, 18)",
      [["Israel", "Hoshea (c. 732–722 BC), the last king, who stopped paying tribute and turned to Egypt"], ["Judah", "Hezekiah (2 Kgs 18:9–10 dates the siege to his fourth through sixth years)"], ["Assyria", "Shalmaneser V began the siege; Sargon II claimed the capture and deportation"], ["Babylon", "Merodach-baladan took the Babylonian throne in 722 BC"]],
      "Hoshea, the last king of Israel, rebelled against Assyria and looked to Egypt for help. Shalmaneser V besieged Samaria for three years, and the city fell in 722 BC. Sargon II's inscriptions claim he carried away 27,290 people. The Israelites were resettled in Halah, on the Habor, and in the cities of the Medes, and peoples from Babylon, Cuthah and elsewhere were settled in Samaria (2 Kgs 17:24). This is the historical hinge of the divided kingdom: the warnings of Amos and Hosea were fulfilled, and only Judah remained.",
      "The northern tribes scattered among the nations are the backdrop to later promises that God would gather Israel and Judah again (Jer 31; Ezek 37:15–22) and to the New Testament hope of the gospel going “unto the uttermost part of the earth” (Acts 1:8)."),
    P("nahum", "Nineveh — Nahum Foretells the Fall of Nineveh", 36.365, 43.160, ORANGE,
      "Nineveh — Nahum of Elkosh, Oracle Against Nineveh", "c. 663–612 BC",
      "Nineveh, capital of Assyria on the Tigris · Nahum was from Elkosh; the city fell in 612 BC",
      "Nah 1:1; Nah 1:7–8; Nah 2:6–8; Nah 3:8",
      "“The LORD is good, a strong hold in the day of trouble; and he knoweth them that trust in him. But with an overrunning flood he will make an utter end of the place thereof, and darkness shall pursue his enemies.” (Nah 1:7–8) “The gates of the rivers shall be opened, and the palace shall be dissolved.” (Nah 2:6)",
      [["Judah", "Manasseh (c. 697–642 BC), then Amon and Josiah"], ["Israel", "Northern kingdom already in exile since 722 BC"], ["Assyria", "Ashurbanipal (668–627 BC), who sacked Thebes (No-amon) about 663 BC, to Sin-shar-ishkun at Nineveh's fall"], ["Babylon", "Nabopolassar (626–605 BC) allied with the Medes against Assyria"]],
      "About a century after Nineveh repented at Jonah's preaching, the city had returned to violence. Nahum the Elkoshite announced its doom. Because he refers to the fall of No-amon (Thebes) as past, his prophecy is dated after about 663 BC and before Nineveh itself fell in 612 BC. He described the gates of the rivers opening, the palace dissolving, and the city emptying: “Nineveh is of old like a pool of water: yet they shall flee away” (Nah 2:8). In 612 BC the Babylonians and Medes took Nineveh; ancient accounts mention flooding, and the city never recovered. Core message: God is patient, but He judges cruelty and oppression; He is also “a strong hold in the day of trouble” for those who trust in Him (Nah 1:7).",
      "Nahum's message that God “will not at all acquit the wicked” (Nah 1:3) stands beside Jonah's picture of God's mercy, and its promise of good news and peace for Judah (Nah 1:15) is echoed by Paul in Romans 10:15."),
    P("zephaniah", "Jerusalem — Zephaniah in Josiah's Reform", 31.774, 35.232, PURPLE,
      "Jerusalem — Zephaniah, Prophet in the Days of Josiah", "c. 630–622 BC",
      "Jerusalem, capital of Judah · during the reign of Josiah and his reform",
      "Zeph 1:1; Zeph 1:14–15; Zeph 3:17",
      "“The great day of the LORD is near, it is near, and hasteth greatly, even the voice of the day of the LORD: the mighty man shall cry there bitterly. That day is a day of wrath, a day of trouble and distress.” (Zeph 1:14–15) “The LORD thy God in the midst of thee is mighty; he will save, he will rejoice over thee with joy; he will rest in his love, he will joy over thee with singing.” (Zeph 3:17)",
      [["Judah", "Josiah (640–609 BC), who began to seek God in his eighth year and began purging Judah in his twelfth (2 Chr 34:3)"], ["Israel", "In exile; Josiah extended his reform into the former northern territory (2 Kgs 23:15–20)"], ["Assyria", "Declining after Ashurbanipal; Zephaniah foretold Nineveh's desolation (Zeph 2:13)"], ["Babylon", "Nabopolassar founded the Neo-Babylonian dynasty in 626 BC"]],
      "Zephaniah son of Cushi traced his ancestry back four generations to King Hezekiah (Zeph 1:1). He prophesied in the days of Josiah, most likely before or around the great reform that followed the finding of the Book of the Law in the Temple in 622 BC. He condemned the worship of Baal and the host of heaven in Jerusalem and announced the Day of the LORD, a day of wrath on Judah and the nations, including Assyria. Yet he promised that God would leave a humble and lowly remnant and would rejoice over His people with singing. Core message: The Day of the LORD brings judgment on sin, but God calls His people to “seek ye the LORD, all ye meek of the earth” (Zeph 2:3) and promises to rejoice over them with singing.",
      "Zephaniah's vision of the LORD in the midst of His people rejoicing over them looks forward to the Messiah dwelling with His people, “Immanuel… God with us” (Matt 1:23)."),
    P("habakkuk", "Judah — Habakkuk & the Rise of Babylon", 31.768, 35.228, BLUE,
      "Judah — Habakkuk, Dialogue with God over the Chaldeans", "c. 609–605 BC",
      "Jerusalem and Judah · as Babylon rose after the fall of Nineveh (612 BC) and the battle of Carchemish (605 BC)",
      "Hab 1:5–6; Hab 2:4; Hab 3:17–19",
      "“Behold, his soul which is lifted up is not upright in him: but the just shall live by his faith.” (Hab 2:4) “Although the fig tree shall not blossom, neither shall fruit be in the vines… Yet I will rejoice in the LORD, I will joy in the God of my salvation.” (Hab 3:17–18)",
      [["Judah", "Jehoiakim (609–598 BC), after Josiah's death at Megiddo in 609 BC"], ["Israel", "In exile"], ["Assyria", "Collapsed after Nineveh (612 BC) and Harran (610 BC)"], ["Babylon", "Nabopolassar, then Nebuchadnezzar II (605–562 BC), who defeated Egypt at Carchemish in 605 BC"]],
      "Habakkuk is unusual among the prophets: instead of delivering God's word to the people, he questions God. He asks how long violence and injustice will go unpunished in Judah, and God answers that He is raising up the Chaldeans (Babylonians), “bitter and hasty.” Habakkuk then asks how a holy God can use a nation more wicked than Judah. God answers from His watchtower that the proud will fall, “but the just shall live by his faith.” The book ends with a psalm of trust even if the harvest fails. Core message: It is right to bring honest questions to God, and to keep trusting Him even when His answers are hard to understand: “the just shall live by his faith” (Hab 2:4).",
      "“The just shall live by faith” became a foundation of the New Testament gospel, quoted in Romans 1:17, Galatians 3:11 and Hebrews 10:38."),
    P("jeremiah", "Anathoth & Jerusalem — Jeremiah, the Weeping Prophet", 31.814, 35.263, GOLD,
      "Anathoth & Jerusalem — Jeremiah, Forty Years of Ministry", "627–586 BC",
      "Anathoth, a priestly town in Benjamin about 3 miles northeast of Jerusalem · Jeremiah's home, and Jerusalem where he preached",
      "Jer 1:1–2; Jer 7:3–7; Jer 25:11; Jer 29:10; Jer 31:31–34",
      "“Behold, the days come, saith the LORD, that I will make a new covenant with the house of Israel, and with the house of Judah… I will put my law in their inward parts, and write it in their hearts; and will be their God, and they shall be my people.” (Jer 31:31, 33) “For thus saith the LORD, That after seventy years be accomplished at Babylon I will visit you, and perform my good word toward you, in causing you to return to this place.” (Jer 29:10)",
      [["Judah", "Josiah, Jehoahaz, Jehoiakim, Jehoiachin and Zedekiah (Jer 1:2–3)"], ["Israel", "In exile; Jeremiah promised the return of both Israel and Judah (Jer 30–31)"], ["Assyria", "Falling; Nineveh fell in 612 BC, early in Jeremiah's ministry"], ["Babylon", "Nabopolassar, then Nebuchadnezzar II, who besieged Jerusalem in 597 BC and destroyed it in 586 BC"]],
      "Jeremiah son of Hilkiah, a priest from Anathoth, was called in the thirteenth year of Josiah (627 BC) and prophesied for about forty years until the fall of Jerusalem and beyond. In his Temple sermon he warned that the Temple would become like Shiloh if the people did not amend their ways (Jer 7; 26). He was beaten, put in stocks, imprisoned, and thrown into a muddy cistern. He foretold seventy years of Babylonian rule and wrote to the exiles to seek the peace of the city. In the darkest days he bought a field at Anathoth as a sign of hope and promised a New Covenant written on the heart.",
      "At the Last Supper Jesus said, “This cup is the new testament in my blood” (Luke 22:20; 1 Cor 11:25), and Hebrews 8:8–12 quotes Jeremiah 31:31–34 as fulfilled in Christ. Some in Jesus' day thought He might be Jeremiah (Matt 16:14)."),
    P("fall-jerusalem", "Jerusalem — Fall of Jerusalem & Solomon's Temple", 31.7785, 35.2358, RED,
      "Jerusalem — Fall of Jerusalem and the First Temple to Babylon", "586 BC",
      "Jerusalem, capital of Judah · the walls breached and Solomon's Temple burned by Nebuchadnezzar's army",
      "2 Kgs 25:1–21; Jer 52:4–27; Lam 3:22–23",
      "“And he burnt the house of the LORD, and the king's house, and all the houses of Jerusalem, and every great man's house burnt he with fire. And all the army of the Chaldees… brake down the walls of Jerusalem round about.” (2 Kgs 25:9–10) “It is of the LORD'S mercies that we are not consumed, because his compassions fail not. They are new every morning: great is thy faithfulness.” (Lam 3:22–23)",
      [["Judah", "Zedekiah (597–586 BC), the last king, blinded and carried to Babylon"], ["Israel", "In exile since 722 BC"], ["Assyria", "Gone; Assyria had fallen by 609 BC"], ["Babylon", "Nebuchadnezzar II; Nebuzar-adan, captain of the guard, burned the Temple"]],
      "Zedekiah rebelled against Babylon, and Nebuchadnezzar besieged Jerusalem from the ninth year of Zedekiah. After about eighteen months, famine gripped the city, the walls were breached, and Zedekiah was captured near Jericho. In the nineteenth year of Nebuchadnezzar the Babylonians burned the Temple, the king's palace and the city, broke down the walls, and carried the people into exile, leaving only the poorest to tend the land. Gedaliah was appointed governor at Mizpah. The warnings Jeremiah had preached for forty years were fulfilled, and the book of Lamentations mourns the ruined city while clinging to God's faithfulness.",
      "Daniel, taken to Babylon in 605 BC, later understood from Jeremiah's writings that the desolations of Jerusalem would last seventy years (Dan 9:2), and the return began under Cyrus in 538 BC (Ezra 1)."),
    P("tahpanhes", "Tahpanhes, Egypt — Jeremiah Carried to Egypt", 30.858, 32.167, TEAL,
      "Tahpanhes, Egypt — Jeremiah Carried to Egypt by the Remnant of Judah", "c. 585 BC",
      "Tahpanhes (Tell Defenneh), a frontier fortress in the eastern Nile Delta of Egypt · Jeremiah's last recorded ministry",
      "Jer 43:5–13; 2 Kgs 25:25–26",
      "“So they came into the land of Egypt: for they obeyed not the voice of the LORD: thus came they even to Tahpanhes.” (Jer 43:7) “Take great stones in thine hand, and hide them in the clay in the brickkiln, which is at the entry of Pharaoh's house in Tahpanhes, in the sight of the men of Judah.” (Jer 43:9)",
      [["Judah", "No king; Gedaliah the governor was assassinated by Ishmael son of Nethaniah"], ["Remnant leaders", "Johanan son of Kareah and the captains who led the remnant to Egypt"], ["Egypt", "Pharaoh Hophra (Apries, 589–570 BC)"], ["Babylon", "Nebuchadnezzar II, whom Jeremiah said would set his throne at Tahpanhes"]],
      "After Jerusalem fell, Nebuchadnezzar left Gedaliah as governor at Mizpah. Ishmael son of Nethaniah murdered Gedaliah, and the remaining people, fearing Babylonian revenge, asked Jeremiah to inquire of the LORD. God told them to stay in the land, but after ten days the leaders called Jeremiah a liar and went down to Egypt, forcing Jeremiah and Baruch to go with them (Jer 42–43). At Tahpanhes, Jeremiah hid great stones in the brick pavement at the entrance of Pharaoh's house and prophesied that Nebuchadnezzar would spread his pavilion over them. His last recorded words rebuked the refugees who burned incense to the queen of heaven (Jer 44).",
      "Even in Egypt, Jeremiah's earlier promise stood: after seventy years God would bring His people back, and the New Covenant would be made with the house of Israel and the house of Judah (Jer 29:10; 31:31)."),
  ];

  var SHAPES = {};
  var ROUTES = {};
  ROUTES[KV] = [
    { kind: "jonah", label: "Jonah's Mission (c. 780–760 BC): Gath-hepher → Joppa → Nineveh", path: [
      [32.742, 35.324], [32.500, 35.100], [32.250, 34.900], [32.054, 34.751], [32.600, 34.300], [33.900, 34.900],
      [35.300, 35.800], [36.200, 36.160], [36.600, 38.500], [36.500, 41.000], [36.3594, 43.1528]
    ] },
    { kind: "amos", label: "Amos's Call North (c. 760–750 BC): Tekoa → Bethel → Samaria", path: [
      [31.635, 35.214], [31.778, 35.235], [31.9306, 35.2219], [32.100, 35.210], [32.2764, 35.1950]
    ] },
    { kind: "assyria", label: "Assyrian Exile of Israel (722 BC): Samaria → Halah, Gozan & the Cities of the Medes", path: [
      [32.278, 35.198], [33.510, 36.300], [35.000, 36.800], [36.200, 37.150], [36.860, 39.030], [36.400, 41.500],
      [36.340, 43.130], [36.190, 44.010], [35.500, 45.430], [34.800, 48.510]
    ] },
    { kind: "babylon-597", label: "Babylonian Campaign & First Deportation (605–597 BC)", dashed: true, path: [
      [32.5355, 44.4209], [34.500, 40.900], [35.950, 39.020], [36.200, 37.150], [35.200, 36.700], [33.510, 36.300],
      [32.700, 35.570], [31.7780, 35.2353]
    ] },
    { kind: "babylon-586", label: "Babylonian Exile of Judah (586 BC): Jerusalem → Riblah → Babylon", path: [
      [31.7785, 35.2358], [31.900, 35.450], [32.700, 35.570], [33.510, 36.300], [34.450, 36.550], [35.200, 36.700],
      [36.200, 37.150], [35.950, 39.020], [34.500, 40.900], [32.5355, 44.4209]
    ] },
    { kind: "egypt", label: "Jeremiah Carried to Egypt (c. 585 BC): Jerusalem → Mizpah → Tahpanhes", path: [
      [31.7785, 35.2358], [31.885, 35.220], [31.600, 34.900], [31.280, 34.250], [31.040, 33.000], [30.858, 32.167]
    ] }
  ];
  var ROUTE_COLORS = { jonah: "#2dd4bf", amos: "#fb923c", assyria: "#f87171", "babylon-597": "#c084fc", "babylon-586": "#c084fc", egypt: "#60a5fa" };
  var ROUTE_LEGEND = {};
  ROUTE_LEGEND[KV] = [
    ["jonah", "Jonah's Mission (c. 780–760 BC): Gath-hepher → Joppa → Nineveh"],
    ["amos", "Amos's Call North (c. 760–750 BC): Tekoa → Bethel → Samaria"],
    ["assyria", "Assyrian Exile of Israel (722 BC): Samaria → Assyria and Media"],
    ["babylon-586", "Babylonian Campaigns & Exile of Judah (605–586 BC)"],
    ["egypt", "Jeremiah Carried to Egypt (c. 585 BC): Jerusalem → Tahpanhes"]
  ];

  var pinIndex = {};
  Object.keys(PINS).forEach(function (k) {
    PINS[k].forEach(function (p, i) { p.layerKey = k; p.n = i + 1; pinIndex[k + "|" + p.id] = p; });
  });

  function kingsHtml(p) {
    if (!p.kings || !p.kings.length) return "";
    return '<div class="bwp-box bwp-kings"><div class="bwp-box-title">&#128081; Reigning Kings &amp; Empires</div><dl>' + p.kings.map(function (r) {
      return "<dt>" + esc(r[0]) + "</dt><dd>" + esc(r[1]) + "</dd>";
    }).join("") + "</dl></div>";
  }

  function compareHtml(p) {
    var out = [];
    out.push('<div class="bwp-compare">');
    out.push('<div class="bwp-box bwp-scripture"><div class="bwp-box-title">&#128220; Scripture (KJV)</div><div class="bwp-ref gsx-card-ref">' + esc(p.sRef) + '</div><div class="bwp-quote">' + esc(p.sQuote) + '</div></div>');
    out.push('<div class="bwp-box bwp-history"><div class="bwp-box-title">&#127963; Historical Context</div><div class="bwp-hdate">' + esc(p.date) + '</div><div class="bwp-htext">' + esc(p.hText) + '</div></div>');
    out.push(kingsHtml(p));
    if (p.fulfill) out.push('<div class="bwp-box bwp-nt"><div class="bwp-box-title">&#10013;&#65039; Fulfillment &amp; New Testament Connection</div><div class="bwp-ntext gsx-card-ref">' + esc(p.fulfill) + '</div></div>');
    out.push('</div>');
    return out.join("");
  }

  function legendHtml(k) {
    var out = ['<div class="bwp-legend">'];
    (ROUTE_LEGEND[k] || []).forEach(function (r) {
      out.push('<span><i class="bwp-line" style="background:' + ROUTE_COLORS[r[0]] + '"></i>' + esc(r[1]) + '</span>');
    });
    out.push('</div>');
    return out.join("");
  }

  function stepBtn(k, q, label, cls) {
    if (!q) return '<button type="button" class="bwp-step-btn ' + cls + '" disabled>' + label + '</button>';
    return '<button type="button" class="bwp-step-btn ' + cls + '" data-bwp-jump="' + esc(k + "|" + q.id) + '" title="' + esc(q.name + " · " + q.date) + '">' + label + '</button>';
  }

  function cardHtml(p) {
    var k = p.layerKey;
    var list = PINS[k];
    var prev = p.n > 1 ? list[p.n - 2] : null;
    var next = p.n < list.length ? list[p.n] : null;
    var out = ['<div class="bwp-card" data-bwp-layer="' + esc(k) + '">'];
    out.push('<div class="bwp-stepnav bwp-stepnav-top">' + stepBtn(k, prev, "&#9198; Prev", "bwp-prev") + '<span class="bwp-step-pos">Stage ' + p.n + ' of ' + list.length + '</span>' + stepBtn(k, next, "Next &#9197;", "bwp-next") + '</div>');
    out.push('<div class="bwp-top"><span class="bwp-step">Pin ' + p.n + ' of ' + list.length + ' · Divided Kingdom Writing Prophets</span><span class="bwp-date">' + esc(p.date) + '</span></div>');
    if (p.place) out.push('<div class="bwp-place">' + esc(p.place) + '</div>');
    out.push(compareHtml(p));
    // GS-309: Batches 3-5 scene pictures (lookup in bible-pictures.js).
    if (p && p.id) out.push(root.GsaBibleScenesHtml ? root.GsaBibleScenesHtml("bwp:" + (p.id)) : "");
    out.push('<div class="bwp-nav">' + list.map(function (q) {
      return '<button type="button" class="bwp-nav-btn' + (q.id === p.id ? " is-current" : "") + '" data-bwp-jump="' + esc(k + "|" + q.id) + '" title="' + esc(q.name + " · " + q.date) + '">' + q.n + '</button>';
    }).join("") + '</div>');
    out.push('<div class="bwp-stepnav bwp-stepnav-bottom">' + stepBtn(k, prev, prev ? "&#9198; Prev: " + esc(prev.short.split(" — ")[0]) : "&#9198; Prev", "bwp-prev") + stepBtn(k, next, next ? "Next: " + esc(next.short.split(" — ")[0]) + " &#9197;" : "Next &#9197;", "bwp-next") + '</div>');
    out.push(legendHtml(k));
    out.push('<span class="bwp-credit">' + esc(CREDIT) + '</span>');
    out.push('</div>');
    return out.join("");
  }

  function titleOf(p) { return p.name + " · " + p.date; }

  // ------------------------------------------------------------------ popup chrome: minimize button
  function ensureMinButton() {
    var card = document.getElementById("selected");
    if (!card || card.querySelector(".bwp-pin-min")) return;
    var b = document.createElement("button");
    b.type = "button";
    b.className = "bwp-pin-min";
    b.title = "Minimize";
    b.setAttribute("aria-label", "Minimize");
    b.innerHTML = "&minus;";
    b.addEventListener("click", function (ev) {
      ev.stopPropagation();
      var min = card.classList.toggle("bwp-pin-minimized");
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
    var ours = !!body.querySelector(".bwp-card") && !card.hidden;
    if (ours) keepDockedPanel();
    var btn = card.querySelector(".bwp-pin-min");
    if (ours) {
      ensureMinButton();
      card.classList.add("bwp-pin-open");
    } else {
      if (btn) btn.remove();
      card.classList.remove("bwp-pin-open", "bwp-pin-minimized");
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
    var c = body.querySelector(".bwp-card");
    if (c && (!k || c.getAttribute("data-bwp-layer") === k)) {
      card.hidden = true;
      card.classList.remove("is-open", "bwp-pin-open", "bwp-pin-minimized");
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
    return { lat: p.lat, lon: p.lon, name: titleOf(p), bwpId: p.id, bwpLayer: key, xlKey: key, xl: true, layer: "xl:" + key, kind: kindLabel };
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
      card.classList.remove("bwp-pin-minimized");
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
      var b = ev.target && ev.target.closest ? ev.target.closest("[data-bwp-jump]") : null;
      if (!b) return;
      ev.preventDefault();
      openPin(b.getAttribute("data-bwp-jump"));
    });
  }


  var loader = {
    add: function (Lr, s, api) {
      viewerRef = api && typeof api.viewer === "function" ? api.viewer() : root.viewer;
      var key = Lr.key;
      if (!LAYERS[key]) return { bwp: false };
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
      return { bwp: true, count: PINS[key].length };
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
      var key = item.bwpLayer || item.xlKey;
      var p = pinIndex[key + "|" + item.bwpId];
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

  root.GsaBibleProphets = {
    layers: LAYERS, pins: PINS, routes: ROUTES, cardHtml: cardHtml, openPin: openPin,
    entities: function (k) { return (entsByKey[k] || []).length; }, credit: CREDIT
  };
})(window);
