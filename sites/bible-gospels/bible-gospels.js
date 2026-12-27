/* globalbiblehistory.app only — Life of Jesus / Gospels Expansion (GS-296):
 *   Miracles & Parables of Jesus (AD 27–31)          -> 5 BC – AD 33 · Life of Jesus (biblical-footsteps)
 *   Passion Week — Day by Day in Jerusalem (AD 31)   -> 5 BC – AD 33 · Life of Jesus (biblical-footsteps)
 * Chronology aligned with globalbiblehistory.app:
 *   Birth: Sept 11, 3 BC (Tishri 1 / Feast of Trumpets, Rev 12:1–5)
 *   Baptism & Start of Ministry: AD 27 (Jordan River, Luke 3:1, 21–23; Dan 9:25)
 *   Crucifixion, Resurrection & Ascension: AD 31 (Passover / Firstfruits, Dan 9:26–27)
 * Sources: Four Gospels (Matthew, Mark, Luke, John); Bruce Gore Gospel series
 * (Gospel of Matthew, Gospel of Mark, Gospel of Luke, Gospel of John). Zero outbound links.
 */
(function (root) {
  "use strict";
  var REG = root.GSX_REGISTRY || (root.GSX_REGISTRY = { layers: [], newGroups: [] });
  if (!REG.layers) return;

  var KIND = "bible-gospels";
  var GROUP = "biblical-footsteps";
  var K_MP = "bg-miracles-parables";
  var K_PW = "bg-passion-week";

  var C_GAL = "#f59e0b";
  var C_SAM = "#38bdf8";
  var C_JUD = "#a855f7";
  var C_PER = "#10b981";
  var C_PAS = "#ef4444";
  var C_RES = "#22c55e";
  var C_ASC = "#fbbf24";

  var CREDIT = "Sources: Matthew, Mark, Luke, John; Bruce Gore Gospel lectures (Matthew, Mark, Luke, John); Josephus, Antiquities. Chronology: Birth Sept 11, 3 BC; Baptism AD 27; Crucifixion & Ascension AD 31. Zero outbound links.";

  var LAYERS = {};
  LAYERS[K_MP] = {
    name: "Miracles & Parables of Jesus (AD 27–31)",
    sub: "Galilee, Samaria, Decapolis, Perea & Judea",
    color: "#12b76a",
    count: 18,
    fly: [35.42, 32.35, 225000],
    pinFlyAlt: 38000,
    episodes: "Bruce Gore: Gospel of Matthew, Gospel of Mark, Gospel of Luke & Gospel of John",
    desc: "18 dated pins across Galilee, Samaria, Decapolis, Perea, and Judea tracing the major miracles, signs, and Kingdom parables of Jesus from Cana (AD 27) to Bethany, Jericho, and the Mount of Olives (AD 31)."
  };
  LAYERS[K_PW] = {
    name: "Passion Week — Day by Day in Jerusalem (AD 31)",
    sub: "Bethany to Mount of Olives · Connected Route",
    color: "#12b76a",
    count: 12,
    fly: [35.238, 31.778, 6200],
    pinFlyAlt: 2600,
    episodes: "Bruce Gore: Gospel of Matthew, Mark, Luke & John — Passion & Resurrection",
    desc: "12 dated pins in exact day-by-day order across Jerusalem with a connecting Passion Week route polyline: from Mary's anointing at Bethany and Palm Sunday through the Upper Room, Gethsemane, Caiaphas, Pilate, Golgotha (Passover, AD 31; Dan 9:26–27), Resurrection Morning, Emmaus Road, and the Ascension."
  };

  Object.keys(LAYERS).forEach(function (k) {
    if (!REG.layers.some(function (x) { return x.key === k; })) {
      var L = LAYERS[k];
      REG.layers.push({
        key: k,
        name: L.name,
        group: GROUP,
        sub: L.sub,
        kind: KIND,
        color: L.color,
        count: L.count,
        desc: L.desc,
        credit: CREDIT
      });
    }
  });

  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function P(id, short, lat, lon, color, name, date, place, sRef, sQuote, sNote, hText, witnesses, opts) {
    var o = opts || {};
    return {
      id: id, short: short, lat: lat, lon: lon, color: color,
      name: name, date: date, place: place,
      sRef: sRef, sQuote: sQuote, sNote: sNote,
      hText: hText, witnesses: witnesses,
      yearSort: o.yearSort || 28,
      eraLabel: o.eraLabel || "Galilean & Judean Ministry",
      labelOffset: o.labelOffset || null,
      labelH: o.labelH || "CENTER",
      labelV: o.labelV || "BOTTOM",
      flyAlt: o.flyAlt || null
    };
  }

  var PINS = {};

  PINS[K_MP] = [
    P("cana-wedding", "Cana · First Sign", 32.7469, 35.3391, C_GAL,
      "Cana of Galilee — Water Turned to Wine & Royal Official's Son", "AD 27",
      "Cana (Khirbet Qana / Kafr Kanna), Lower Galilee",
      "John 2:1–11; 4:46–54",
      "“This beginning of miracles did Jesus in Cana of Galilee, and manifested forth his glory; and his disciples believed on him.” (John 2:11)",
      "Six stone waterpots of Jewish purification were filled to the brim and turned into choice wine—signaling the arrival of the Messianic banquet and the New Covenant.",
      "Shortly after His baptism in AD 27, Jesus attended a wedding in Cana with His mother and first disciples. Later in AD 27–28, from Cana He healed a royal official's dying son in Capernaum twenty miles away by His spoken word alone, showing His authority was not bound by distance.",
      "John 2:1–11; 4:46–54; Bruce Gore, Gospel of John",
      { yearSort: 27.1, eraLabel: "Early Ministry (AD 27)" }),

    P("sychar-jacobs-well", "Sychar · Jacob's Well", 32.2094, 35.2853, C_SAM,
      "Sychar / Jacob's Well — Samaritan Woman & Living Water", "AD 27",
      "Sychar, foot of Mount Gerizim, Samaria",
      "John 4:1–42",
      "“Whosoever drinketh of the water that I shall give him shall never thirst... I that speak unto thee am he.” (John 4:14, 26)",
      "Jesus intentionally passed through Samaria, crossing ethnic and ceremonial barriers to offer living water and worship 'in spirit and in truth.'",
      "Resting at Jacob's deep limestone well near Mount Gerizim around midday, Jesus revealed the Samaritan woman's life history and openly declared His Messiahship to her. Many Samaritans came out from Sychar and confessed Him as 'the Saviour of the world.'",
      "John 4:1–42; Bruce Gore, Gospel of John",
      { yearSort: 27.2, eraLabel: "Early Ministry (AD 27)" }),

    P("capernaum-hq", "Capernaum · Ministry HQ", 32.8803, 35.5753, C_GAL,
      "Capernaum — Synagogue Deliverance, Peter's Mother-in-Law & Paralytic", "AD 27–28",
      "Capernaum, north shore of the Sea of Galilee",
      "Mark 1:21–34; 2:1–12; Matt 8:5–17",
      "“What thing is this? what new doctrine is this? for with authority commandeth he even the unclean spirits, and they do obey him.” (Mark 1:27)",
      "Capernaum became Jesus's 'own city' and Galilean base, where His authority over demons, sickness, and sin was demonstrated publicly.",
      "In the basalt synagogue beneath today's later white limestone ruins, Jesus cast out an unclean spirit on the Sabbath, healed Peter's mother-in-law in a nearby courtyard house, healed the Roman centurion's servant, and forgave and healed the paralytic lowered through the roof.",
      "Mark 1–2; Matthew 8–9; Bruce Gore, Gospel of Mark",
      { yearSort: 27.8, eraLabel: "Galilean Ministry (AD 27–29)", labelOffset: [16, -18], labelH: "LEFT" }),

    P("mount-beatitudes", "Mount of Beatitudes", 32.8808, 35.5558, C_GAL,
      "Mount of Beatitudes — Sermon on the Mount & Two Builders", "AD 28",
      "Hillside above Tabgha & Capernaum, Galilee",
      "Matthew 5:1–7:29; Luke 6:20–49",
      "“Therefore whosoever heareth these sayings of mine, and doeth them, I will liken him unto a wise man, which built his house upon a rock.” (Matt 7:24)",
      "Jesus expounded the true righteousness of the Law from the heart, teaching the Beatitudes, the Lord's Prayer, and the parable of the Wise and Foolish Builders.",
      "Overlooking the natural amphitheater of the northwest Sea of Galilee, Jesus taught His disciples and crowds from Galilee, Judea, and the Decapolis, concluding with the contrast between a house founded on bedrock and one swept away on sand.",
      "Matthew 5–7; Luke 6; Bruce Gore, Gospel of Matthew",
      { yearSort: 28.0, eraLabel: "Galilean Ministry (AD 27–29)", labelOffset: [-16, -18], labelH: "RIGHT" }),

    P("cove-sower", "Cove of the Sower · Parables", 32.8744, 35.5625, C_GAL,
      "Cove of the Sower — Kingdom Parables from the Boat", "AD 28",
      "Northwest shore of the Sea of Galilee near Capernaum",
      "Matthew 13:1–52; Mark 4:1–34",
      "“Behold, a sower went forth to sow... He that hath ears to hear, let him hear.” (Matt 13:3, 9)",
      "Speaking in parables both revealed Kingdom mysteries to receptive disciples and fulfilled Isaiah's warning to hardened listeners.",
      "Seated in a fishing boat just offshore where water carries a speaker's voice clearly up the natural slope, Jesus delivered seven Kingdom parables: the Sower and Four Soils, Wheat and Tares, Mustard Seed, Leaven, Hidden Treasure, Pearl of Great Price, and the Dragnet.",
      "Matthew 13; Mark 4; Bruce Gore, Gospel of Mark & Matthew",
      { yearSort: 28.2, eraLabel: "Galilean Ministry (AD 27–29)", labelOffset: [0, 18], labelV: "TOP" }),

    P("nain-widow", "Nain · Widow's Son", 32.6306, 35.3478, C_GAL,
      "Nain — Raising of the Widow's Only Son", "AD 28",
      "Nain, north slope of the Hill of Moreh, Jezreel Valley",
      "Luke 7:11–17",
      "“Young man, I say unto thee, Arise. And he that was dead sat up, and began to speak. And he delivered him to his mother.” (Luke 7:14–15)",
      "Moved with compassion, Jesus touched the funeral bier—instead of becoming ceremonially unclean, His life overcame death itself.",
      "Just across the hill from Shunem where Elisha had raised a boy centuries earlier, Jesus met a funeral procession at the gate of Nain. Raising the widow's only son spread word across all Judea that 'a great prophet is risen up among us.'",
      "Luke 7:11–17; Bruce Gore, Gospel of Luke",
      { yearSort: 28.3, eraLabel: "Galilean Ministry (AD 27–29)" }),

    P("sea-galilee-storm", "Sea of Galilee · Storm & Water", 32.8250, 35.5950, C_GAL,
      "Sea of Galilee — Calming the Storm & Walking on Water", "AD 28–29",
      "Sea of Galilee (Lake Kinneret), 690 ft below sea level",
      "Mark 4:35–41; Matthew 14:22–33",
      "“Peace, be still. And the wind ceased, and there was a great calm... What manner of man is this, that even the wind and the sea obey him!” (Mark 4:39, 41)",
      "In Old Testament Scripture, only YHWH treads upon the waves and stills the roaring sea (Job 9:8; Ps 89:9; 107:29).",
      "Cold winds funneling through the Golan gorges trigger sudden, violent squalls on the Sea of Galilee. First Jesus stilled a tempest from the stern of the boat; later, after feeding the 5,000, He walked across the wind-whipped water at the fourth watch of the night and rescued Peter.",
      "Mark 4:35–41; Matthew 14:22–33; Bruce Gore, Gospel of Mark",
      { yearSort: 28.4, eraLabel: "Galilean Ministry (AD 27–29)" }),

    P("kursi-legion", "Kursi / Gadara · Legion", 32.8258, 35.6497, C_GAL,
      "Kursi / Gadara (Decapolis) — Deliverance of the Demoniac (Legion)", "AD 28",
      "Eastern shore of the Sea of Galilee (Gergesa / Kursi), Decapolis",
      "Mark 5:1–20; Luke 8:26–39",
      "“Go home to thy friends, and tell them how great things the Lord hath done for thee, and hath had compassion on thee.” (Mark 5:19)",
      "Crossing into Gentile Decapolis territory, Jesus cast out a 'Legion' of unclean spirits and sent the restored man as the first missionary to the ten Greek cities.",
      "At the steep shoreline cliffs of Kursi—the only site on the eastern shore with a sharp drop directly into the water near ancient tombs—the delivered man was found clothed and in his right mind, and he proclaimed Jesus throughout the Decapolis.",
      "Mark 5:1–20; Luke 8:26–39; Bruce Gore, Gospel of Mark",
      { yearSort: 28.5, eraLabel: "Galilean Ministry (AD 27–29)", labelOffset: [16, 0], labelH: "LEFT" }),

    P("bethesda-pool", "Bethesda · 38-Year Paralytic", 31.7814, 35.2361, C_JUD,
      "Pool of Bethesda (Jerusalem) — Healing the 38-Year Paralytic", "AD 28–29",
      "Sheep Gate, north of the Temple Mount, Jerusalem",
      "John 5:1–18",
      "“Rise, take up thy bed, and walk. And immediately the man was made whole... My Father worketh hitherto, and I work.” (John 5:8–9, 17)",
      "Healing on the Sabbath and calling God His own Father provoked the first explicit Jerusalem confrontation over Jesus's divine identity.",
      "Archaeologists excavated the twin five-porticoed Bethesda reservoirs exactly as John 5:2 describes. By healing an invalid of 38 years without the pool's waters, Jesus declared that the Son gives life and executes judgment equally with the Father.",
      "John 5:1–18; Bruce Gore, Gospel of John",
      { yearSort: 28.7, eraLabel: "Judean Feast Signs (AD 28–30)", labelOffset: [0, -18] }),

    P("tabgha-5000", "Tabgha / Bethsaida · 5,000", 32.8732, 35.5494, C_GAL,
      "Tabgha / Bethsaida Plain — Feeding the 5,000 & Bread of Life", "AD 29",
      "North shore near Bethsaida & Tabgha, Galilee",
      "John 6:1–59; Mark 6:30–44",
      "“I am the bread of life: he that cometh to me shall never hunger; and he that believeth on me shall never thirst.” (John 6:35)",
      "The only miracle outside the Resurrection recorded in all four Gospels, echoing Moses's manna in the wilderness and pointing to Christ Himself.",
      "Near Passover of AD 29, Jesus blessed five barley loaves and two small fish to feed 5,000 men plus women and children, with twelve baskets remaining. The next day in Capernaum He preached the Bread of Life discourse, testing who followed Him for truth rather than earthly bread.",
      "Matthew 14; Mark 6; Luke 9; John 6; Bruce Gore, Gospel of John",
      { yearSort: 29.1, eraLabel: "Galilean Ministry (AD 27–29)", labelOffset: [-16, 12], labelH: "RIGHT" }),

    P("caesarea-philippi", "Caesarea Philippi · Confession", 33.2481, 35.6942, C_GAL,
      "Caesarea Philippi — Peter's Confession & Keys of the Kingdom", "AD 29",
      "Banias (Paneas), base of Mount Hermon, northern Galilee",
      "Matthew 16:13–20; Mark 8:27–30",
      "“Thou art the Christ, the Son of the living God... upon this rock I will build my church; and the gates of hell shall not prevail against it.” (Matt 16:16, 18)",
      "At the watershed midpoint of the Gospels, Peter confessed Jesus's Messiahship and Jesus began explicitly foretelling His death and resurrection.",
      "Before the towering limestone cliff and pagan grotto of Pan—locally regarded as a gateway to the underworld—Jesus asked, 'Whom say ye that I am?' From this turning point forward, He steadfastly set His face toward Jerusalem.",
      "Matthew 16:13–23; Mark 8:27–33; Bruce Gore, Gospel of Mark",
      { yearSort: 29.4, eraLabel: "Later Ministry (AD 29–30)" }),

    P("transfiguration", "Mount Tabor / Hermon · Transfiguration", 32.6872, 35.3906, C_GAL,
      "Mount Tabor / Mount Hermon — The Transfiguration", "AD 29",
      "High mountain in Galilee (traditional Mount Tabor; some place on Mount Hermon)",
      "Matthew 17:1–9; Luke 9:28–36",
      "“This is my beloved Son, in whom I am well pleased; hear ye him.” (Matt 17:5)",
      "Peter, James, and John beheld Christ's veiled divine glory alongside Moses (the Law) and Elijah (the Prophets), who spoke of His coming 'exodus' (decease) at Jerusalem.",
      "Six days after Peter's confession, Jesus's face shone like the sun and His garments became radiant white. The Father's voice from the Shekinah cloud confirmed that Jesus fulfills and surpasses both Law and Prophets.",
      "Matthew 17:1–9; Mark 9:2–10; Luke 9:28–36; Bruce Gore, Gospel of Luke",
      { yearSort: 29.5, eraLabel: "Later Ministry (AD 29–30)" }),

    P("siloam-blind", "Pool of Siloam · Man Born Blind", 31.7706, 35.2350, C_JUD,
      "Pool of Siloam (Jerusalem) — Healing the Man Born Blind", "AD 29–30",
      "Southern tip of the City of David, Jerusalem",
      "John 9:1–41",
      "“As long as I am in the world, I am the light of the world... one thing I know, that, whereas I was blind, now I see.” (John 9:5, 25)",
      "Giving sight to one born blind was a distinct Messianic sign (Isa 35:5), exposing the spiritual blindness of unbelieving leaders.",
      "During the Feast of Tabernacles, Jesus anointed the blind man's eyes with clay and sent him to wash in the Pool of Siloam—whose broad First-Century stepped plaza was uncovered by archaeologists in 2004. The healed man boldly testified before the Pharisees and worshiped Jesus.",
      "John 9:1–41; Bruce Gore, Gospel of John",
      { yearSort: 29.8, eraLabel: "Judean Feast Signs (AD 28–30)", labelOffset: [0, 18], labelV: "TOP" }),

    P("good-samaritan-road", "Jerusalem–Jericho Road · Good Samaritan", 31.8380, 35.3520, C_JUD,
      "Jerusalem–Jericho Ascent (Wadi Qelt) — Parable of the Good Samaritan", "AD 30",
      "Ascent of Adummim (Wadi Qelt), Judean Wilderness",
      "Luke 10:25–37",
      "“Which now of these three, thinkest thou, was neighbour unto him that fell among the thieves? And he said, He that shewed mercy on him.” (Luke 10:36–37)",
      "Answering a lawyer's question 'Who is my neighbor?', Jesus shattered ethnic prejudice and defined covenant love by costly mercy.",
      "The 17-mile desert road drops over 3,300 feet from Jerusalem to Jericho through desolate limestone gorges notorious for robbers—called the 'Way of Blood' in antiquity. Priest and Levite passed by, while a despised Samaritan bound the wounded man's wounds and paid for his care.",
      "Luke 10:25–37; Bruce Gore, Gospel of Luke",
      { yearSort: 30.1, eraLabel: "Judean & Perean Ministry (AD 30–31)" }),

    P("perea-prodigal", "Perea · Prodigal Son & Lost", 32.0200, 35.6200, C_PER,
      "Perea (East of Jordan) — Parables of the Lost Sheep, Coin & Prodigal Son", "AD 30",
      "Perea, east of the Jordan River",
      "Luke 15:1–32; 16:19–31; 18:9–14",
      "“For this my son was dead, and is alive again; he was lost, and is found. And they began to be merry.” (Luke 15:24)",
      "Luke's great Perean travel section preserves Jesus's most beloved parables of grace, repentance, and humility.",
      "While ministering east of the Jordan in Perea, Jesus answered murmuring scribes with the triad of the Lost Sheep, Lost Coin, and Prodigal Son—alongside the Rich Man and Lazarus and the Pharisee and the Tax Collector—revealing heaven's joy over one sinner who repents.",
      "Luke 15–18; Bruce Gore, Gospel of Luke",
      { yearSort: 30.4, eraLabel: "Judean & Perean Ministry (AD 30–31)" }),

    P("bethany-lazarus", "Bethany · Raising of Lazarus", 31.7717, 35.2614, C_JUD,
      "Bethany — Raising of Lazarus (“I Am the Resurrection and the Life”)", "AD 30–31",
      "Bethany (al-Eizariya), east slope of the Mount of Olives",
      "John 11:1–53",
      "“I am the resurrection, and the life: he that believeth in me, though he were dead, yet shall he live... Lazarus, come forth.” (John 11:25, 43)",
      "Jesus's seventh and climactic sign in John's Gospel proved His absolute sovereignty over death and directly triggered the Sanhedrin's plot to kill Him.",
      "Two miles east of Jerusalem, Lazarus had lain in a rock-cut tomb for four days. After weeping with Mary and Martha, Jesus commanded the stone rolled away and called Lazarus out alive, causing many Jews to believe in Him just weeks before Passover of AD 31.",
      "John 11:1–53; Bruce Gore, Gospel of John",
      { yearSort: 30.8, eraLabel: "Judean & Perean Ministry (AD 30–31)", labelOffset: [16, 0], labelH: "LEFT" }),

    P("jericho-bartimaeus", "Jericho · Bartimaeus & Zacchaeus", 31.8560, 35.4444, C_JUD,
      "Jericho — Blind Bartimaeus & Zacchaeus the Tax Collector", "AD 31",
      "Herodian Jericho, Jordan Valley",
      "Mark 10:46–52; Luke 19:1–10",
      "“For the Son of man is come to seek and to save that which was lost.” (Luke 19:10)",
      "On His final ascent to Jerusalem for Passover AD 31, Jesus healed blind Bartimaeus ('Son of David, have mercy on me') and brought salvation to Zacchaeus's house.",
      "Passing through the oasis city of Jericho with Passover pilgrims, Jesus restored Bartimaeus's sight, called chief tax collector Zacchaeus down from a sycamore-fig tree, and delivered the Parable of the Ten Minas (Luke 19:11–27) before climbing the road to Bethany.",
      "Mark 10:46–52; Luke 19:1–27; Bruce Gore, Gospel of Luke",
      { yearSort: 31.05, eraLabel: "Final Ascent to Jerusalem (AD 31)" }),

    P("olives-parables", "Mount of Olives · Kingdom Parables", 31.7785, 35.2455, C_JUD,
      "Mount of Olives — Ten Virgins, Talents & Sheep and Goats", "AD 31",
      "Mount of Olives overlooking the Temple Mount, Jerusalem",
      "Matthew 25:1–46",
      "“Watch therefore, for ye know neither the day nor the hour wherein the Son of man cometh.” (Matt 25:13)",
      "Jesus's closing Kingdom parables summon disciples to readiness, faithful stewardship of every gift, and active mercy until the King returns.",
      "Seated on the Mount of Olives opposite the Temple during Passion Week of AD 31, Jesus concluded His Olivet Discourse with three sobering judgment parables: the Ten Virgins, the Talents, and the separation of the Sheep and the Goats.",
      "Matthew 25:1–46; Bruce Gore, Gospel of Matthew",
      { yearSort: 31.15, eraLabel: "Passion Week Parables (AD 31)", labelOffset: [16, -14], labelH: "LEFT" })
  ];

  PINS[K_PW] = [
    P("pw-bethany-anointing", "1. Bethany · Anointing", 31.7717, 35.2614, C_PAS,
      "Bethany — Anointing by Mary (6 Days Before Passover)", "AD 31 · 6 Days Before Passover",
      "Bethany, eastern slope of the Mount of Olives",
      "John 12:1–8; Matthew 26:6–13",
      "“Let her alone: against the day of my burying hath she kept this.” (John 12:7)",
      "Mary poured a pound of costly pure spikenard over Jesus's feet and head—an act of extravagant devotion that Jesus linked directly to His burial.",
      "Six days before Passover in AD 31, Jesus dined at Bethany with Lazarus, Martha, and Mary. Judas Iscariot objected to the 'waste' of 300 denarii—a year's wages—exposing the greed that soon led him to betray Jesus for thirty pieces of silver.",
      "John 12:1–8; Matthew 26:6–13; Mark 14:3–9; Bruce Gore, Gospel of John",
      { yearSort: 31.20, eraLabel: "Passion Week (AD 31)", labelOffset: [14, 0], labelH: "LEFT", flyAlt: 2600 }),

    P("pw-triumphal-entry", "2. Bethphage · Palm Sunday", 31.7772, 35.2508, C_PAS,
      "Bethphage → Eastern Gate — Triumphal Entry (Palm Sunday)", "AD 31 · Palm Sunday",
      "Bethphage over the Mount of Olives to the Eastern Gate",
      "Matthew 21:1–11; Zechariah 9:9; Luke 19:28–44",
      "“Hosanna to the Son of David: Blessed is he that cometh in the name of the Lord; Hosanna in the highest.” (Matt 21:9)",
      "Riding a young donkey colt down the Mount of Olives fulfilled Zechariah 9:9 to the letter as crowds waved palm branches and spread cloaks.",
      "As Passover pilgrims hailed Him as King, Jesus paused overlooking the city and wept over Jerusalem's coming destruction (Luke 19:41–44), declaring they did not recognize 'the time of thy visitation'—fulfilling Daniel 9:25's Messianic arrival.",
      "Matthew 21:1–11; Luke 19:28–44; Bruce Gore, Gospel of Luke",
      { yearSort: 31.21, eraLabel: "Passion Week (AD 31)", labelOffset: [14, -14], labelH: "LEFT", flyAlt: 2600 }),

    P("pw-temple-cleansing", "3. Temple Mount · Cleansing", 31.7781, 35.2354, C_PAS,
      "Temple Mount — Cleansing of the Temple & Fig Tree (Monday)", "AD 31 · Monday",
      "Court of the Gentiles, Second Temple Mount, Jerusalem",
      "Mark 11:12–19; Isaiah 56:7; Jeremiah 7:11",
      "“Is it not written, My house shall be called of all nations the house of prayer? but ye have made it a den of thieves.” (Mark 11:17)",
      "Cursing the barren leafy fig tree and driving out the moneychangers enacted prophetic judgment on outward religion devoid of spiritual fruit.",
      "Walking from Bethany on Monday morning, Jesus overturned the tables of the moneychangers and dove-sellers who had turned the Court of the Gentiles into a noisy market. He healed the blind and lame in the Temple while the chief priests sought how to destroy Him.",
      "Mark 11:12–19; Matthew 21:12–19; Bruce Gore, Gospel of Mark",
      { yearSort: 31.22, eraLabel: "Passion Week (AD 31)", labelOffset: [0, -16], flyAlt: 2400 }),

    P("pw-olivet-discourse", "4. Temple & Olives · Debates & Olivet", 31.7779, 35.2442, C_PAS,
      "Temple Courts & Mount of Olives — Authority Debates & Olivet Discourse (Tuesday)", "AD 31 · Tuesday",
      "Temple Courts & western slope of the Mount of Olives",
      "Matthew 21:23–25:46; Mark 13:1–37",
      "“Render therefore unto Caesar the things which are Caesar's; and unto God the things that are God's... Heaven and earth shall pass away, but my words shall not pass away.” (Matt 22:21; 24:35)",
      "Jesus silenced every trap set by Pharisees, Sadducees, and Herodians, pronounced seven woes on hypocrisy, praised the poor widow's two mites, and delivered the Olivet Discourse.",
      "Sitting on the Mount of Olives opposite Herod's gleaming Temple, Jesus foretold the Temple's complete demolition ('not one stone upon another,' fulfilled in AD 70) and the signs of His glorious Second Coming.",
      "Matthew 21–25; Mark 12–13; Luke 20–21; Bruce Gore, Gospel of Mark & Matthew",
      { yearSort: 31.23, eraLabel: "Passion Week (AD 31)", labelOffset: [14, 10], labelH: "LEFT", flyAlt: 2400 }),

    P("pw-upper-room", "5. Upper Room · Last Supper", 31.7719, 35.2290, C_PAS,
      "Upper Room (Mount Zion) — Last Supper & New Covenant (Passover Eve)", "AD 31 · Passover Eve",
      "Southwest Hill (Mount Zion), Jerusalem",
      "Luke 22:7–38; John 13:1–17:26; 1 Corinthians 11:23–26",
      "“This cup is the new testament in my blood, which is shed for you.” (Luke 22:20)",
      "Jesus washed His disciples' feet, instituted the Lord's Supper as the fulfillment of Passover, promised the Holy Spirit (John 14–16), and prayed His High Priestly Prayer (John 17).",
      "In a large furnished upper room on Mount Zion, Jesus shared the Passover meal with the Twelve, identified Judas as His betrayer, and established the memorial of His broken body and shed blood before singing a hymn (the Hallel, Ps 113–118) and walking out toward the Kidron Valley.",
      "Luke 22:7–38; John 13–17; Bruce Gore, Gospel of John",
      { yearSort: 31.24, eraLabel: "Passion Week (AD 31)", labelOffset: [-14, 14], labelH: "RIGHT", flyAlt: 2400 }),

    P("pw-gethsemane", "6. Gethsemane · Agony & Arrest", 31.7793, 35.2396, C_PAS,
      "Garden of Gethsemane (Kidron Valley) — Agony, Betrayal & Arrest", "AD 31 · Night",
      "Gethsemane ('Oil Press'), foot of the Mount of Olives",
      "Matthew 26:36–56; Luke 22:39–53",
      "“O my Father, if this cup may not pass away from me, except I drink it, thy will be done.” (Matt 26:42)",
      "In the olive press of Gethsemane, Jesus surrendered wholly to the Father's will to bear the sin of the world, sweating as it were great drops of blood.",
      "While Peter, James, and John slept, Judas arrived with temple guards and a Roman cohort carrying torches and swords. Judas betrayed Him with a kiss; Jesus healed the high priest's servant Malchus's severed ear and yielded Himself voluntarily so the Scriptures would be fulfilled.",
      "Matthew 26:36–56; Luke 22:39–53; John 18:1–11; Bruce Gore, Gospel of Mark",
      { yearSort: 31.25, eraLabel: "Passion Week (AD 31)", labelOffset: [12, -16], labelH: "LEFT", flyAlt: 2200 }),

    P("pw-caiaphas", "7. House of Caiaphas · Sanhedrin", 31.7732, 35.2328, C_PAS,
      "House of Caiaphas — Sanhedrin Trial & Peter's Denial", "AD 31 · Pre-Dawn",
      "Upper City / Mount Zion, Jerusalem",
      "Matthew 26:57–75; John 18:12–27",
      "“Hereafter shall ye see the Son of man sitting on the right hand of power, and coming in the clouds of heaven.” (Matt 26:64)",
      "Questioned first before Annas and then Caiaphas and the Sanhedrin at night, Jesus affirmed under oath that He is the Christ, quoting Daniel 7:13 and Psalm 110:1.",
      "Caiaphas tore his robes and charged Him with blasphemy. Outside in the courtyard by a charcoal fire, Peter denied knowing Jesus three times before the rooster crowed, then went out and wept bitterly as the Lord turned and looked at him.",
      "Matthew 26:57–75; Luke 22:54–71; Bruce Gore, Gospel of Luke",
      { yearSort: 31.26, eraLabel: "Passion Week (AD 31)", labelOffset: [14, 14], labelH: "LEFT", flyAlt: 2200 }),

    P("pw-pilate", "8. Praetorium · Pilate & Herod", 31.7805, 35.2345, C_PAS,
      "Antonia Fortress / Herod's Praetorium — Trial Before Pilate & Herod Antipas", "AD 31 · Morning",
      "Antonia Fortress (north of Temple) / Herod's Palace Praetorium, Jerusalem",
      "Luke 23:1–25; John 18:28–19:16",
      "“I find in him no fault at all... Behold the man!” (John 18:38; 19:5)",
      "Three times the Roman prefect Pontius Pilate declared Jesus innocent—confirming the spotless Passover Lamb—yet yielded to political pressure.",
      "Bound at dawn, Jesus was brought to Pilate, briefly sent to Herod Antipas who mocked Him, scourged by Roman soldiers, crowned with thorns, and condemned while the crowd demanded the release of Barabbas.",
      "Luke 23:1–25; John 18:28–19:16; Bruce Gore, Gospel of John",
      { yearSort: 31.27, eraLabel: "Passion Week (AD 31)", labelOffset: [0, -18], flyAlt: 2200 }),

    P("pw-golgotha", "9. Golgotha · Crucifixion", 31.7785, 35.2296, C_PAS,
      "Via Dolorosa → Golgotha (Calvary) — Crucifixion & Temple Veil Torn", "AD 31 · Passover",
      "Golgotha ('Place of a Skull'), outside the city wall, Jerusalem",
      "Matthew 27:33–54; John 19:17–30; Daniel 9:26–27",
      "“It is finished: and he bowed his head, and gave up the ghost. And, behold, the veil of the temple was rent in twain from the top to the bottom.” (John 19:30; Matt 27:51)",
      "Crucified at Passover in AD 31—'in the midst of the week' (Dan 9:26–27)—Christ bore the penalty of sin and tore open direct access to God.",
      "Simon of Cyrene carried His cross along the route outside the wall. Crucified between two thieves from the third hour (9 AM) to the ninth hour (3 PM), darkness covered the land from noon to three. As Jesus cried 'It is finished' (Tetelestai—paid in full), the massive Temple veil tore from top to bottom and the Roman centurion confessed, 'Truly this was the Son of God.'",
      "Matthew 27:33–54; John 19:17–37; Daniel 9:26–27; Bruce Gore, Gospel of Mark & John",
      { yearSort: 31.28, eraLabel: "Crucifixion & Resurrection (AD 31)", labelOffset: [-14, 0], labelH: "RIGHT", flyAlt: 2200 }),

    P("pw-resurrection", "10. Empty Tomb · Resurrection", 31.7839, 35.2301, C_RES,
      "Garden Tomb / Holy Sepulchre — Burial & Resurrection Morning (Firstfruits)", "AD 31 · Firstfruits Morning",
      "Rock-cut garden tomb outside Jerusalem's northern wall",
      "Matthew 28:1–10; John 20:1–18; 1 Corinthians 15:20",
      "“He is not here: for he is risen, as he said. Come, see the place where the Lord lay.” (Matt 28:6)",
      "Joseph of Arimathea and Nicodemus laid Jesus in a new rock-cut tomb; on the third day—the Feast of Firstfruits—He rose bodily from the dead.",
      "Early on the first day of the week, an earthquake rolled back the sealed stone. Mary Magdalene and the women found the tomb empty, angels announced His resurrection, Peter and John saw the folded linen wrappings, and the risen Christ appeared first to Mary Magdalene.",
      "Matthew 28:1–10; John 20:1–18; 1 Corinthians 15:3–8, 20; Bruce Gore, Gospel of John",
      { yearSort: 31.30, eraLabel: "Crucifixion & Resurrection (AD 31)", labelOffset: [-14, -14], labelH: "RIGHT", flyAlt: 2400 }),

    P("pw-emmaus", "11. Emmaus Road · Risen Christ", 31.8390, 35.1580, C_RES,
      "Emmaus Road — Risen Christ Explains Moses & the Prophets", "AD 31 · Resurrection Afternoon",
      "Road from Jerusalem to Emmaus (~7 miles northwest)",
      "Luke 24:13–35",
      "“And beginning at Moses and all the prophets, he expounded unto them in all the scriptures the things concerning himself.” (Luke 24:27)",
      "The entire Old Testament—Law, Prophets, and Psalms—points to a suffering and rising Messiah.",
      "On Resurrection afternoon, two downcast disciples walking to Emmaus were joined by the risen Jesus, whom they did not recognize until He broke bread with them at table. With hearts burning within them, they hurried back to Jerusalem to report, 'The Lord is risen indeed!'",
      "Luke 24:13–35; Bruce Gore, Gospel of Luke",
      { yearSort: 31.31, eraLabel: "Crucifixion & Resurrection (AD 31)", labelOffset: [-14, -12], labelH: "RIGHT", flyAlt: 16000 }),

    P("pw-ascension", "12. Mount of Olives · Ascension", 31.7764, 35.2478, C_ASC,
      "Mount of Olives (Bethany) — Great Commission & Ascension (40 Days Later)", "AD 31 · 40 Days Later",
      "Mount of Olives near Bethany, east of Jerusalem",
      "Acts 1:8–12; Luke 24:50–53; Matthew 28:18–20",
      "“Ye shall be witnesses unto me both in Jerusalem, and in all Judaea, and in Samaria, and unto the uttermost part of the earth... this same Jesus, which is taken up from you into heaven, shall so come in like manner.” (Acts 1:8, 11)",
      "After forty days of infallible proofs and commissioning His disciples to disciple all nations, Jesus ascended in a cloud to the Father's right hand.",
      "Leading His disciples out as far as Bethany on the Mount of Olives, Jesus lifted His hands to bless them and was taken up into heaven. Two angels promised His personal, visible return to this very mountain (Zech 14:4), and the disciples returned to Jerusalem with great joy to await Pentecost.",
      "Acts 1:1–12; Luke 24:50–53; Matthew 28:18–20; Bruce Gore, Gospel of Luke",
      { yearSort: 31.40, eraLabel: "Ascension (AD 31)", labelOffset: [14, 14], labelH: "LEFT", flyAlt: 3200 })
  ];

  // Connecting route polyline through Jerusalem for Passion Week
  var ROUTES = {};
  ROUTES[K_PW] = [
    {
      label: "Passion Week Route in Jerusalem (AD 31)",
      color: "#ef4444",
      path: [
        [31.7717, 35.2614], // 1. Bethany
        [31.7772, 35.2508], // 2. Bethphage / Mount of Olives
        [31.7781, 35.2354], // 3. Temple Mount
        [31.7779, 35.2442], // 4. Mount of Olives (Olivet Discourse)
        [31.7719, 35.2290], // 5. Upper Room
        [31.7793, 35.2396], // 6. Gethsemane
        [31.7732, 35.2328], // 7. House of Caiaphas
        [31.7805, 35.2345], // 8. Praetorium / Antonia
        [31.7785, 35.2296], // 9. Golgotha
        [31.7839, 35.2301]  // 10. Empty Tomb
      ]
    },
    {
      label: "Resurrection Appearances: Tomb → Emmaus → Mount of Olives",
      color: "#22c55e",
      dashed: true,
      path: [
        [31.7839, 35.2301], // 10. Empty Tomb
        [31.8390, 35.1580], // 11. Emmaus Road
        [31.7764, 35.2478]  // 12. Mount of Olives (Ascension)
      ]
    }
  ];

  var pinIndex = {};
  Object.keys(PINS).forEach(function (k) {
    PINS[k].forEach(function (p, i) {
      p.layerKey = k;
      p.n = i + 1;
      pinIndex[k + "|" + p.id] = p;
    });
  });

  function compareHtml(p) {
    var out = [];
    out.push('<div class="bg-compare">');
    out.push('<div class="bg-box bg-scripture"><div class="bg-box-title">&#128220; Gospel Scripture &amp; Theology</div><div class="bg-ref">' + esc(p.sRef) + '</div><div class="bg-quote">' + esc(p.sQuote) + '</div>' + (p.sNote ? '<div class="bg-note">' + esc(p.sNote) + '</div>' : "") + '</div>');
    out.push('<div class="bg-box bg-history"><div class="bg-box-title">&#127963; Historical &amp; Geographic Setting</div><div class="bg-hdate">' + esc(p.date) + '</div><div class="bg-htext">' + esc(p.hText) + '</div><div class="bg-wit"><b>Sources:</b> ' + esc(p.witnesses) + '</div></div>');
    out.push('</div>');
    return out.join("");
  }

  function legendHtml(k) {
    if (k === K_PW) {
      return '<div class="bg-legend">' +
        '<span><i class="bg-dot" style="background:' + C_PAS + '"></i>Passion Week (AD 31)</span>' +
        '<span><i class="bg-dot" style="background:' + C_RES + '"></i>Resurrection &amp; Emmaus</span>' +
        '<span><i class="bg-dot" style="background:' + C_ASC + '"></i>Ascension</span>' +
        '<span><i class="bg-line" style="background:#ef4444"></i>Jerusalem Route</span>' +
        '</div>';
    }
    return '<div class="bg-legend">' +
      '<span><i class="bg-dot" style="background:' + C_GAL + '"></i>Galilee &amp; Decapolis</span>' +
      '<span><i class="bg-dot" style="background:' + C_SAM + '"></i>Samaria</span>' +
      '<span><i class="bg-dot" style="background:' + C_PER + '"></i>Perea</span>' +
      '<span><i class="bg-dot" style="background:' + C_JUD + '"></i>Judea &amp; Jerusalem</span>' +
      '</div>';
  }

  // GS-302: Will's original Batch 1 illustrations (copyright-free), via the shared Bible Scene Pictures helper.
  function scenePicHtml(p) {
    var one = root.GsaBibleScenePicHtml;
    if (!one || !p) return "";
    var html = "";
    if (p.id === "tl-jordan-baptism") {
      // GS-306: Will's original Batch 2 illustration (copyright-free).
      html = one({ src: "jesus-baptism-jordan.jpg", title: "The Baptism of Jesus at the Jordan River \u00b7 AD 27",
        ref: "Matthew 3:13\u201317; Luke 3:21\u201322; Daniel 9:25",
        caption: "John baptized Jesus in the Jordan, and the heavens were opened: the Spirit of God descended like a dove and the voice from heaven said, \"This is my beloved Son, in whom I am well pleased.\" This begins the 70th week of Daniel 9." });
    }
    if (p.id === "mount-beatitudes") {
      // GS-306: Will's original Batch 2 illustration (copyright-free).
      html = one({ src: "sermon-on-the-mount-galilee.jpg", title: "The Sermon on the Mount Overlooking the Sea of Galilee",
        ref: "Matthew 5\u20137; Luke 6:20\u201349",
        caption: "Seeing the multitudes, Jesus went up into a mountain and taught His disciples the Beatitudes, the Lord's Prayer and the way of the Kingdom, ending with the wise man who built his house upon a rock." });
    }
    if (p.id === "pw-golgotha") {
      html = one({ src: "temple-veil-torn.jpg", title: "The Temple Veil Torn at the Crucifixion",
        ref: "Matthew 27:50\u201351; Hebrews 10:19\u201320",
        caption: "When Jesus gave up His spirit, the veil of the Temple was torn in two from the top to the bottom, opening the way into God's presence through His sacrifice." });
    }
    if (p.id === "pw-resurrection") {
      html = one({ src: "empty-tomb-resurrection.jpg", title: "Resurrection Morning \u00b7 The Empty Tomb",
        ref: "Matthew 28:1\u20136; Luke 24:1\u20136",
        caption: "At dawn on the first day of the week the stone was rolled away, and the angel said, \"He is not here: for he is risen, as he said.\"" });
    }
    // GS-309: Batches 3-5 scene pictures.
    if (root.GsaBibleScenesHtml && p.id) return (html || "") + root.GsaBibleScenesHtml("bg:" + p.id);
    return html;
  }

  function cardHtml(p) {
    var k = p.layerKey;
    var list = PINS[k] || [];
    var out = ['<div class="bg-card" data-bg-layer="' + esc(k) + '">'];
    out.push('<div class="bg-top"><span class="bg-step">Pin ' + p.n + ' of ' + list.length + '</span><span class="bg-date">' + esc(p.date) + '</span></div>');
    if (p.place) out.push('<div class="bg-place">' + esc(p.place) + '</div>');
    out.push(compareHtml(p));
    out.push(scenePicHtml(p));
    out.push('<div class="bg-nav">' + list.map(function (q) {
      return '<button type="button" class="bg-nav-btn' + (q.id === p.id ? " is-current" : "") + '" data-bg-jump="' + esc(k + "|" + q.id) + '" title="' + esc(q.name + " · " + q.date) + '">' + q.n + '</button>';
    }).join("") + '</div>');
    out.push(legendHtml(k));
    out.push('<span class="bg-credit">' + esc(LAYERS[k].episodes) + '. ' + esc(CREDIT) + '</span>');
    out.push('</div>');
    return out.join("");
  }

  function titleOf(p) { return p.name + " · " + p.date; }

  // Popup chrome: clean [fullscreen][minimize][close] header on #selected
  function ensureMinButton() {
    var card = document.getElementById("selected");
    if (!card || card.querySelector(".bg-pin-min")) return;
    var b = document.createElement("button");
    b.type = "button";
    b.className = "bg-pin-min";
    b.title = "Minimize";
    b.setAttribute("aria-label", "Minimize");
    b.innerHTML = "&minus;";
    b.addEventListener("click", function (ev) {
      ev.stopPropagation();
      var min = card.classList.toggle("bg-pin-minimized");
      b.innerHTML = min ? "+" : "&minus;";
      b.title = min ? "Restore" : "Minimize";
      b.setAttribute("aria-label", min ? "Restore" : "Minimize");
    });
    var close = card.querySelector("#selected-close");
    if (close) card.insertBefore(b, close);
    else card.appendChild(b);
  }

  function syncChrome() {
    var card = document.getElementById("selected");
    var body = document.getElementById("selected-body");
    if (!card || !body) return;
    var ours = !!body.querySelector(".bg-card") && !card.hidden;
    var btn = card.querySelector(".bg-pin-min");
    if (ours) {
      ensureMinButton();
      card.classList.add("bg-pin-open");
    } else {
      if (btn) btn.remove();
      card.classList.remove("bg-pin-open", "bg-pin-minimized");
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
    var c = body.querySelector(".bg-card");
    if (c && (!k || c.getAttribute("data-bg-layer") === k)) {
      card.hidden = true;
      card.classList.remove("is-open", "bg-pin-open", "bg-pin-minimized");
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

  function itemFor(key, p) {
    return {
      lat: p.lat, lon: p.lon, name: titleOf(p),
      bgId: p.id, bgLayer: key, xlKey: key, xl: true,
      layer: "xl:" + key, kind: LAYERS[key].name
    };
  }

  function drawPin(key, p) {
    var Cesium = root.Cesium;
    var item = itemFor(key, p);
    var col = Cesium.Color.fromCssColorString(p.color);
    var maxLabelDist = key === K_PW ? 8.0e4 : 6.0e5;
    var e = addEnt(key, {
      name: item.name,
      position: Cesium.Cartesian3.fromDegrees(p.lon, p.lat),
      point: {
        pixelSize: 12,
        color: col,
        outlineColor: Cesium.Color.WHITE,
        outlineWidth: 2,
        disableDepthTestDistance: Number.POSITIVE_INFINITY
      },
      label: {
        text: (key === K_PW ? p.short : (p.n + ". " + p.short)) + " (" + p.date + ")",
        font: "600 11px system-ui, sans-serif",
        fillColor: Cesium.Color.WHITE,
        outlineColor: Cesium.Color.BLACK,
        outlineWidth: 3,
        style: Cesium.LabelStyle.FILL_AND_OUTLINE,
        distanceDisplayCondition: new Cesium.DistanceDisplayCondition(0, maxLabelDist),
        pixelOffset: new Cesium.Cartesian2(p.labelOffset ? p.labelOffset[0] : 0, p.labelOffset ? p.labelOffset[1] : -18),
        horizontalOrigin: Cesium.HorizontalOrigin[p.labelH || "CENTER"],
        verticalOrigin: Cesium.VerticalOrigin[p.labelV || "BOTTOM"],
        disableDepthTestDistance: Number.POSITIVE_INFINITY,
        scaleByDistance: new Cesium.NearFarScalar(1.5e3, 1.0, maxLabelDist, 0.72)
      }
    });
    if (e) { e._xl = item; e._xlLabel = true; }
    addEnt(key, {
      position: Cesium.Cartesian3.fromDegrees(p.lon, p.lat),
      label: {
        text: String(p.n),
        font: "bold 11px system-ui, sans-serif",
        fillColor: Cesium.Color.WHITE,
        outlineColor: Cesium.Color.BLACK,
        outlineWidth: 3,
        style: Cesium.LabelStyle.FILL_AND_OUTLINE,
        pixelOffset: new Cesium.Cartesian2(0, -13),
        horizontalOrigin: Cesium.HorizontalOrigin.CENTER,
        verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
        disableDepthTestDistance: Number.POSITIVE_INFINITY,
        distanceDisplayCondition: new Cesium.DistanceDisplayCondition(maxLabelDist, 4.0e7)
      }
    });
  }

  function drawRoute(key, r) {
    var Cesium = root.Cesium;
    var flat = [];
    r.path.forEach(function (pt) { flat.push(pt[1], pt[0]); });
    var col = Cesium.Color.fromCssColorString(r.color).withAlpha(0.92);
    return addEnt(key, {
      name: r.label,
      polyline: {
        positions: Cesium.Cartesian3.fromDegreesArray(flat),
        width: 5,
        clampToGround: true,
        material: r.dashed
          ? new Cesium.PolylineDashMaterialProperty({ color: col, dashLength: 14 })
          : new Cesium.PolylineArrowMaterialProperty(col)
      }
    });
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
        duration: 1.3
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
      card.classList.remove("bg-pin-minimized");
      syncChrome();
    }
    var v = viewer();
    if (!noFly && v && root.Cesium) {
      var alt = p.flyAlt || (LAYERS[p.layerKey] && LAYERS[p.layerKey].pinFlyAlt) || 38000;
      v.camera.flyTo({
        destination: root.Cesium.Cartesian3.fromDegrees(p.lon, p.lat, alt),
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
      var b = ev.target && ev.target.closest ? ev.target.closest("[data-bg-jump]") : null;
      if (!b) return;
      ev.preventDefault();
      openPin(b.getAttribute("data-bg-jump"));
    });
  }

  var loader = {
    add: function (Lr, s, api) {
      viewerRef = api && typeof api.viewer === "function" ? api.viewer() : root.viewer;
      var key = Lr.key;
      if (!LAYERS[key]) return { bg: false };
      bindClicks();
      observeCard();
      activeKeys[key] = true;
      clearKey(key);
      (ROUTES[key] || []).forEach(function (r) { drawRoute(key, r); });
      PINS[key].forEach(function (p) { drawPin(key, p); });
      s.count = PINS[key].length;
      flyOverview(key);
      if (PINS[key].length && !root.__gsaTimelineStepping) {
        openPin(key + "|" + PINS[key][0].id, true);
      }
      var v = viewer();
      if (v && v.scene.requestRender) v.scene.requestRender();
      return { bg: true, count: PINS[key].length };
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
      var key = item.bgLayer || item.xlKey;
      var p = pinIndex[key + "|" + item.bgId];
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

  root.GsaBibleGospels = {
    layers: LAYERS,
    pins: PINS,
    routes: ROUTES,
    cardHtml: cardHtml,
    scenePicHtml: scenePicHtml,
    compareHtml: compareHtml,
    openPin: openPin,
    entities: function (k) { return (entsByKey[k] || []).length; },
    credit: CREDIT
  };
})(window);
