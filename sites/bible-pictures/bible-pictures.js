/* Bible Scene Pictures (GS-302) — globalbiblehistory.app only.
 * Reusable framed 16:9 illustration cards for Bible history popups, with Title,
 * Scripture / Historical Reference, Caption and an Enlarge button that opens a
 * full-screen lightbox (Escape, backdrop or × closes it).
 *   window.GsaBibleScenePicHtml({ src, title, ref, caption, alt })
 *   window.GsaBibleSceneGalleryHtml([item, item, ...], { title })
 *   window.GsaBibleScenesHtml("<module>:<pin id>")  // GS-309 Batches 3-5 lookup
 * Images are served locally from /bible-pictures/img/. Zero outbound links. */
(function (root) {
  "use strict";
  var BASE = "/bible-pictures/img/";

  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function srcOf(src) {
    src = String(src || "");
    if (src.charAt(0) === "/") return src;
    return BASE + src;
  }

  function picHtml(o) {
    o = o || {};
    var src = srcOf(o.src);
    var title = o.title || "";
    var ref = o.ref || "";
    var caption = o.caption || "";
    return '<figure class="bsp-card" data-bsp-src="' + esc(src) + '" data-bsp-title="' + esc(title) + '" data-bsp-ref="' + esc(ref) + '" data-bsp-caption="' + esc(caption) + '">' +
      '<button type="button" class="bsp-imgbtn" data-bsp-enlarge="1" title="Enlarge: ' + esc(title) + '" aria-label="Enlarge: ' + esc(title) + '">' +
        '<img class="bsp-img" src="' + esc(src) + '" alt="' + esc(o.alt || title) + '" loading="lazy" decoding="async" width="1280" height="720" />' +
      '</button>' +
      '<figcaption class="bsp-cap">' +
        (title ? '<div class="bsp-title">' + esc(title) + '</div>' : "") +
        (ref ? '<div class="bsp-ref">&#128220; ' + esc(ref) + '</div>' : "") +
        (caption ? '<div class="bsp-text">' + esc(caption) + '</div>' : "") +
        '<button type="button" class="bsp-enlarge" data-bsp-enlarge="1">&#9974; Enlarge</button>' +
      '</figcaption>' +
    '</figure>';
  }

  function galleryHtml(items, opts) {
    items = items || [];
    opts = opts || {};
    return '<div class="bsp-gallery' + (items.length === 2 ? " bsp-gallery-2" : "") + '">' +
      (opts.title ? '<div class="bsp-gallery-title">' + esc(opts.title) + '</div>' : "") +
      '<div class="bsp-gallery-grid">' + items.map(picHtml).join("") + '</div>' +
    '</div>';
  }

  function closeLightbox() {
    var z = document.getElementById("bsp-lightbox");
    if (z && z.parentNode) z.parentNode.removeChild(z);
    document.documentElement.classList.remove("bsp-lb-open");
  }

  function openLightbox(card) {
    if (!card) return;
    closeLightbox();
    var src = card.getAttribute("data-bsp-src") || "";
    var title = card.getAttribute("data-bsp-title") || "";
    var ref = card.getAttribute("data-bsp-ref") || "";
    var caption = card.getAttribute("data-bsp-caption") || "";
    var z = document.createElement("div");
    z.id = "bsp-lightbox";
    z.setAttribute("role", "dialog");
    z.setAttribute("aria-modal", "true");
    z.setAttribute("aria-label", (title || "Bible scene picture") + ", enlarged");
    z.innerHTML = '<div class="bsp-lb-bar"><span class="bsp-lb-title">' + esc(title) + '</span>' +
        '<button type="button" class="bsp-lb-close" data-bsp-close="1" title="Close" aria-label="Close">&times;</button></div>' +
      '<div class="bsp-lb-body" data-bsp-backdrop="1">' +
        '<img class="bsp-lb-img" src="' + esc(src) + '" alt="' + esc(title) + '" />' +
        '<div class="bsp-lb-cap">' +
          (ref ? '<div class="bsp-ref">&#128220; ' + esc(ref) + '</div>' : "") +
          (caption ? '<div class="bsp-text">' + esc(caption) + '</div>' : "") +
        '</div>' +
      '</div>';
    document.body.appendChild(z);
    document.documentElement.classList.add("bsp-lb-open");
    var c = z.querySelector(".bsp-lb-close");
    if (c) { try { c.focus({ preventScroll: true }); } catch (_) { c.focus(); } }
  }

  document.addEventListener("click", function (ev) {
    var t = ev.target;
    if (!t || !t.closest) return;
    var lb = document.getElementById("bsp-lightbox");
    if (lb && lb.contains(t)) {
      if (t.closest("[data-bsp-close]") || t.hasAttribute("data-bsp-backdrop")) {
        ev.preventDefault();
        ev.stopPropagation();
        closeLightbox();
      }
      return;
    }
    var b = t.closest("[data-bsp-enlarge]");
    if (!b) return;
    var card = b.closest(".bsp-card");
    if (!card) return;
    ev.preventDefault();
    ev.stopPropagation();
    openLightbox(card);
  }, true);

  document.addEventListener("keydown", function (ev) {
    if (ev.key === "Escape" && document.getElementById("bsp-lightbox")) {
      ev.preventDefault();
      ev.stopPropagation();
      closeLightbox();
    }
  }, true);


  // GS-309: Batches 3, 4 & 5 of Will's original illustrations (copyright-free).
  // Catalog of scene pictures + lookup by "<module>:<pin id>" or "<era layer>|<pin name>".
  var SCENE_CATALOG = {
    "abraham-covenant-stars.jpg": ["God's Covenant with Abram under the Stars", "Genesis 15:5\u20136", "The LORD brought Abram outside and said, \"Look now toward heaven, and tell the stars, if thou be able to number them: so shall thy seed be.\" And he believed in the LORD; and he counted it to him for righteousness."],
    "abraham-isaac-moriah.jpg": ["Abraham Offers Isaac on Mount Moriah", "Genesis 22:1\u201314", "Abraham bound Isaac on the altar on Mount Moriah, and the angel of the LORD stayed his hand. Abraham called the place Jehovah-jireh, \"In the mount of the LORD it shall be seen.\""],
    "ark-entering-jerusalem-david.jpg": ["David Brings the Ark of the Covenant into Jerusalem", "2 Samuel 6:12\u201315", "David brought up the ark of the LORD from the house of Obed-edom into the city of David with gladness, and David danced before the LORD with all his might."],
    "brazen-serpent-wilderness.jpg": ["The Brazen Serpent Lifted Up in the Wilderness", "Numbers 21:6\u20139; John 3:14\u201315", "Fiery serpents bit the people, and Moses made a serpent of brass and put it upon a pole; everyone who looked upon it lived. Jesus said, \"Even so must the Son of man be lifted up.\""],
    "calvary-three-crosses-golgotha.jpg": ["The Crucifixion at Golgotha \u00b7 Three Crosses", "Luke 23:33\u201343; John 19:17\u201318", "At Calvary, the place called Golgotha, they crucified Jesus between two malefactors. He prayed, \"Father, forgive them; for they know not what they do.\""],
    "council-of-nicaea-ad325.jpg": ["The Council of Nicaea \u00b7 AD 325", "John 1:1; Colossians 2:9", "Emperor Constantine called the bishops to Nicaea, where the council confessed that the Son is true God, of one substance with the Father."],
    "declaration-of-arbroath-1320.jpg": ["The Declaration of Arbroath \u00b7 April 6, 1320", "Declaration of Arbroath (1320)", "The Scottish barons wrote to Pope John XXII declaring that they fought \"not for glory, nor riches, nor honours but for freedom alone.\""],
    "elijah-mount-carmel-fire.jpg": ["Elijah and the Fire on Mount Carmel", "1 Kings 18:30\u201339", "Elijah repaired the altar of the LORD, and the fire of the LORD fell and consumed the burnt sacrifice. The people fell on their faces and said, \"The LORD, he is the God.\""],
    "elisha-chariots-of-fire-dothan.jpg": ["Elisha and the Chariots of Fire at Dothan", "2 Kings 6:13\u201317", "The mountain around Dothan was full of horses and chariots of fire round about Elisha, and Elisha prayed, \"LORD, open his eyes, that he may see.\""],
    "esther-before-king-susa.jpg": ["Esther Comes before King Ahasuerus in Susa", "Esther 4:14\u201316; 5:1\u20133", "Queen Esther went in to the king in the inner court, and the king held out the golden sceptre. \"Who knoweth whether thou art come to the kingdom for such a time as this?\""],
    "ezekiel-valley-dry-bones.jpg": ["Ezekiel's Vision of the Valley of Dry Bones", "Ezekiel 37:1\u201314", "The LORD set Ezekiel down in the valley full of dry bones and said, \"O ye dry bones, hear the word of the LORD.\" Breath came into them, and they lived, an exceeding great army."],
    "feeding-five-thousand-galilee.jpg": ["Jesus Feeds the Five Thousand", "Matthew 14:15\u201321; John 6:5\u201313", "Jesus blessed five loaves and two fishes, and the disciples gave them to the multitude. They all ate and were filled, and twelve baskets of fragments remained."],
    "fiery-furnace-babylon.jpg": ["The Fiery Furnace in Babylon", "Daniel 3:19\u201327", "Shadrach, Meshach and Abed-nego were cast into the burning fiery furnace, and the king saw four men loose, walking in the fire, \"and the form of the fourth is like the Son of God.\""],
    "garden-of-eden-creation.jpg": ["The Garden of Eden", "Genesis 1:31; 2:8\u201315", "God planted a garden eastward in Eden and put the man there to dress it and to keep it. \"And God saw every thing that he had made, and, behold, it was very good.\""],
    "gethsemane-olive-trees.jpg": ["Jesus Prays in the Garden of Gethsemane", "Matthew 26:36\u201346; Luke 22:39\u201344", "Among the olive trees Jesus prayed, \"O my Father, if it be possible, let this cup pass from me: nevertheless not as I will, but as thou wilt.\""],
    "gideon-300-midian.jpg": ["Gideon and the Three Hundred against Midian", "Judges 7:16\u201322", "Gideon's three hundred men blew the trumpets, broke the pitchers and cried, \"The sword of the LORD, and of Gideon,\" and the LORD set every man's sword against his fellow."],
    "hezekiah-sennacherib-jerusalem.jpg": ["Hezekiah, Jerusalem and the Assyrian Army of Sennacherib", "2 Kings 18:13\u201319:36; Isaiah 37", "Hezekiah spread Sennacherib's letter before the LORD and prayed. That night the angel of the LORD smote the Assyrian camp, and Jerusalem was delivered."],
    "isaiah-temple-vision.jpg": ["Isaiah's Vision of the LORD in the Temple", "Isaiah 6:1\u20138", "Isaiah saw the Lord sitting upon a throne, high and lifted up, and the seraphim cried, \"Holy, holy, holy, is the LORD of hosts.\" Isaiah answered, \"Here am I; send me.\""],
    "jacobs-ladder-bethel.jpg": ["Jacob's Ladder at Bethel", "Genesis 28:10\u201322", "Jacob dreamed of a ladder set up on the earth reaching to heaven, with the angels of God ascending and descending on it. He said, \"This is none other but the house of God.\""],
    "jeremiah-weeping-jerusalem-586bc.jpg": ["Jeremiah Weeps over Jerusalem \u00b7 586 BC", "Jeremiah 9:1; Lamentations 1:1; 2 Kings 25:8\u201310", "\"Oh that my head were waters, and mine eyes a fountain of tears, that I might weep day and night for the slain of the daughter of my people!\" In 586 BC Nebuchadnezzar burned the house of the LORD."],
    "jesus-calming-storm-galilee.jpg": ["Jesus Calms the Storm on the Sea of Galilee", "Mark 4:37\u201341", "Jesus arose, rebuked the wind and said unto the sea, \"Peace, be still.\" The wind ceased, and there was a great calm."],
    "job-whirlwind-uz.jpg": ["The LORD Answers Job out of the Whirlwind", "Job 38:1\u20134; 42:5\u20136", "Then the LORD answered Job out of the whirlwind: \"Where wast thou when I laid the foundations of the earth? declare, if thou hast understanding.\""],
    "john-patmos-revelation.jpg": ["John Receives the Revelation on the Island of Patmos", "Revelation 1:9\u201311", "John was on the isle called Patmos for the word of God, and heard behind him a great voice saying, \"What thou seest, write in a book.\""],
    "jonah-nineveh-gates.jpg": ["Jonah Preaches at the Gates of Nineveh", "Jonah 3:1\u201310", "Jonah entered Nineveh and cried, \"Yet forty days, and Nineveh shall be overthrown.\" The people of Nineveh believed God and turned from their evil way."],
    "joseph-pharaoh-egypt.jpg": ["Joseph Stands before Pharaoh in Egypt", "Genesis 41:14\u201341", "Pharaoh told Joseph his dreams, and Joseph said, \"God shall give Pharaoh an answer of peace.\" Pharaoh set Joseph over all the land of Egypt."],
    "last-supper-upper-room.jpg": ["The Last Supper in the Upper Room", "Matthew 26:26\u201328; Luke 22:19\u201320", "Jesus took bread and blessed it, and took the cup, saying, \"This is my blood of the new testament, which is shed for many for the remission of sins.\""],
    "moses-burning-bush-horeb.jpg": ["Moses and the Burning Bush at Horeb", "Exodus 3:1\u20136", "The angel of the LORD appeared to Moses in a flame of fire out of the midst of a bush, and God said, \"Put off thy shoes from off thy feet, for the place whereon thou standest is holy ground.\""],
    "nativity-bethlehem-shepherds.jpg": ["The Birth of Jesus in Bethlehem \u00b7 The Shepherds", "Luke 2:8\u201316", "The angel said to the shepherds, \"Unto you is born this day in the city of David a Saviour, which is Christ the Lord.\" They found Mary and Joseph, and the babe lying in a manger."],
    "nebuchadnezzar-statue-dream.jpg": ["Nebuchadnezzar's Dream of the Great Statue", "Daniel 2:31\u201345", "Daniel told the king of the great image of gold, silver, brass, iron and clay, and of the stone cut out without hands that became a great mountain and filled the whole earth."],
    "nehemiah-rebuilding-walls.jpg": ["Nehemiah Rebuilds the Walls of Jerusalem", "Nehemiah 2:17\u201318; 6:15", "Nehemiah said, \"Come, and let us build up the wall of Jerusalem, that we be no more a reproach.\" The wall was finished in fifty and two days."],
    "passover-egypt-night.jpg": ["The Passover Night in Egypt", "Exodus 12:7\u201313", "Israel put the blood of the lamb on the two side posts and the upper door post. \"When I see the blood, I will pass over you,\" and at midnight the LORD struck the firstborn of Egypt."],
    "paul-shipwreck-malta.jpg": ["Paul's Shipwreck on the Island of Malta", "Acts 27:41\u201344; 28:1\u20132", "The ship ran aground, and all escaped safe to land on the island called Melita, where the barbarous people shewed them no little kindness."],
    "road-to-damascus-paul.jpg": ["Saul Meets the Risen Jesus on the Road to Damascus", "Acts 9:3\u20136", "Suddenly there shined round about Saul a light from heaven, and he heard a voice saying, \"Saul, Saul, why persecutest thou me?\""],
    "ruth-boaz-bethlehem.jpg": ["Ruth and Boaz in the Fields of Bethlehem", "Ruth 2:8\u201312", "Boaz said to Ruth, \"The LORD recompense thy work, and a full reward be given thee of the LORD God of Israel, under whose wings thou art come to trust.\""],
    "samson-temple-dagon.jpg": ["Samson Pulls Down the Temple of Dagon at Gaza", "Judges 16:23\u201330", "Samson took hold of the two middle pillars and bowed himself with all his might, and the house fell upon the lords and all the people."],
    "sodom-gomorrah-judgment.jpg": ["The Judgment of Sodom and Gomorrah", "Genesis 19:24\u201328", "Then the LORD rained upon Sodom and upon Gomorrah brimstone and fire from the LORD out of heaven, and the smoke of the country went up as the smoke of a furnace."],
    "tabernacle-wilderness-sinai.jpg": ["The Tabernacle in the Wilderness at Sinai", "Exodus 25:8\u20139; 40:34\u201338", "\"Let them make me a sanctuary; that I may dwell among them.\" When the tabernacle was finished, the glory of the LORD filled it, and the cloud rested upon it."],
    "transfiguration-mount-hermon.jpg": ["The Transfiguration of Jesus", "Matthew 17:1\u20135", "Jesus was transfigured before Peter, James and John: \"his face did shine as the sun, and his raiment was white as the light.\" Moses and Elijah appeared, and the voice said, \"This is my beloved Son.\""],
    "triumphal-entry-palm-sunday.jpg": ["The Triumphal Entry into Jerusalem \u00b7 Palm Sunday", "Matthew 21:8\u20139; Zechariah 9:9", "The multitudes spread their garments and branches in the way and cried, \"Hosanna to the Son of David: Blessed is he that cometh in the name of the Lord.\""],
    "wycliffe-tyndale-bible-translation.jpg": ["Wycliffe and Tyndale Translate the Bible into English", "Psalm 119:105", "John Wycliffe's followers produced the first English Bible (c. 1382), and William Tyndale translated the New Testament from Greek (1526), so ordinary people could read God's Word."],
    "alexander-great-jerusalem-332bc.jpg": ["Alexander the Great Comes to Jerusalem \u00b7 332 BC", "Daniel 8:5\u20138, 21; Josephus, Antiquities 11.8.5", "After taking Tyre and Gaza, Alexander came to Jerusalem. Josephus records that the high priest showed him the prophecy of Daniel, and Alexander offered sacrifice in the Temple."],
    "arsareth-carpathian-valley.jpg": ["Arsareth \u00b7 The Far Country beyond the River", "2 Esdras (4 Ezra) 13:40\u201346", "The ten tribes taken captive by Assyria went to a far country, \"where never mankind dwelt,\" called Arsareth, through the narrow passages of the river."],
    "ascension-mount-of-olives.jpg": ["The Ascension of Jesus from the Mount of Olives", "Acts 1:9\u201312", "While the disciples beheld, Jesus was taken up, and a cloud received Him out of their sight. The angels said He would come again in like manner."],
    "assyrian-exile-samaria-722bc.jpg": ["The Assyrian Exile of Israel from Samaria \u00b7 722 BC", "2 Kings 17:5\u20136, 18", "The king of Assyria took Samaria and carried Israel away into Assyria, because they obeyed not the voice of the LORD their God."],
    "balaam-angel-vineyard-path.jpg": ["Balaam, the Donkey and the Angel in the Vineyard Path", "Numbers 22:22\u201331", "The angel of the LORD stood in a narrow path of the vineyards, and the donkey saw him. Then the LORD opened the eyes of Balaam, and he saw the angel standing in the way."],
    "battle-of-emmaus-maccabees-165bc.jpg": ["Judas Maccabeus Defeats the Greeks at Emmaus \u00b7 165 BC", "1 Maccabees 4:1\u201325", "Judas and his small army fell upon the camp at Emmaus, and the Gentile host fled into the plain, opening the way to cleanse the Temple."],
    "behistun-rock-inscription-media.jpg": ["The Behistun Inscription of Darius I", "Ezra 5\u20136; Behistun Inscription (c. 520 BC)", "High on the rock at Behistun, Darius recorded his victories in Old Persian, Elamite and Babylonian, the key that later unlocked cuneiform writing."],
    "caucasus-dariel-gorge-migration.jpg": ["The Dariel Gorge through the Caucasus Mountains", "2 Kings 17:6; 2 Esdras 13:40\u201345", "The mountain passes of the Caucasus, including the Dariel Gorge, were ancient routes between the lands of the Assyrian exile and the northern steppes."],
    "cyrus-decree-babylon-539bc.jpg": ["The Decree of Cyrus \u00b7 Babylon, 539 BC", "Ezra 1:1\u20134; Isaiah 44:28; 45:1", "Cyrus king of Persia proclaimed, \"The LORD God of heaven... hath charged me to build him an house at Jerusalem,\" and let the exiles return."],
    "danite-phoenician-mediterranean-ships.jpg": ["Danite and Phoenician Ships on the Mediterranean", "Judges 5:17; Genesis 49:13", "\"Why did Dan remain in ships?\" Phoenician and Danite seafarers carried trade and settlers across the Mediterranean."],
    "david-hiding-en-gedi-caves.jpg": ["David Hiding from Saul in the Caves of En-gedi", "1 Samuel 24:1\u20137", "Saul went into the cave at En-gedi where David and his men were hiding. David cut off the skirt of Saul's robe but would not stretch forth his hand against the LORD's anointed."],
    "dead-sea-scrolls-qumran-caves.jpg": ["The Dead Sea Scrolls in the Caves of Qumran", "Isaiah 40:8", "Scrolls hidden in caves near Qumran preserved copies of the Hebrew Scriptures, including the Great Isaiah Scroll, more than a thousand years older than previously known manuscripts."],
    "deborah-barak-kishon-river.jpg": ["Deborah and Barak at the Kishon River", "Judges 4:4\u201316; 5:20\u201321", "Deborah judged Israel and sent Barak against Sisera. The LORD discomfited Sisera, and the river of Kishon swept them away."],
    "eleazar-war-elephant-beth-zechariah.jpg": ["Eleazar and the War Elephant at Beth-zechariah", "1 Maccabees 6:43\u201346", "Eleazar ran under the elephant he thought carried the king, slew it, and was crushed beneath it, \"and gave his life to save his people.\""],
    "elijah-brook-cherith-ravens.jpg": ["Elijah Fed by Ravens at the Brook Cherith", "1 Kings 17:2\u20136", "Elijah hid by the brook Cherith, and the ravens brought him bread and flesh in the morning and in the evening, and he drank of the brook."],
    "ephesus-seven-churches-revelation.jpg": ["Ephesus \u00b7 The Church That Left Its First Love", "Revelation 2:1\u20137", "To the church of Ephesus the risen Christ said, \"Thou hast left thy first love. Remember therefore from whence thou art fallen, and repent.\""],
    "ezra-reading-law-water-gate.jpg": ["Ezra Reads the Law at the Water Gate", "Nehemiah 8:1\u20138", "Ezra the scribe brought the law before the congregation, read it from morning until midday, and gave the sense so that the people understood the reading."],
    "great-awakening-open-air-preaching.jpg": ["The Great Awakening \u00b7 Open-Air Preaching", "Acts 2:37\u201338", "In the 1730s and 1740s preachers such as George Whitefield and Jonathan Edwards preached in the open air, and multitudes were awakened to repent and believe the gospel."],
    "hannah-praying-shiloh-tabernacle.jpg": ["Hannah Prays at the Tabernacle in Shiloh", "1 Samuel 1:9\u201318", "Hannah, in bitterness of soul, prayed unto the LORD and wept sore, vowing to give her son to the LORD. Eli answered, \"Go in peace.\""],
    "herod-rebuilding-second-temple.jpg": ["Herod the Great Rebuilds the Second Temple", "John 2:20; Josephus, Antiquities 15.11", "Herod began rebuilding and enlarging the Temple in Jerusalem. \"Forty and six years was this temple in building,\" the Jews told Jesus."],
    "amos-tekoa-shepherd-prophet.jpg": ["Amos of Tekoa, the Shepherd Prophet", "Amos 1:1; 7:14\u201315", "Amos was a herdman and gatherer of sycomore fruit from Tekoa. \"The LORD took me as I followed the flock, and the LORD said unto me, Go, prophesy unto my people Israel.\""],
    "belshazzar-handwriting-on-wall.jpg": ["Belshazzar and the Handwriting on the Wall", "Daniel 5:1\u201328", "At Belshazzar's feast fingers of a man's hand wrote on the plaster of the wall: MENE, MENE, TEKEL, UPHARSIN. That night Babylon fell."],
    "cain-abel-altars.jpg": ["Cain and Abel Bring Their Offerings", "Genesis 4:3\u20138", "The LORD had respect unto Abel and to his offering, but unto Cain and to his offering he had not respect. By faith Abel offered a more excellent sacrifice (Hebrews 11:4)."],
    "constantine-milvian-bridge-ad312.jpg": ["Constantine at the Milvian Bridge \u00b7 AD 312", "Eusebius, Life of Constantine 1.28\u201331", "Before the battle of the Milvian Bridge Constantine saw a sign in the sky, and after his victory he favored the Christian church."],
    "crossing-jordan-ark-gilgal.jpg": ["Israel Crosses the Jordan \u00b7 The Ark and the Memorial at Gilgal", "Joshua 3:14\u201317; 4:19\u201324", "The priests bearing the ark stood on dry ground in the midst of Jordan, and all Israel passed over. At Gilgal they set up twelve stones as a memorial."],
    "doubting-thomas-upper-room.jpg": ["Thomas Sees the Risen Jesus", "John 20:26\u201329", "Jesus said to Thomas, \"Reach hither thy finger, and behold my hands... and be not faithless, but believing.\" Thomas answered, \"My Lord and my God.\""],
    "elijah-chariot-of-fire-jordan.jpg": ["Elijah Taken Up by a Chariot of Fire at the Jordan", "2 Kings 2:8\u201311", "Elijah and Elisha crossed the Jordan, and \"there appeared a chariot of fire, and horses of fire... and Elijah went up by a whirlwind into heaven.\""],
    "good-samaritan-jericho-road.jpg": ["The Good Samaritan on the Road to Jericho", "Luke 10:30\u201337", "A certain man went down from Jerusalem to Jericho and fell among thieves. A Samaritan had compassion, bound up his wounds and took care of him."],
    "gutenberg-bible-printing-press-1455.jpg": ["Gutenberg's Printing Press and the Bible \u00b7 c. 1455", "Psalm 119:130", "Johann Gutenberg printed the Bible with movable type at Mainz, the first major book printed in the West, opening the way for Scripture to spread widely."],
    "habakkuk-watchtower-judah.jpg": ["Habakkuk on His Watchtower", "Habakkuk 2:1\u20134", "\"I will stand upon my watch... and will watch to see what he will say unto me.\" The LORD answered, \"The just shall live by his faith.\""],
    "hosea-prophesying-samaria-market.jpg": ["Hosea Prophesies in Samaria", "Hosea 4:6; 14:1", "Hosea called Israel to return to the LORD: \"My people are destroyed for lack of knowledge.\" \"O Israel, return unto the LORD thy God.\""],
    "jacob-wrestling-angel-peniel.jpg": ["Jacob Wrestles with the Angel at Peniel", "Genesis 32:24\u201330", "Jacob wrestled until the breaking of the day and said, \"I will not let thee go, except thou bless me.\" He called the place Peniel, \"for I have seen God face to face.\""],
    "jesus-cleansing-temple-court.jpg": ["Jesus Cleanses the Temple Court", "Matthew 21:12\u201313; John 2:14\u201316", "Jesus cast out all them that sold and bought in the temple and said, \"My house shall be called the house of prayer; but ye have made it a den of thieves.\""],
    "joshua-sun-stand-still-gibeon.jpg": ["The Sun Stands Still over Gibeon", "Joshua 10:12\u201314", "Joshua said, \"Sun, stand thou still upon Gibeon,\" and the sun stood still until the people had avenged themselves upon their enemies."],
    "josiah-rediscovering-book-of-law.jpg": ["Josiah Hears the Rediscovered Book of the Law", "2 Kings 22:8\u201311; 23:1\u20133", "Hilkiah the high priest found the book of the law in the house of the LORD. When King Josiah heard it, he rent his clothes and renewed the covenant."],
    "king-james-bible-translators-1611.jpg": ["The King James Bible Translators \u00b7 1611", "Psalm 12:6\u20137", "About fifty scholars, meeting at Westminster, Oxford and Cambridge, translated the Authorized Version published in 1611."],
    "laodicea-lukewarm-aqueduct-ruins.jpg": ["Laodicea \u00b7 The Lukewarm Church", "Revelation 3:14\u201320", "Laodicea received water by aqueduct and was known for lukewarm water. Christ said, \"Because thou art lukewarm... I will spue thee out of my mouth.\""],
    "manna-quail-wilderness-sin.jpg": ["Manna and Quail in the Wilderness of Sin", "Exodus 16:4\u201315", "At evening the quails came up and covered the camp, and in the morning the dew left a small round thing, manna, which Israel ate forty years."],
    "melchizedek-blessing-abraham.jpg": ["Melchizedek Blesses Abram at Salem", "Genesis 14:18\u201320; Hebrews 7:1\u20133", "Melchizedek king of Salem brought forth bread and wine, and blessed Abram. Abram gave him tithes of all."],
    "micah-bethlehem-prophecy-hills.jpg": ["Micah Foretells the Ruler from Bethlehem", "Micah 5:2", "\"But thou, Bethlehem Ephratah... out of thee shall he come forth unto me that is to be ruler in Israel; whose goings forth have been from of old, from everlasting.\""],
    "paul-corinth-tentmaking-agora.jpg": ["Paul Makes Tents and Preaches in Corinth", "Acts 18:1\u20134", "Paul stayed with Aquila and Priscilla in Corinth, and because he was of the same craft he worked with them as tentmakers, reasoning in the synagogue every sabbath."],
    "paul-rome-house-arrest-letters.jpg": ["Paul under House Arrest in Rome", "Acts 28:30\u201331", "Paul dwelt two whole years in his own hired house, receiving all that came in unto him, preaching the kingdom of God with all confidence."],
    "pergamum-acropolis-altar-hill.jpg": ["Pergamum \u00b7 Where Satan's Seat Is", "Revelation 2:12\u201317", "Christ wrote to Pergamum, \"I know thy works, and where thou dwellest, even where Satan's seat is,\" and commended Antipas, His faithful martyr."],
    "peter-cornelius-caesarea-maritima.jpg": ["Peter and Cornelius at Caesarea", "Acts 10:34\u201345", "Peter said, \"Of a truth I perceive that God is no respecter of persons,\" and the Holy Ghost fell on the Gentiles who heard the word."],
    "philadelphia-open-door-archway.jpg": ["Philadelphia \u00b7 The Open Door", "Revelation 3:7\u20138", "\"Behold, I have set before thee an open door, and no man can shut it: for thou hast a little strength, and hast kept my word.\""],
    "prodigal-son-father-embrace.jpg": ["The Prodigal Son Welcomed by His Father", "Luke 15:20\u201324", "When the son was yet a great way off, his father saw him, had compassion, ran, fell on his neck and kissed him."],
    "sardis-acropolis-temple-artemis.jpg": ["Sardis \u00b7 \"Thou Hast a Name That Thou Livest\"", "Revelation 3:1\u20133", "To Sardis Christ said, \"Thou hast a name that thou livest, and art dead. Be watchful, and strengthen the things which remain.\""],
    "smyrna-polycarp-roman-arena.jpg": ["Smyrna and the Martyrdom of Polycarp", "Revelation 2:8\u201310", "\"Fear none of those things which thou shalt suffer... be thou faithful unto death, and I will give thee a crown of life.\" Polycarp, bishop of Smyrna, was martyred there about AD 155."],
    "solomon-wisdom-judgment-court.jpg": ["Solomon's Wise Judgment", "1 Kings 3:16\u201328", "Two women claimed one living child. Solomon's judgment revealed the true mother, and all Israel feared the king, for they saw that the wisdom of God was in him."],
    "stephen-first-martyr-jerusalem.jpg": ["Stephen, the First Martyr", "Acts 7:55\u201360", "Stephen, full of the Holy Ghost, looked up and saw the glory of God and Jesus standing on the right hand of God. As he was stoned he prayed, \"Lord, lay not this sin to their charge.\""],
    "thyatira-purple-dye-guild-market.jpg": ["Thyatira \u00b7 Trade Guilds and Purple Dye", "Revelation 2:18\u201329; Acts 16:14", "Thyatira was known for its trade guilds and purple dye; Lydia, a seller of purple from Thyatira, heard Paul at Philippi."],
    "twelve-spies-eschol-grapes.jpg": ["The Twelve Spies Return with Grapes from Eshcol", "Numbers 13:23\u201327", "The spies came to the brook of Eshcol and cut down a branch with one cluster of grapes, which they carried between two on a staff."],
    "us-supreme-court-moses-ten-commandments.jpg": ["Moses and the Ten Commandments at the U.S. Supreme Court", "Exodus 20:1\u201317", "The courtroom frieze of the U.S. Supreme Court includes Moses holding the tablets of the Ten Commandments among the great lawgivers of history."],
    "waldensians-alpine-valley-preachers.jpg": ["The Waldensians in the Alpine Valleys", "Matthew 5:14\u201316", "The followers of Peter Waldo preached in the common tongue and carried Scripture into the Alpine valleys of Piedmont, enduring persecution for centuries."],
    "zechariah-golden-lampstand-vision.jpg": ["Zechariah's Vision of the Golden Lampstand", "Zechariah 4:2\u20136", "Zechariah saw a candlestick all of gold with two olive trees beside it. \"Not by might, nor by power, but by my spirit, saith the LORD of hosts.\""],
    // GS-312: Biblical World Empires museum busts, reliefs and ruins photographs.
    "empire-assur-ziggurat-ruins.jpg": ["The Ziggurat and City Walls of Assur", "2 Kings 15:19\u201329; Isaiah 10:5\u201312", "The ancient ziggurat and ruins of Assur (Qal'at Sherqat, Iraq), the religious heartland of the Neo-Assyrian Empire whose kings Tiglath-Pileser III, Shalmaneser V and Sargon II conquered the northern kingdom of Israel."],
    "empire-nineveh-lamassu-sennacherib.jpg": ["Assyrian Siege Relief from Sennacherib's Palace at Nineveh", "2 Kings 17:6; 2 Kings 19:36; Nahum 1\u20133", "A gypsum wall relief from the South-West Palace of Sennacherib at Nineveh (about 700\u2013692 BC, now in the British Museum) showing Assyrian siege engines attacking the walls of Lachish in Judah."],
    "empire-babylon-ishtar-gate.jpg": ["The Ishtar Gate of Babylon", "Daniel 2:37\u201338; Daniel 4:30; Daniel 5:30\u201331", "The blue-glazed Ishtar Gate of Babylon, built by Nebuchadnezzar II and rebuilt in the Pergamon Museum, Berlin. Babylon, the head of gold in Daniel's vision, destroyed Jerusalem in 586 BC and fell to Persia in 539 BC."],
    "empire-susa-palace-darius-ruins.jpg": ["Persian Immortal Archers from the Palace of Darius at Susa", "Daniel 8:2, 20; Esther 1:2; Nehemiah 1:1", "The glazed-brick frieze of Persian royal guards (the Immortals) from the Palace of Darius I at Susa, now in the Louvre. Susa was the Persian winter capital and the setting of the Book of Esther."],
    "empire-persepolis-gate-of-all-nations.jpg": ["The Gate of All Nations at Persepolis", "Daniel 2:39; Esther 1:1; Ezra 1:1\u20134", "The ruins of the Gate of All Nations at Persepolis, the ceremonial capital begun by Darius I and completed by Xerxes, with its colossal guardian bulls."],
    "empire-alexander-the-great-bust.jpg": ["Alexander the Great \u00b7 The Azara Herm", "Daniel 8:5\u20138, 21; Daniel 11:3\u20134", "The Azara Herm, a Roman marble copy of a portrait of Alexander the Great, inscribed with his name (Louvre Ma 436). From Pella, the royal capital of Macedonia, Alexander launched the Greek conquest of Persia."],
    "empire-battle-of-issus-alexander-mosaic.jpg": ["The Alexander Mosaic \u00b7 Battle of Issus", "Daniel 8:5\u20137", "The Alexander Mosaic from the House of the Faun at Pompeii (Naples National Archaeological Museum) shows Alexander the Great charging King Darius III of Persia at the Battle of Issus in 333 BC."],
    "empire-tyre-causeway-ruins.jpg": ["The Ancient Ruins of Tyre", "Ezekiel 26:3\u201314; Zechariah 9:3\u20134", "The hippodrome among the ruins of ancient Tyre, Lebanon. In 332 BC Alexander built a causeway from the mainland to the island fortress, and the silted causeway joined the island to the coast."],
    "empire-alexandria-ptolemy-bust-ruins.jpg": ["Marble Bust of Ptolemy I Soter", "Daniel 11:4\u20135; Acts 18:24", "A marble bust of Ptolemy I Soter (Louvre Ma 849), Alexander's general who founded the Ptolemaic dynasty of Egypt. Alexandria became the Ptolemaic capital and the home of the Greek translation of the Hebrew Scriptures, the Septuagint."],
    "empire-gaugamela-battle-darius-alexander.jpg": ["Greeks and Persians in Battle \u00b7 The Alexander Sarcophagus", "Daniel 8:5\u20138, 20\u201321", "A battle relief of Greeks and Persians on the Alexander Sarcophagus (Istanbul Archaeological Museums, late 4th century BC), the closest ancient depiction of Alexander's war with Persia, which ended at Gaugamela in 331 BC."],
    "empire-seleucus-i-nicator-bust.jpg": ["Bronze Bust of Seleucus I Nicator", "Daniel 11:6\u201331; Acts 11:19\u201326", "The bronze bust of Seleucus I Nicator from the Villa of the Papyri at Herculaneum (Naples National Archaeological Museum). Seleucus founded Antioch on the Orontes, capital of the Seleucid Empire and later a launchpad for the early church."],
    "empire-augustus-prima-porta-rome.jpg": ["Augustus of Prima Porta", "Daniel 2:40; Daniel 7:7; Luke 2:1; Acts 28:16", "The marble statue of Caesar Augustus from Prima Porta (Vatican Museums), shown addressing his troops. Augustus issued the census decree at the time of Jesus's birth (Luke 2:1)."],
    "empire-caesarea-maritima-ruins.jpg": ["The Roman Aqueduct at Caesarea Maritima", "Luke 3:1; Acts 23:23\u201333; Acts 25:1\u201312", "The Roman aqueduct on the Mediterranean beach at Caesarea Maritima, the deep-water harbor city Herod the Great built in honor of Augustus and the seat of the Roman governors of Judea."],
  };

  var SCENE_KEYS = {
    // Creation & Flood
    "bcf:eden-rivers": ["garden-of-eden-creation.jpg"],
    "era:be-creation-eden|Garden of Eden (traditional region)": ["garden-of-eden-creation.jpg"],
    "era:be-creation-eden|Land of Nod (East of Eden)": ["cain-abel-altars.jpg"],
    // Patriarchs
    "era:be-patriarchs|Hebron (Mamre)": ["abraham-covenant-stars.jpg"],
    "bgc:hebron": ["abraham-covenant-stars.jpg"],
    "era:be-patriarchs|Mount Moriah": ["abraham-isaac-moriah.jpg"],
    "era:be-patriarchs|Salem (Jerusalem)": ["melchizedek-blessing-abraham.jpg"],
    "era:be-patriarchs|Bethel": ["jacobs-ladder-bethel.jpg"],
    "era:be-patriarchs|Jabbok River (Peniel)": ["jacob-wrestling-angel-peniel.jpg"],
    "era:be-patriarchs|Dead Sea region (Sodom and Gomorrah)": ["sodom-gomorrah-judgment.jpg"],
    "era:be-sodom|Bab edh-Dhra (southern proposal)": ["sodom-gomorrah-judgment.jpg"],
    "era:be-patriarchs|Egypt (Nile Valley)": ["joseph-pharaoh-egypt.jpg"],
    "bej:vizier": ["joseph-pharaoh-egypt.jpg"],
    "bjb:whirlwind": ["job-whirlwind-uz.jpg"],
    // Exodus, conquest & judges
    "era:cp-exodus-route-traditional-sites|Wilderness of Sin": ["manna-quail-wilderness-sin.jpg"],
    "era:cp-exodus-route-traditional-sites|Mount Sinai (Jabal Musa)": ["tabernacle-wilderness-sinai.jpg"],
    "era:cp-exodus-route-traditional-sites|Mount Hor": ["brazen-serpent-wilderness.jpg"],
    "era:cp-exodus-route-traditional-sites|Pi-Ramesses (Raamses)": ["passover-egypt-night.jpg"],
    "bej:rameses": ["passover-egypt-night.jpg"],
    "bej:moses-flees": ["moses-burning-bush-horeb.jpg"],
    "era:cp-exodus-route-traditional-sites|Plains of Moab": ["balaam-angel-vineyard-path.jpg"],
    "era:be-joshua|Hebron (Valley of Eshcol)": ["twelve-spies-eschol-grapes.jpg"],
    "era:be-joshua|Gilgal (Jordan crossing)": ["crossing-jordan-ark-gilgal.jpg"],
    "era:be-joshua|Gibeon": ["joshua-sun-stand-still-gibeon.jpg"],
    "era:be-judges|Kishon River": ["deborah-barak-kishon-river.jpg"],
    "era:be-judges|Spring of Harod": ["gideon-300-midian.jpg"],
    "era:be-judges|Gaza": ["samson-temple-dagon.jpg"],
    "era:be-ruth-samuel|Bethlehem": ["ruth-boaz-bethlehem.jpg"],
    "era:be-ruth-samuel|Shiloh": ["hannah-praying-shiloh-tabernacle.jpg"],
    // United & divided kingdom
    "era:be-kings|En-gedi": ["david-hiding-en-gedi-caves.jpg"],
    "bld:engedi-abigail": ["david-hiding-en-gedi-caves.jpg"],
    "era:be-kings|Jerusalem (City of David)": ["ark-entering-jerusalem-david.jpg"],
    "bld:jerusalem-city-of-david": ["ark-entering-jerusalem-david.jpg"],
    "bld:gibeon-wisdom": ["solomon-wisdom-judgment-court.jpg"],
    "era:be-prophets|Brook Cherith": ["elijah-brook-cherith-ravens.jpg"],
    "era:be-prophets|Mount Carmel": ["elijah-mount-carmel-fire.jpg"],
    "era:be-prophets|Dothan": ["elisha-chariots-of-fire-dothan.jpg"],
    "era:be-prophets|Jericho": ["elijah-chariot-of-fire-jordan.jpg"],
    "bwp:amos": ["amos-tekoa-shepherd-prophet.jpg"],
    "bwp:hosea": ["hosea-prophesying-samaria-market.jpg"],
    "bwp:isaiah": ["isaiah-temple-vision.jpg"],
    "bwp:micah": ["micah-bethlehem-prophecy-hills.jpg"],
    "bwp:habakkuk": ["habakkuk-watchtower-judah.jpg"],
    "bwp:jonah": ["jonah-nineveh-gates.jpg"],
    "bwp:jeremiah": ["jeremiah-weeping-jerusalem-586bc.jpg"],
    "bwp:fall-samaria": ["assyrian-exile-samaria-722bc.jpg"],
    "era:be-exile|Samaria": ["assyrian-exile-samaria-722bc.jpg", "hosea-prophesying-samaria-market.jpg"],
    "era:be-exile|Megiddo (death of Josiah)": ["josiah-rediscovering-book-of-law.jpg"],
    "era:be-exile|Jerusalem": ["hezekiah-sennacherib-jerusalem.jpg"],
    "bec:jerusalem-siloam": ["hezekiah-sennacherib-jerusalem.jpg"],
    "era:be-exile|Babylon": ["fiery-furnace-babylon.jpg", "nebuchadnezzar-statue-dream.jpg"],
    "bec:babylon-city": ["fiery-furnace-babylon.jpg", "nebuchadnezzar-statue-dream.jpg"],
    "bec:tema": ["belshazzar-handwriting-on-wall.jpg"],
    "bec:ezekiel-chebar": ["ezekiel-valley-dry-bones.jpg"],
    // Return, empires & silent years
    "era:be-return-exile|Babylon (Cyrus's Decree)": ["cyrus-decree-babylon-539bc.jpg"],
    "bec:cyrus-cylinder": ["cyrus-decree-babylon-539bc.jpg"],
    "era:be-return-exile|Susa (Shushan \u2014 Esther & Nehemiah)": ["esther-before-king-susa.jpg"],
    "bec:susa": ["esther-before-king-susa.jpg"],
    "era:be-return-exile|Jerusalem (Rebuilt Temple & Walls)": ["zechariah-golden-lampstand-vision.jpg", "nehemiah-rebuilding-walls.jpg", "ezra-reading-law-water-gate.jpg"],
    "bec:nehemiah": ["nehemiah-rebuilding-walls.jpg"],
    "bec:ezra-return": ["ezra-reading-law-water-gate.jpg"],
    "bec:behistun": ["behistun-rock-inscription-media.jpg"],
    "bm:ev-behistun": ["behistun-rock-inscription-media.jpg"],
    "bgr:alexander-jerusalem": ["alexander-great-jerusalem-332bc.jpg"],
    // GS-312: Biblical World Empires (all 13 pins).
    "era:be-world-empires|Assur (Assyrian Heartland)": ["empire-assur-ziggurat-ruins.jpg"],
    "era:be-world-empires|Nineveh (Neo-Assyrian Capital)": ["empire-nineveh-lamassu-sennacherib.jpg"],
    "era:be-world-empires|Babylon (Neo-Babylonian Capital)": ["empire-babylon-ishtar-gate.jpg"],
    "era:be-world-empires|Susa (Persian Winter Capital)": ["empire-susa-palace-darius-ruins.jpg"],
    "era:be-world-empires|Persepolis (Persian Ceremonial Capital)": ["empire-persepolis-gate-of-all-nations.jpg"],
    "era:be-world-empires|Pella (Macedonia \u2014 Alexander's Capital)": ["empire-alexander-the-great-bust.jpg", "alexander-great-jerusalem-332bc.jpg"],
    "era:be-world-empires|Issus (Alexander Defeats Persia)": ["empire-battle-of-issus-alexander-mosaic.jpg"],
    "era:be-world-empires|Tyre (Alexander's Siege)": ["empire-tyre-causeway-ruins.jpg"],
    "era:be-world-empires|Alexandria (Ptolemaic Center & Septuagint)": ["empire-alexandria-ptolemy-bust-ruins.jpg"],
    "era:be-world-empires|Gaugamela (Fall of Persia)": ["empire-gaugamela-battle-darius-alexander.jpg"],
    "era:be-world-empires|Antioch on the Orontes (Seleucid & Roman East)": ["empire-seleucus-i-nicator-bust.jpg"],
    "era:be-world-empires|Rome (Roman Empire Capital)": ["empire-augustus-prima-porta-rome.jpg"],
    "era:be-world-empires|Caesarea Maritima (Roman Seat in Judea)": ["empire-caesarea-maritima-ruins.jpg"],
    "bsy:beth-horon": ["battle-of-emmaus-maccabees-165bc.jpg"],
    "era:be-maccabees-herod|Emmaus (Maccabean Victory)": ["battle-of-emmaus-maccabees-165bc.jpg", "eleazar-war-elephant-beth-zechariah.jpg"],
    "bsy:qumran": ["dead-sea-scrolls-qumran-caves.jpg"],
    "bch:qumran-scrolls": ["dead-sea-scrolls-qumran-caves.jpg"],
    "era:be-maccabees-herod|Qumran (Dead Sea Scrolls Community)": ["dead-sea-scrolls-qumran-caves.jpg"],
    "bsy:herod": ["herod-rebuilding-second-temple.jpg"],
    "bgr:herod-temple": ["herod-rebuilding-second-temple.jpg"],
    "era:be-maccabees-herod|Jerusalem Temple (Rededication & Herod's Expansion)": ["herod-rebuilding-second-temple.jpg"],
    // Migrations
    "bm:ev-2-esdras": ["arsareth-carpathian-valley.jpg"],
    "bm:gw-russia": ["caucasus-dariel-gorge-migration.jpg"],
    "bm:dan": ["danite-phoenician-mediterranean-ships.jpg"],
    "bm:zebulun": ["danite-phoenician-mediterranean-ships.jpg"],
    "bm:doc-arbroath": ["declaration-of-arbroath-1320.jpg"],
    // Life of Jesus
    "bg:tl-bethlehem-birth": ["nativity-bethlehem-shepherds.jpg"],
    "bg:sea-galilee-storm": ["jesus-calming-storm-galilee.jpg"],
    "bg:tabgha-5000": ["feeding-five-thousand-galilee.jpg"],
    "bg:transfiguration": ["transfiguration-mount-hermon.jpg"],
    "bg:good-samaritan-road": ["good-samaritan-jericho-road.jpg"],
    "bg:perea-prodigal": ["prodigal-son-father-embrace.jpg"],
    "bg:pw-triumphal-entry": ["triumphal-entry-palm-sunday.jpg"],
    "bg:pw-temple-cleansing": ["jesus-cleansing-temple-court.jpg"],
    "bg:pw-upper-room": ["last-supper-upper-room.jpg"],
    "bg:pw-gethsemane": ["gethsemane-olive-trees.jpg"],
    "bg:pw-golgotha": ["calvary-three-crosses-golgotha.jpg"],
    "bg:pw-resurrection": ["doubting-thomas-upper-room.jpg"],
    "bg:pw-ascension": ["ascension-mount-of-olives.jpg"],
    "era:be-jerusalem-3d|Garden of Gethsemane": ["gethsemane-olive-trees.jpg"],
    "era:be-jerusalem-3d|Golgotha (Calvary)": ["calvary-three-crosses-golgotha.jpg"],
    "era:be-jerusalem-3d|Upper Room (Mount Zion)": ["last-supper-upper-room.jpg"],
    "era:be-jerusalem-3d|Mount of Olives": ["ascension-mount-of-olives.jpg"],
    "era:be-miracles-jesus|Sea of Galilee (Calming the Storm & Walking on Water)": ["jesus-calming-storm-galilee.jpg"],
    "era:be-miracles-jesus|Bethsaida (Feeding the 5,000 & Healing a Blind Man)": ["feeding-five-thousand-galilee.jpg"],
    "era:be-miracles-jesus|Mount of Transfiguration (Hermon / Tabor)": ["transfiguration-mount-hermon.jpg"],
    // Early church & Revelation
    "era:be-apostles|Jerusalem (Pentecost)": ["stephen-first-martyr-jerusalem.jpg"],
    "era:be-apostles|Caesarea": ["peter-cornelius-caesarea-maritima.jpg"],
    "era:be-paul|Damascus": ["road-to-damascus-paul.jpg"],
    "era:be-paul|Corinth": ["paul-corinth-tentmaking-agora.jpg"],
    "era:be-paul|Malta": ["paul-shipwreck-malta.jpg"],
    "era:be-paul|Rome": ["paul-rome-house-arrest-letters.jpg"],
    "bgr:rome-house-arrest": ["paul-rome-house-arrest-letters.jpg"],
    "bgr:malta-shipwreck": ["paul-shipwreck-malta.jpg"],
    "era:be-bible-books|Island of Patmos (Book of Revelation)": ["john-patmos-revelation.jpg"],
    "brc:patmos": ["john-patmos-revelation.jpg"],
    "era:be-churches|Ephesus": ["ephesus-seven-churches-revelation.jpg"],
    "brc:ephesus": ["ephesus-seven-churches-revelation.jpg"],
    "era:be-churches|Smyrna": ["smyrna-polycarp-roman-arena.jpg"],
    "brc:smyrna": ["smyrna-polycarp-roman-arena.jpg"],
    "era:be-churches|Pergamum": ["pergamum-acropolis-altar-hill.jpg"],
    "brc:pergamum": ["pergamum-acropolis-altar-hill.jpg"],
    "era:be-churches|Thyatira": ["thyatira-purple-dye-guild-market.jpg"],
    "brc:thyatira": ["thyatira-purple-dye-guild-market.jpg"],
    "era:be-churches|Sardis": ["sardis-acropolis-temple-artemis.jpg"],
    "brc:sardis": ["sardis-acropolis-temple-artemis.jpg"],
    "era:be-churches|Philadelphia": ["philadelphia-open-door-archway.jpg"],
    "brc:philadelphia": ["philadelphia-open-door-archway.jpg"],
    "era:be-churches|Laodicea": ["laodicea-lukewarm-aqueduct-ruins.jpg"],
    "brc:laodicea": ["laodicea-lukewarm-aqueduct-ruins.jpg"],
    // Church history & law
    "bch:decius-diocletian": ["constantine-milvian-bridge-ad312.jpg"],
    "bch:nicaea-council": ["council-of-nicaea-ad325.jpg"],
    "bch:lyon-waldo": ["waldensians-alpine-valley-preachers.jpg"],
    "bch:mainz-gutenberg": ["gutenberg-bible-printing-press-1455.jpg"],
    "bch:oxford-wycliffe": ["wycliffe-tyndale-bible-translation.jpg"],
    "bch:london-kjv": ["king-james-bible-translators-1611.jpg"],
    "bch:northampton-awakening": ["great-awakening-open-air-preaching.jpg"],
    "bam:whitefield": ["great-awakening-open-air-preaching.jpg"],
    "bla:scotus": ["us-supreme-court-moses-ten-commandments.jpg"]
  };

  function sceneItem(file) {
    var c = SCENE_CATALOG[file];
    return c ? { src: file, title: c[0], ref: c[1], caption: c[2] } : null;
  }

  function scenesHtml(key) {
    var files = SCENE_KEYS[key];
    if (!files || !files.length) return "";
    var items = files.map(sceneItem).filter(Boolean);
    if (!items.length) return "";
    if (items.length === 1) return picHtml(items[0]);
    return galleryHtml(items);
  }

  // GS-315: pictures were appended at the END of pin popups and Play Timeline readouts,
  // below long text (and below the tall Revelation 12 sky panel), so they sat under the
  // visible fold and nobody saw them. Move each picture block up so it shows right away:
  //  - pin detail popup (#selected-body): right after the pin title line
  //  - Play Timeline readouts / other panels: first thing in the block that holds it.
  function topBlocks(container) {
    var out = [];
    var kids = container.children;
    for (var i = 0; i < kids.length; i += 1) {
      var k = kids[i];
      if (k.classList && (k.classList.contains("bsp-gallery") ||
          (k.classList.contains("bsp-card") && !(k.parentElement && k.parentElement.classList.contains("bsp-gallery-grid"))))) {
        out.push(k);
      }
    }
    return out;
  }

  function placeInSelectedBody(body) {
    var blocks = topBlocks(body);
    if (!blocks.length) return;
    // Title line = everything before the first <br>.
    var anchorNode = null;
    for (var i = 0; i < body.childNodes.length; i += 1) {
      if (body.childNodes[i].nodeName === "BR") { anchorNode = body.childNodes[i]; break; }
    }
    var ref = anchorNode ? anchorNode.nextSibling : body.firstChild;
    blocks.forEach(function (blk) {
      if (blk === ref) { ref = blk.nextSibling; return; }
      // already directly after the title (skipping <br>s)?
      body.insertBefore(blk, ref);
      ref = blk.nextSibling;
    });
  }

  function placeInContainer(container) {
    if (!container || container.nodeType !== 1) return;
    if (container.id === "selected-body") { placeInSelectedBody(container); return; }
    var blocks = topBlocks(container);
    if (!blocks.length) return;
    var first = container.firstElementChild;
    blocks.forEach(function (blk) {
      if (blk === first) { first = blk.nextElementSibling; return; }
      container.insertBefore(blk, first);
    });
  }

  function placeAll(scope) {
    var rootEl = scope && scope.querySelectorAll ? scope : document;
    var found = rootEl.querySelectorAll(".bsp-card, .bsp-gallery");
    var parents = [];
    for (var i = 0; i < found.length; i += 1) {
      var el = found[i];
      if (el.closest("#bsp-lightbox")) continue;
      var holder = el.classList.contains("bsp-card") ? (el.closest(".bsp-gallery") || el) : el;
      var par = holder.parentElement;
      if (par && parents.indexOf(par) < 0) parents.push(par);
    }
    if (scope && scope.nodeType === 1 && (scope.classList.contains("bsp-card") || scope.classList.contains("bsp-gallery"))) {
      var h2 = scope.classList.contains("bsp-card") ? (scope.closest(".bsp-gallery") || scope) : scope;
      if (h2.parentElement && parents.indexOf(h2.parentElement) < 0) parents.push(h2.parentElement);
    }
    parents.forEach(placeInContainer);
  }

  var placeQueued = false;
  function queuePlace() {
    if (placeQueued) return;
    placeQueued = true;
    setTimeout(function () { placeQueued = false; try { placeAll(document); } catch (e) { /* never break popups */ } }, 0);
  }

  function startPlacer() {
    if (typeof MutationObserver === "undefined" || !document.body) return;
    new MutationObserver(function (muts) {
      for (var i = 0; i < muts.length; i += 1) {
        var m = muts[i];
        if (m.target && m.target.closest && m.target.closest(".bsp-card, .bsp-gallery, #bsp-lightbox")) continue;
        if (m.addedNodes && m.addedNodes.length) { queuePlace(); return; }
        if (m.type === "characterData") { queuePlace(); return; }
      }
    }).observe(document.body, { childList: true, subtree: true, characterData: true });
    queuePlace();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", startPlacer);
  else startPlacer();


  // GS-316: pin popups open scrolled to the very top (title + picture visible).
  //  - #selected-body kept its scroll position from the previous pin, and closing + reopening kept it too.
  //  - moving the picture card up to the top could shift the view down (scroll anchoring).
  // Reset scrollTop to 0 whenever the pin popup opens or shows a different pin, right after a picture
  // card is inserted/moved, and when that picture finishes loading -- but never after the user has
  // scrolled the current pin popup themselves.
  var scrollState = typeof WeakMap === "function" ? new WeakMap() : null;
  var scrollStateFallback = [];
  function stOf(el) {
    if (scrollState) {
      var s = scrollState.get(el);
      if (!s) { s = { sig: null, userScrolled: false, programmatic: false }; scrollState.set(el, s); }
      return s;
    }
    for (var i = 0; i < scrollStateFallback.length; i += 1) if (scrollStateFallback[i].el === el) return scrollStateFallback[i].s;
    var n = { sig: null, userScrolled: false, programmatic: false };
    scrollStateFallback.push({ el: el, s: n });
    return n;
  }
  function pinSignature(body) {
    var t = "";
    for (var i = 0; i < body.childNodes.length && t.length < 160; i += 1) {
      var n = body.childNodes[i];
      if (n.nodeType === 1 && n.classList && (n.classList.contains("bsp-card") || n.classList.contains("bsp-gallery"))) continue;
      t += n.textContent || "";
    }
    return t.slice(0, 160);
  }
  function resetTop(el) {
    if (!el) return;
    var s = stOf(el);
    if (s.userScrolled) return;
    if (el.scrollTop !== 0) {
      s.programmatic = true;
      el.scrollTop = 0;
      setTimeout(function () { s.programmatic = false; }, 0);
    }
  }
  function watchScroll(el) {
    if (!el || el._gs316ScrollWatch) return;
    el._gs316ScrollWatch = true;
    el.addEventListener("scroll", function () {
      var s = stOf(el);
      if (s.programmatic) return;
      if (el.scrollTop > 0) s.userScrolled = true;
    }, { passive: true });
  }
  function syncSelectedScroll(newPin) {
    var card = document.getElementById("selected");
    var body = document.getElementById("selected-body");
    if (!card || !body) return;
    watchScroll(body);
    var s = stOf(body);
    var hidden = card.hidden || getComputedStyle(card).display === "none";
    if (hidden) { s.wasHidden = true; return; }
    var sig = pinSignature(body);
    if (newPin || s.wasHidden || s.sig !== sig) {
      s.userScrolled = false;
      s.sig = sig;
    }
    s.wasHidden = false;
    resetTop(body);
    // layout / picture loading can settle a moment later
    setTimeout(function () { resetTop(body); }, 60);
    setTimeout(function () { resetTop(body); }, 350);
  }
  function resetPictureHolders(scope) {
    var rootEl = scope && scope.querySelectorAll ? scope : document;
    var found = rootEl.querySelectorAll(".bsp-card img, .bsp-gallery img");
    for (var i = 0; i < found.length; i += 1) {
      var img = found[i];
      var holder = img.closest("#selected-body, .btl-body, .bgt-readout");
      if (!holder || img.closest("#bsp-lightbox")) continue;
      watchScroll(holder);
      if (holder.id !== "selected-body") {
        var hs = stOf(holder);
        var hsig = (holder.textContent || "").replace(/\s+/g, " ").slice(0, 200);
        if (hs.sig !== hsig) { hs.sig = hsig; hs.userScrolled = false; }
        resetTop(holder);
      }
      if (!img._gs316LoadHook) {
        img._gs316LoadHook = true;
        (function (h) {
          img.addEventListener("load", function () {
            if (h.id === "selected-body") syncSelectedScroll(false);
            resetTop(h);
          });
        })(holder);
      }
    }
  }
  function startScrollReset() {
    var card = document.getElementById("selected");
    var body = document.getElementById("selected-body");
    if (!card || !body || typeof MutationObserver === "undefined") return;
    watchScroll(body);
    new MutationObserver(function () { syncSelectedScroll(false); resetPictureHolders(document); })
      .observe(card, { attributes: true, attributeFilter: ["hidden", "class"] });
    new MutationObserver(function () { syncSelectedScroll(false); resetPictureHolders(document); })
      .observe(body, { childList: true }); /* signature decides new pin */
    // picture cards moved inside Play Timeline readouts
    new MutationObserver(function (muts) {
      for (var i = 0; i < muts.length; i += 1) {
        var t = muts[i].target;
        if (t && t.nodeType === 1 && t.closest && t.closest(".btl-body, .bgt-readout")) { resetPictureHolders(document); return; }
      }
    }).observe(document.body, { childList: true, subtree: true });
    syncSelectedScroll(true);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", startScrollReset);
  else startScrollReset();


  // GS-316: keep the pin popup beside Play Timeline. popup-resize.js moves a newly opened popup
  // beside another open popup, but the shared pin-card code (fillSelected in cesium.js) clears the
  // card's inline left/top every time the card content changes (e.g. each Play Timeline stop), which
  // dropped the card back onto the right-docked spot on top of Play Timeline. On desktop, whenever
  // the right-docked pin card overlaps another open popup and the user has not dragged or resized it,
  // move it to the free side beside that popup.
  function rectOf(e) { var r = e.getBoundingClientRect(); return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height }; }
  function overlaps(a, b) {
    var x = Math.min(a.right, b.right) - Math.max(a.left, b.left);
    var y = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
    return x > 2 && y > 2;
  }
  function shown(e) {
    if (!e || e.hidden || !e.isConnected) return false;
    var cs = getComputedStyle(e);
    if (cs.display === "none" || cs.visibility === "hidden") return false;
    var r = e.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  }
  function keepBesidePopups() {
    if (window.innerWidth <= 800) return;
    var card = document.getElementById("selected");
    if (!shown(card)) { if (card) card.classList.remove("gs316-beside"); return; }
    var cl = card.classList;
    if (cl.contains("gsa-dragged") || cl.contains("gsa-popup-sized") || cl.contains("gsa-popup-fs") || cl.contains("gsa-rz-active")) { cl.remove("gs316-beside"); return; }
    for (var i = 0; i < cl.length; i += 1) if (/minimized$/.test(cl[i]) || cl[i] === "is-min") return;
    var others = [];
    var tl = document.getElementById("btl-popup");
    if (shown(tl) && !tl.classList.contains("gsa-popup-fs")) others.push(tl);
    var hosts = document.querySelectorAll(".gsa-rz-host");
    for (var h = 0; h < hosts.length; h += 1) {
      var o = hosts[h];
      if (o === card || o === tl || card.contains(o) || o.contains(card) || others.indexOf(o) >= 0) continue;
      if (o.closest && o.closest("#welcome, .welcome, #bsp-lightbox")) continue;
      if (!shown(o) || o.classList.contains("gsa-popup-fs")) continue;
      var orr = o.getBoundingClientRect();
      if (orr.width >= window.innerWidth - 2 && orr.height >= window.innerHeight - 2) continue;
      others.push(o);
    }
    if (!others.length) { cl.remove("gs316-beside"); return; }
    if (cl.contains("gs316-beside")) return; /* held beside by CSS; inline clears cannot undo it */
    var r = rectOf(card);
    var hit = others.filter(function (o) { return overlaps(r, rectOf(o)); });
    if (!hit.length) return;
    var vw = window.innerWidth, vh = window.innerHeight, gap = 12, m = 4;
    var cands = [];
    hit.forEach(function (o) {
      var q = rectOf(o);
      cands.push({ l: q.left - gap - r.width, t: 68 });
      cands.push({ l: q.right + gap, t: 68 });
    });
    for (var c = 0; c < cands.length; c += 1) {
      var cd = cands[c];
      if (cd.l < m || cd.l + r.width > vw - m) continue;
      var rect = { left: cd.l, top: cd.t, right: cd.l + r.width, bottom: cd.t + r.height };
      if (others.some(function (o) { return overlaps(rect, rectOf(o)); })) continue;
      card.style.setProperty("--gs316-beside-left", Math.round(cd.l) + "px");
      card.classList.add("gs316-beside");
      return;
    }
  }
  var besideQueued = false;
  function queueBeside() {
    if (besideQueued) return;
    besideQueued = true;
    setTimeout(function () { besideQueued = false; try { keepBesidePopups(); } catch (e) { /* never break popups */ } }, 320);
  }
  function startBeside() {
    if (typeof MutationObserver === "undefined" || !document.body) return;
    new MutationObserver(queueBeside).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["hidden", "style", "class"] });
    window.addEventListener("resize", queueBeside);
    queueBeside();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", startBeside);
  else startBeside();

  root.GsaBibleScenePicHtml = picHtml;
  root.GsaBibleScenesHtml = scenesHtml;
  root.GsaBibleSceneGalleryHtml = galleryHtml;
  root.GsaBibleScenePicClose = closeLightbox;
})(typeof window !== "undefined" ? window : this);
