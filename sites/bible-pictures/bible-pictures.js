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
    if (src === "/bible-migrations/img/tribe-reuben.png") return src + "?v=reuben-mandrake-20261227";
    if (src === "/bible-migrations/img/tribe-ephraim.png" || src === "/bible-migrations/img/tribe-manasseh.png") return src + "?v=ephraim-manasseh-20261227";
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
    "atlas-adummim.jpg": ["The Ancient Road between Jerusalem and Jericho", "", "A historical aerial view of the ancient road between Jerusalem and Jericho, near the traditional site of the Good Samaritan's Inn."],
    "atlas-tel-arad.jpg": ["The Ancient Fortress of Tel Arad", "", "Ruins of the ancient fortress at Tel Arad in the northern Negev."],
    "atlas-straight-street.jpg": ["Straight Street in Damascus", "", "A historical photograph of Straight Street in Damascus."],
    "atlas-avdat.jpg": ["Avdat on the Incense Route", "", "The ruins of Avdat, a Nabataean city on the Incense Route through the Negev."],
    "atlas-via-appia.jpg": ["The Via Appia at Minturno", "", "The paved surface of the ancient Via Appia at Minturno, Italy."],
    "atlas-barada.jpg": ["The Barada River", "", "A historical view of the Barada River, the ancient Abana, near Damascus."],
    "atlas-adriatic.jpg": ["The Adriatic Sea", "", "The Adriatic Sea along the Croatian coast."],
    "atlas-wadi-qelt.jpg": ["Wadi Qelt", "", "A historical photograph of the landscape of Wadi Qelt, west of Jericho."],
    "atlas-litani.jpg": ["The Litani River", "", "The southern course of the Litani River in Lebanon."],
    "atlas-dead-sea.jpg": ["The Dead Sea", "", "The eastern shore of the Dead Sea, the biblical Salt Sea."],
    "atlas-kishon.jpg": ["The Kishon River", "", "A historical photograph of the Kishon River near the Mediterranean coast."],
    "atlas-ein-gedi.jpg": ["The Waterfall at En-gedi", "", "The lower waterfall at En-gedi, west of the Dead Sea."],
    "atlas-jabbok.jpg": ["The Jabbok River", "", "A historical photograph of the Jabbok River, also known as the Zarqa, east of the Jordan."],
    "atlas-lake-hula.jpg": ["Lake Hula and Mount Hermon", "", "A historical view of the Hula district, traditionally associated with the Waters of Merom, with Mount Hermon in the distance."],
    "atlas-susa.jpg": ["The Ancient Mounds of Susa", "", "The mounds of the royal city and acropolis of ancient Susa."],
    "atlas-jericho.jpg": ["Ancient Jericho at Tell es-Sultan", "", "An aerial view of Tell es-Sultan, the archaeological site of ancient Jericho."],
    "atlas-babylon.jpg": ["The Ruins of Babylon", "", "A historical photograph of the ruins of Babylon, taken in 1932."],
    "atlas-nineveh.jpg": ["The Archaeological Site of Nineveh", "", "The archaeological site of Nineveh, the ancient capital of Assyria."],
    "atlas-samaria-ruins.jpg": ["The Colonnaded Street of Samaria", "", "A historical photograph of the colonnaded street among the ruins of Samaria."],
    "atlas-jordan-river.jpg": ["The Jordan River", "", "A historical aerial photograph of the winding course of the Jordan River."],
    "atlas-philippi.jpg": ["The Ruins of Philippi", "", "Ancient remains at Philippi, a city on the Via Egnatia in Macedonia."],
    "atlas-besor.jpg": ["The Brook of Besor", "", "A historical photograph of the Besor stream in the northern Negev."],
    "atlas-el-arish.jpg": ["El Arish in Northern Sinai", "", "A historical view of El Arish, where the Wadi El Arish reaches the Mediterranean Sea."],
    "atlas-habor.jpg": ["Irrigation Canal at Hasakah", "", "An irrigation canal near Hasakah in northeastern Syria, in the valley of the Habor River."],
    "atlas-jericho-spring.jpg": ["The Spring of Jericho", "", "The spring of Ein es-Sultan at Jericho, traditionally known as the Spring of Elisha."],
    "atlas-mediterranean.jpg": ["The Mediterranean Coast", "", "The Mediterranean coast north of Latakia, on the eastern shore of the Great Sea."],
    // GS-348: United Kingdom and Divided Kingdom & Exile.
    "kingdoms-jabesh.jpg": ["The Men of Jabesh-gilead Recover Saul and His Sons", "1 Samuel 31:11–13", "The valiant men of Jabesh-gilead took the bodies of Saul and his sons from the wall of Beth-shan and buried them at Jabesh."],
    "kingdoms-nob.jpg": ["David Receives the Sword of Goliath at Nob", "1 Samuel 21:1–9", "Ahimelech the priest at Nob gave David the hallowed bread and the sword of Goliath as David fled from Saul."],
    "kingdoms-gilboa.jpg": ["The Battle of Mount Gilboa", "1 Samuel 31:1–6", "The Philistines defeated Israel on Mount Gilboa, where Saul and his sons Jonathan, Abinadab and Melchishua died."],
    "kingdoms-machpelah.jpg": ["The Cave of Machpelah at Hebron", "Genesis 23:19–20; Genesis 49:29–31", "Abraham bought the cave and field of Machpelah as a family burial place for Sarah and the patriarchs."],
    "kingdoms-joshua-tomb.jpg": ["Traditional Tomb of Joshua", "Joshua 24:29–30", "Joshua was buried in the border of his inheritance at Timnath-serah in Mount Ephraim."],
    "kingdoms-samuel-tomb.jpg": ["Traditional Tomb of Samuel", "1 Samuel 25:1", "All Israel gathered to lament Samuel, and they buried him at his home in Ramah."],
    "kingdoms-egypt3.jpg": ["Shoshenq I of Egypt", "1 Kings 11:40; 1 Kings 14:25–26", "Shoshenq I, commonly identified with the biblical Shishak, ruled Egypt during its Third Intermediate Period."],
    "kingdoms-egypt4.jpg": ["Taharqa, Kushite Pharaoh of Egypt", "2 Kings 19:9", "Taharqa, the biblical Tirhakah, was a Kushite ruler of Egypt's Twenty-fifth Dynasty."],
    "kingdoms-gandhara.jpg": ["Cremation Urn of the Gandhara Grave Culture", "Gandhara grave culture", "This terracotta cremation urn from the Swat Valley dates to about 1200 BC and belongs to the Gandhara grave culture."],
    "kingdoms-greece.jpg": ["Greek Bronze Horse of the Geometric Period", "8th century BC", "Small bronze horses were among the offerings dedicated at Greek sanctuaries during the Geometric period."],
    "kingdoms-latene.jpg": ["Bronze Vessels of the La Tène Culture", "La Tène culture", "Decorated bronze vessels from Waldalgesheim reflect the craftsmanship of the Iron Age La Tène culture."],
    "kingdoms-lusatian.jpg": ["Urn of the Lusatian Culture", "Lusatian culture", "Decorated urns are characteristic finds of the Lusatian culture of Central Europe."],
    "kingdoms-naioth.jpg": ["Saul Prophesies before Samuel", "1 Samuel 19:18–24", "David fled to Samuel at Naioth in Ramah, and Saul himself prophesied when he arrived there."],
    "kingdoms-abigail.jpg": ["Abigail Meets David", "1 Samuel 25:18–35", "Abigail brought provisions to David and persuaded him not to take revenge on Nabal and his household."],
    "kingdoms-dor.jpg": ["Tel Dor on the Mediterranean Coast", "1 Kings 4:11", "Dor was a coastal city and the center of one of Solomon's administrative districts."],
    "kingdoms-sochoh.jpg": ["Ancient Remains at Sochoh", "1 Kings 4:10; 1 Samuel 17:1", "Sochoh stood in the Shephelah and belonged to Solomon's district of Aruboth, Sochoh and Hepher."],
    "kingdoms-nathan.jpg": ["Nathan Rebukes David", "2 Samuel 12:1–13", "The prophet Nathan confronted David after his sin with Bathsheba and the death of Uriah, and David confessed his sin."],
    "kingdoms-absalom.jpg": ["The Death of Absalom", "2 Samuel 18:6–17", "Absalom's rebellion ended in the wood of Ephraim, where he was caught in an oak and killed."],
    "kingdoms-araunah.jpg": ["David at the Threshing Floor of Araunah", "2 Samuel 24:18–25", "David bought the threshing floor of Araunah and built an altar there to the LORD."],
    "kingdoms-gihon.jpg": ["The Gihon Spring at Jerusalem", "1 Kings 1:32–40", "Solomon was anointed king at the Gihon Spring, below the City of David."],
    "kingdoms-elijah-wilderness.jpg": ["An Angel Brings Food to Elijah", "1 Kings 19:3–8", "Fleeing from Jezebel, Elijah went into the wilderness beyond Beersheba, where an angel gave him food and water."],
    "kingdoms-shunem.jpg": ["Elisha and the Shunammite Woman", "2 Kings 4:8–37", "A woman of Shunem prepared a room for Elisha, and the prophet restored her son to life."],
    "kingdoms-hazael.jpg": ["Hazael, King of Aram", "2 Kings 8:7–15", "Elisha went to Damascus and foretold that Hazael would become king over Syria."],
    "kingdoms-rehoboam.jpg": ["Rehoboam and the Division of the Kingdom", "1 Kings 12:1–19", "Rehoboam rejected the counsel of the elders, and the northern tribes broke away from the house of David."],
    "kingdoms-jehu.jpg": ["Jehu and Jezebel at Jezreel", "2 Kings 9:30–37", "At Jezreel, Jehu carried out the judgment pronounced against Jezebel and the house of Ahab."],
    "kingdoms-don.jpg": ["The Don River", "Eastern Europe", "The Don flows through the steppe of Eastern Europe into the Sea of Azov."],
    "kingdoms-dnieper.jpg": ["The Dnieper River at Kyiv", "Eastern Europe", "The Dnieper flows south through Eastern Europe to the Black Sea."],
    "kingdoms-dniester.jpg": ["The Dniester River", "Eastern Europe", "The Dniester flows between the Dnieper and the Danube toward the Black Sea."],
    "kingdoms-danube.jpg": ["The Danube at Budapest", "Central Europe", "The Danube crosses Central Europe and flows eastward to the Black Sea."],
    "kingdoms-donegal.jpg": ["The Coast of Donegal", "Ireland", "The Atlantic coast of County Donegal lies in the northwest of Ireland."],
    "kingdoms-nimrud.jpg": ["Palace Entrance at Nimrud", "Assyria", "Winged guardian figures stood at the entrances of the Assyrian royal palace at Calah, also known as Nimrud."],
    "kingdoms-josephus.jpg": ["The Writings of Josephus", "Antiquities 11.5.2", "Josephus recorded that the ten tribes remained beyond the Euphrates in his own day."],
    "kingdoms-memphis.jpg": ["Ancient Memphis", "Egypt", "Memphis was an ancient capital of Egypt on the Nile, conquered by Cambyses II of Persia in 525 BC."],
    "kingdoms-tiglath.jpg": ["Tiglath-pileser III", "2 Kings 15:29", "Tiglath-pileser III of Assyria captured Galilee and Gilead and carried their inhabitants into exile."],
    "kingdoms-nahum.jpg": ["The Prophet Nahum", "Nahum 1:1", "Nahum of Elkosh proclaimed the coming destruction of Nineveh."],
    "kingdoms-khorsabad.jpg": ["Relief from Sargon II's Palace at Dur-Sharrukin", "Isaiah 20:1", "Sargon II built Dur-Sharrukin, now Khorsabad, as a new royal capital of Assyria."],
    "kingdoms-lachish.jpg": ["The Siege Ramp at Lachish", "2 Kings 18:13–14", "The remains of the Assyrian siege ramp at Lachish testify to Sennacherib's attack on this fortified city of Judah."],
    "kingdoms-tahpanhes.jpg": ["Reconstruction of a Palace at Tahpanhes", "Jeremiah 43:7–9", "After the fall of Jerusalem, a remnant of Judah went to Tahpanhes in Egypt and took Jeremiah with them."],
    "kingdoms-joel.jpg": ["The Prophet Joel", "Joel 1–2", "Joel described a devastating locust plague and proclaimed the Day of the LORD and the outpouring of God's Spirit."],
    "kingdoms-zephaniah.jpg": ["The Prophet Zephaniah", "Zephaniah 1:1", "Zephaniah prophesied in Judah during the reign of King Josiah."],
    "kingdoms-babylon-exile.jpg": ["The Exile from Jerusalem", "2 Kings 24:14–16; 2 Kings 25:11", "The Babylonians carried the people of Judah away from Jerusalem into exile."],
    "kingdoms-hazor.jpg": ["Ancient Gate at Hazor", "1 Kings 9:15", "Solomon fortified Hazor, the northern gateway city, together with Megiddo and Gezer."],
    "kingdoms-tamar.jpg": ["Ein Hazeva, Associated with Tamar", "1 Kings 9:18", "Ein Hazeva in the Arava is commonly associated with Tamar, which Solomon built in the southern wilderness."],
    "kingdoms-riblah.jpg": ["Zedekiah Brought before Nebuchadnezzar", "2 Kings 25:6–7", "Zedekiah was captured and brought before Nebuchadnezzar at Riblah, where judgment was pronounced upon him."],
    "kingdoms-aphek.jpg": ["Antipatris at Aphek", "1 Samuel 4:1; 1 Samuel 29:1", "Aphek, later the site of Antipatris, was a gathering place for the Philistine armies."],
    "kingdoms-rephaim.jpg": ["The Valley of Rephaim", "2 Samuel 5:17–25", "David twice defeated the Philistines when they spread themselves through the Valley of Rephaim."],
    "kingdoms-zarephath.jpg": ["Elijah Restores the Widow's Son at Zarephath", "1 Kings 17:8–24", "Elijah stayed with a widow at Zarephath, whose flour and oil did not fail, and the LORD restored her son through the prophet's prayer."],
    "kingdoms-ziklag.jpg": ["David before Ziklag", "1 Samuel 27:5–6; 1 Samuel 30:1–20", "Achish gave Ziklag to David. After the Amalekites burned the city, David pursued them and recovered everything."],
    "kingdoms-david-tomb.jpg": ["Traditional Tomb of King David", "1 Kings 2:10; Acts 2:29", "David was buried in the City of David. This site on Mount Zion has long been honored as his traditional tomb."],
    "kingdoms-ziph.jpg": ["David and Jonathan", "1 Samuel 23:15–18", "Jonathan went to David in the wood in the wilderness of Ziph and strengthened his hand in God."],
    "kingdoms-michal.jpg": ["Michal Helps David Escape", "1 Samuel 19:11–17", "Michal let David down through a window so that he could escape from Saul's messengers."],
    "kingdoms-naboth.jpg": ["Jezebel Has Naboth Killed", "1 Kings 21:1–24", "Naboth refused to give his ancestral vineyard at Jezreel to King Ahab, and Jezebel arranged for Naboth to be killed."],
    "kingdoms-ramoth.jpg": ["The Death of Ahab at Ramoth-gilead", "1 Kings 22:29–40", "Ahab went to battle against the Arameans at Ramoth-gilead and died from an arrow wound."],
    "kingdoms-chernoles.jpg": ["Hill Fort of the Chernoles Culture", "Chernoles culture", "The Chernoles culture occupied fortified settlements in the forest-steppe of present-day Ukraine during the early Iron Age."],
    "kingdoms-danzig.jpg": ["Historic Gdańsk", "Baltic Coast", "Gdańsk, historically known as Danzig, is a Baltic seaport near the mouth of the Vistula."],
    "kingdoms-nimrud-archive.jpg": ["Assyrian Cuneiform Inscription from Nimrud", "Assyrian records", "Assyrian royal inscriptions and records from Nimrud document the campaigns and administration of the Assyrian Empire."],
    "kingdoms-cyrus-babylon.jpg": ["Cyrus and the Fall of Babylon", "Daniel 5:30–31", "In 539 BC the forces of Cyrus took Babylon, ending the Neo-Babylonian Empire."],
    "kingdoms-jehoiachin.jpg": ["Evil-Merodach and Neriglissar", "2 Kings 25:27–30", "Evil-Merodach, king of Babylon, released Jehoiachin from prison and gave him a place of honor at the royal table."],
    "kingdoms-elisha-call.jpg": ["The Calling of Elisha", "1 Kings 19:19–21", "Elijah found Elisha plowing and cast his mantle upon him, and Elisha left his oxen and followed Elijah."],
    "kingdoms-elisha-gilgal.jpg": ["Elisha Makes the Stew Safe at Gilgal", "2 Kings 4:38–41", "At Gilgal, Elisha made a pot of harmful stew safe for the sons of the prophets to eat."],
    "kingdoms-hebron-david.jpg": ["David Anointed King at Hebron", "2 Samuel 2:1–4; 2 Samuel 5:1–5", "The men of Judah anointed David king at Hebron, where he reigned seven and a half years before becoming king over all Israel."],
    "kingdoms-hachilah.jpg": ["David and Abishai at Saul's Camp", "1 Samuel 26:5–12", "David and Abishai entered Saul's sleeping camp on the hill of Hachilah and took his spear and cruse of water, sparing Saul's life."],
    "kingdoms-elijah-horeb.jpg": ["Elijah in the Cave at Horeb", "1 Kings 19:8–13", "Elijah came to a cave at Horeb, and the LORD spoke to him there in a still small voice."],
    "kingdoms-maon.jpg": ["Ruins of Maon", "1 Samuel 23:24–28", "David escaped from Saul in the wilderness of Maon when Saul was called away to meet a Philistine raid."],
    "kingdoms-america-mounds.jpg": ["Ancient Mounds at Marietta", "Archaeology of the United States", "Nineteenth-century surveys of ancient mounds in North America accompanied discussions of the origins of the continent's peoples."],
    // GS-347: Exodus, Conquest & Judges.
    "exodus-judges-israel-in-egypt.jpg": ["Israel in Egypt", "Exodus 1:11–14", "The Israelites labored under Egyptian taskmasters, building the store cities of Pithom and Raamses."],
    "exodus-judges-elim.jpg": ["Encampment at Elim", "Exodus 15:27; Numbers 33:9", "At Elim the Israelites found twelve wells of water and seventy palm trees, and they camped there beside the water."],
    "exodus-judges-water-rock.jpg": ["Moses Brings Water from the Rock", "Exodus 17:1–7", "At Rephidim the LORD told Moses to strike the rock in Horeb, and water came out for the people to drink."],
    "exodus-judges-zin.jpg": ["The Wilderness of Zin", "Numbers 20:1; Numbers 33:36", "The Wilderness of Zin lies in the Negev, where Israel camped at Kadesh during the wilderness years."],
    "exodus-judges-lebanon.jpg": ["The Beqaa Valley of Lebanon", "Joshua 11:17; Joshua 13:5–6", "The Beqaa Valley lies between the Lebanon and Anti-Lebanon mountains, near the northern limit reached by the spies at Rehob."],
    "exodus-judges-rahab.jpg": ["Rahab and the Two Spies", "Joshua 2:1–21", "Rahab sheltered the two spies Joshua sent from Shittim to Jericho and helped them escape over the city wall."],
    "exodus-judges-ai.jpg": ["The Taking of Ai", "Joshua 8:1–29", "After the judgment of Achan, Joshua captured Ai by drawing its defenders out of the city and setting an ambush."],
    "exodus-judges-ebal.jpg": ["Mount Ebal", "Joshua 8:30–35", "Joshua built an altar on Mount Ebal, near Shechem, and read the words of the law before all Israel."],
    "exodus-judges-shephelah-cave.jpg": ["A Cave in the Shephelah", "Joshua 10:16–27", "The limestone hills of the Shephelah contain many caves. The five Amorite kings hid in a cave at Makkedah after their defeat by Joshua."],
    "exodus-judges-yattir.jpg": ["The Countryside of Jattir", "Joshua 21:13–14", "Jattir lay in the southern hill country of Judah, on the edge of the Negev, and was given to the priests."],
    "exodus-judges-hula.jpg": ["The Hula Valley", "Joshua 11:1–9", "The Hula Valley of Upper Galilee is commonly associated with the Waters of Merom, where Joshua defeated the northern coalition led by Jabin of Hazor."],
    "exodus-judges-ehud.jpg": ["Ehud and Eglon, King of Moab", "Judges 3:12–30", "Ehud of Benjamin killed Eglon, king of Moab, who had taken the City of Palms, and delivered Israel from Moabite oppression."],
    "exodus-judges-moab.jpg": ["A Moabite Stele", "Numbers 21:11–13", "This ancient stone monument comes from Moab, the kingdom on the plateau east of the Dead Sea."],
    "exodus-judges-harosheth.jpg": ["The Defeat of Sisera", "Judges 4:15–24", "The LORD routed Sisera and his chariots before Barak, who pursued the army to Harosheth of the Gentiles."],
    "exodus-judges-gideon.jpg": ["Gideon's Calling", "Judges 6:11–24", "The angel of the LORD appeared to Gideon at Ophrah and called him to save Israel from the Midianites."],
    "exodus-judges-moreh.jpg": ["The Hill of Moreh", "Judges 7:1–22", "The Midianites camped in the Jezreel Valley by the hill of Moreh, where Gideon's three hundred men routed them at night."],
    "exodus-judges-beth-shan.jpg": ["The Beth-shean Valley", "Judges 7:22", "The valley descending from Jezreel toward Beth-shean leads to the Jordan, the direction in which the Midianites fled from Gideon."],
    "exodus-judges-jephthah.jpg": ["Jephthah and His Daughter", "Judges 11:29–40", "After defeating the Ammonites, Jephthah returned to Mizpah in Gilead, where his daughter came out to meet him."],
    "exodus-judges-arnon.jpg": ["The Arnon River", "Numbers 21:13–15; Judges 11:26", "The Arnon flows through a deep gorge into the Dead Sea and formed the northern boundary of Moab."],
    "exodus-judges-amman.jpg": ["The Citadel of Rabbah", "Deuteronomy 3:11; 2 Samuel 12:26–29", "The ancient citadel of Amman stands at Rabbah, the capital of the Ammonites, east of the Jordan."],
    "exodus-judges-samson-birth.jpg": ["The Sacrifice of Manoah", "Judges 13:2–24", "The angel of the LORD appeared to Manoah and his wife near Zorah and announced the birth of Samson, who would be a Nazirite from birth."],
    "exodus-judges-samson-lion.jpg": ["Samson and the Lion", "Judges 14:5–9", "On the way to Timnah, Samson killed a young lion that attacked him; later he found honey in its carcass."],
    "exodus-judges-samson-ashkelon.jpg": ["Samson Returns from Ashkelon", "Judges 14:19", "Samson went down to Ashkelon and struck down thirty men, taking their garments to pay those who had explained his riddle."],
    "exodus-judges-samson-jawbone.jpg": ["Samson at Lehi", "Judges 15:14–17", "At Lehi, Samson broke the ropes that bound him and struck down a thousand Philistines with the jawbone of a donkey."],
    "exodus-judges-delilah.jpg": ["Samson and Delilah", "Judges 16:4–21", "In the Valley of Sorek, Delilah learned the secret of Samson's strength, and his seven locks of hair were shaved while he slept."],
    "exodus-judges-gibeah.jpg": ["The Outrage at Gibeah", "Judges 19:22–30; Judges 20:1–48", "The crime committed at Gibeah in Benjamin led the other tribes of Israel to assemble and go to war against Benjamin."],
    "exodus-judges-samuel-birth.jpg": ["Hannah Brings Samuel to the Sanctuary", "1 Samuel 1:1–28", "Hannah and Elkanah of Ramathaim-zophim received Samuel in answer to prayer, and Hannah dedicated him to the service of the LORD."],
    "exodus-judges-ebenezer.jpg": ["News of the Capture of the Ark", "1 Samuel 4:1–18", "After the Philistines defeated Israel at Ebenezer and captured the Ark of the Covenant, a messenger brought the news to Eli at Shiloh."],
    "exodus-judges-dagon.jpg": ["The Ark in the Temple of Dagon", "1 Samuel 5:1–5", "When the Philistines placed the Ark of the Covenant in the temple of Dagon at Ashdod, the image of Dagon fell before the Ark."],
    "exodus-judges-gath.jpg": ["Tel Zafit, Ancient Gath", "1 Samuel 5:8–9", "The mound of Tel Zafit is the site of Gath, one of the five Philistine cities, where the Ark was brought from Ashdod."],
    "exodus-judges-ekron.jpg": ["Ancient Objects from Ekron", "1 Samuel 5:10–12", "These objects were excavated at Ekron, the Philistine city from which the people urged that the Ark of the Covenant be returned to Israel."],
    "exodus-judges-ark-return.jpg": ["The Philistines Send Back the Ark", "1 Samuel 6:1–15", "After seven months among the Philistines, the Ark of the Covenant was sent back to Israel and arrived at Beth-shemesh."],
    "exodus-judges-kiriath.jpg": ["Kiriath-jearim", "1 Samuel 7:1–2", "The Ark of the Covenant remained in the house of Abinadab at Kiriath-jearim for twenty years."],
    "exodus-judges-mizpah.jpg": ["Tel en-Nasbeh, Identified with Mizpah", "1 Samuel 7:5–13", "At Mizpah in Benjamin, Samuel gathered Israel to repent and pray, and the LORD gave them victory over the Philistines."],
    "exodus-judges-nile.jpg": ["The Nile River", "Genesis 41:1–3; Exodus 2:3", "The Nile flows through Egypt and sustained the agriculture and cities of the ancient Egyptian kingdom."],
    "exodus-judges-aqaba.jpg": ["The Gulf of Aqaba", "Numbers 33:35–36; 1 Kings 9:26", "The Gulf of Aqaba is the northeastern arm of the Red Sea. Ezion-geber stood near its northern end."],
    "exodus-judges-bozrah.jpg": ["Bozrah in Edom", "Genesis 36:33; Isaiah 34:6", "Bozrah was a principal city of Edom in the highlands east of the Arabah, along the King's Highway."],
    "exodus-judges-dibon.jpg": ["Dibon", "Numbers 32:34; Numbers 33:45–46", "Dibon, on the plateau north of the Arnon, was rebuilt by the children of Gad and later became a Moabite city."],
    "/bible-migrations/img/tribe-asher.png": ["Shield of the Tribe of Asher", "Joshua 19:24–31", "Traditional heraldic shield of the tribe of Asher: fruitful tree on a pale field."],
    "/bible-migrations/img/tribe-naphtali.png": ["Shield of the Tribe of Naphtali", "Joshua 19:32–39", "Traditional heraldic shield of the tribe of Naphtali: golden stag on a purple field."],
    "/bible-migrations/img/tribe-dan.png": ["Shield of the Tribe of Dan", "Joshua 19:40–48; Judges 18:27–29", "Traditional heraldic shield of the tribe of Dan: golden eagle displayed on a black field."],
    "/bible-migrations/img/tribe-zebulun.png": ["Shield of the Tribe of Zebulun", "Joshua 19:10–16", "Traditional heraldic shield of the tribe of Zebulun: ancient sailing ship at harbor waves."],
    "/bible-migrations/img/tribe-issachar.png": ["Shield of the Tribe of Issachar", "Joshua 19:17–23", "Traditional heraldic shield of the tribe of Issachar: black donkey with sun and crescent moon."],
    "/bible-migrations/img/tribe-manasseh.png": ["Shield of the Tribe of Manasseh", "Joshua 13:29–31; Joshua 17:1–13", "Heraldic shield of the tribe of Manasseh: fruitful olive branch and sheaf of arrows on a green field."],
    "/bible-migrations/img/tribe-ephraim.png": ["Shield of the Tribe of Ephraim", "Joshua 16:5–10", "Heraldic shield of the tribe of Ephraim: white unicorn on a green field."],
    "/bible-migrations/img/tribe-benjamin.png": ["Shield of the Tribe of Benjamin", "Joshua 18:11–28", "Traditional heraldic shield of the tribe of Benjamin: black wolf on blue and gold stripes."],
    "/bible-migrations/img/tribe-gad.png": ["Shield of the Tribe of Gad", "Joshua 13:24–28", "Traditional heraldic shield of the tribe of Gad: armed troop with spears and banners."],
    "/bible-migrations/img/tribe-reuben.png": ["Shield of the Tribe of Reuben", "Joshua 13:15–23", "Traditional heraldic shield of the tribe of Reuben: flowering mandrake on a red field."],
    "/bible-migrations/img/tribe-judah.png": ["Shield of the Tribe of Judah", "Joshua 15:1–12", "Traditional heraldic shield of the tribe of Judah: golden lion rampant on a blue field."],
    "/bible-migrations/img/tribe-simeon.png": ["Shield of the Tribe of Simeon", "Joshua 19:1–9", "Traditional heraldic shield of the tribe of Simeon: red towered castle on a gold field."],
    "exodus-judges-ammon.jpg": ["Statue of an Ammonite King", "Judges 10:6–9; Judges 11:32–33", "This ancient statue represents a king of Ammon, the kingdom east of the Jordan whose people fought against Israel in the days of Jephthah."],
    "exodus-judges-arameans.jpg": ["An Aramean Stele", "Genesis 10:22; 2 Samuel 8:5–6", "This carved stele comes from the Arameans, who lived in Syria and upper Mesopotamia and formed kingdoms centered on cities such as Damascus."],
    "exodus-judges-kassite.jpg": ["The Kassite Ziggurat of Dur-Kurigalzu", "c. 1400 BC · Babylonia", "The Kassite rulers of Babylonia built the city of Dur-Kurigalzu, whose great ziggurat still stands west of Baghdad."],
    "exodus-judges-berbers.jpg": ["Ancient Libyans in an Egyptian Tomb Painting", "c. 1290 BC · Egypt and North Africa", "An ancient Egyptian tomb painting depicts Libyans, the ancient peoples of North Africa west of Egypt, associated with the ancestors of the Berbers."],
    "exodus-judges-burma.jpg": ["The Irrawaddy River", "Myanmar", "The Irrawaddy is the principal river of Myanmar, along whose valley the peoples of Burma settled."],
    "exodus-judges-celtiberians.jpg": ["The Ancient City of Numantia", "c. 1854 engraving · Iberia", "Numantia was a fortified city of the Celtiberians, peoples who lived in the central and eastern highlands of the Iberian Peninsula."],
    "exodus-judges-cimmerians.jpg": ["A Cimmerian Warrior", "c. 8th–7th century BC · Eurasian Steppe", "An ancient depiction associated with the Cimmerians, nomadic peoples of the steppes north of the Black Sea."],
    "exodus-judges-el-paraiso.jpg": ["El Paraíso in Coastal Peru", "c. 1800–1500 BC · Peru", "El Paraíso is an ancient ceremonial center on the central coast of Peru, with large stone and earthen structures."],
    "exodus-judges-illyrians.jpg": ["Ancient Daorson in Illyria", "Western Balkans", "Stone walls remain at Daorson, an ancient Illyrian settlement in the western Balkans."],
    "exodus-judges-karasuk.jpg": ["A Grave of the Karasuk Culture", "c. 1500–800 BC · Southern Siberia", "Burial sites in southern Siberia preserve the remains and bronze objects of the Karasuk culture."],
    "exodus-judges-new-kingdom.jpg": ["Thutmose III of the Eighteenth Dynasty", "c. 1479–1425 BC · Egypt", "Thutmose III was a pharaoh of the Eighteenth Dynasty, during which New Kingdom Egypt extended its power into Canaan and Syria."],
    "exodus-judges-nordic.jpg": ["Artifacts of the Nordic Bronze Age", "c. 1700–500 BC · Northern Europe", "Bronze weapons, tools, and ornaments illustrate the craftsmanship of the Nordic Bronze Age in northern Europe."],
    "exodus-judges-olmec.jpg": ["Olmec Stone Mask", "c. 1500–400 BC · Gulf Coast of Mexico", "A carved mask of the Olmec culture, one of the earliest major civilizations of Mesoamerica."],
    "exodus-judges-phrygia.jpg": ["The Phrygian Gate at Gordion", "c. 1100–700 BC · Central Anatolia", "Gordion in central Anatolia was the capital of the Phrygians, who settled in the region after the fall of the Hittite kingdom."],
    "exodus-judges-poverty-point.jpg": ["Poverty Point Earthworks", "c. 1700–1100 BC · Louisiana", "Poverty Point in present-day Louisiana is a vast complex of earthen mounds and ridges built by ancient hunter-gatherers."],
    "exodus-judges-shang.jpg": ["Shang Dynasty Chariot Burial", "c. 1600–1046 BC · Yellow River, China", "A chariot burial from the Shang dynasty, China's earliest historically attested dynasty, known for bronze casting and oracle-bone writing."],
    "exodus-judges-urartu.jpg": ["Urartian Bronze Helmet", "c. 9th–7th century BC · Lake Van", "Urartu was a kingdom centered around Lake Van in the Armenian highlands, known for its fortresses and bronze work."],
    "exodus-judges-urnfield.jpg": ["Bronze Hoard of the Urnfield Period", "c. 1000 BC · Central Europe", "Bronze cups and ornaments from a hoard of the late Bronze Age, when the Urnfield cultures of central Europe cremated their dead and buried the ashes in urns."],
    "exodus-judges-vedic.jpg": ["The Rigveda", "c. 1500–1200 BC · Northern India", "The Rigveda is the oldest collection of Vedic hymns, composed in northern India during the late Bronze Age."],
    "exodus-judges-wu.jpg": ["Bronze Axe of Wu and Yue", "Lower Yangtze · China", "A bronze axe associated with the ancient states of Wu and Yue in the lower Yangtze region of eastern China."],
    "exodus-judges-zhou.jpg": ["Early Western Zhou Bronze Vessel", "c. 1046–771 BC · China", "This bronze ritual vessel dates to the early Western Zhou dynasty, which overthrew the Shang in the eleventh century BC."],
    "exodus-judges-finding-moses.jpg": ["The Finding of Moses", "Exodus 2:3–10", "Pharaoh's daughter found the infant Moses in an ark among the reeds of the Nile and raised him as her son."],
    "exodus-judges-amenhotep.jpg": ["Statue of Amenhotep II", "c. 1427–1401 BC · Egypt", "Amenhotep II was an Eighteenth Dynasty pharaoh. In the early chronology of the Exodus, he is identified as the pharaoh who refused to let Israel go."],
    "exodus-judges-dream-stele.jpg": ["The Great Sphinx and the Dream Stele", "c. 1400 BC · Giza", "The Dream Stele of Thutmose IV stands between the paws of the Great Sphinx at Giza and records a dream of the young prince."],
    "exodus-judges-tutankhamun.jpg": ["The Golden Mask of Tutankhamun", "c. 1323 BC · Thebes, Egypt", "The golden burial mask of Tutankhamun reflects the wealth and craftsmanship of New Kingdom Egypt."],
    "exodus-judges-mitanni.jpg": ["Tell Brak in Upper Mesopotamia", "c. 1500–1300 BC · Upper Mesopotamia", "Tell Brak was an important city in the heartland of Mitanni, the Hurrian kingdom of northern Mesopotamia."],
    "exodus-judges-amarna.jpg": ["Amarna Letter from the King of Tyre", "c. 1350 BC · Amarna, Egypt", "A cuneiform letter from the ruler of Tyre to the king of Egypt, part of the diplomatic correspondence found at Amarna."],
    "exodus-judges-byblos.jpg": ["The Sarcophagus of Ahiram from Byblos", "c. 1000 BC · Byblos", "The carved sarcophagus of King Ahiram was found at Byblos, an ancient Phoenician city that sent letters to Egypt during the Amarna period."],
    "exodus-judges-beirut.jpg": ["Historical View of Beirut", "c. 1914 · Lebanese coast", "Beirut, called Beruta in the Amarna letters, was an ancient port on the Phoenician coast between Byblos and Sidon."],
    "exodus-judges-apiru.jpg": ["Egyptian Depiction of People from the Levant", "c. 1300 BC · Egypt", "An ancient Egyptian carving depicts Shasu people, desert dwellers of the Levant mentioned alongside other groups in Egyptian records."],
    "exodus-judges-kadesh-battle.jpg": ["The Battle of Kadesh", "c. 1274 BC · Kadesh on the Orontes", "An Egyptian relief records the battle at Kadesh on the Orontes between Ramesses II and the Hittites."],
    "exodus-judges-philistine-pottery.jpg": ["Philistine Pottery", "c. 1200–1000 BC · Philistine coast", "Decorated Philistine pottery reflects Aegean influences brought to the coastal cities of Canaan at the end of the Bronze Age."],
    "exodus-judges-gaza.jpg": ["Gaza", "Judges 16:1–3, 21–30", "A historical view of Gaza, the southernmost of the five principal Philistine cities."],
    "exodus-judges-leaving-egypt.jpg": ["The Israelites Leaving Egypt", "Exodus 12:37–42; Numbers 33:3–5", "The children of Israel departed from Rameses after the Passover, beginning their journey out of Egypt."],
    "exodus-judges-suez.jpg": ["The Gulf of Suez", "Exodus 13:18; Exodus 14:21–22", "The Gulf of Suez is the western arm of the Red Sea, along whose eastern shore Israel traveled into the wilderness."],
    "exodus-judges-serabit.jpg": ["Serabit el-Khadim in Southwestern Sinai", "Numbers 33:12–13", "Serabit el-Khadim was an ancient Egyptian turquoise-mining center in southwestern Sinai, in the region associated with Dophkah."],
    "exodus-judges-wadi-feiran.jpg": ["Wadi Feiran", "Exodus 17:1–13", "Wadi Feiran, in southwestern Sinai, is traditionally associated with Rephidim, where Moses brought water from the rock."],
    "exodus-judges-sinai-south.jpg": ["The Mountains of Southern Sinai", "Numbers 33:16–17", "Rugged mountains and dry valleys fill southern Sinai, the region Israel crossed after leaving Mount Sinai."],
    "exodus-judges-sinai-camp.jpg": ["A Camping Place in the Wilderness of Sinai", "Numbers 10:12; Numbers 33", "A historical view of a camping place in the wilderness of Sinai, through which Israel traveled from Egypt toward the Promised Land."],
    "exodus-judges-paran.jpg": ["The Wilderness of Paran", "Numbers 10:12; Numbers 13:3", "The broad desert plain of Paran lies between Sinai and the Negev, along the route of Israel's wilderness journey."],
    "exodus-judges-negev-wadi.jpg": ["A Dry Riverbed in the Southern Negev", "Numbers 33:26", "Dry riverbeds, or wadis, cut through the southern Negev and provided natural routes and camping places in the wilderness."],
    "exodus-judges-ramon.jpg": ["The Highlands of the Central Negev", "Numbers 33:23", "The rugged highlands and deep basins of the central Negev rise between the Sinai plateau and the Arabah."],
    "exodus-judges-negev-acacia.jpg": ["Acacia in the Negev Desert", "Numbers 33:18–30", "Acacia trees grow in the dry valleys of the Negev, where many of Israel's wilderness encampments are located."],
    "exodus-judges-arabah.jpg": ["The Arabah Valley", "Deuteronomy 2:8; Numbers 33:30–35", "The Arabah is the long rift valley running south from the Dead Sea to the Gulf of Aqaba, along the western border of Edom."],
    "exodus-judges-timna.jpg": ["Timna Valley in the Southern Arabah", "Numbers 33:31–35", "Sandstone cliffs rise above Timna Valley in the southern Arabah, a region of ancient copper mining."],
    "exodus-judges-yotvata.jpg": ["Ein Radian, the Oasis of Yotvata", "Numbers 33:33–34; Deuteronomy 10:7", "Jotbathah, described as a land of rivers of waters, is commonly identified with the oasis of Yotvata in the southern Arabah."],
    "exodus-judges-mount-hor.jpg": ["Mount Hor", "Numbers 20:22–29; Numbers 33:37–39", "Mount Hor, near Petra on the border of Edom, is traditionally identified as the mountain where Aaron died."],
    "exodus-judges-dana.jpg": ["The Mountains of Edom at Dana", "Numbers 20:14–21; Numbers 33:41–43", "The rugged mountains of Edom descend toward the Arabah near Dana, in the region Israel passed on its journey northward."],
    "exodus-judges-tafila.jpg": ["The Highlands of Southern Jordan", "Numbers 33:43–44", "The highlands east of the Arabah between Edom and Moab formed part of the route Israel followed around Edom."],
    "exodus-judges-zered.jpg": ["The Valley of Zered", "Numbers 21:12; Deuteronomy 2:13–14", "The valley of Zered marked the boundary region between Edom and Moab, which Israel crossed on its way north."],
    "exodus-judges-madaba.jpg": ["The Hills of the Abarim Range", "Numbers 33:47; Numbers 27:12", "The hills near Mount Nebo form part of the Abarim range, from which Moses viewed the Promised Land."],
    "exodus-judges-nebo.jpg": ["View from Mount Nebo", "Numbers 33:47–48; Deuteronomy 34:1–5", "From Mount Nebo in the mountains of Abarim, the land across the Jordan and the Dead Sea can be seen below."],
    "exodus-judges-jordan-valley.jpg": ["The Jordan Valley", "Numbers 33:48–49; Joshua 3:1", "The Jordan Valley stretches along both sides of the river north of the Dead Sea, between the plains of Moab and Jericho."],
    "exodus-judges-foxes.jpg": ["Samson and the Foxes", "Judges 15:3–5", "Samson tied torches to the tails of three hundred foxes and sent them into the standing grain of the Philistines."],
    "exodus-judges-samson-etam.jpg": ["Samson at the Rock of Etam", "Judges 15:8–13", "Samson took refuge in the cleft of the rock of Etam, where three thousand men of Judah came to bind him and hand him over to the Philistines."],
    "exodus-judges-samson-gates2.jpg": ["Samson Carrying the Gates of Gaza", "Judges 16:3", "Samson carried the gates of Gaza up to the hill that is before Hebron."],
    "exodus-judges-samson-gates.jpg": ["Samson Carries Away the Gates of Gaza", "Judges 16:1–3", "At midnight Samson tore away the gates of Gaza and carried them to the top of the hill facing Hebron."],
    "exodus-judges-samson-death.jpg": ["The Death of Samson", "Judges 16:28–31", "Samson's brothers and his father's household carried his body from Gaza and buried him between Zorah and Eshtaol."],
    "exodus-judges-sinai-mountain.jpg": ["Mount Sinai", "Exodus 19:16–20", "The granite massif of Jabal Musa in southern Sinai is the traditional location of Mount Sinai, where Israel received the law."],
    "exodus-judges-bardawil.jpg": ["Lake Bardawil", "Exodus 13:17–18; Exodus 14:2", "Lake Bardawil, ancient Lake Sirbonis, is a lagoon on the northern coast of Sinai and one proposed setting for the crossing of the sea."],
    "exodus-judges-lawz.jpg": ["Jabal al-Lawz in Northwestern Arabia", "Galatians 4:25", "Jabal al-Lawz rises in the region of ancient Midian in northwestern Arabia and is one of the proposed locations of Mount Sinai."],
    "exodus-judges-karkom.jpg": ["Har Karkom", "Exodus 19:1–2", "Har Karkom is a plateau in the southern Negev with ancient shrines and rock carvings, proposed by some as a location of Mount Sinai."],
    "exodus-judges-serbal.jpg": ["Mount Serbal above Wadi Feiran", "Exodus 19:1–2", "Mount Serbal towers above Wadi Feiran in southern Sinai and was regarded by some early traditions as a location of Mount Sinai."],
    "exodus-judges-bitter-lakes.jpg": ["The Great Bitter Lake", "Exodus 13:18–20", "The Bitter Lakes lie on the Isthmus of Suez between the Nile Delta and the Gulf of Suez and are among the proposed locations of the sea crossing."],
    "exodus-judges-nuweiba.jpg": ["Nuweiba on the Gulf of Aqaba", "Exodus 14:21–22", "Nuweiba lies on the eastern coast of Sinai beside the Gulf of Aqaba and is a proposed starting point for a crossing into Midian."],
    "exodus-judges-hebron.jpg": ["Hebron", "Joshua 21:11–13", "Hebron in the hill country of Judah was given to the priests descended from Aaron and was one of the six cities of refuge."],
    "exodus-judges-libnah.jpg": ["Tel Burna, a Proposed Site of Libnah", "Joshua 10:29–30; Joshua 21:13", "Tel Burna in the Shephelah is one proposed location of Libnah, a city given to the priests of Aaron."],
    "exodus-judges-judea.jpg": ["The Mountains of Judah", "Joshua 15:48–60", "The hill country of Judah extends through the southern part of the land, with terraced slopes and ancient villages."],
    "exodus-judges-gibeon.jpg": ["Al-Jib, Ancient Gibeon", "Joshua 9:3–27; Joshua 21:17", "Gibeon in Benjamin made peace with Joshua and was later given to the priests descended from Aaron."],
    "exodus-judges-geba.jpg": ["Geba in Benjamin", "Joshua 21:17; 1 Samuel 13:3", "Geba stood in the hill country of Benjamin northeast of Jerusalem and was given to the priests."],
    "exodus-judges-anathoth.jpg": ["Anathoth", "Joshua 21:17–18; Jeremiah 1:1", "Anathoth in the territory of Benjamin was a priestly city and later the hometown of the prophet Jeremiah."],
    "exodus-judges-gezer.jpg": ["Ancient Stonework at Tel Gezer", "Joshua 21:20–21", "Gezer guarded the western approaches to the hill country and was given to the Kohathite Levites from the territory of Ephraim."],
    "exodus-judges-shephelah.jpg": ["The Shephelah", "Joshua 10:10–28", "The Shephelah is the region of low hills between the coastal plain and the central mountains of Judah."],
    "exodus-judges-aijalon.jpg": ["The Valley of Aijalon", "Joshua 10:12; Joshua 21:24", "Aijalon, in the valley west of Gibeon, was a Levitical city in the territory of Dan."],
    "exodus-judges-sharon.jpg": ["The Yarkon River on the Coastal Plain", "Joshua 21:24", "The coastal plain north of Joppa, around the Yarkon River, was part of the territory associated with the Danite city of Gath-rimmon."],
    "exodus-judges-taanach.jpg": ["Cult Stand from Taanach", "Joshua 21:25", "This decorated clay cult stand was excavated at Taanach, a Levitical city on the southern edge of the Jezreel Valley."],
    "exodus-judges-samaria.jpg": ["The Hills of Western Manasseh", "Joshua 17:7–11", "The hills west of the Jordan formed part of the inheritance of the half tribe of Manasseh."],
    "exodus-judges-golan.jpg": ["The Golan Plateau", "Joshua 20:8; Joshua 21:27", "Golan in Bashan, east of the Sea of Galilee, was a Levitical city and one of the cities of refuge."],
    "exodus-judges-jezreel.jpg": ["The Jezreel Valley", "Joshua 19:17–23", "The fertile Jezreel Valley lies in northern Israel between the hills of Galilee and the central hill country."],
    "exodus-judges-daberath.jpg": ["Daberath below Mount Tabor", "Joshua 21:27–28", "Daberath, at the foot of Mount Tabor in the territory of Issachar, was given to the Gershonite Levites."],
    "exodus-judges-achziv.jpg": ["The Coast of Asher at Achziv", "Joshua 19:24–31; Joshua 21:30", "The coastal plain and hills of Asher stretched north along the Mediterranean toward Phoenicia."],
    "exodus-judges-upper-galilee.jpg": ["Upper Galilee", "Joshua 19:32–39", "The high hills of Upper Galilee formed much of the territory of Naphtali."],
    "exodus-judges-kedesh.jpg": ["Ancient Remains at Kedesh", "Joshua 20:7; Joshua 21:32", "Kedesh in Upper Galilee, in the territory of Naphtali, was a Levitical city and a city of refuge."],
    "exodus-judges-jokneam.jpg": ["Tel Yokneam", "Joshua 21:34", "Jokneam stood near the pass between Mount Carmel and the Jezreel Valley and was a Levitical city of Zebulun."],
    "exodus-judges-mephaath.jpg": ["Umm ar-Rasas, Identified with Mephaath", "Joshua 13:18; Joshua 21:37", "Umm ar-Rasas on the plateau east of the Jordan is commonly identified with Mephaath, a Levitical city of Reuben."],
    "exodus-judges-gilead.jpg": ["The Hills of Gilead", "Numbers 32:1; Joshua 13:24–28", "The hills of Gilead east of the Jordan were pastureland allotted to Gad and the half tribe of Manasseh."],
    "exodus-judges-heshbon.jpg": ["Tell Hesban, Ancient Heshbon", "Numbers 21:25–26; Joshua 21:39", "Heshbon, formerly the city of Sihon king of the Amorites, was given to the Merarite Levites east of the Jordan."],
    "exodus-judges-jabbok.jpg": ["The Jabbok Valley", "Numbers 21:24; Deuteronomy 3:16", "The Jabbok River flows westward through Transjordan to the Jordan and formed part of the boundary of the Ammonites."],
    // GS-346: Creation, Flood & Babel and Patriarchs & Egypt.
    "creation-patriarchs-tigris.jpg": ["The Tigris River", "Genesis 2:14", "The Tigris, called Hiddekel in Scripture, is the third river named in the account of Eden and flows east of Assyria."],
    "creation-patriarchs-havilah.jpg": ["Gold of Havilah", "Genesis 2:11–12", "Havilah is described as a land of fine gold, bdellium, and onyx stone, surrounded by the river Pishon."],
    "creation-patriarchs-blue-nile.jpg": ["The Blue Nile in the Land of Cush", "Genesis 2:13", "A caravan crosses the Blue Nile in Ethiopia; some traditions associate this river with the Gihon, which wound through the land of Cush."],
    "creation-patriarchs-cain-city.jpg": ["Jubal and the Early Generations", "Genesis 4:16–22", "Genesis 4 records the early generations descended from Cain, including Jubal, the father of those who play the harp and organ. Cain also built a city and named it Enoch after his son."],
    "creation-patriarchs-canaan.jpg": ["Lion Sculptures from Bronze Age Hazor", "Genesis 12:5–7", "These basalt lions come from a temple at Hazor, one of the fortified cities of Bronze Age Canaan, the land promised to Abraham and his descendants."],
    "creation-patriarchs-tarshish.jpg": ["Ancient Treasure Associated with Tarshish", "Genesis 10:4; Ezekiel 27:12", "Ancient goldwork from southwestern Iberia, a region often associated with Tarshish and its distant maritime trade."],
    "creation-patriarchs-tasmanians.jpg": ["Aboriginal People of Tasmania", "Tasmania · early peoples", "Aboriginal Tasmanians lived by hunting, gathering, and fishing along the coasts and in the forests of Tasmania."],
    "creation-patriarchs-afanasevo.jpg": ["Burial of the Afanasevo Culture", "c. 3300–2500 BC · southern Siberia", "An excavated burial of the Afanasevo culture, an early herding people of the Altai and upper Yenisei regions."],
    "creation-patriarchs-austronesians.jpg": ["Austronesian Outrigger Canoe", "Southeast Asia & Pacific", "Austronesian seafarers spread among the islands of Southeast Asia and the Pacific in outrigger canoes."],
    "creation-patriarchs-bantu.jpg": ["A Traditional Bantu Village", "Sub-Saharan Africa", "Bantu-speaking peoples spread from western Central Africa across much of central, eastern, and southern Africa."],
    "creation-patriarchs-dapenkeng.jpg": ["Stone Tools of the Dapenkeng Culture", "c. 3500–2500 BC · Taiwan", "These stone tools come from the Dapenkeng archaeological site in Taiwan, which gives its name to an early Neolithic culture of the island."],
    "creation-patriarchs-hurrians.jpg": ["Hurrian Incense Container", "c. 2500–1500 BC · Upper Mesopotamia", "The Hurrians lived in upper Mesopotamia and northern Syria, where they later formed the kingdom of Mitanni."],
    "creation-patriarchs-indus.jpg": ["Mohenjo-daro in the Indus Valley", "c. 2600–1900 BC · Indus Valley", "Mohenjo-daro was one of the great cities of the Indus Valley civilization, with planned streets and brick buildings."],
    "creation-patriarchs-jomon.jpg": ["Jōmon Pottery of Ancient Japan", "c. 4000–1500 BC · Japan", "The Jōmon people of Japan made distinctive cord-marked pottery, among the oldest pottery traditions in the world."],
    "creation-patriarchs-kerma.jpg": ["The Western Deffufa of Kerma", "c. 2500–1500 BC · Nubia", "The great mud-brick temple of Kerma stands at the capital of an ancient Nubian kingdom on the upper Nile."],
    "creation-patriarchs-minoan.jpg": ["The Palace of Knossos on Crete", "c. 2000–1450 BC · Crete", "Knossos was the principal palace of the Minoan civilization on Crete."],
    "creation-patriarchs-namazga.jpg": ["Altyn-Depe in Central Asia", "c. 4000–1500 BC · Central Asia", "Altyn-Depe was a major Bronze Age settlement of the Namazga culture in present-day Turkmenistan."],
    "creation-patriarchs-caral.jpg": ["The Ancient City of Caral", "c. 2600–2000 BC · Peru", "Caral, in the Supe Valley of Peru, was a major center of the Norte Chico civilization."],
    "creation-patriarchs-semites.jpg": ["Semitic Travelers in an Ancient Egyptian Painting", "c. 1900 BC · Beni Hasan", "An ancient Egyptian tomb painting shows a group of Semitic travelers arriving from the lands northeast of Egypt."],
    "creation-patriarchs-standard-ur.jpg": ["The Standard of Ur", "c. 2600–2400 BC · Sumer", "This decorated Sumerian object from the royal tombs of Ur depicts scenes of war and peace in early Mesopotamia."],
    "creation-patriarchs-valdivia.jpg": ["Figurine of the Valdivia Culture", "c. 3500–1800 BC · Ecuador", "The Valdivia culture of coastal Ecuador is known for its early pottery and small ceramic figurines."],
    "creation-patriarchs-yamnaya.jpg": ["Remains of the Yamnaya Culture", "c. 3300–2600 BC · Eurasian steppe", "The Yamnaya were pastoral peoples of the Pontic–Caspian steppe who buried their dead beneath earthen mounds."],
    "creation-patriarchs-gilgamesh.jpg": ["The Flood Tablet of the Epic of Gilgamesh", "c. 7th century BC · Nineveh", "This cuneiform tablet from the library of Ashurbanipal at Nineveh preserves the Mesopotamian account of a great flood."],
    "creation-patriarchs-enuma-elish.jpg": ["Marduk and the Chaos Monster", "Ancient Babylon", "This ancient relief depicts a scene associated with Enuma Elish, the Babylonian creation epic, in which Marduk defeats the chaos monster Tiamat."],
    "creation-patriarchs-nippur.jpg": ["The Ruins of Nippur", "Ancient Sumer", "Nippur was a major religious center of Sumer, where many tablets preserving early Mesopotamian writings were found."],
    "creation-patriarchs-shuruppak.jpg": ["Ancient Shuruppak", "Ancient Sumer", "Shuruppak was a Sumerian city associated with the flood hero of Mesopotamian tradition."],
    "creation-patriarchs-uruk.jpg": ["The Ancient City of Uruk", "Genesis 10:10", "Uruk, the biblical Erech, was one of the earliest great cities of Sumer and is linked with the stories of Gilgamesh."],
    "creation-patriarchs-sumerian-king-list.jpg": ["The Sumerian King List", "c. 1800 BC · Mesopotamia", "The Sumerian King List names the rulers of early Mesopotamian cities, beginning with kings said to have reigned before the flood."],
    "creation-patriarchs-ziggurat-ur.jpg": ["The Great Ziggurat of Ur", "c. 2100 BC · Ur", "The stepped temple tower of Ur shows the kind of brick construction recalled in the biblical account of the Tower of Babel."],
    "creation-patriarchs-nisir.jpg": ["Mountains of the Zagros near the Proposed Site of Nisir", "Zagros Mountains", "The mountains near Sulaymaniyah lie in the Zagros region where Mount Nisir, the landing place of Utnapishtim's boat, is commonly located."],
    "creation-patriarchs-harran.jpg": ["Harran in Upper Mesopotamia", "Genesis 11:31–32; Genesis 12:4–5", "Terah settled at Haran, and Abram departed from there for Canaan; Jacob later lived in this region with Laban."],
    "creation-patriarchs-mari.jpg": ["The Royal Palace of Mari", "c. 1900–1760 BC · Middle Euphrates", "Mari was an Amorite kingdom on the middle Euphrates whose palace held thousands of cuneiform tablets."],
    "creation-patriarchs-nuzi.jpg": ["Cuneiform Tablet from Nuzi", "c. 1500–1400 BC · Nuzi", "Family and legal tablets from Nuzi record customs often compared with those described in the lives of the patriarchs."],
    "creation-patriarchs-shechem.jpg": ["The Ancient City of Shechem", "Genesis 12:6–7; Genesis 33:18–20", "Abram built an altar near Shechem when he entered Canaan, and Jacob later bought a parcel of land there."],
    "creation-patriarchs-beersheba.jpg": ["The Ancient City of Beersheba", "Genesis 21:31–33; Genesis 26:23–33", "Abraham and Abimelech made an oath at Beersheba, and Isaac later reopened wells and built an altar there."],
    "creation-patriarchs-hammurabi.jpg": ["The Stele of the Code of Hammurabi", "c. 1750 BC · Babylon", "Hammurabi's laws were inscribed on a tall stone stele, which was later carried to Susa and discovered there in 1901."],
    "creation-patriarchs-akkad.jpg": ["Bronze Head of an Akkadian Ruler", "c. 2300 BC · Akkad", "This bronze head represents a ruler of the Akkadian Empire, founded by Sargon of Akkad."],
    "creation-patriarchs-preflood.jpg": ["Enoch Walks with God", "Genesis 5:21–27", "Enoch walked with God and was taken by Him. Genesis records the long lifespans of the generations before the Flood."],
    "creation-patriarchs-mid-atlantic.jpg": ["The Mid-Atlantic Ridge", "Genesis 7:11", "The Mid-Atlantic Ridge is part of the global system of ocean ridges, discussed in connection with the fountains of the great deep."],
    "creation-patriarchs-grand-canyon.jpg": ["The Grand Canyon", "Genesis 8:1–5", "Layered rock walls rise above the Colorado River in the Grand Canyon, a landscape often cited in discussions of water erosion."],
    "creation-patriarchs-st-helens.jpg": ["The 1980 Eruption of Mount St. Helens", "AD 1980", "The eruption of Mount St. Helens rapidly changed the surrounding landscape, producing new deposits and eroded channels."],
    "creation-patriarchs-joggins.jpg": ["Fossil Trees at the Joggins Cliffs", "Nova Scotia", "Upright fossil tree trunks at Joggins extend through several layers of sedimentary rock."],
    "creation-patriarchs-everest.jpg": ["Mount Everest and the Himalayas", "Psalm 104:6–8", "Marine fossils found high in the Himalayan region show that these rocks once lay beneath the sea."],
    "creation-patriarchs-mammoth.jpg": ["A Preserved Siberian Woolly Mammoth", "Siberia · Ice Age", "Frozen remains of woolly mammoths preserved in Siberian permafrost provide evidence of animals that lived during the Ice Age."],
    "creation-patriarchs-flood-legends.jpg": ["Deucalion and Pyrrha in the Greek Flood Tradition", "Genesis 6–9", "Many peoples around the world preserved traditions of a great flood. In the Greek tradition, Deucalion and Pyrrha survive such a flood."],
    "creation-patriarchs-green-river.jpg": ["Fossil Fish of the Green River Formation", "Western North America", "The shales of the Green River Formation preserve large numbers of fossil fish buried in layers of sediment."],
    "creation-patriarchs-dan.jpg": ["The Bronze Age Gate at Tel Dan", "Genesis 14:14", "Abram pursued the kings who had captured Lot as far as Dan, where an ancient mud-brick city gate has been uncovered."],
    "creation-patriarchs-gerar.jpg": ["Tel Haror, Identified with Gerar", "Genesis 20:1; Genesis 26:1–33", "Abraham and Isaac both sojourned in Gerar, where they made agreements with Abimelech."],
    "creation-patriarchs-goshen.jpg": ["The Eastern Nile Delta, Region of Goshen", "Genesis 47:1–6, 27", "Goshen, in the fertile eastern Nile Delta, was the pastureland where Joseph settled his father and brothers."],
    "creation-patriarchs-tall-hammam.jpg": ["Tall el-Hammam", "Genesis 13:10–12", "Tall el-Hammam is a large Bronze Age site northeast of the Dead Sea, proposed by some as the location of Sodom."],
    "creation-patriarchs-numeira.jpg": ["The Ruins of Numeira", "Genesis 19:24–25", "Numeira was an Early Bronze Age settlement southeast of the Dead Sea that ended in destruction by fire."],
    "creation-patriarchs-zoar.jpg": ["Ghor as-Safi, the Region of Zoar", "Genesis 19:20–23", "Zoar was the small city spared at Lot's request, where he fled as the sun rose over the land. It is traditionally located at Ghor as-Safi, southeast of the Dead Sea."],
    "creation-patriarchs-abraham-intercedes.jpg": ["Abraham Intercedes for Sodom", "Genesis 18:22–33", "Abraham stood before the LORD and pleaded for Sodom, asking whether the Judge of all the earth would do right."],
    "creation-patriarchs-siddim.jpg": ["The Southern Dead Sea, Region of Siddim", "Genesis 14:1–12", "The Valley of Siddim, near the Salt Sea, was where four eastern kings defeated the kings of Sodom, Gomorrah, and their allies."],
    "creation-patriarchs-lot-flight.jpg": ["Lot and His Family Flee from Sodom", "Genesis 19:15–26", "Angels led Lot, his wife, and his daughters out of Sodom before the city was destroyed."],
    "creation-patriarchs-hagar.jpg": ["Hagar and the Angel at Beer-lahai-roi", "Genesis 16:7–14", "The angel of the LORD found Hagar beside a spring in the wilderness on the way to Shur."],
    "creation-patriarchs-shur.jpg": ["The Wilderness of Shur", "Genesis 16:7; Exodus 15:22", "The wilderness of Shur lies between Canaan and Egypt, across the northern approaches to Sinai."],
    "creation-patriarchs-marah.jpg": ["The Waters of Marah Made Sweet", "Exodus 15:23–25", "At Marah the LORD showed Moses a tree to cast into the bitter water, and the water became sweet."],
    "creation-patriarchs-amalek.jpg": ["Saul's Campaign against Amalek", "1 Samuel 15:1–9", "Saul attacked the Amalekites from Havilah to Shur, east of Egypt."],
    "creation-patriarchs-telaim.jpg": ["Samuel Reproves Saul after the Amalekite Campaign", "1 Samuel 15:1–23", "Saul gathered and numbered the fighting men of Israel at Telaim before marching against Amalek. After the campaign, Samuel rebuked Saul for failing to carry out the LORD's command."],
    "creation-patriarchs-middle-kingdom.jpg": ["The Temple of Mentuhotep II at Thebes", "c. 2055–2004 BC · Middle Kingdom Egypt", "Mentuhotep II reunified Egypt and began the Middle Kingdom; his funerary temple stands at Deir el-Bahari."],
    "creation-patriarchs-amorites.jpg": ["Tablets from the Amorite Kingdom of Mari", "Genesis 15:16", "Cuneiform tablets from Mari preserve the affairs of an Amorite kingdom. Amorite peoples lived across the Syrian steppe, Mesopotamia, and the Levant during the time of the patriarchs."],
    "creation-patriarchs-hittites.jpg": ["The Lion Gate of Hattusa", "c. 1700–1200 BC · Anatolia", "Hattusa was the capital of the Hittite kingdom in central Anatolia."],
    "creation-patriarchs-rebekah.jpg": ["Rebekah at the Well", "Genesis 24:10–20", "Abraham's servant traveled to Aram-naharaim, where he met Rebekah drawing water at a well."],
    "creation-patriarchs-anatolia.jpg": ["Ancient Kanesh in Anatolia", "c. 2000–1700 BC · Anatolia", "Kanesh was a major Bronze Age trading center in Anatolia, home to Assyrian merchants and local Anatolian communities."],
    "creation-patriarchs-andronovo.jpg": ["Artifacts of the Andronovo Culture", "c. 2000–1150 BC · Central Asia", "The Andronovo culture comprised Bronze Age pastoral communities across the steppes of Central Asia and Siberia."],
    "creation-patriarchs-beaker.jpg": ["A Vessel of the Bell Beaker Culture", "c. 2800–1800 BC · Europe", "The Bell Beaker culture takes its name from its distinctive inverted bell-shaped drinking vessels."],
    "creation-patriarchs-catacomb.jpg": ["Remains of the Catacomb Culture", "c. 2500–2000 BC · Pontic steppe", "The Catacomb culture of the Pontic steppe is named for its burial chambers cut into the sides of grave pits."],
    "creation-patriarchs-chinchorro.jpg": ["Remains of the Chinchorro Culture", "Atacama coast · South America", "The Chinchorro people of the Pacific coast of South America carefully preserved their dead."],
    "creation-patriarchs-korea.jpg": ["Early Comb-Pattern Pottery of Korea", "c. 4000–1500 BC · Korea", "The early Neolithic inhabitants of the Korean Peninsula made pottery decorated with comb-like patterns."],
    "creation-patriarchs-oxus.jpg": ["Artifact of the Oxus Civilization", "c. 2300–1700 BC · Central Asia", "The Oxus civilization flourished in the oases of Bactria and Margiana in Central Asia."],
    "creation-patriarchs-sintashta.jpg": ["The Sintashta Culture", "c. 2100–1800 BC · southern Urals", "The Sintashta culture is known for fortified settlements and some of the earliest evidence of chariots."],
    "creation-patriarchs-ur-iii.jpg": ["The Stele of Ur-Nammu", "c. 2112–2095 BC · Ur III", "Ur-Nammu founded the Third Dynasty of Ur, which restored Sumerian rule over much of Mesopotamia."],
    "creation-patriarchs-xia.jpg": ["Artifact of the Erlitou Culture", "c. 1900–1500 BC · China", "Erlitou is an early Bronze Age site in China often associated with the Xia dynasty."],
    "creation-patriarchs-unetice.jpg": ["Artifacts of the Únětice Culture", "c. 2300–1600 BC · Central Europe", "The Únětice culture was an early Bronze Age culture of Central Europe, known for its metalworking."],
    "creation-patriarchs-hyksos.jpg": ["A Sphinx Associated with the Hyksos", "c. 1650–1550 BC · northern Egypt", "The Hyksos ruled northern Egypt from Avaris during the Second Intermediate Period."],
    "creation-patriarchs-jacob-harran.jpg": ["Jacob Meets Rachel at the Well", "Genesis 29:1–20", "Jacob came to Haran and met Rachel at a well, then served Laban for twenty years."],
    "creation-patriarchs-thebes.jpg": ["Battle Axe of Seqenenre Tao", "c. 1560 BC · Thebes", "This battle axe bears the name of Seqenenre Tao, a ruler of the Theban Seventeenth Dynasty who fought against the Hyksos."],
    "creation-patriarchs-jacob-egypt.jpg": ["Jacob and His Family Come to Egypt", "Genesis 46:1–7; Genesis 47:1–12", "Jacob brought his household to Egypt, where Joseph presented them to Pharaoh and settled them in Goshen."],
    "creation-patriarchs-delta-houses.jpg": ["Excavations at Avaris in the Nile Delta", "Genesis 47:27", "Tell el-Dab'a, ancient Avaris, preserves settlements of people from Canaan living in the eastern Nile Delta."],
    "creation-patriarchs-jacob-dies.jpg": ["Jacob Blesses His Sons before His Death", "Genesis 48–49", "Before he died in Egypt, Jacob blessed Joseph's sons and gathered his own sons to bless them."],
    "creation-patriarchs-joseph-dies.jpg": ["The Tomb of Joseph", "Genesis 50:22–26; Joshua 24:32", "Joseph died in Egypt at the age of 110, after making his brothers promise to carry his bones out of the land. His bones were later buried at Shechem."],
    "creation-patriarchs-ahmos.jpg": ["Ahmose I and the Beginning of the Eighteenth Dynasty", "c. 1550 BC · Egypt", "Ahmose I expelled the Hyksos from Egypt and founded the Eighteenth Dynasty."],
    "creation-patriarchs-job-messengers.jpg": ["Messengers Bring News of Job's Losses", "Job 1:13–19", "Raiders and disasters took Job's livestock and servants, and messengers came one after another to tell him."],
    "creation-patriarchs-edom.jpg": ["An Edomite Figurine", "Job 2:11; Jeremiah 49:7", "This figurine comes from Edom, the region that included Teman, renowned for its wisdom and associated with Job's friend Eliphaz."],
    "creation-patriarchs-syrian-desert.jpg": ["The Syrian Desert", "Job 2:11; Job 8:1", "The Syrian Desert stretches west of the middle Euphrates, near the land associated with Bildad the Shuhite."],
    "creation-patriarchs-negev.jpg": ["The Negev Desert", "Job 2:11; Job 11:1", "The Negev and northwestern Arabia form the dry southern region with which some traditions associate Zophar."],
    "creation-patriarchs-hauran.jpg": ["A Village in the Hauran", "Job 32:2; Jeremiah 25:23", "The Hauran is a volcanic plain between Syria and Arabia, near the region associated with Buz."],
    "creation-patriarchs-behemoth.jpg": ["Behemoth and Leviathan", "Job 40:15–41:34", "Out of the whirlwind, the LORD described Behemoth and Leviathan as mighty creatures of His creation."],
    "creation-patriarchs-galeed.jpg": ["Jacob and Laban at Galeed", "Genesis 31:43–54", "Jacob and Laban made a covenant at Galeed and raised a heap of stones as a witness between them."],
    "creation-patriarchs-mahanaim.jpg": ["Tulul adh-Dhahab, a Proposed Site of Mahanaim", "Genesis 32:1–2", "Tulul adh-Dhahab in the Jabbok valley is one proposed location of Mahanaim, where Jacob met the angels of God."],
    "creation-patriarchs-esau.jpg": ["Jacob and Esau Are Reconciled", "Genesis 33:1–11", "Esau ran to meet Jacob, embraced him, and kissed him, and the brothers wept together."],
    "creation-patriarchs-succoth.jpg": ["The Jordan Valley near Succoth", "Genesis 33:17", "After meeting Esau, Jacob traveled to Succoth, where he built a house and shelters for his livestock."],
    "creation-patriarchs-bethel-return.jpg": ["Bethel", "Genesis 35:1–15", "Jacob's household gave up their foreign gods, and Jacob returned to Bethel, where he built an altar in fulfillment of his vow."],
    "creation-patriarchs-rachel-tomb.jpg": ["Rachel's Tomb near Bethlehem", "Genesis 35:16–20", "Rachel died near Ephrath, which is Bethlehem, and Jacob set a pillar upon her grave."],
    // GS-345: Church History, Archaeology, Languages & Manuscripts.
    "church-history-arch-ignatius.jpg": ["The Martyrdom of Ignatius of Antioch", "c. AD 107 · Acts 11:26; Philippians 1:21", "Ignatius, bishop of Antioch, wrote letters to churches while being taken under guard to Rome, where he was martyred."],
    "church-history-arch-justin-martyr.jpg": ["Justin Martyr", "c. AD 155–165 · 1 Peter 3:15; John 1:1", "Justin, a philosopher who became a Christian, taught in Rome and wrote defenses of the Christian faith."],
    "church-history-arch-irenaeus.jpg": ["Irenaeus of Lyon", "c. AD 180 · Luke 1:1–4; John 20:31", "Irenaeus, bishop of Lyon, defended the four Gospels and the apostolic faith in his writings against heresies."],
    "church-history-arch-tertullian.jpg": ["Tertullian of Carthage", "c. AD 197–258 · Matthew 16:18; Ephesians 4:4–5", "Tertullian wrote in Latin at Carthage, defending Christians and declaring that the blood of the martyrs is the seed of the church."],
    "church-history-arch-athanasius.jpg": ["Athanasius of Alexandria", "c. AD 230–367 · 2 Peter 3:15–16; 1 Timothy 5:18", "Athanasius defended the faith confessed at Nicaea. His festal letter of AD 367 listed the twenty-seven books of the New Testament."],
    "church-history-arch-antony.jpg": ["Antony of Egypt", "c. AD 285–356 · Matthew 19:21; Hebrews 11:38", "Antony withdrew into the Egyptian desert to pray and live a life of discipline, inspiring many who followed him into monastic life."],
    "church-history-arch-edict-of-milan.jpg": ["The Edict of Milan", "AD 313 · 1 Timothy 2:1–2; Acts 5:29", "In AD 313 Constantine and Licinius agreed at Milan to grant Christians freedom to worship throughout the Roman Empire."],
    "church-history-arch-council-constantinople.jpg": ["The First Council of Constantinople", "AD 381 · Matthew 28:19; 2 Corinthians 13:14", "The council of AD 381 reaffirmed the faith of Nicaea and confessed the full deity of the Holy Spirit."],
    "church-history-arch-jerome.jpg": ["Jerome at Work on the Scriptures", "AD 382–405 · Psalm 119:160; 2 Timothy 3:15", "Jerome settled in Bethlehem and translated the Bible into Latin. His translation became known as the Vulgate."],
    "church-history-arch-augustine.jpg": ["Augustine of Hippo", "AD 395–430 · Romans 13:13–14; Psalm 46:1", "Augustine, bishop of Hippo in North Africa, wrote the Confessions and The City of God."],
    "church-history-arch-carthage-basilica.jpg": ["Ruins of an Early Christian Basilica at Carthage", "AD 418 · Romans 5:12–21; Ephesians 2:8–9", "Carthage was a major center of the North African church, where bishops gathered in councils during the fourth and fifth centuries."],
    "church-history-arch-chalcedon.jpg": ["The Council of Chalcedon", "AD 451 · John 1:14; Philippians 2:6–7", "In AD 451 the Council of Chalcedon confessed Jesus Christ as one person, truly God and truly man."],
    "church-history-arch-patrick.jpg": ["Patrick Preaching in Ireland", "c. AD 432–461 · Acts 16:9; Romans 10:14", "Patrick returned to Ireland, where he had once been held captive, and preached the gospel there."],
    "church-history-arch-early-christian-catacombs.jpg": ["Early Christians in the Catacombs of Rome", "AD 100–600 · Matthew 28:19–20; Acts 1:8", "The catacombs of Rome preserve the burial places and worship of early Christian communities."],
    "church-history-arch-glendalough.jpg": ["The Monastic Settlement of Glendalough", "c. AD 432–600 · Isaiah 49:6; Romans 15:19", "Monasteries in Ireland and Britain became centers of prayer, learning, and missionary work in the early Celtic church."],
    "church-history-arch-boniface.jpg": ["Boniface", "AD 723–754 · Matthew 28:19; Isaiah 44:14–17", "Boniface, an English monk, carried the gospel to the Frisians and Germans and is remembered for felling the sacred oak at Geismar."],
    "church-history-arch-alfred.jpg": ["Alfred the Great", "AD 871–899 · Psalm 119:105; Deuteronomy 17:18–19", "Alfred, king of Wessex, defended his kingdom against Viking invasions and promoted Christian learning."],
    "church-history-arch-francis.jpg": ["Francis of Assisi", "AD 1093–1226 · Romans 3:24–26; Matthew 10:7–9", "Francis of Assisi embraced a life of poverty and preaching, and his followers carried his message throughout Europe."],
    "church-history-arch-aquinas.jpg": ["Thomas Aquinas", "AD 1252–1274 · 1 Peter 3:15; Romans 1:20", "Thomas Aquinas, a Dominican teacher at the University of Paris, wrote the Summa Theologiae."],
    "church-history-arch-avignon.jpg": ["The Papal Palace at Avignon", "AD 1309–1417 · John 17:21; 1 Corinthians 1:12–13", "The papal court resided at Avignon for much of the fourteenth century, before the divisions of the Western Schism."],
    "church-history-arch-hus-preaching.jpg": ["Jan Hus Preaching", "AD 1402–1414 · Acts 2:6, 8; 2 Timothy 4:2", "Jan Hus preached in Czech at the Bethlehem Chapel in Prague and called the church back to Scripture."],
    "church-history-arch-hus-constance.jpg": ["The Martyrdom of Jan Hus at Constance", "AD 1415 · John 8:32; Acts 5:29", "Jan Hus was condemned by the Council of Constance and burned at the stake in AD 1415."],
    "church-history-arch-savonarola.jpg": ["Girolamo Savonarola", "AD 1490–1498 · Amos 5:24; Jeremiah 7:3", "Savonarola preached repentance and church renewal in Florence during the 1490s."],
    "church-history-arch-erasmus.jpg": ["The Greek New Testament of Erasmus", "AD 1516 · 2 Timothy 2:15; Acts 17:11", "Erasmus published his printed Greek New Testament with a Latin translation at Basel in AD 1516."],
    "church-history-arch-book-of-kells.jpg": ["The Book of Kells", "AD 600–1500 · Psalm 119:105; Romans 10:17", "This illuminated Gospel book was produced by Celtic monks around AD 800."],
    "church-history-arch-crusader-kingdoms.jpg": ["The Crusader Fortress of Krak des Chevaliers", "AD 636–1683 · Ecclesiastes 3:8; Psalm 46:9", "Krak des Chevaliers was one of the great fortresses held by the Crusader states in the Levant."],
    "church-history-arch-diet-of-worms.jpg": ["Martin Luther at the Diet of Worms", "AD 1521 · Acts 4:19–20; Psalm 119:46", "At Worms in AD 1521 Luther refused to recant unless he was convinced by Scripture and clear reason."],
    "church-history-arch-zwingli.jpg": ["Ulrich Zwingli", "AD 1519–1531 · John 6:63; 2 Timothy 3:16", "Zwingli preached through the Scriptures in Zurich and led the Reformation in that city."],
    "church-history-arch-calvin.jpg": ["John Calvin", "AD 1536–1564 · Isaiah 42:8; Romans 11:36", "John Calvin ministered in Geneva and wrote the Institutes of the Christian Religion."],
    "church-history-arch-oxford-martyrs.jpg": ["The Martyrdom of Latimer and Ridley", "AD 1555–1556 · Acts 7:59–60; 2 Timothy 4:7", "Hugh Latimer and Nicholas Ridley were burned at Oxford in AD 1555 during the reign of Mary I."],
    "church-history-arch-john-knox.jpg": ["John Knox Preaching", "AD 1560 · Galatians 1:8; Acts 20:27", "John Knox preached during the Scottish Reformation, which established a Reformed church in Scotland in AD 1560."],
    "church-history-arch-huguenots.jpg": ["The Edict of Nantes", "AD 1572–1598 · Psalm 46:1; Hebrews 11:37–38", "The Edict of Nantes, issued in AD 1598, granted religious rights to the French Protestants known as Huguenots."],
    "church-history-arch-peace-of-westphalia.jpg": ["The Peace of Westphalia", "AD 1618–1648 · Psalm 46:9; Isaiah 2:4", "The treaties of AD 1648 ended the Thirty Years' War and reshaped the religious and political order of Europe."],
    "church-history-arch-john-bunyan.jpg": ["John Bunyan", "AD 1660–1678 · Hebrews 11:13, 16; Philippians 3:14", "John Bunyan, an English Puritan preacher, wrote The Pilgrim's Progress while imprisoned at Bedford."],
    "church-history-arch-john-wesley.jpg": ["John Wesley", "AD 1738–1779 · Ephesians 2:8; 1 Chronicles 16:24", "John Wesley traveled widely preaching the gospel, and his ministry helped give rise to the Methodist movement."],
    "church-history-arch-william-carey.jpg": ["William Carey", "AD 1793–1834 · Isaiah 54:2–3; Matthew 28:19", "William Carey went to India in AD 1793 and worked at Serampore translating the Bible and spreading the gospel."],
    "church-history-arch-adoniram-judson.jpg": ["Adoniram Judson", "AD 1813–1850 · Isaiah 49:6; Acts 13:47", "Adoniram Judson served in Burma, where he translated the Bible into Burmese."],
    "church-history-arch-david-livingstone.jpg": ["David Livingstone", "AD 1841–1873 · Matthew 28:19; Isaiah 61:1", "David Livingstone traveled through the interior of Africa as a missionary and opposed the slave trade."],
    "church-history-arch-hudson-taylor.jpg": ["Hudson Taylor", "AD 1854–1905 · Mark 16:15; Romans 15:20", "Hudson Taylor founded the China Inland Mission in AD 1865 to bring the gospel to inland China."],
    "church-history-arch-charles-spurgeon.jpg": ["Charles Spurgeon", "AD 1854–1892 · Isaiah 45:22; 1 Corinthians 2:2", "Charles Spurgeon preached in London, where the Metropolitan Tabernacle opened for his congregation in AD 1861."],
    "church-history-arch-reformation-wall.jpg": ["The Reformation Monument in Geneva", "AD 1517–1800 · Romans 1:17; Ephesians 2:8–9", "This monument in Geneva commemorates the leaders and spread of the Reformation in Europe."],
    "church-history-arch-jamestown.jpg": ["The Old Church Tower at Jamestown", "1607 · Psalm 107:23–24, 30–31; Matthew 28:19", "The settlers of Jamestown held Anglican worship from their arrival in Virginia in 1607. This brick church tower dates from the seventeenth century."],
    "church-history-arch-massachusetts-bay.jpg": ["John Winthrop", "1630 · Matthew 5:14–16", "John Winthrop led the Puritan settlers of Massachusetts Bay in 1630 and spoke of their community as a city upon a hill."],
    "church-history-arch-roger-williams.jpg": ["The Landing of Roger Williams", "1636 · Romans 14:4–5; James 4:12", "Banished from Massachusetts Bay, Roger Williams founded Providence in 1636 as a place of religious liberty."],
    "church-history-arch-jonathan-edwards.jpg": ["Jonathan Edwards", "1734–1741 · Habakkuk 3:2; Acts 2:37", "The preaching of Jonathan Edwards at Northampton, Massachusetts, accompanied the revival of the 1730s."],
    "church-history-arch-cane-ridge.jpg": ["The Cane Ridge Meeting House", "1801 · Joel 2:28–29; Acts 2:17", "The Cane Ridge meeting house in Kentucky was the center of a great camp meeting revival in August 1801."],
    "church-history-arch-haystack.jpg": ["The Haystack Monument", "1806 · Matthew 28:19–20; Isaiah 6:8", "This monument at Williams College commemorates the student prayer meeting of 1806 that helped begin the American foreign missionary movement."],
    "church-history-arch-nez-perce-delegation.jpg": ["A Nez Perce Gathering", "1831 · Romans 10:14–15", "In 1831 members of the Nez Perce and Flathead peoples traveled to St. Louis seeking knowledge of the Christian faith."],
    "church-history-arch-jason-lee.jpg": ["Jason Lee", "1834 · Isaiah 52:7", "Jason Lee, a Methodist missionary, established a mission in the Willamette Valley of Oregon in 1834."],
    "church-history-arch-whitman-mission.jpg": ["The Site of the Whitman Mission", "1836–1847 · John 12:24; Isaiah 6:8", "Marcus and Narcissa Whitman established their mission at Waiilatpu among the Cayuse people in 1836."],
    "church-history-arch-lapwai-printing.jpg": ["Henry Harmon Spalding", "1836–1847 · Romans 10:17; Psalm 119:130", "Henry and Eliza Spalding established the Lapwai mission among the Nez Perce, where the first printing press in the Pacific Northwest was used."],
    "church-history-arch-moody.jpg": ["D. L. Moody", "1873–1889 · John 3:16; 2 Timothy 2:15", "D. L. Moody led urban revival meetings and founded the Bible institute in Chicago that later bore his name."],
    "church-history-arch-justinian.jpg": ["Emperor Justinian I", "AD 529–534 · Romans 13:1–4; Romans 2:14–15", "Justinian ordered the collection and reform of Roman law, producing the Corpus Juris Civilis in the sixth century."],
    "church-history-arch-alfred-law.jpg": ["The Laws of King Alfred", "c. AD 893 · Exodus 20–23; Matthew 7:12", "Alfred's law code began with laws drawn from the Ten Commandments and the book of Exodus."],
    "church-history-arch-leiden-pilgrims.jpg": ["The Pieterskerk in Leiden", "1609–1620 · Hebrews 11:13–16; Exodus 19:8", "English Separatists lived at Leiden from 1609 before some of them sailed for America in 1620. Their pastor, John Robinson, was buried in this church."],
    "church-history-arch-blackstone.jpg": ["Commentaries on the Laws of England", "1765–1769 · Romans 2:14–15; Psalm 19:7", "Published from 1765 to 1769, these commentaries described the laws of England and recognized the law of God as superior to human law."],
    "church-history-arch-fundamental-orders.jpg": ["The Fundamental Orders of Connecticut", "January 14, 1639 · Deuteronomy 1:13; Exodus 18:21", "In 1639 the towns of Hartford, Windsor, and Wethersfield adopted the Fundamental Orders, an early written framework of government."],
    "church-history-arch-body-of-liberties.jpg": ["The Seal of the Massachusetts Bay Colony", "December 1641 · Exodus 21–22; Leviticus 24:22; Deuteronomy 19:15", "The Massachusetts General Court adopted the Body of Liberties in December 1641, setting out the rights of the colony's inhabitants."],
    "church-history-arch-harvard-law.jpg": ["Harvard Law School", "1870 · Isaiah 33:22; Malachi 3:6", "Harvard Law School introduced the case method of studying law under its dean in 1870."],
    "church-history-arch-holmes.jpg": ["Oliver Wendell Holmes Jr.", "1881–1932 · Psalm 119:89; Isaiah 5:20", "Oliver Wendell Holmes Jr. published The Common Law in 1881 and served on the United States Supreme Court from 1902 to 1932."],
    "church-history-arch-azusa.jpg": ["The Azusa Street Mission", "AD 1906 · Acts 2:4, 17", "The revival that began at the Azusa Street mission in Los Angeles in 1906 helped spread the Pentecostal movement around the world."],
    "church-history-arch-edinburgh-1910.jpg": ["The World Missionary Conference at Edinburgh", "AD 1910 · Matthew 24:14; Mark 16:15", "Delegates from Protestant missionary societies met at Edinburgh in June 1910 to discuss the worldwide spread of the gospel."],
    "church-history-arch-bonhoeffer.jpg": ["Dietrich Bonhoeffer", "AD 1934–1945 · John 14:6; Acts 5:29", "Dietrich Bonhoeffer opposed the Nazi regime and was associated with the Confessing Church in Germany. He was executed at Flossenbürg in 1945."],
    "church-history-arch-israel-1948.jpg": ["The Declaration of the State of Israel", "AD 1948 · Ezekiel 37:21; Jeremiah 31:10", "On May 14, 1948, David Ben-Gurion proclaimed the establishment of the State of Israel in Tel Aviv."],
    "church-history-arch-billy-graham.jpg": ["Billy Graham", "AD 1949–2005 · John 3:16; 2 Corinthians 5:20", "Billy Graham preached to large crowds around the world, beginning to gain wide attention with his Los Angeles meetings in 1949."],
    "church-history-arch-wycliffe-translators.jpg": ["Cameron Townsend", "AD 1942–Present · Revelation 7:9; Romans 10:17", "Cameron Townsend began Bible translation work in Guatemala and founded the movement that became Wycliffe Bible Translators."],
    "church-history-arch-chinese-church.jpg": ["Christian Worship in China", "AD 1949–Present · Matthew 16:18; Acts 2:46", "Christian congregations have continued to grow in China, including many unregistered house churches."],
    "church-history-arch-korean-church.jpg": ["Yoido Full Gospel Church in Seoul", "AD 1953–Present · Acts 1:8; Acts 12:24", "The large congregations of Seoul reflect the rapid growth of the Korean church after the Korean War."],
    "church-history-arch-african-church.jpg": ["A Christian Congregation in Nigeria", "AD 1960–Present · Psalm 68:31; Revelation 7:9", "Christians gather outside a church in Nigeria. Christianity grew rapidly across Sub-Saharan Africa during the second half of the twentieth century."],
    "church-history-arch-latin-american-church.jpg": ["A Large Evangelical Church in São Paulo", "AD 1970–Present · Acts 1:8; Romans 10:15", "This church in São Paulo reflects the rapid growth of evangelical and Pentecostal churches in Brazil and throughout Latin America."],
    "church-history-arch-african-church-nairobi.jpg": ["Nairobi Baptist Church", "AD 1960–Present · Revelation 7:9; Psalm 68:31", "Churches in Nairobi and across Kenya took part in the rapid growth of Christianity in Sub-Saharan Africa."],
    "church-history-arch-latin-american-congregation.jpg": ["A Protestant Church in Brazil", "AD 1970–Present · Acts 1:8; Romans 10:14–15", "Protestant and evangelical churches expanded throughout Latin America, including Brazil and Guatemala."],
    "church-history-arch-tel-dan.jpg": ["The Tel Dan Stele", "c. 841–835 BC (Discovered 1993) · 2 Kgs 8:28-29; 2 Kgs 9:15-27", "This Aramaic victory inscription contains the earliest known reference outside the Bible to the House of David."],
    "church-history-arch-mesha.jpg": ["The Mesha Stele", "c. 840 BC (Discovered 1868) · 2 Kgs 3:4-27", "King Mesha of Moab recorded his rebellion against Israel on this stone, which also names the God of Israel."],
    "church-history-arch-cyrus-cylinder.jpg": ["The Cyrus Cylinder", "539–538 BC (Discovered 1879) · Ezra 1:1-4; 2 Chr 36:22-23; Isa 44:28", "This clay cylinder records the conquest of Babylon by Cyrus the Great and his restoration of peoples and sanctuaries."],
    "church-history-arch-siloam-inscription.jpg": ["The Siloam Inscription", "c. 701 BC (Discovered 1880) · 2 Kgs 20:20; 2 Chr 32:30", "This Hebrew inscription describes the digging of the tunnel that brought water into Jerusalem."],
    "church-history-arch-merneptah.jpg": ["The Merneptah Stele", "c. 1208 BC (Discovered 1896) · Judg 1:1; Josh 24:1", "The victory stele of Pharaoh Merneptah contains the earliest known mention of Israel in an Egyptian inscription."],
    "church-history-arch-lachish-letters.jpg": ["The Lachish Letters", "589–588 BC (Discovered 1935) · Jer 34:7", "These inscribed pottery fragments preserve messages sent to the commander at Lachish shortly before the Babylonian destruction of Jerusalem."],
    "church-history-arch-ketef-hinnom.jpg": ["The Ketef Hinnom Silver Scrolls", "c. 650–600 BC (Discovered 1979) · Num 6:24-26", "These small silver scrolls bear the priestly blessing of Numbers 6 and are among the oldest known texts from the Hebrew Bible."],
    "church-history-arch-black-obelisk.jpg": ["The Black Obelisk of Shalmaneser III", "c. 841–825 BC (Discovered 1846) · 2 Kgs 9:1-10:36", "This Assyrian monument depicts tribute brought by nations, including tribute associated with Jehu of Israel."],
    "church-history-arch-taylor-prism.jpg": ["The Annals of Sennacherib", "c. 691 BC (Discovered 1830) · 2 Kgs 18:13–19:36; Isa 36–37", "Sennacherib's clay prism records his campaign in Judah and his claim to have shut up Hezekiah in Jerusalem."],
    "church-history-arch-lachish-reliefs.jpg": ["The Lachish Reliefs", "c. 700–692 BC (Discovered 1847) · 2 Kgs 18:14-17; 2 Chr 32:9", "These Assyrian palace reliefs depict Sennacherib's siege and capture of the Judean city of Lachish."],
    "church-history-arch-nabonidus.jpg": ["The Cylinder of Nabonidus", "c. 550–540 BC (Discovered 1854) · Dan 5:1-30", "In this cylinder Nabonidus prays for his eldest son Belshazzar, who is also named in the book of Daniel."],
    "church-history-arch-hezekiah-bulla.jpg": ["Ancient Seals Associated with King Hezekiah", "c. 727–698 BC (Discovered 2009) · 2 Kgs 18:1-5; Isa 38:1", "Ancient seal impressions from Judah associated with the reign of Hezekiah, king of Judah."],
    "church-history-arch-isaiah-bulla.jpg": ["The Ophel Excavations in Jerusalem", "c. 725–698 BC (Discovered 2009) · Isa 1:1; 2 Kgs 19:2", "Excavations in the Ophel area of Jerusalem uncovered ancient clay seals, including one bearing the name Isaiah."],
    "church-history-arch-galilee-boat.jpg": ["The Ancient Boat from the Sea of Galilee", "c. 40 BC – AD 50 (Discovered 1986) · Mark 4:35-41; Luke 5:1-11", "This wooden fishing boat, discovered in 1986, dates to around the time of Jesus and his disciples."],
    "church-history-arch-sergius-paulus.jpg": ["Paul before Sergius Paulus", "c. AD 45–50 (Discovered 1877+) · Acts 13:7-12", "At Paphos on Cyprus, the proconsul Sergius Paulus believed after hearing the word of God."],
    "church-history-arch-temple-warning.jpg": ["The Temple Warning Inscription", "c. 20 BC – AD 70 (Discovered 1871) · Acts 21:28-29; Eph 2:14", "This Greek inscription warned Gentiles not to enter the inner courts of the Temple in Jerusalem."],
    "church-history-arch-megiddo-gate.jpg": ["The Ancient Gate of Megiddo", "c. 970–931 BC (Excavated 1930s–1960s) · 1 Kgs 9:15", "The remains of the city gate at Megiddo recall the fortified royal city mentioned in the reign of Solomon."],
    "church-history-arch-gezer-calendar.jpg": ["The Gezer Calendar", "c. 950–925 BC (Discovered 1908) · 1 Kgs 9:15-17", "This small limestone tablet lists the seasons of the agricultural year in an early Hebrew script."],
    "church-history-arch-qeiyafa.jpg": ["The Khirbet Qeiyafa Ostracon", "c. 1020–980 BC (Discovered 2008) · 1 Sam 17:1-52", "This inscribed pottery fragment was found at Khirbet Qeiyafa, a fortified city overlooking the Valley of Elah."],
    "church-history-arch-deir-alla.jpg": ["The Deir Alla Inscription", "c. 840–760 BC (Discovered 1967) · Num 22:5; Num 24:1-25", "This plaster inscription from Deir Alla in Jordan names Balaam son of Beor as a seer."],
    "church-history-arch-jehoiachin.jpg": ["The Ration Tablet of King Jehoiachin", "592–569 BC (Discovered 1899–1917) · 2 Kgs 25:27-30; Jer 52:31-34", "This Babylonian tablet records rations for Jehoiachin, the captive king of Judah, and his sons."],
    "church-history-arch-table-of-nations.jpg": ["The World as Peopled by the Descendants of Noah", "c. 2300–2000 BC (Genesis 10:21-31) · Gen 10:21-31; Gen 11:10-26", "An old map showing the lands associated with the descendants of Shem, Ham, and Japheth, as listed in Genesis 10."],
    "church-history-arch-egyptian-pyramids.jpg": ["The Pyramids of Egypt", "c. 2300–2000 BC (Genesis 10:6-20) · Gen 10:6-20; Ps 105:23", "The pyramids of Giza stand in Egypt, the land called Mizraim in the Table of Nations."],
    "church-history-arch-mycenae.jpg": ["The Lion Gate of Mycenae", "c. 2300–2000 BC (Genesis 10:2-5) · Gen 10:2-5; Ezek 38:2-6", "Ancient Mycenae was a major center of early Greece, among the Aegean lands associated with Javan."],
    "church-history-arch-elam.jpg": ["An Inscribed Plaque from Ancient Elam", "c. 2300–2000 BC · Gen 10:22; Gen 14:1", "This glazed plaque comes from Chogha Zanbil and bears an inscription of an Elamite king."],
    "church-history-arch-kition.jpg": ["Ancient Kition on Cyprus", "c. 2300–2000 BC · Gen 10:4; Num 24:24", "The archaeological remains of Kition on Cyprus preserve a city whose name is associated with Kittim."],
    "church-history-arch-abram-egypt.jpg": ["Abram and Sarai on the Way to Egypt", "c. 2090 BC · Gen 12:10", "When famine struck Canaan, Abram and Sarai went down to Egypt, and Abram asked Sarai to say that she was his sister."],
    "church-history-arch-isaac-gerber.jpg": ["Map of the Region of Gerar", "c. 1990 BC · Gen 26:1-12", "During a famine in the land, Isaac went to Gerar, where God blessed him and he reaped a hundredfold."],
    "church-history-arch-joseph-granaries.jpg": ["Joseph Overseeing the Granaries of Egypt", "c. 1878–1871 BC · Gen 41:53-57; Gen 47:13", "Joseph gathered grain during the seven years of plenty to prepare Egypt for the seven years of famine."],
    "church-history-arch-philistine-ark.jpg": ["The Ark of the Covenant among the Philistines", "c. 1080 BC · 1 Sam 5:6–6:5", "The Philistines captured the ark and placed it in the temple of Dagon, and the hand of the LORD came heavily upon their cities."],
    "church-history-arch-michmash.jpg": ["Jonathan's Attack at Michmash", "c. 1040 BC · 1 Sam 14:15", "Jonathan and his armor bearer attacked the Philistine garrison at Michmash, and the earth quaked, throwing the Philistines into panic."],
    "church-history-arch-david-famine.jpg": ["Rizpah and the Famine in David's Reign", "c. 990–987 BC · 2 Sam 21:1", "During David's reign a famine lasted three years because Saul had broken Israel's oath to the Gibeonites. Rizpah watched over the bodies of Saul's descendants."],
    "church-history-arch-samaria-famine.jpg": ["The Famine during the Siege of Samaria", "c. 848 BC · 2 Kgs 6:24–7:20", "The Aramean siege brought severe famine to Samaria, until the LORD caused the besieging army to flee."],
    "church-history-arch-solar-eclipse.jpg": ["A Total Solar Eclipse", "June 15, 763 BC · Jonah 3:1-10; Amos 8:9", "The Assyrian records note a solar eclipse in the year associated with Bur-Sagale, identified with the eclipse of June 15, 763 BC."],
    "church-history-arch-amos-earthquake.jpg": ["The Ancient City of Hazor", "c. 760–750 BC (Est. Mw ~8.0) · Amos 1:1; Zech 14:5", "Hazor is among the sites where archaeologists have identified destruction associated with the great earthquake in the days of Uzziah and Amos."],
    "church-history-arch-hezekiah-sundial.jpg": ["The Shadow Returns as a Sign to Hezekiah", "c. 702 BC · 2 Kgs 20:8-11; Isa 38:7-8", "As a sign that Hezekiah would recover, the LORD brought the shadow back ten steps on the dial of Ahaz."],
    "church-history-arch-qumran-earthquake.jpg": ["Excavated Ruins at Qumran", "Spring 31 BC · Josephus Ant. 15.121 (Qumran fault)", "The remains of Qumran preserve traces of the earthquake that struck Judea in 31 BC."],
    "church-history-arch-claudius-famine.jpg": ["The Prophet Agabus", "AD 45–48 · Acts 11:28-30", "Agabus foretold a great famine, which came during the reign of the emperor Claudius."],
    "church-history-arch-council-ephesus.jpg": ["The Council of Ephesus", "AD 431 · Luke 1:35; Gal 4:4", "The Council of Ephesus in AD 431 affirmed the unity of Christ's person and recognized Mary as the mother of God."],
    "church-history-arch-clement-rome.jpg": ["Clement of Rome", "AD 96–313 · Rom 1:7; 1 Pet 5:13", "Clement wrote from Rome to the church at Corinth near the end of the first century."],
    "church-history-arch-edessa-peshitta.jpg": ["A Manuscript of the Syriac Peshitta", "c. AD 150–450 · Matt 28:19", "The Peshitta is the Syriac translation of the Bible used by the churches of Edessa and the wider Syriac-speaking world."],
    "church-history-arch-etchmiadzin.jpg": ["The Cathedral of Etchmiadzin", "AD 301–405 · Acts 2:9", "Etchmiadzin is the historic center of the Armenian church. Armenia adopted Christianity as the state religion in the early fourth century."],
    "church-history-arch-aksum-christian.jpg": ["Coins of King Ezana of Aksum", "c. AD 330–480 · Acts 8:26-39; Ps 68:31", "King Ezana of Aksum adopted Christianity in the fourth century, during the ministry of Frumentius."],
    "church-history-arch-malabar-church.jpg": ["An Ancient Church of the Christians of Malabar", "c. AD 52–350 · John 20:28; Matt 28:19", "The Christians of Malabar in southern India trace their origins to the apostle Thomas."],
    "church-history-arch-cappadocian-fathers.jpg": ["Basil of Caesarea", "AD 358–395 · 1 Pet 1:1", "Basil of Caesarea, one of the Cappadocian Fathers, helped clarify the church's teaching on the Trinity and organized care for the poor."],
    "church-history-arch-p52.jpg": ["Papyrus 52", "c. AD 125–150 (Acquired 1920) · John 18:31-33, 37-38", "This small fragment of the Gospel of John is among the earliest surviving New Testament manuscripts."],
    "church-history-arch-oxyrynchus.jpg": ["Papyrus 1 from Oxyrhynchus", "2nd–4th c. AD (Excavated 1896+) · Matt 1:1-9; Rom 1:1-7; Rev 13:18", "This fragment of the Gospel of Matthew was recovered from Oxyrhynchus in Egypt, where many early biblical papyri were found."],
    "church-history-arch-chester-beatty.jpg": ["The Chester Beatty Papyrus of the Gospels", "c. AD 200–250 (Discovered 1930) · Rom–Heb; Gospels & Acts; Rev 9–17", "Papyrus 45, one of the Chester Beatty papyri, preserves portions of the four Gospels and Acts."],
    "church-history-arch-bodmer.jpg": ["The Bodmer Papyrus 66", "c. AD 175–225 (Discovered 1952) · Luke 3–24; John 1–21", "Papyrus 66 preserves most of the Gospel of John and dates to around AD 200."],
    "church-history-arch-sinaiticus.jpg": ["Codex Sinaiticus", "c. AD 330–360 (Found 1844–1859) · Complete NT + Greek OT (LXX)", "This fourth-century Greek manuscript, found at Saint Catherine's Monastery at Mount Sinai, contains the oldest surviving complete New Testament."],
    "church-history-arch-vaticanus.jpg": ["Codex Vaticanus", "c. AD 300–350 (Catalogued 1475) · Greek OT (LXX) & NT (Matt–Heb 9)", "Codex Vaticanus is an early fourth-century Greek manuscript of the Bible preserved in the Vatican Library."],
    "church-history-arch-alexandrinus.jpg": ["Codex Alexandrinus", "c. AD 400–440 (Gifted 1627) · Greek OT & NT (Best witness to Revelation)", "This fifth-century Greek Bible manuscript contains the Old and New Testaments."],
    "church-history-arch-en-gedi.jpg": ["The En-Gedi Scroll", "1st–3rd c. AD (Virtually Unrolled 2015) · Lev 1:1–2:11", "This charred scroll was found in an ancient synagogue at En-Gedi. Imaging revealed a Hebrew text of Leviticus."],
    "church-history-arch-nash.jpg": ["The Nash Papyrus", "c. 150–100 BC (Discovered 1902) · Exod 20:2-17; Deut 6:4-5", "This Hebrew papyrus contains the Ten Commandments and the opening of the Shema."],
    "church-history-arch-aleppo.jpg": ["The Aleppo Codex", "c. AD 920–930 (Tiberias → Aleppo) · Hebrew Old Testament (Ben Asher)", "The Aleppo Codex is a tenth-century manuscript of the Hebrew Bible and an important witness to the Masoretic text."],
    "church-history-arch-leningrad.jpg": ["The Leningrad Codex", "AD 1008–1009 (Copied in Cairo) · Complete Hebrew Old Testament", "Copied in AD 1008, the Leningrad Codex is the oldest complete manuscript of the Hebrew Bible."],
    "church-history-arch-cairo-geniza.jpg": ["A Manuscript from the Cairo Geniza", "c. AD 600–1100 (Excavated 1896) · Hebrew OT, Targums & Aquila Greek", "The storeroom of the Ben Ezra Synagogue in Cairo preserved hundreds of thousands of manuscript fragments, including biblical texts."],
    "church-history-arch-bezae.jpg": ["Codex Bezae", "c. AD 400–450 (Lyon Monastery) · Four Gospels & Acts (Greek + Latin)", "Codex Bezae is a fifth-century manuscript containing the Gospels and Acts in Greek and Latin."],
    // GS-344: Early Church & Revelation (AD 30 – AD 100).
    "early-church-ashdod.jpg": ["The Ancient Fortress of Ashdod-Yam", "Acts 8:40", "Philip was found at Azotus, ancient Ashdod, and preached in all the cities as he traveled to Caesarea."],
    "early-church-aeneas-lydda.jpg": ["Peter Heals Aeneas at Lydda", "Acts 9:32–35", "Peter healed Aeneas, who had been bedridden for eight years, and all who lived in Lydda and Sharon turned to the Lord."],
    "early-church-tabitha-joppa.jpg": ["Peter Raises Tabitha at Joppa", "Acts 9:36–42", "At Joppa, Peter prayed and raised Tabitha, also called Dorcas, from the dead, and many in the city believed in the Lord."],
    "early-church-peter-vision-joppa.jpg": ["Peter's Vision at Joppa", "Acts 10:9–16", "While staying at Joppa, Peter saw a great sheet let down from heaven, a vision that prepared him to take the gospel to the Gentiles."],
    "early-church-antioch-church.jpg": ["The Church of Saint Peter at Antioch", "Acts 11:19–26; 13:1–3", "This cave church at Antioch is traditionally associated with the early Christian community there, where the disciples were first called Christians."],
    "early-church-tarsus-roman-road.jpg": ["The Ancient Roman Road of Tarsus", "Acts 9:30; 11:25–26; 21:39", "Tarsus in Cilicia was the hometown of Paul. Barnabas went there to bring Paul to Antioch."],
    "early-church-seleucia-pieria.jpg": ["The Ancient Tunnel of Seleucia Pieria", "Acts 13:4", "Seleucia Pieria was the port from which Barnabas and Saul sailed to Cyprus on the first missionary journey."],
    "early-church-salamis-cyprus.jpg": ["The Roman Gymnasium at Salamis", "Acts 13:5", "Barnabas and Saul preached the word of God in the synagogues of Salamis on Cyprus, with John Mark as their helper."],
    "early-church-paphos-elymas.jpg": ["Paul, Elymas, and Sergius Paulus at Paphos", "Acts 13:6–12", "At Paphos, Elymas the sorcerer was struck blind, and the proconsul Sergius Paulus believed."],
    "early-church-paphos.jpg": ["The Ancient Odeon of Paphos", "Acts 13:6–13", "Paphos was the Roman administrative center of Cyprus, the island where Barnabas and Paul began their first missionary journey."],
    "early-church-perga.jpg": ["The Ancient City of Perga", "Acts 13:13–14; 14:24–25", "Paul and his companions came to Perga in Pamphylia, where John Mark left them. On the return journey, Paul and Barnabas preached in Perga."],
    "early-church-pisidian-antioch.jpg": ["The Western Gate of Pisidian Antioch", "Acts 13:14–52", "In the synagogue of Pisidian Antioch, Paul proclaimed Jesus as the promised Savior."],
    "early-church-iconium.jpg": ["Historical View of Iconium", "Acts 14:1–6; 16:1–2", "Paul and Barnabas spoke boldly in Iconium, and a great multitude of Jews and Greeks believed."],
    "early-church-lystra.jpg": ["Paul and Barnabas at Lystra", "Acts 14:8–20", "After Paul healed a lame man at Lystra, the crowd tried to offer sacrifice to Paul and Barnabas, who urged them to turn to the living God."],
    "early-church-derbe.jpg": ["Historical View of the Site of Derbe", "Acts 14:20–21; 16:1", "Paul and Barnabas preached the gospel at Derbe and made many disciples before returning through the cities they had visited."],
    "early-church-attalia.jpg": ["Hadrian's Gate at Attalia", "Acts 14:25–26", "This Roman gate stands in Attalia, the port from which Paul and Barnabas sailed back to Antioch at the end of their first journey."],
    "early-church-troas.jpg": ["Ruins of the Ancient Baths at Troas", "Acts 16:8–11; 20:5–12", "At Troas, Paul saw a vision of a man of Macedonia calling him to come and help."],
    "early-church-thessalonica-inscription.jpg": ["Ancient Inscription of the Rulers of Thessalonica", "Acts 17:1–9", "This inscription names the city rulers of Thessalonica by the same title used in Acts, which records Paul's preaching and the uproar in the city."],
    "early-church-berea.jpg": ["The Historic Synagogue of Berea", "Acts 17:10–12", "The Bereans received the word with all readiness of mind and searched the Scriptures daily."],
    "early-church-ephesus-paul-preaching.jpg": ["Paul Preaching at Ephesus", "Acts 19:1–20", "Paul taught for an extended time at Ephesus, the leading city of the Roman province of Asia."],
    "early-church-miletus.jpg": ["Historical View of Miletus", "Acts 20:15–38", "Paul called the elders of the church at Ephesus to Miletus and gave them his farewell charge."],
    "early-church-sidon.jpg": ["Historical View of the Port of Sidon", "Acts 27:3", "On the voyage to Rome, Paul's ship stopped at Sidon, where the centurion Julius allowed him to visit his friends."],
    "early-church-myra.jpg": ["Rock-Cut Tombs of Myra", "Acts 27:5–6", "At Myra in Lycia, the centurion found a ship of Alexandria sailing for Italy and put the prisoners aboard."],
    "early-church-fair-havens.jpg": ["Historical View of Fair Havens, Crete", "Acts 27:7–13", "At Fair Havens on Crete, Paul warned that the voyage would be dangerous, but the ship continued on its way."],
    "early-church-syracuse.jpg": ["Historical View of the Ancient Theatre of Syracuse", "Acts 28:12", "After leaving Malta, Paul and his companions landed at Syracuse in Sicily and stayed there three days."],
    "early-church-puteoli.jpg": ["Historical View of the Bay of Puteoli", "Acts 28:13–14", "Paul landed at Puteoli in Italy, found brethren there, and stayed with them seven days."],
    "early-church-cappadocia.jpg": ["The Landscape of Cappadocia", "Acts 2:9; 1 Peter 1:1", "Cappadocia was a highland region of central Asia Minor. People from Cappadocia were among those gathered in Jerusalem at Pentecost."],
    "early-church-pontus.jpg": ["The Ancient Citadel of Amasya in Pontus", "Acts 2:9; 1 Peter 1:1", "Amasya was an ancient royal center of Pontus, the region along the southern shore of the Black Sea."],
    "early-church-phrygia.jpg": ["Phrygian Soldiers", "Acts 2:10; 16:6; 18:23", "This reconstruction depicts soldiers from Phrygia, an inland region of Asia Minor whose people were present in Jerusalem at Pentecost."],
    "early-church-pamphylia.jpg": ["The Roman Aqueduct of Aspendos in Pamphylia", "Acts 2:10; 13:13", "Pamphylia lay on the southern coast of Asia Minor and included the cities of Aspendos and Perga."],
    "early-church-cyrene.jpg": ["The Ancient Ruins of Cyrene", "Acts 2:10; 11:20; 13:1", "Cyrene was the principal city of the region of Libya west of Egypt. People from this region were in Jerusalem at Pentecost."],
    "early-church-crete-gortyn.jpg": ["The Ancient Law Code of Gortyn, Crete", "Acts 2:11; 27:7–13; Titus 1:5", "Gortyn became the capital of the Roman province that included Crete, where Paul later left Titus."],
    "early-church-luke-writing.jpg": ["Luke the Evangelist", "Luke 1:1–4; Acts 1:1–3", "Luke wrote an orderly account of the life of Jesus and continued the history of the early church in the Acts of the Apostles."],
    "early-church-john-writing.jpg": ["John Dictating His Gospel", "John 21:24; 1 John 1:1–4", "John, accompanied by his scribe Prochorus, is shown recording the gospel."],
    "early-church-galatia.jpg": ["The Record of Augustus at Ancyra in Galatia", "Acts 16:6; 18:23; Galatians 1:1–2", "The Temple of Augustus at Ancyra preserves the account of Augustus's deeds. Ancyra was the capital of the Roman province of Galatia."],
    "early-church-bithynia.jpg": ["Ancient City Walls of Nicaea in Bithynia", "Acts 16:7; 1 Peter 1:1", "Nicaea was one of the principal cities of Bithynia, a region addressed in Peter's first letter."],
    "early-church-peter-prison.jpg": ["Peter Delivered from Prison", "Acts 12:5–11", "An angel of the Lord freed Peter from the prison where Herod had confined him."],
    "early-church-peter-martyrdom.jpg": ["The Martyrdom of Peter", "John 21:18–19; 2 Peter 1:14", "Early Christian tradition records that Peter was crucified in Rome during the persecution under Nero."],
    "early-church-gaya.jpg": ["Pottery of the Gaya Confederacy", "Gaya · Korean Peninsula", "Earthenware vessels associated with the Gaya confederacy of the southern Korean Peninsula."],
    "early-church-kushan.jpg": ["A Gold Coin of the Kushan Empire", "Kushan Empire · Central and South Asia", "A gold coin of Kanishka, one of the best-known rulers of the Kushan Empire, which linked trade routes between Rome, Central Asia, and India."],
    "early-church-baekje.jpg": ["A Gilt-Bronze Crown of Baekje", "Baekje · Korean Peninsula", "A gilt-bronze crown from the kingdom of Baekje in southwestern Korea."],
    "early-church-yayoi.jpg": ["A Reconstructed Yayoi Settlement", "Yayoi period · Japan", "Reconstructed buildings at Yoshinogari preserve the appearance of a settlement from the Yayoi period in Japan."],
    "early-church-pydna.jpg": ["The Aftermath of the Battle of Pydna · 168 BC", "Daniel 2:40; 8:5–8", "Rome's victory over Perseus of Macedon at Pydna ended the power of the Macedonian kingdom."],
    "early-church-constantinople.jpg": ["Historical Reconstruction of Constantinople", "Constantinople · from AD 330", "Constantine established his new imperial capital at Constantinople, which became the capital of the eastern Roman Empire."],
    "early-church-ravenna.jpg": ["The Mausoleum of Theodoric at Ravenna", "Ravenna · AD 493", "Theodoric defeated Odoacer, king of the Heruli and ruler of Italy, at Ravenna in AD 493. Theodoric's mausoleum still stands in the city."],
    "early-church-vandals-carthage.jpg": ["The Vandal King Gelimer before Justinian", "AD 533–534", "After the imperial victory over the Vandals in North Africa, their king Gelimer was brought before the emperor Justinian."],
    "early-church-ostrogoths-rome.jpg": ["Belisarius and the Ostrogoths at Rome", "AD 536–538", "Imperial forces under Belisarius fought the Ostrogoths for control of Rome and Italy."],
    "early-church-gregory-rome.jpg": ["Gregory I of Rome", "Rome · AD 590–604", "A medieval manuscript depicts Gregory I, bishop of Rome, whose ministry strengthened the Western Church in the early Middle Ages."],
    "early-church-aachen.jpg": ["The Cathedral of Aachen", "Aachen · c. AD 800", "The Palatine Chapel at the heart of Aachen Cathedral was built for Charlemagne's court."],
    "early-church-hagia-sophia.jpg": ["Christ Enthroned in Hagia Sophia", "Constantinople · AD 1054", "Hagia Sophia was the great church of Constantinople, where representatives of the Western and Eastern Churches exchanged excommunications in AD 1054."],
    "early-church-legio-x-fretensis.jpg": ["Inscription of Legio X Fretensis", "Luke 21:20", "An inscription left by the Tenth Legion, which took part in the siege of Jerusalem in AD 70 and afterward remained in Judea."],
    "early-church-legio-xii-fulminata.jpg": ["Rock Inscription of Legio XII Fulminata", "Luke 21:20", "A Roman inscription recording the presence of the Twelfth Legion Fulminata, which served in Syria and in the Judean war."],
    "early-church-legio-iii-gallica.jpg": ["Tombstone of a Centurion of Legio III Gallica", "Acts 21:31", "The tombstone of the centurion Titus Flavius Magnus records his service in Legio III Gallica."],
    "early-church-legio-vi-ferrata.jpg": ["Inscription of Legio VI Ferrata", "Acts 15:23", "A stone inscription of Legio VI Ferrata, the Ironclad Legion, found in the land of Israel."],
    "early-church-legio-xv-apollinaris.jpg": ["Memorial Stele of a Soldier of Legio XV Apollinaris", "Acts 23:23–33", "A Roman memorial stele associated with Legio XV Apollinaris, which served under Titus in the Judean campaign."],
    "early-church-legio-v-macedonica.jpg": ["Stamped Brick of Legio V Macedonica", "Luke 21:20", "A Roman brick bearing the stamp of Legio V Macedonica, which fought in Judea during the First Jewish–Roman War."],
    "early-church-legio-iii-cyrenaica.jpg": ["Inscription of Legio III Cyrenaica", "Acts 18:24", "A Latin inscription of Legio III Cyrenaica, a legion that guarded Roman Egypt before moving to Arabia."],
    "early-church-legio-xxii-deiotariana.jpg": ["The Colossi of Memnon in Roman Egypt", "Acts 27:6", "Soldiers of Legio XXII Deiotariana, which garrisoned Roman Egypt, left inscriptions on the Colossi of Memnon."],
    "early-church-caligula.jpg": ["A Coin of the Emperor Caligula", "Josephus, Antiquities 18.8", "Caligula ordered his statue to be set up in the Temple at Jerusalem in AD 40, provoking widespread Jewish protests."],
    "early-church-claudius.jpg": ["The Emperor Claudius", "Acts 18:1–2", "During the reign of Claudius, Jews were expelled from Rome, and Aquila and Priscilla came from Italy to Corinth."],
    "early-church-gallio-delphi.jpg": ["The Gallio Inscription at Delphi", "Acts 18:12–17", "This fragment of a letter of Claudius names Gallio as proconsul of Achaia, helping to date Paul's stay in Corinth."],
    "early-church-temple-artemis.jpg": ["The Temple of Artemis at Ephesus", "Acts 19:23–41", "An early engraving imagining the Temple of Artemis, whose worship the silversmiths of Ephesus defended against Paul's preaching."],
    "early-church-paul-agrippa.jpg": ["Paul before King Agrippa", "Acts 25:13–26:32", "At Caesarea, Paul defended himself before King Agrippa and the governor Festus and appealed to Caesar."],
    "early-church-great-fire-rome.jpg": ["The Great Fire of Rome · AD 64", "Tacitus, Annals 15.38–44", "After a great fire devastated Rome in AD 64, Nero blamed the Christians and subjected them to cruel persecution."],
    "early-church-mamertine-prison.jpg": ["Historical View of the Mamertine Prison", "2 Timothy 4:6–8", "Roman tradition associates this ancient prison with the imprisonment of Peter and Paul before their deaths in Rome."],
    "early-church-nero-death.jpg": ["The Death of Nero · AD 68", "Tacitus, Histories 1.1–11", "Nero's death in AD 68 was followed by civil war and the rapid succession of Galba, Otho, Vitellius, and Vespasian."],
    "early-church-arch-titus.jpg": ["The Temple Treasures on the Arch of Titus", "Josephus, Wars 7.5.5", "The relief on the Arch of Titus shows Roman soldiers carrying the menorah and other treasures taken from the Temple in Jerusalem."],
    "early-church-sebastoi-ephesus.jpg": ["Ruins of the Temple of Domitian at Ephesus", "Revelation 2:1–7; 13:15", "Ephesus honored the Flavian emperors with a provincial temple, reflecting the spread of the imperial cult in Asia."],
    "early-church-seven-churches.jpg": ["The Seven Churches of Asia", "Revelation 1:4, 11", "A mosaic representing the seven churches of Asia to which John sent the Revelation."],
    "early-church-corinth.jpg": ["Historical View of Corinth and Acrocorinth", "Acts 18:1–18; 1 Corinthians 1:2", "Ancient Corinth lay beneath the fortified hill of Acrocorinth and served as the capital of the Roman province of Achaia."],
    "early-church-media.jpg": ["A Horseman in Median Dress", "Acts 2:9; Daniel 5:31", "An ancient figurine of a horseman dressed in Median clothing. The Medes lived in the highlands east of Mesopotamia."],
    "early-church-western-rome-fall.jpg": ["The End of the Western Roman Empire · AD 476", "Daniel 2:41–43; 7:7, 24", "Romulus Augustulus, the last emperor in the West, surrenders the imperial crown to Odoacer."],
    "early-church-alans.jpg": ["An Alanic Axe from the Northern Caucasus", "Alans · Northern Caucasus", "An axe recovered from a burial at Klin-Yar, a cemetery associated with the Alans and their predecessors in the northern Caucasus."],
    "early-church-southern-xiongnu.jpg": ["An Iron Cauldron of the Xiongnu", "Southern Xiongnu · Eastern Han period", "An iron cauldron from the Eastern Han period, when the Southern Xiongnu lived along the northern frontier of Han China."],
    "early-church-yueban.jpg": ["The Territory of the Yueban", "Yueban · Central Asian Steppe", "A map showing the lands associated with the Yueban, a people of the Central Asian steppe related to the Xiongnu."],
    "early-church-medieval-christendom.jpg": ["A Medieval Christian Church", "Medieval Christendom · AD 476–1500", "Churches and monasteries stood at the center of religious and community life throughout medieval Western Christendom."],
    "early-church-imperial-cult.jpg": ["The Temple of Augustus and Livia at Vienne", "Revelation 13:4, 15", "Temples dedicated to the Roman emperors spread throughout the provinces as part of the imperial cult."],
    "early-church-philip-samaria.jpg": ["Peter, John, and Philip among the Believers in Samaria", "Acts 8:5–17", "Philip preached Christ in Samaria, and Peter and John came from Jerusalem and laid their hands on the new believers, who received the Holy Spirit."],
    "early-church-erastus-corinth.jpg": ["The Erastus Inscription at Corinth", "Romans 16:23; 2 Timothy 4:20", "A Latin inscription near the theater at Corinth records that Erastus laid a pavement at his own expense."],
    // GS-343: Life of Jesus (5 BC – AD 33).
    "life-jesus-visitation-mary-elizabeth.jpg": ["Mary Visits Elizabeth", "Luke 1:39–56", "Mary traveled from Nazareth to the hill country of Judea to visit Elizabeth. There she praised God in the song known as the Magnificat."],
    "life-jesus-flight-into-egypt.jpg": ["The Flight into Egypt", "Matthew 2:13–15", "Warned in a dream, Joseph took Mary and the young child to Egypt by night to escape Herod."],
    "life-jesus-john-lamb-of-god.jpg": ["John the Baptist Points to Jesus", "John 1:28–36", "Beyond the Jordan, John the Baptist pointed to Jesus and declared, Behold the Lamb of God, which taketh away the sin of the world."],
    "life-jesus-temptation-in-wilderness.jpg": ["The Temptation of Jesus in the Wilderness", "Matthew 4:1–11", "After fasting forty days in the wilderness, Jesus answered each temptation of the devil with the words of Scripture."],
    "life-jesus-capernaum-synagogue.jpg": ["The Ancient Synagogue at Capernaum", "Matthew 4:13; Mark 1:21–28", "Capernaum, on the northern shore of the Sea of Galilee, became the center of much of Jesus's ministry. He taught in its synagogue and healed many who were brought to him."],
    "life-jesus-chorazin.jpg": ["Ruins of the Synagogue at Chorazin", "Matthew 11:20–24", "Basalt ruins remain at Chorazin, a town of Galilee where Jesus performed mighty works and which he later rebuked for not repenting."],
    "life-jesus-gennesaret-healing.jpg": ["The Plain of Gennesaret", "Matthew 14:34–36; Mark 6:53–56", "The northwestern shore of the Sea of Galilee near Gennesaret, where Jesus and his disciples landed. The people brought their sick to him, and all who touched the hem of his garment were made whole."],
    "life-jesus-gadarene-demoniac.jpg": ["Jesus Delivers the Gadarene Demoniac", "Mark 5:1–20; Matthew 8:28–34", "On the eastern side of the Sea of Galilee, Jesus cast out the legion of unclean spirits, which entered a herd of swine and ran down into the sea."],
    "life-jesus-feeding-four-thousand.jpg": ["Jesus Multiplies the Bread and Fish", "Matthew 15:29–39; Mark 8:1–10", "Jesus gave thanks for the loaves and fishes and fed the multitude. After feeding four thousand, he crossed the lake by boat toward Magadan and Dalmanutha."],
    "life-jesus-magdala.jpg": ["Historical View of Magdala", "Matthew 15:39; Mark 8:10", "A nineteenth-century view of Magdala on the western shore of the Sea of Galilee, the area often associated with Magadan and Dalmanutha."],
    "life-jesus-decapolis-gerasa.jpg": ["The Colonnaded Street of Gerasa", "Matthew 4:25; Mark 7:31–37", "The main colonnaded street of Gerasa, one of the cities of the Decapolis east of the Jordan, where Jesus healed and taught."],
    "life-jesus-canaanite-woman.jpg": ["Jesus and the Canaanite Woman", "Matthew 15:21–28; Mark 7:24–30", "In the region of Tyre and Sidon, Jesus praised the great faith of a Canaanite woman and healed her daughter."],
    "life-jesus-peters-confession.jpg": ["Jesus Gives Peter the Keys of the Kingdom", "Matthew 16:13–19", "At Caesarea Philippi, Peter confessed that Jesus is the Christ, the Son of the living God. Jesus then spoke of building his church and gave Peter the keys of the kingdom of heaven."],
    "life-jesus-mount-tabor.jpg": ["Mount Tabor", "Matthew 17:1–8; Mark 9:2–8", "Mount Tabor rises above the Jezreel Valley in Galilee. Christian tradition identifies it as the mountain of the Transfiguration."],
    "life-jesus-ephraim-taybeh.jpg": ["Taybeh, Identified with Ancient Ephraim", "John 11:53–54", "After the raising of Lazarus, Jesus withdrew with his disciples to a town called Ephraim, near the wilderness. The hill town of Taybeh is commonly identified with this place."],
    "life-jesus-healing-blind-bartimaeus.jpg": ["Jesus Heals Blind Bartimaeus near Jericho", "Mark 10:46–52", "Bartimaeus cried out, Jesus, thou Son of David, have mercy on me. Jesus told him that his faith had made him whole, and immediately he received his sight."],
    "life-jesus-zacchaeus.jpg": ["Jesus Calls Zacchaeus", "Luke 19:1–10", "Zacchaeus, a chief tax collector in Jericho, climbed a sycamore tree to see Jesus. Jesus called him down and stayed at his house, declaring that salvation had come to it."],
    "life-jesus-olivet-discourse.jpg": ["Jerusalem Seen from the Mount of Olives", "Matthew 24:1–3; Luke 19:41–44", "From the Mount of Olives, overlooking Jerusalem and its Temple, Jesus taught his disciples about the coming destruction of the Temple and the signs of his coming."],
    "life-jesus-pool-of-bethesda.jpg": ["Jesus Heals the Man at the Pool of Bethesda", "John 5:1–9", "At the pool of Bethesda in Jerusalem, Jesus healed a man who had been unable to walk for thirty-eight years, telling him to rise, take up his bed, and walk."],
    "life-jesus-trial-before-pilate.jpg": ["Jesus before Pontius Pilate", "John 18:28–19:16", "Jesus stood before the Roman governor Pontius Pilate, who questioned him and later sat on the judgment seat at the place called the Pavement, or Gabbatha."],
    "life-jesus-galilee-landscape.jpg": ["A Fishing Boat on the Sea of Galilee", "Matthew 4:18–23", "A historical photograph of fishermen and a boat on the Sea of Galilee, where Jesus called his first disciples and taught the crowds along the shore."],
    "life-jesus-judean-hills.jpg": ["The Hills of Judea", "Luke 2:4; John 3:22", "The countryside of Judea, the southern region of Bethlehem and Jerusalem, where Jesus was born and where he later ministered."],
    "life-jesus-machaerus.jpg": ["Machaerus, East of the Dead Sea", "Matthew 14:3–12; Mark 6:17–29", "The hilltop fortress of Machaerus, where, according to Josephus, Herod Antipas imprisoned John the Baptist before having him executed."],
    "life-jesus-raising-son-of-nain.jpg": ["Jesus Raises the Widow's Son at Nain", "Luke 7:11–17", "Moved with compassion for a widow of Nain, Jesus stopped her son's funeral procession and said, Young man, I say unto thee, Arise."],
    "life-jesus-healing-man-born-blind.jpg": ["Jesus Heals the Man Born Blind", "John 9:1–11", "Jesus anointed the eyes of a man born blind and sent him to wash in the Pool of Siloam. He went, washed, and came seeing."],
    "life-jesus-paralytic-capernaum.jpg": ["The Paralytic Let Down through the Roof", "Mark 2:1–12", "At Capernaum, friends lowered a paralyzed man through the roof to Jesus. Jesus forgave his sins and healed him, and he rose and carried away his bed."],
    "life-jesus-anointing-at-bethany.jpg": ["Mary Anoints Jesus at Bethany", "John 12:1–8", "Six days before the Passover, Mary of Bethany anointed the feet of Jesus with costly ointment of spikenard. Jesus said she had kept it for the day of his burial."],
    "life-jesus-tribute-penny.jpg": ["The Tribute Money", "Matthew 22:15–22", "When his opponents tried to trap him with a question about paying tribute to Caesar, Jesus answered, Render therefore unto Caesar the things which are Caesar's; and unto God the things that are God's."],
    "life-jesus-caiaphas-trial.jpg": ["Jesus before Caiaphas", "Matthew 26:57–68; John 18:13–24", "After his arrest, Jesus was brought before the high priest and the council, while outside Peter denied three times that he knew him."],
    "life-jesus-city-of-david.jpg": ["The City of David and the Temple Mount", "2 Samuel 5:6–9; Luke 1:32", "An aerial view of the City of David, the ancient ridge south of the Temple Mount where David established his capital, and of the Temple Mount beyond it."],
    "life-jesus-pool-of-siloam.jpg": ["The Pool of Siloam", "John 9:7; Nehemiah 3:15", "A nineteenth-century view of the lower pool in the area of Siloam, at the southern end of the City of David."],
    "life-jesus-kidron-valley.jpg": ["The Kidron Valley", "2 Samuel 15:23; John 18:1", "The Kidron Valley separates Jerusalem from the Mount of Olives. After the Last Supper, Jesus crossed the brook with his disciples on the way to Gethsemane."],
    "life-jesus-census-of-bethlehem.jpg": ["The Census at Bethlehem", "Luke 2:1–5", "Joseph and Mary went to Bethlehem to be enrolled in the census decreed by Caesar Augustus, when Quirinius was governor of Syria."],
    "life-jesus-sepphoris.jpg": ["Historical View of Sepphoris", "Luke 3:1", "A historical photograph of Sepphoris, a major city of Galilee near Nazareth. Herod Antipas rebuilt Sepphoris and later founded Tiberias as his capital."],
    "life-jesus-pilate-stone.jpg": ["The Pilate Stone from Caesarea", "Luke 3:1; Matthew 27:2", "This limestone inscription found at Caesarea names Pontius Pilate as prefect of Judea under the emperor Tiberius."],
    "life-jesus-caiaphas-ossuary.jpg": ["The Ossuary of Caiaphas", "John 11:49–53; John 18:13–14", "A decorated limestone bone box found south of Jerusalem, bearing the name Caiaphas. It is associated with the family of the high priest who presided at the trial of Jesus."],
    "life-jesus-centurion.jpg": ["Jesus and the Centurion", "Matthew 8:5–13; Luke 7:1–10", "A Roman centurion asked Jesus to heal his servant, saying that Jesus needed only to speak a word. Jesus marveled at his faith."],
    "life-jesus-herod-the-great.jpg": ["A Coin of Herod the Great", "Matthew 2:1; Luke 1:5", "A coin of Herod the Great, who ruled as king of Judea from 37 to 4 BC and carried out great building projects throughout his kingdom."],
    "life-jesus-armenia.jpg": ["The Temple of Garni in Armenia", "Jeremiah 51:27", "The ancient temple of Garni stands in the Armenian highlands. Armenia lay between Rome and Parthia, which competed for influence over its throne."],
    "life-jesus-boihaenum.jpg": ["A Coin of the Boii", "Central Europe · 1st century BC", "A Celtic coin of the Boii, the people from whom Boiohaemum, later Bohemia, took its name. Around the beginning of the common era, the Marcomanni under Maroboduus established their kingdom there."],
    "life-jesus-copena.jpg": ["Carved Owl Pipe Associated with the Copena Culture", "North America · Middle Woodland period", "A carved stone pipe in the form of an owl, catalogued as possibly belonging to the Copena culture of northern Alabama and the surrounding Tennessee River region."],
    "life-jesus-dacia.jpg": ["Sarmizegetusa Regia, Capital of Dacia", "Dacia · 1st century BC – AD 1st century", "The sacred area of Sarmizegetusa Regia, the mountain capital of the Dacian kingdom north of the Danube."],
    "life-jesus-dumnonii.jpg": ["Castle Dore in the Land of the Dumnonii", "Southwestern Britain · Iron Age", "Castle Dore is an ancient hillfort in Cornwall, within the territory of the Dumnonii of southwestern Britain."],
    "life-jesus-fourche-maline.jpg": ["Stone Axes of the Fourche Maline Culture", "North America · Woodland period", "Stone axes made by the people of the Fourche Maline culture, who lived along the rivers of eastern Oklahoma, western Arkansas, and neighboring lands."],
    "life-jesus-goodall-focus.jpg": ["Norton Mounds of the Goodall Focus", "North America · Middle Woodland period", "The Norton Mound group in western Michigan, a burial mound site of the Goodall focus, a regional culture connected with the wider Hopewell world."],
    "life-jesus-hainan.jpg": ["Li People of Hainan", "Hainan · Historical photograph, 1962", "Li people planting rice in Hainan in a twentieth-century photograph. The Li are the indigenous people of the island, which came under Han Chinese administration in 110 BC."],
    "life-jesus-himyar.jpg": ["A Himyarite Coin", "Southern Arabia · 1st century AD", "A coin of the Himyarite Kingdom of southwestern Arabia, a trading power that controlled important routes for incense and other goods."],
    "life-jesus-hopewell.jpg": ["Hopewell Mounds in Ohio", "North America · Middle Woodland period", "Earthwork mounds built by the Hopewell peoples, whose communities were linked by extensive trade networks across eastern North America."],
    "life-jesus-indian-kingdoms.jpg": ["A Buddhist Stupa at Sanchi", "India · Early centuries AD", "One of the ancient stupas of Sanchi in central India, a major religious center during the time of the kingdoms that followed the Mauryan Empire."],
    "life-jesus-kalinga.jpg": ["Rock-Cut Caves of Ancient Kalinga", "Kalinga · 2nd–1st century BC", "The rock-cut caves of Udayagiri and Khandagiri in ancient Kalinga, in present-day Odisha, were enlarged under King Kharavela."],
    "life-jesus-aksum.jpg": ["The Great Obelisk of Aksum", "Acts 8:27; Aksum · Early centuries AD", "An early nineteenth-century view of a monumental stone obelisk at Aksum, capital of the trading kingdom in the Ethiopian highlands."],
    "life-jesus-koguryo.jpg": ["Hunting Scene from a Goguryeo Tomb", "Goguryeo · Founded 37 BC", "A mural from a Goguryeo tomb showing mounted hunters. Goguryeo, founded in the first century BC, grew into a powerful kingdom in Manchuria and northern Korea."],
    "life-jesus-laurel-complex.jpg": ["Kay-Nah-Chi-Wah-Nung on the Rainy River", "North America · Middle Woodland period", "Kay-Nah-Chi-Wah-Nung, a burial mound site on the Rainy River in northwestern Ontario, lies in the homeland of the Laurel people, who lived by fishing, hunting, and gathering."],
    "life-jesus-marksville.jpg": ["A Mound at Marksville", "North America · Middle Woodland period", "An earthwork mound at Marksville in Louisiana, the site that gives its name to the Marksville culture of the lower Mississippi Valley."],
    "life-jesus-mascat.jpg": ["Historical View of Muscat", "Oman · Early 19th century", "A historical view of Muscat and its harbor on the coast of Oman, a region long connected to the maritime trade of Arabia and the Indian Ocean."],
    "life-jesus-mill-creek.jpg": ["The Mill Creek Culture of Eastern Texas", "North America · c. 200 BC – AD 800", "A map showing the Mill Creek culture of eastern Texas and the neighboring Fourche Maline and Mossy Grove cultures."],
    "life-jesus-miller.jpg": ["Pharr Mounds of the Miller Culture", "North America · c. 100 BC – AD 200", "The Pharr Mounds in northeastern Mississippi were built by people of the Miller culture during the Middle Woodland period."],
    "life-jesus-moche.jpg": ["A Moche Portrait Vessel", "Peru · Early centuries AD", "A ceramic portrait vessel of the Moche people, who built irrigation works and monumental temples on the northern coast of Peru."],
    "life-jesus-nazca.jpg": ["A Nazca Lobster Vessel", "Peru · Early centuries AD", "A painted ceramic vessel in the form of a lobster, made by the Nazca people of the southern coast of Peru."],
    "life-jesus-odrysian.jpg": ["Thracian Warriors", "Thrace · Ancient Odrysian Kingdom", "A Thracian mural depicting two warriors. The Odrysian Kingdom was the principal kingdom of ancient Thrace, north of the Aegean Sea."],
    "life-jesus-paleo-inuit.jpg": ["Dorset Ivory Carving", "Arctic North America · Dorset culture", "An ivory carving of a swimming bear made by the Dorset people, a Paleo-Inuit culture of the Canadian Arctic."],
    "life-jesus-point-peninsula.jpg": ["Serpent Mounds of the Point Peninsula Culture", "North America · Middle Woodland period", "The Serpent Mounds near Rice Lake in Ontario were built by people of the Point Peninsula culture."],
    "life-jesus-porter.jpg": ["The Mobile–Tensaw Delta", "Alabama · Middle Woodland period", "The waterway leading to the Bottle Creek mounds in the Mobile–Tensaw delta of Alabama, the region where the earlier Porter phase communities lived during the Middle Woodland period."],
    "life-jesus-saka.jpg": ["A Coin of the Indo-Scythian King Azes II", "Indo-Scythian Kingdom · 1st century BC – 1st century AD", "A coin of Azes II, one of the Saka rulers whose kingdom extended across parts of northwestern India."],
    "life-jesus-satavahana.jpg": ["A Satavahana Coin", "Deccan, India · Satavahana dynasty", "A coin of the Satavahana dynasty, which ruled much of the Deccan in central and southern India and controlled important trade routes."],
    "life-jesus-saugeen.jpg": ["The Saugeen and Point Peninsula Cultures", "Ontario · Middle Woodland period", "A map showing the regions of the Saugeen complex around the southeastern shores of Lake Huron and the neighboring Point Peninsula complex."],
    "life-jesus-silla.jpg": ["Royal Tombs of Silla", "Korea · Silla founded 57 BC", "Grassy burial mounds of the Silla kingdom in southeastern Korea, one of the Three Kingdoms of Korea."],
    "life-jesus-suren.jpg": ["Coins of the Indo-Parthian King Abdagases", "Indo-Parthian Kingdom · 1st century AD", "Coins of Abdagases, an Indo-Parthian king of the first century AD. The Indo-Parthian rulers are often associated with the Suren family of Parthia."],
    "life-jesus-swift-creek.jpg": ["Swift Creek Stamped Pottery", "North America · Middle Woodland period", "Fragments of pottery decorated with carved paddles, characteristic of the Swift Creek culture of Georgia and neighboring parts of the southeastern United States."],
    "life-jesus-couture-complex.jpg": ["The Shore of Lake St. Clair", "Ontario · Middle Woodland period", "Swans along the shore of Lake St. Clair. The people of the Couture Complex lived around this lake and the western end of Lake Erie."],
    // GS-342: Return, Empires & Maccabees (586–5 BC).
    "intertest-pella-lion-hunt.jpg": ["The Lion Hunt Mosaic of Pella", "Daniel 8:5–8, 21", "This pebble mosaic from ancient Pella, the capital of Macedon, depicts a lion hunt. Alexander the Great began his reign from Macedon in 336 BC."],
    "intertest-battle-of-ipsus.jpg": ["The Battle of Ipsus · 301 BC", "Daniel 8:8, 22; Daniel 11:4", "The Battle of Ipsus in 301 BC ended the struggle among Alexander's leading successors and confirmed the division of his empire into separate kingdoms."],
    "intertest-banias-temple-of-pan.jpg": ["The Sanctuary of Pan at Banias", "Daniel 11:13–16", "Antiochus III defeated the Ptolemaic army at Panium in 200 BC, bringing Judea under Seleucid rule. Herod later built a temple here, and his son Philip founded Caesarea Philippi at the site."],
    "intertest-antiochus-iv.jpg": ["Antiochus IV Epiphanes", "Daniel 8:9–12; Daniel 11:31", "Antiochus IV Epiphanes profaned the Temple in Jerusalem in 167 BC, stopping the daily sacrifices and setting up a pagan altar."],
    "intertest-hasmonean-coin.jpg": ["A Hasmonean Coin of Judea", "John 10:22; Hasmonean Judea · 142–63 BC", "A bronze coin issued by the last Hasmonean ruler, Mattathias Antigonus. The Hasmonean kingdom remained independent from 142 BC until Pompey captured Jerusalem in 63 BC."],
    "intertest-great-isaiah-scroll.jpg": ["The Great Isaiah Scroll from Qumran", "Isaiah 40:3; Isaiah 53", "Columns of the Great Isaiah Scroll, discovered among the Dead Sea Scrolls near Qumran. It preserves the book of Isaiah in a copy made more than a century before the birth of Jesus."],
    "intertest-pompey-jerusalem.jpg": ["Pompey in the Temple at Jerusalem · 63 BC", "Josephus, Antiquities 14.4", "After capturing Jerusalem in 63 BC, the Roman general Pompey entered the Temple, ending the independence of the Hasmonean kingdom."],
    "intertest-antioch-tyche.jpg": ["The Tyche of Antioch", "Daniel 11:5–6", "An ancient statue representing the city of Antioch on the Orontes, founded about 300 BC as the principal capital of the Seleucid Empire."],
    "intertest-maresha.jpg": ["Tel Maresha in Hellenistic Judea", "Daniel 11:5–16", "Maresha in the Judean lowlands was an important town while Judea and its neighboring lands were ruled first by the Ptolemies and then by the Seleucids."],
    "intertest-alexander-jannaeus-coin.jpg": ["Coin of Alexander Jannaeus", "Hasmonean Judea · 103–76 BC", "A bronze coin of Alexander Jannaeus, the Hasmonean king and high priest under whom the kingdom reached its greatest extent."],
    "intertest-malachi.jpg": ["The Prophet Malachi", "Malachi 1:1; Malachi 4:5–6", "Malachi called the people to honor God in worship and announced the coming messenger. His book closes the Old Testament in the traditional Christian order."],
    "intertest-mount-gerizim.jpg": ["Ruins on Mount Gerizim", "John 4:20; Deuteronomy 11:29", "Ruins on the summit of Mount Gerizim, above Shechem, where the Samaritans maintained their own temple and place of worship."],
    "intertest-alexander-babylon.jpg": ["Alexander the Great at the End of His Life", "Daniel 8:8; Daniel 11:4", "Alexander the Great died in Babylon in 323 BC. His generals soon divided the empire among themselves."],
    "intertest-essene-qumran-quarters.jpg": ["Communal Buildings at Qumran", "Hasmonean Judea · 142–63 BC", "Remains of the communal settlement at Qumran, commonly associated with the Essenes. During the Hasmonean period the Pharisees, Sadducees, and Essenes became distinct groups within Judaism."],
    "intertest-euphrates-babylonia.jpg": ["The Euphrates Valley", "Ezra 8:15, 21–23, 31", "The Euphrates valley of Mesopotamia, where waterways and canals connected the lands of the exiles. Ezra gathered the returning company beside the river that runs to Ahava."],
    "intertest-ecbatana-gold.jpg": ["Achaemenid Gold Ornament from Ecbatana", "Ezra 6:1–5", "A Persian gold ornament reported to have been found at Ecbatana, the Median capital where the scroll recording Cyrus's decree to rebuild the Temple was discovered."],
    "intertest-damascus.jpg": ["Historical View of Damascus", "Nehemiah 2:7–9", "An early photograph of Damascus, a principal city of Syria in the Persian province Beyond the River. Nehemiah carried royal letters to the governors of this province."],
    "intertest-samaria-ostraca.jpg": ["Ancient Ivory Inlays from Samaria", "Ezra 4:1–5; Nehemiah 4:1–3", "Carved ivory furniture inlays excavated at Samaria, the center of the district whose inhabitants and officials later opposed the rebuilding of Jerusalem's Temple and walls."],
    "intertest-sebaste-columns.jpg": ["The Colonnaded Street of Sebaste", "Samaria · rebuilt by Herod c. 27 BC", "The colonnaded street among the ruins of Samaria, which Herod the Great rebuilt as Sebaste in honor of Augustus."],
    "intertest-zerubbabel-temple.jpg": ["The Second Temple under Zerubbabel", "Ezra 3:8–13; Ezra 6:14–16", "A historical illustration of the Temple rebuilt by the exiles under Zerubbabel. Its foundation was laid after the first return, and it was completed in 516 BC."],
    "intertest-elephantine-papyrus.jpg": ["Aramaic Papyrus from Elephantine · 449 BC", "Elephantine, Egypt · 5th century BC", "An Aramaic marriage document from the Jewish community at Elephantine in southern Egypt, where a garrison lived under Persian rule."],
    "intertest-persian-daric.jpg": ["Persian Gold Daric", "Esther 3:13; Esther 8:10–14", "A gold daric of the Achaemenid Persian Empire. The Royal Road linked Susa with Sardis and carried the king's couriers and trade across the empire."],
    "intertest-battle-of-gaugamela.jpg": ["The Battle of Gaugamela · 331 BC", "Daniel 8:5–7, 20–21", "Alexander the Great defeated Darius III at Gaugamela, near Arbela, in 331 BC, bringing the Achaemenid Persian Empire to its end."],
    "intertest-masada-northern-palace.jpg": ["Model of Herod's Northern Palace at Masada", "Masada · c. 37–31 BC", "A model of the terraced northern palace that Herod the Great built on the desert fortress of Masada above the Dead Sea."],
    "intertest-herodium.jpg": ["Herodium · Herod's Fortress and Tomb", "Herodium · c. 23–4 BC", "Herod the Great built this fortified palace on a raised hill south of Bethlehem and was buried at Herodium."],
    "intertest-jericho-herodian.jpg": ["Herod's Winter Palaces at Jericho", "Jericho · c. 30–4 BC", "Remains of the winter palace complex at Jericho, where Herod the Great maintained his residence in the warm Jordan Valley."],
    "intertest-alexandria-pharos.jpg": ["Alexandria and Its Lighthouse", "Daniel 11:5; Acts 18:24", "An old view of Alexandria and its lighthouse. Alexander founded the city in 331 BC, and it became the capital of Ptolemaic Egypt."],
    "intertest-cassander-coin.jpg": ["Coin of Cassander, King of Macedon", "Daniel 8:8, 22", "A coin of Cassander, who ruled Macedon and Greece after Alexander's death and founded Thessalonica about 315 BC."],
    "intertest-lysimachus-coin.jpg": ["Coin of Lysimachus", "Daniel 8:8, 22", "A silver tetradrachm of Lysimachus, who took Thrace and later parts of Asia Minor, including Pergamum, after the division of Alexander's empire."],
    "intertest-yehud-coins.jpg": ["Coins of Yehud, the Persian Province of Judah", "Ezra 5:1–2; Nehemiah 1:2–3", "Small coins inscribed YHD, issued in the Persian province of Yehud, where the returned exiles rebuilt the Temple and the walls of Jerusalem."],
    "intertest-adena-mound.jpg": ["The Adena Mound in Ohio", "Adena culture · North America", "The Adena Mound near Chillicothe, Ohio. The Adena people built earthen burial mounds and ceremonial earthworks in the Ohio Valley."],
    "intertest-ainu-ceremony.jpg": ["Ainu Ceremony in Northern Japan", "Ainu · Hokkaido and northern Japan", "A historical painting of an Ainu ceremony. The Ainu are the indigenous people of Hokkaido and the neighboring northern islands."],
    "intertest-tayma-stele.jpg": ["Stele from the Oasis of Tayma", "Isaiah 21:13–14; Ezekiel 27:21", "An ancient inscribed stele from Tayma, an oasis in northern Arabia on the caravan routes used by Arab tribes."],
    "intertest-bactria-ai-khanoum.jpg": ["Decorated Plate from Ai Khanoum", "Bactria · 3rd century BC", "A plate from Ai Khanoum in Bactria, where Greek and Central Asian artistic traditions met in the Hellenistic kingdoms."],
    "intertest-bosporan-panticapaeum.jpg": ["Panticapaeum, Capital of the Bosporan Kingdom", "Bosporan Kingdom · northern Black Sea", "Ruins at Panticapaeum, the capital of the Bosporan Kingdom, which controlled the strait between the Black Sea and the Sea of Azov."],
    "intertest-carthage-tophet.jpg": ["Punic Stele at Carthage", "Carthaginian Empire · North Africa", "A carved stele from the Tophet of Carthage, the Phoenician city in North Africa that became Rome's great rival in the western Mediterranean."],
    "intertest-celtic-gundestrup.jpg": ["The Celtic Gundestrup Cauldron", "Celts · Iron Age Europe", "A decorated silver panel of the Gundestrup Cauldron, one of the best-known works associated with the Iron Age Celts of Europe."],
    "intertest-chavin-vessel.jpg": ["Chavín Ceramic Vessel", "Chavín culture · Peru", "A ceramic vessel of the Chavín culture, centered at Chavín de Huántar in the highlands of Peru."],
    "intertest-chorrera-figurine.jpg": ["Chorrera Ceramic Figurine", "Chorrera culture · Ecuador", "A ceramic figurine of the Chorrera culture of ancient Ecuador."],
    "intertest-glades-southern-florida-mask.jpg": ["Ancient Wooden Mask from Southern Florida", "Glades culture · southern Florida", "A carved wooden mask preserved in southern Florida, where the peoples of the Glades region lived by fishing, hunting, and gathering among coastal wetlands."],
    "intertest-guanches.jpg": ["Guanches of Gran Canaria", "Guanches · Canary Islands", "A sixteenth-century depiction of the indigenous people of Gran Canaria, the Guanches of the Canary Islands."],
    "intertest-hadramaut-shabwa.jpg": ["Capital from the Royal Palace of Shabwa", "Hadramaut · southern Arabia", "A decorated architectural capital from the royal palace at Shabwa, capital of the ancient incense-trading kingdom of Hadramaut."],
    "intertest-han-pottery-manor.jpg": ["Han Dynasty Pottery Manor", "Han dynasty · 206 BC–AD 220", "A ceramic model of a manor house from Han dynasty China, whose empire connected East Asia with Central Asia."],
    "intertest-san-rock-paintings.jpg": ["San Rock Paintings", "Khoisan · southern Africa", "Rock paintings made by San artists in southern Africa, preserving scenes from the lives and beliefs of Khoisan hunter-gatherers."],
    "intertest-masinissa.jpg": ["Masinissa, Son of Gala of Numidia", "Numidia · 3rd–2nd century BC", "An ancient bust identified as Masinissa, son of Gala, king of the eastern Numidian Massylii. Masinissa later united the Numidian kingdoms."],
    "intertest-syphax.jpg": ["Syphax, King of Western Numidia", "Western Numidia · died 203 BC", "A historical tapestry depicting the death of Syphax, king of the western Numidian Masaesyli, who allied with Carthage during the Second Punic War."],
    "intertest-mauretania-mausoleum.jpg": ["Royal Mausoleum of Mauretania", "Mauretania · North Africa", "The great circular royal tomb of the kings of ancient Mauretania, west of Numidia in North Africa."],
    "intertest-maurya-lion-capital.jpg": ["Lion Capital of Ashoka at Sarnath", "Mauryan Empire · 3rd century BC", "The Lion Capital erected by the Mauryan emperor Ashoka at Sarnath, a symbol of the empire that united much of the Indian subcontinent."],
    "intertest-maya-el-mirador.jpg": ["La Danta Pyramid at El Mirador", "Maya civilization · Mesoamerica", "La Danta, a monumental pyramid at El Mirador, one of the largest cities of the early Maya civilization."],
    "intertest-minyue-palace.jpg": ["Model of a Minyue Palace", "Minyue · southeastern China", "A museum model of a palace of the Minyue kingdom, which ruled in present-day Fujian in southeastern China."],
    "intertest-monte-alban.jpg": ["Carved Stele at Monte Albán", "Monte Albán · Oaxaca, Mexico", "A carved stone stele at Monte Albán, the hilltop Zapotec capital overlooking the Valley of Oaxaca."],
    "intertest-nabataean-petra.jpg": ["Petra, Capital of the Nabataeans", "Galatians 1:17", "The rock-cut monument of Ad Deir at Petra, capital of the Nabataean Kingdom, which controlled the incense trade routes through Arabia."],
    "intertest-nanyue-jade.jpg": ["Jade from the Tomb of a Nanyue King", "Nanyue · 204–111 BC", "A jade carving from the tomb of a king of Nanyue, the kingdom that ruled southern China and northern Vietnam."],
    "intertest-paracas-textile.jpg": ["Embroidered Paracas Textile", "Paracas culture · coastal Peru", "Detail of an embroidered mantle of the Paracas culture, known for its richly colored textiles on the southern coast of Peru."],
    "intertest-parthian-cataphract.jpg": ["Parthian Armored Horseman", "Acts 2:9", "A Parthian armored horseman fighting a lion. The Parthian Empire stretched across Iran and Mesopotamia and was Rome's principal eastern rival."],
    "intertest-pergamon-acropolis.jpg": ["The Acropolis of Pergamon", "Revelation 2:12–13", "A reconstruction of the acropolis of Pergamon, capital of the Attalid kingdom in western Asia Minor."],
    "intertest-pomeranian-face-urn.jpg": ["Pomeranian Face Urn", "Pomeranian culture · 500–400 BC", "A face urn of the Pomeranian culture, an Iron Age culture of northern and central Poland."],
    "intertest-qataban-inscription.jpg": ["Qatabanian Inscription", "Qataban · southern Arabia", "An inscription in the script of Qataban, an ancient kingdom of southern Arabia that prospered through the incense trade."],
    "intertest-roman-forum.jpg": ["The Roman Forum", "Roman Republic · Italy", "The Roman Forum, the political and public center of Rome during the Roman Republic."],
    "intertest-saami-lavvu.jpg": ["Saami Tents in Northern Scandinavia", "Saami · northern Scandinavia", "A historical photograph of Saami people beside their lavvu tents in northern Scandinavia."],
    "intertest-saba-inscription.jpg": ["Sabaean Inscription", "1 Kings 10:1–2; Ezekiel 27:22–23", "An inscription in the ancient South Arabian script of Saba, the kingdom of southwestern Arabia associated with biblical Sheba."],
    "intertest-scythian-pectoral.jpg": ["Scythian Gold Pectoral", "Colossians 3:11", "A gold neck ornament of the Scythians, nomadic horse-riding peoples of the Eurasian steppe."],
    "intertest-teotihuacan-moon.jpg": ["Pyramid of the Moon at Teotihuacan", "Teotihuacan · Valley of Mexico", "The Pyramid of the Moon at Teotihuacan, the great city in the Valley of Mexico whose earliest monumental buildings date to the centuries around the beginning of the common era."],
    "intertest-tungus-evenk.jpg": ["Evenk Family of Siberia", "Tungusic peoples · Siberia and the Amur", "An early twentieth-century photograph of an Evenk family, one of the Tungusic peoples of Siberia and northeastern Asia."],
    "intertest-pazyryk-carpet.jpg": ["The Pazyryk Carpet", "Altai Mountains · 5th–3rd century BC", "A woolen carpet preserved in a frozen burial mound of the Pazyryk culture in the Altai region of southern Siberia and Central Asia."],
    "intertest-xiongnu-buckle.jpg": ["Bronze Belt Buckle from Mongolia or Southern Siberia", "Xiongnu · 2nd–1st century BC", "A bronze belt buckle from Mongolia or southern Siberia, the homeland of the Xiongnu, the nomadic confederation north of Han China."],
    "intertest-papuan-kuk.jpg": ["Ancient Agricultural Site of Kuk", "Papuan highlands · New Guinea", "The Kuk agricultural site in the highlands of New Guinea, where people cultivated drained fields for thousands of years."],
    "intertest-pampas-querandi.jpg": ["Querandí People of the Pampas", "Pampas · South America", "A historical depiction of the Querandí, indigenous inhabitants of the Pampas grasslands of South America."],
    "intertest-simhala-anuradhapura.jpg": ["Ruwanwelisaya at Anuradhapura", "Sri Lanka · 2nd century BC", "The great stupa of Ruwanwelisaya at Anuradhapura, begun under King Dutugamunu in the second century BC."],
    "intertest-malay-people.jpg": ["Malay Women of Sumatra", "Malay peoples · Southeast Asia", "A historical photograph of Malay women in Sumatra, part of the maritime peoples of the Southeast Asian islands."],
    "intertest-sa-huynh.jpg": ["Sa Huỳnh Pottery of Mainland Southeast Asia", "Sa Huỳnh culture · Southeast Asia", "A pottery vase of the Sa Huỳnh culture, an Iron Age culture of mainland Southeast Asia. Early Mon-Khmer-speaking communities lived in this region during the same broad period."],
    "intertest-carchemish-euphrates.jpg": ["The Euphrates at Carchemish", "Ezra 7:9; Jeremiah 46:2", "The Euphrates seen from the mound of Carchemish, an ancient crossing point on the upper Euphrates along the route between Mesopotamia and the lands to the west."],
    "intertest-gamla.jpg": ["Ancient Gamla", "Luke 4:16–17; Acts 15:21", "The site of ancient Gamla, east of the Sea of Galilee, where an early synagogue from the Second Temple period was excavated. Synagogues became centers of Scripture reading and teaching in Galilee and throughout the Diaspora."],
    "intertest-arakan-coins.jpg": ["Coins of Arakan", "Arakan · Bay of Bengal", "Coins from the early kingdom of Arakan, on the eastern coast of the Bay of Bengal in present-day western Myanmar."],
    "intertest-beja-shield.jpg": ["Shield of the Beja People", "Blemmyes · Eastern Desert", "A shield of the Beja people of the Eastern Desert between the Nile and the Red Sea. The ancient Blemmyes of this region are generally regarded as ancestors of the Beja."],
    "intertest-curonian-apuole.jpg": ["The Curonian Fortress of Apuolė", "Curonians · eastern Baltic coast", "A reconstruction of part of the fortified settlement of Apuolė in Lithuania, later a stronghold of the Curonians, a Baltic people of the eastern Baltic coast."],
    "intertest-dardanian-coin.jpg": ["Coin of King Monunius", "Dardania · 3rd century BC", "A silver coin of Monunius, a king associated with the Dardanians and Illyrians of the central Balkans."],
    "intertest-adichanallur.jpg": ["Iron Age Finds from Adichanallur", "Iron Age · southern India", "Objects excavated at Adichanallur in southern India, an important burial site of the South Indian Iron Age."],
    "intertest-kush-meroe.jpg": ["Pyramid of Meroe", "Acts 8:27", "A royal pyramid at Meroe, capital of the Kingdom of Kush in Nubia, drawn in 1821."],
    "intertest-minaean-stele.jpg": ["Minaean Inscribed Stele", "Maʽin · southern Arabia", "A stele inscribed in the language of Maʽin, found at al-Ula. The Minaean kingdom of southern Arabia traded incense along caravan routes through Arabia."],
    "intertest-milograd-vessel.jpg": ["Milograd Culture Pottery", "Milograd culture · 6th–5th century BC", "A clay vessel of the Milograd culture, an Iron Age culture of the forest and river regions of present-day Belarus and northern Ukraine."],
    "intertest-scandinavian-iron-age.jpg": ["The Hjortspring Boat", "Scandinavia · c. 350 BC", "The Hjortspring boat, a wooden war canoe deposited in Denmark during the early Iron Age, before the later Viking Age of the Norse peoples."],
    "intertest-tai-dai.jpg": ["Dai People of Yunnan", "Tai peoples · 1935", "Members of the Dai ethnic group in Dehong, Yunnan. The Dai are a Tai-speaking people of southwestern China and neighboring Southeast Asia."],
    "intertest-wankarani-llama.jpg": ["Wankarani Stone Llama Head", "Wankarani culture · Bolivian Altiplano", "A carved stone llama head attributed to the Wankarani culture, whose herding villages occupied the high plains of Bolivia."],
    "intertest-yuezhi-coin.jpg": ["Coin of the Yuezhi", "Yuezhi · 1st century BC", "A coin issued by the Yuezhi, a people who migrated from the borders of China into Central Asia and Bactria."],
    "intertest-zhangzhung-kailash.jpg": ["Mount Kailash in Western Tibet", "Zhangzhung · western Tibet", "Mount Kailash in western Tibet, a sacred mountain in the region associated with the ancient kingdom of Zhangzhung."],
    // GS-340: pictures for every parable in Parables of Jesus.
    "parable-wheat-and-tares.jpg": ["The Wheat and the Tares", "Matthew 13:24–30, 36–43", "While men slept, an enemy sowed tares among the wheat. Both grow together until the harvest, when the tares are gathered to be burned and the wheat gathered into the barn."],
    "parable-mustard-seed.jpg": ["The Mustard Seed", "Matthew 13:31–32; Mark 4:30–32; Luke 13:18–19", "The Kingdom of Heaven is like a grain of mustard seed, the least of all seeds, which grows into a tree so that the birds of the air lodge in its branches."],
    "parable-leaven.jpg": ["The Leaven", "Matthew 13:33; Luke 13:20–21", "A woman hid leaven in three measures of meal until the whole was leavened. The Kingdom of God quietly spreads and fills the whole."],
    "parable-hidden-treasure.jpg": ["The Hidden Treasure", "Matthew 13:44", "The Kingdom of Heaven is like treasure hidden in a field. When a man finds it, he sells all that he has and buys that field."],
    "parable-pearl-of-great-price.jpg": ["The Pearl of Great Price", "Matthew 13:45–46", "A merchant seeking goodly pearls found one pearl of great price, sold all that he had, and bought it."],
    "parable-dragnet.jpg": ["The Dragnet", "Matthew 13:47–50", "The Kingdom of Heaven is like a net cast into the sea that gathered every kind of fish. The good were gathered into vessels, and the bad were cast away."],
    "parable-two-debtors.jpg": ["The Two Debtors", "Luke 7:36–50", "In the house of Simon the Pharisee, a woman washed Jesus' feet with her tears. The one forgiven much loves much."],
    "parable-unforgiving-servant.jpg": ["The Unforgiving Servant", "Matthew 18:21–35", "A king forgave his servant a great debt, but that servant refused to forgive a fellow servant a small debt. So likewise shall the Heavenly Father do, if ye forgive not everyone his brother from your hearts."],
    "parable-friend-at-midnight.jpg": ["The Friend at Midnight", "Luke 11:5–8", "A man went to his friend at midnight asking for three loaves. Because of his persistence the friend rose and gave him as many as he needed. Ask, and it shall be given you."],
    "parable-rich-fool.jpg": ["The Rich Fool", "Luke 12:16–21", "A rich man planned to pull down his barns and build bigger ones, but God said, Thou fool, this night thy soul shall be required of thee. So is he that layeth up treasure for himself and is not rich toward God."],
    "parable-barren-fig-tree.jpg": ["The Barren Fig Tree", "Luke 13:6–9", "A man found no fruit on his fig tree for three years. The vinedresser asked for one more year to dig about it, a call to repent while there is still time."],
    "parable-great-banquet.jpg": ["The Great Banquet", "Luke 14:15–24", "Those invited to the great supper made excuses, so the master brought in the poor, the maimed, the halt and the blind from the streets and the highways."],
    "parable-lost-coin.jpg": ["The Lost Coin", "Luke 15:8–10", "A woman who lost one of her ten silver coins lit a lamp, swept the house and searched diligently until she found it, then called her friends to rejoice with her."],
    "parable-shrewd-manager.jpg": ["The Shrewd Manager", "Luke 16:1–13", "A steward called to give account acted wisely for his future. Make friends by using worldly wealth well, for no servant can serve God and mammon."],
    "parable-rich-man-and-lazarus.jpg": ["The Rich Man and Lazarus", "Luke 16:19–31", "Lazarus lay at the rich man's gate, desiring the crumbs from his table. After death Lazarus was comforted and the rich man was in torment, for they have Moses and the prophets."],
    "parable-persistent-widow.jpg": ["The Persistent Widow and the Unjust Judge", "Luke 18:1–8", "A widow kept coming to an unjust judge until he granted her justice. Men ought always to pray and not to faint."],
    "parable-pharisee-and-tax-collector.jpg": ["The Pharisee and the Tax Collector", "Luke 18:9–14", "The Pharisee boasted of his own goodness, but the tax collector prayed, God be merciful to me a sinner, and went down to his house justified."],
    "parable-workers-in-the-vineyard.jpg": ["The Workers in the Vineyard", "Matthew 20:1–16", "The householder hired workers through the day and paid each a penny, even those hired at the eleventh hour. So the last shall be first, and the first last."],
    "parable-ten-minas.jpg": ["The Ten Minas", "Luke 19:11–27", "A nobleman gave his servants minas and said, Occupy till I come. Each servant was rewarded according to how faithfully he used what he was given."],
    "parable-two-sons.jpg": ["The Two Sons", "Matthew 21:28–32", "A father asked his two sons to work in his vineyard. The first said he would not, but later repented and went; the second said he would go, but did not."],
    "parable-wicked-tenants.jpg": ["The Wicked Tenants", "Matthew 21:33–46; Mark 12:1–12; Luke 20:9–19", "The tenants of the vineyard beat the owner's servants and killed his son. The stone which the builders rejected became the head of the corner."],
    "parable-wedding-feast.jpg": ["The Wedding Feast", "Matthew 22:1–14", "A king made a marriage feast for his son, and when the invited guests refused, his servants gathered everyone they found. One guest without a wedding garment was cast out."],
    "parable-ten-virgins.jpg": ["The Ten Virgins", "Matthew 25:1–13", "Five wise virgins took oil with their lamps, but five foolish took none. Watch therefore, for ye know neither the day nor the hour wherein the Son of man cometh."],
    "parable-talents.jpg": ["The Talents", "Matthew 25:14–30", "A man traveling into a far country entrusted talents to his servants. Those who used them faithfully heard, Well done, thou good and faithful servant."],
    "parable-sheep-and-goats.jpg": ["The Sheep and the Goats", "Matthew 25:31–46", "When the Son of man comes in His glory, He separates the sheep from the goats. Inasmuch as ye have done it unto one of the least of these my brethren, ye have done it unto me."],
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
    "babylon-aoki-daniel-before-nebuchadnezzar.jpg": ["Nebuchadnezzar's Dream of the Great Statue", "Daniel 2:31–45", "Nebuchadnezzar dreams of the great image, and Daniel explains its meaning to the king."],
    "babylon-hauslab-nebuchadnezzar-dream.jpg": ["Daniel Interpreting Nebuchadnezzar's Dream", "Daniel 2:31–45", "Daniel explains to King Nebuchadnezzar the meaning of the great image in his dream."],
    "babylon-basoli-city-of-babylon.jpg": ["The City of Babylon", "Daniel 4:30", "An imagined view of the walls and buildings of ancient Babylon."],
    "rome-cole-consummation-of-empire.jpg": ["A Classical Imperial City", "Daniel 2:40", "An imagined classical city during a magnificent procession, representing imperial Rome."],
    "babylon-de-morgan-waters-of-babylon.jpg": ["By the Waters of Babylon", "Psalm 137:1–4", "Exiles from Judah sit in mourning beside the waters of Babylon."],
    "babylon-degas-semiramis-building-babylon.jpg": ["Building the Walls of Babylon", "Daniel 4:30", "Workers and courtiers stand on the walls overlooking the building of Babylon."],
    "dalmatia-moll-ragusa.jpg": ["The Dalmatian Coast at Ragusa", "2 Timothy 4:10", "The Adriatic Sea and the coastal hills of Dalmatia."],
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
    // GS-317: 65 new pictures from Will (Batch 4 remainder + all 16 categories).
    "samuel-anointing-david-bethlehem.jpg": ["Samuel Anoints Young David at Bethlehem", "1 Samuel 16:1\u201313", "The LORD sent Samuel to Bethlehem to the house of Jesse, and Samuel anointed the young shepherd David in the midst of his brothers; and the Spirit of the LORD came upon David from that day forward."],
    "queen-of-sheba-solomon-jerusalem.jpg": ["The Queen of Sheba Visits King Solomon in Jerusalem", "1 Kings 10:1\u201313; 2 Chronicles 9:1\u201312", "The queen of Sheba came to Jerusalem with a very great train, camels bearing spices, gold and precious stones, to test Solomon with hard questions, and she saw that the half had not been told her."],
    "naaman-healed-jordan-river.jpg": ["Naaman the Syrian Healed in the Jordan River", "2 Kings 5:1\u201314", "Naaman, captain of the host of Syria, dipped himself seven times in the Jordan as the prophet Elisha directed, and his flesh came again like the flesh of a little child, and he was clean."],
    "scythian-cimmerian-steppe-riders.jpg": ["Scythian and Cimmerian Riders on the Eurasian Steppe", "Genesis 10:2\u20133; Jeremiah 51:27; Josephus, Antiquities 1.6.1", "The Bible names Gomer and Ashkenaz among the sons of Japheth. Josephus identifies Gomer with the peoples the Greeks called Galatians and later writers linked the northern steppe riders, the Cimmerians and Scythians, with these early migrations."],
    "stone-of-scone-tara-coronation.jpg": ["The Stone of Scone and the Hill of Tara", "Genesis 28:18\u201322; Declaration of Arbroath (1320)", "Medieval Scottish and Irish tradition linked the coronation stone of Scone and Tara with Jacob's pillar stone at Bethel, carried west by the wanderings of God's people."],
    "septuagint-alexandria-library.jpg": ["The Septuagint Translated in Alexandria", "Letter of Aristeas; Psalm 119:105", "In the third century BC, Jewish scholars in Alexandria translated the Hebrew Scriptures into Greek. This translation, the Septuagint, was widely read by Greek-speaking Jews and quoted often in the New Testament."],
    "mattathias-modein-revolt-167bc.jpg": ["Mattathias Begins the Maccabean Revolt at Modi'in \u00b7 167 BC", "1 Maccabees 2:1\u201328", "When the king's officers ordered sacrifice to idols at Modi'in, the aged priest Mattathias refused, cried out for all who were zealous for the law to follow him, and fled with his sons to the mountains."],
    "judas-maccabeus-beth-horon-166bc.jpg": ["Judas Maccabeus at the Pass of Beth-horon \u00b7 166 BC", "1 Maccabees 3:13\u201324", "Judas Maccabeus met the army of Seron at the going up of Beth-horon with a small company, trusted the LORD who saves by many or by few, and won the victory."],
    "wise-men-magi-star-bethlehem.jpg": ["The Wise Men Follow the Star to Bethlehem", "Matthew 2:1\u201312", "Wise men from the east saw His star and came to worship the newborn King of the Jews. They rejoiced with exceeding great joy, fell down and worshipped Him, and opened their treasures of gold, frankincense and myrrh."],
    "wedding-at-cana-water-to-wine.jpg": ["Jesus Turns Water into Wine at the Wedding in Cana", "John 2:1\u201311", "At a wedding in Cana of Galilee, Jesus told the servants to fill six stone water jars with water, and the water became wine. This beginning of miracles manifested His glory, and His disciples believed on Him."],
    "jesus-woman-at-jacobs-well.jpg": ["Jesus and the Samaritan Woman at Jacob's Well", "John 4:5\u201326", "Jesus, wearied with His journey, sat on Jacob's well at Sychar and told the Samaritan woman of living water: \"Whosoever drinketh of the water that I shall give him shall never thirst.\""],
    "jesus-walking-on-water-galilee.jpg": ["Jesus Walks on the Sea of Galilee and Reaches Out to Peter", "Matthew 14:22\u201333", "In the fourth watch of the night Jesus went to His disciples walking on the sea. Peter walked on the water to go to Jesus, and when he was afraid and began to sink, Jesus caught him and said, \"O thou of little faith, wherefore didst thou doubt?\""],
    "raising-of-lazarus-bethany.jpg": ["Jesus Raises Lazarus from the Tomb at Bethany", "John 11:38\u201344", "Before the open tomb at Bethany Jesus cried with a loud voice, \"Lazarus, come forth,\" and he that was dead came forth, bound hand and foot with graveclothes."],
    "road-to-emmaus-sunset.jpg": ["The Risen Jesus Walks with Two Disciples on the Road to Emmaus", "Luke 24:13\u201335", "On resurrection day the risen Jesus drew near and walked with two disciples going to Emmaus, and beginning at Moses and all the prophets He expounded the things concerning Himself."],
    "philip-ethiopian-eunuch-gaza-road.jpg": ["Philip and the Ethiopian Official on the Gaza Road", "Acts 8:26\u201339", "Philip joined the Ethiopian official reading Isaiah in his chariot, preached unto him Jesus, and baptized him in water along the desert road that goes down from Jerusalem to Gaza."],
    "paul-silas-philippi-prison-earthquake.jpg": ["Paul and Silas in the Philippian Prison \u00b7 The Earthquake", "Acts 16:25\u201334", "At midnight Paul and Silas prayed and sang praises unto God. Suddenly there was a great earthquake, the prison doors opened and everyone's bands were loosed, and the jailer believed in God with all his house."],
    "iona-abbey-early-celtic-church.jpg": ["Iona Abbey and the Early Celtic Church", "Psalm 96:3; Matthew 28:19\u201320", "Columba founded a monastery on the island of Iona in AD 563, and from Iona missionaries carried the Gospel across Scotland and northern England, copying the Scriptures by hand."],
    "martin-luther-wittenberg-1517.jpg": ["Martin Luther and the Ninety-Five Theses at Wittenberg \u00b7 1517", "Romans 1:17; Habakkuk 2:4", "On October 31, 1517, Martin Luther posted his Ninety-Five Theses on the door of the Castle Church in Wittenberg, calling the church back to Scripture and to salvation by faith alone."],
    "mayflower-compact-plymouth-1620.jpg": ["The Pilgrims Sign the Mayflower Compact \u00b7 1620", "Psalm 105:8\u201311; Hebrews 11:13\u201316", "Before landing at Plymouth, the Pilgrim leaders signed the Mayflower Compact in the ship's cabin, covenanting together for the glory of God and the advancement of the Christian faith."],
    "liberty-bell-independence-hall-1776.jpg": ["The Liberty Bell at Independence Hall, Philadelphia \u00b7 1776", "Leviticus 25:10", "The bell in the Pennsylvania State House, later called the Liberty Bell, carries the words \"Proclaim liberty throughout all the land unto all the inhabitants thereof\" (Leviticus 25:10)."],
    "daniel-70-weeks-jerusalem-decree.jpg": ["Daniel's Seventy Weeks \u00b7 The Decree to Restore and Build Jerusalem", "Daniel 9:24\u201327; Ezra 7:11\u201313", "Seventy weeks are determined upon thy people and upon thy holy city. From the going forth of the commandment to restore and to build Jerusalem unto the Messiah the Prince shall be seven weeks, and threescore and two weeks."],
    "fall-of-jerusalem-ad70-temple.jpg": ["The Fall of Jerusalem and the Temple \u00b7 AD 70", "Matthew 24:1\u20132; Luke 21:20\u201324; Daniel 9:26", "Jesus foretold that Jerusalem would be compassed with armies and that not one stone of the Temple would be left upon another. In AD 70 the Roman armies of Titus besieged Jerusalem and the Temple was burned."],
    "four-beasts-daniel-7-vision.jpg": ["Daniel's Vision of the Four Beasts", "Daniel 7:1\u201314", "Daniel saw four great beasts come up from the sea: a lion with eagle's wings, a bear, a leopard with four wings, and a dreadful fourth beast. Then the Son of man came with the clouds of heaven, and His dominion is an everlasting dominion."],
    "bible-timeline-eras-panorama.jpg": ["The Bible Timeline from Creation to the Early Church", "2 Timothy 3:16\u201317; Luke 24:27", "From Creation, the Flood and Babel, through the patriarchs, the Exodus, the kingdoms, the exile and return, to the life of Jesus and the early church, the Bible tells one unfolding story of God's plan."],
    "adam-to-jesus-generations-scroll.jpg": ["From Adam to Jesus \u00b7 Generations and Lifespans", "Genesis 5; Genesis 11:10\u201332; Luke 3:23\u201338", "Scripture records the generations from Adam to Noah, from Shem to Abraham, and on to David and Jesus, with the long lifespans before the Flood and the shorter lifespans after Babel."],
    "noahs-ark-mount-ararat-rainbow.jpg": ["Noah's Ark Rests on the Mountains of Ararat beneath the Rainbow", "Genesis 8:4; 9:12\u201316", "The ark rested upon the mountains of Ararat, and God set His bow in the cloud as the token of His covenant that the waters would never again become a flood to destroy all flesh."],
    "tower-of-babel-shinar-plain.jpg": ["The Tower of Babel on the Plain of Shinar", "Genesis 11:1\u20139", "The whole earth was of one language, and the people built a city and a tower on the plain of Shinar. The LORD confounded their language and scattered them abroad upon the face of all the earth."],
    "abraham-leaving-ur-caravan.jpg": ["Abraham's Family Leaves Ur of the Chaldeans", "Genesis 11:31; 12:1\u20134; Hebrews 11:8", "Terah took Abram his son and Lot and Sarai, and they went forth from Ur of the Chaldees toward Canaan. Later the LORD called Abram to leave Haran for the land He would show him, and Abram went out by faith."],
    "joseph-coat-of-many-colors.jpg": ["Joseph's Coat of Many Colours", "Genesis 37:3\u201328", "Israel loved Joseph more than all his children and made him a coat of many colours. His brothers envied him, sold him to Ishmeelite traders, and Joseph was carried down into Egypt."],
    "job-restored-land-of-uz.jpg": ["Job Restored in the Land of Uz", "Job 42:10\u201317", "The LORD turned the captivity of Job when he prayed for his friends, and the LORD gave Job twice as much as he had before. So the LORD blessed the latter end of Job more than his beginning."],
    "parting-of-the-red-sea-exodus.jpg": ["Israel Crosses the Parted Red Sea", "Exodus 14:21\u201329", "Moses stretched out his hand over the sea, and the LORD made the sea dry land, and the children of Israel went into the midst of the sea upon the dry ground, the waters a wall unto them."],
    "ten-commandments-mount-sinai.jpg": ["The Ten Commandments Given on Mount Sinai", "Exodus 19:16\u201320; 20:1\u201317; 31:18", "The LORD descended upon Mount Sinai in fire and spoke the Ten Commandments to Israel, and He gave Moses two tables of testimony, tables of stone, written with the finger of God."],
    "walls-of-jericho-joshua-trumpets.jpg": ["The Trumpets Sound and the Walls of Jericho Fall", "Joshua 6:1\u201320", "On the seventh day the priests blew the trumpets of rams' horns, the people shouted with a great shout, and the wall of Jericho fell down flat."],
    "cities-of-refuge-levitical-gates.jpg": ["The Levitical Cities and the Cities of Refuge", "Numbers 35:6\u201314; Joshua 20:1\u20139; 21:41", "Israel gave the Levites forty-eight cities with their suburbs, and six of them were cities of refuge, where someone who killed a person by accident could flee for safety."],
    "deborah-palm-tree-ephraim.jpg": ["Deborah the Prophetess under Her Palm Tree", "Judges 4:4\u201314", "Deborah, a prophetess, dwelt under the palm tree of Deborah between Ramah and Bethel in mount Ephraim, and the children of Israel came up to her for judgment. She called Barak to lead Israel against Sisera."],
    "david-and-goliath-elah-valley.jpg": ["David Faces Goliath in the Valley of Elah", "1 Samuel 17:40\u201350", "David took his staff, chose five smooth stones out of the brook, and with his sling struck the Philistine champion Goliath, so that all the earth would know there is a God in Israel."],
    "david-cave-of-adullam-judea.jpg": ["David in the Cave of Adullam", "1 Samuel 22:1\u20132; Psalm 57; Psalm 142", "David escaped to the cave Adullam, and everyone that was in distress, in debt, or discontented gathered themselves unto him, and he became a captain over them."],
    "solomons-temple-dedication-jerusalem.jpg": ["Solomon Dedicates the Temple in Jerusalem", "1 Kings 8:10\u201311, 22\u201330; 2 Chronicles 7:1\u20133", "When Solomon finished praying at the dedication of the Temple, the fire came down from heaven and the glory of the LORD filled the house."],
    "daniel-in-the-lions-den.jpg": ["Daniel Kept Safe in the Lions' Den", "Daniel 6:16\u201323", "Daniel was cast into the den of lions for praying to his God, and God sent His angel and shut the lions' mouths, because Daniel believed in his God."],
    "amos-shepherd-prophet-tekoa.jpg": ["Amos, the Shepherd Prophet of Tekoa", "Amos 1:1; 7:14\u201315", "Amos was a herdman of Tekoa and a gatherer of sycomore fruit. The LORD took him as he followed the flock and said, \"Go, prophesy unto my people Israel.\""],
    "hosea-samaria-northern-kingdom.jpg": ["Hosea Calls the Northern Kingdom Back to the LORD", "Hosea 1:1; 6:1\u20133; 14:1\u20134", "Hosea prophesied in the days of Jeroboam son of Joash, king of Israel, calling Samaria and the northern kingdom to return to the LORD, for He will heal and love them freely."],
    "ezra-reads-law-water-gate-platform.jpg": ["Ezra Reads the Law from the Wooden Pulpit at the Water Gate", "Nehemiah 8:1\u20138", "Ezra the scribe stood upon a pulpit of wood at the water gate, opened the book in the sight of all the people, and read in the law of God distinctly, giving the sense."],
    "cyrus-decree-return-babylon.jpg": ["Cyrus's Decree Sends the Exiles Home to Rebuild the Temple", "Ezra 1:1\u20134; 2 Chronicles 36:22\u201323; Isaiah 44:28", "The LORD stirred up the spirit of Cyrus king of Persia to make a proclamation: whoever among His people wished to go up to Jerusalem could go and build the house of the LORD."],
    "boy-jesus-in-the-temple.jpg": ["The Boy Jesus in the Temple", "Luke 2:41\u201352", "When Jesus was twelve years old, His parents found Him in the Temple sitting in the midst of the doctors, both hearing them and asking them questions, and all that heard Him were astonished."],
    "jesus-calling-fishermen-galilee.jpg": ["Jesus Calls the Fishermen by the Sea of Galilee", "Matthew 4:18\u201322; Mark 1:16\u201320", "Walking by the Sea of Galilee, Jesus saw Peter and Andrew casting a net into the sea and said, \"Follow me, and I will make you fishers of men.\" He also called James and John, who left their boat and their father and followed Him."],
    "empty-tomb-resurrection-morning.jpg": ["Resurrection Morning at the Empty Tomb", "Matthew 28:1\u20136; John 20:1\u20138", "At dawn on the first day of the week the stone was rolled away from the tomb, and the angel said to the women, \"He is not here: for he is risen, as he said.\""],
    "ancient-jerusalem-second-temple-model.jpg": ["First-Century Jerusalem and Herod's Second Temple", "Luke 21:5; John 2:20; Matthew 24:1\u20132", "In the time of Jesus, Jerusalem was crowned by Herod's great Temple, built of white stone and gold on the Temple Mount, with its courts, colonnades and the Antonia Fortress."],
    "day-of-pentecost-upper-room.jpg": ["The Day of Pentecost in Jerusalem", "Acts 2:1\u20134", "When the day of Pentecost was fully come, the disciples were all with one accord in one place. There came a sound from heaven as of a rushing mighty wind, and they were all filled with the Holy Ghost."],
    "paul-preaching-mars-hill-athens.jpg": ["Paul Preaches on Mars Hill in Athens", "Acts 17:22\u201331", "Paul stood in the midst of Mars' hill and declared to the Athenians the God whom they ignorantly worshipped, the Lord of heaven and earth who gives to all life and breath."],
    "where-bible-books-were-written-scrolls.jpg": ["Where the Books of the Bible Were Written", "2 Peter 1:21; 2 Timothy 3:16", "Holy men of God spoke as they were moved by the Holy Ghost. The books of the Bible were written in many places, from Sinai and Jerusalem to Babylon, Corinth, Rome and the island of Patmos."],
    "new-jerusalem-revelation-vision.jpg": ["The New Jerusalem Coming Down from God", "Revelation 21:1\u20134, 10\u201323", "John saw the holy city, new Jerusalem, coming down from God out of heaven, prepared as a bride adorned for her husband, with a wall of jasper and a city of pure gold like clear glass."],
    "women-of-god-faith-history.jpg": ["Women of God Who Shaped History", "Proverbs 31:30; Acts 16:14\u201315; 2 Timothy 1:5", "Across the centuries, faithful Christian women prayed, taught their children the Scriptures, and encouraged the church, from the early church to the missionaries of modern times."],
    "american-frontier-circuit-rider.jpg": ["A Frontier Circuit Rider Carries the Bible", "Romans 10:14\u201315; 2 Timothy 4:2", "Circuit-riding preachers rode horseback through the American frontier, carrying the Bible to cabins, camp meetings and new settlements, preaching the Gospel wherever people gathered."],
    "law-and-legal-theory-ten-commandments.jpg": ["Biblical Law and the Foundations of Law in America", "Exodus 20:1\u201317; Deuteronomy 16:18\u201320", "The Ten Commandments and the laws God gave Israel shaped ideas of justice for centuries, and American founders and courts often looked to biblical law as a foundation of righteous judgment."],
    "ancient-roman-road-via-maris.jpg": ["The Via Maris \u00b7 The Ancient Way of the Sea", "Isaiah 9:1; Matthew 4:15", "The Via Maris, the Way of the Sea, was the great ancient road linking Egypt with Syria and Mesopotamia along the coast and through Galilee, \"by the way of the sea, beyond Jordan, in Galilee of the nations.\""],
    "jordan-river-sea-of-galilee-waters.jpg": ["The Jordan River Flowing from the Sea of Galilee", "Joshua 3:14\u201317; Matthew 3:13; Mark 1:9", "The Jordan River flows south from the Sea of Galilee toward the Dead Sea. Israel crossed it on dry ground, Naaman was healed in it, and John baptized Jesus in the Jordan."],
    "promised-land-covenant-borders-vista.jpg": ["The Promised Land Seen from Mount Nebo", "Deuteronomy 34:1\u20134; Genesis 15:18", "The LORD showed Moses from Mount Nebo all the land which He swore to give Abraham, Isaac and Jacob, from the river of Egypt unto the great river, the river Euphrates."],
    "parable-of-the-sower-galilee.jpg": ["The Parable of the Sower", "Matthew 13:3\u201323; Mark 4:3\u201320", "A sower went forth to sow. Some seeds fell by the way side, some upon stony places, some among thorns, and some into good ground and brought forth fruit. The seed is the word of God."],
    "parable-of-the-lost-sheep-shepherd.jpg": ["The Parable of the Lost Sheep", "Luke 15:3\u20137; Matthew 18:12\u201314", "The shepherd leaves the ninety and nine and goes after the one lost sheep until he finds it, and lays it on his shoulders rejoicing. There is joy in heaven over one sinner that repenteth."],
    "covenant-rainbow-altar-stones.jpg": ["God's Covenant Remembered at the Stone Altar beneath the Rainbow", "Genesis 8:20; 9:12\u201316; 12:7", "Noah built an altar to the LORD after the Flood, and God set His rainbow in the cloud as the token of His covenant. The patriarchs later built altars wherever God renewed His promises."],
    "hebrew-feasts-menorah-shofar.jpg": ["The Hebrew Feasts \u00b7 Menorah, Shofar and Unleavened Bread", "Leviticus 23:1\u201344; Exodus 25:31\u201337", "The LORD appointed holy feasts for Israel: Passover, Unleavened Bread, Firstfruits, Weeks, Trumpets, the Day of Atonement and Tabernacles, celebrated with the menorah, the shofar and unleavened bread."],
    "ancient-biblical-coins-weights-shekel.jpg": ["Ancient Biblical Coins and Stone Weights", "Exodus 30:13; Leviticus 19:36; Mark 12:42", "Israel used the shekel as a weight of silver, with the gerah, bekah and talent, and in New Testament times people used coins such as the denarius and the widow's two mites."],
    "dead-sea-scrolls-qumran-jar-caves.jpg": ["Scroll Jars in the Caves of Qumran above the Dead Sea", "Isaiah 40:8; Psalm 119:89", "In caves near Qumran, clay jars preserved the Dead Sea Scrolls, including copies of the Hebrew Scriptures more than a thousand years older than previously known manuscripts."],
    "biblical-languages-hebrew-greek-scroll.jpg": ["The Biblical Languages \u00b7 Hebrew and Greek Manuscripts", "John 19:20; Luke 4:17; Daniel 2:4", "The Old Testament was written mostly in Hebrew, with some Aramaic, and the New Testament in Greek. Faithful copyists preserved these manuscripts so we can read God's Word today."],
    "twelve-tribes-camp-banners-wilderness.jpg": ["The Twelve Tribes Encamped around the Tabernacle", "Numbers 2:1\u201334", "The children of Israel pitched their tents by their own standard, with the ensign of their father's house, round about the tabernacle of the congregation."],
    // GS-326: 16 dedicated historical and biblical illustrations.
    "battle-of-tours-ad732.jpg": ["The Battle of Tours · AD 732", "Battle of Tours (AD 732)", "Between Tours and Poitiers in Francia, the Frankish army of Charles Martel met the advancing Umayyad force. The battle checked the northward advance into western Europe and became a turning point in the early medieval West."],
    "first-crusade-jerusalem-1099.jpg": ["The First Crusade at the Walls of Jerusalem · AD 1099", "First Crusade, capture of Jerusalem (July 15, 1099)", "After the long march from Europe and the sieges of Antioch and Jerusalem, the First Crusade took Jerusalem in July 1099. Crusader banners rose over the city walls, and the Latin Kingdom of Jerusalem was established."],
    "hattin-third-crusade-levant.jpg": ["Hattin and the Third Crusade in the Levant · AD 1187–1192", "Battle of Hattin (AD 1187); Third Crusade (AD 1189–1192)", "In 1187 Saladin defeated the crusader army at the Horns of Hattin and retook Jerusalem. The Third Crusade followed, with the siege of Acre and the battle of Arsuf, and the coastal cities remained contested until Acre fell in 1291."],
    "fall-of-constantinople-1453.jpg": ["The Fall of Constantinople at the Theodosian Walls · AD 1453", "Fall of Constantinople (May 29, 1453)", "In May 1453 the Ottoman army besieged Constantinople and broke through the Theodosian Walls. The city fell on May 29, ending the Byzantine Empire and closing a long chapter of Christian rule on the Bosporus."],
    "battle-of-lepanto-1571.jpg": ["The Battle of Lepanto · AD 1571", "Battle of Lepanto (October 7, 1571)", "On October 7, 1571, the fleet of the Holy League met the Ottoman fleet in the Gulf of Patras near Lepanto. The Christian galleys won a major naval victory that checked Ottoman expansion in the western Mediterranean."],
    "battle-of-vienna-1683.jpg": ["The Relief of Vienna · AD 1683", "Battle of Vienna (September 12, 1683)", "In 1683 an Ottoman army besieged Vienna. On September 12 a relief army, led in the final charge by the Polish king, broke the siege and turned back the advance into central Europe."],
    "john-writing-revelation-patmos.jpg": ["The Apostle John Writing the Revelation on Patmos", "Revelation 1:9–11", "John was on the isle called Patmos for the word of God and for the testimony of Jesus Christ. He heard a great voice saying, \"What thou seest, write in a book, and send it unto the seven churches.\""],
    "wilderness-tabernacle-camp-sinai.jpg": ["The Wilderness Tabernacle and the Camp of Israel at Sinai", "Exodus 25:8–9; 40:34–38; Numbers 2:1–2", "\"Let them make me a sanctuary; that I may dwell among them.\" The tabernacle stood in the midst of the camp, and the tribes of Israel pitched their tents round about it while the cloud of the LORD rested upon the sanctuary."],
    "lex-rex-law-is-king-1644.jpg": ["Lex, Rex · \"The Law Is King\" · 1644", "Lex, Rex (1644); Deuteronomy 17:18–20", "In 1644 the book Lex, Rex argued that the law is king, and that rulers are under the law rather than above it. The open Bible, the quill, and the volumes of law recall the biblical principle that government is bound by a higher law."],
    "colonial-pastors-preaching-liberty.jpg": ["Colonial Pastors Preaching Liberty · 1760s–1775", "Colonial sermons on liberty (1760s–1775); Galatians 5:1", "In colonial meetinghouses, pastors preached that liberty is a gift of God and that conscience must not be bound by tyranny. Their sermons helped prepare the colonies for the stand taken in 1775."],
    "lexington-concord-dawn-1775.jpg": ["Lexington and Concord at Dawn · April 19, 1775", "Battles of Lexington and Concord (April 19, 1775)", "At dawn on April 19, 1775, colonial militia faced British regulars on Lexington Green and later at Concord. The fighting that morning opened the American Revolution."],
    "constitutional-convention-1787.jpg": ["The Constitutional Convention and the Bill of Rights · 1787–1791", "U.S. Constitution (1787); Bill of Rights (1791)", "Delegates met in Philadelphia in 1787 and framed the Constitution, with separation of powers and checks and balances. The Bill of Rights, ratified in 1791, secured freedoms of religion, speech, and conscience."],
    "ruth-and-naomi-bethlehem-fields.jpg": ["Ruth and Naomi in the Barley Fields of Bethlehem", "Ruth 1:19–22; 2:2–3", "Ruth and Naomi came to Bethlehem at the beginning of the barley harvest. Ruth went to glean in the field, and her hap was to light on a part of the field belonging unto Boaz."],
    "queen-esther-before-king-susa.jpg": ["Queen Esther before King Ahasuerus in Susa", "Esther 5:1–3", "On the third day Esther put on her royal apparel and stood in the inner court. The king held out the golden sceptre and said, \"What wilt thou, queen Esther? and what is thy request?\""],
    "hannah-praying-at-shiloh.jpg": ["Hannah Praying at Shiloh", "1 Samuel 1:9–18", "Hannah rose up after they had eaten in Shiloh and prayed unto the LORD in bitterness of soul, and wept sore. Eli the priest sat upon a seat by a post of the temple of the LORD and answered, \"Go in peace.\""],
    "lydia-by-river-philippi.jpg": ["Lydia by the River at Philippi", "Acts 16:13–15", "On the sabbath Paul and his companions went out of the city by a river side, where prayer was wont to be made, and spoke to the women. The Lord opened the heart of Lydia, a seller of purple of Thyatira, and she and her household were baptized."],
    // GS-327: 9 dedicated paintings for the Ten Plagues of Egypt (Exodus 7-12).
    "plague-01-nile-blood.jpg": ["Plague 1 · The Nile Turned to Blood", "Exodus 7:14–25", "Aaron stretched out his rod and struck the waters of the Nile, and all the waters in the river were turned to blood. The fish died, the river stank, and the Egyptians could not drink its water. The plague judged the gods of the Nile."],
    "plague-02-frogs-egypt.jpg": ["Plague 2 · Frogs Covering the Land of Egypt", "Exodus 8:1–15", "Frogs came up from the river and covered the land of Egypt, entering the houses, bedchambers, ovens and kneading troughs. The plague was a judgment on Heqet, the frog-headed goddess of fertility."],
    "plague-03-gnats-dust.jpg": ["Plague 3 · Gnats from the Dust of the Earth", "Exodus 8:16–19", "Aaron struck the dust of the earth, and it became gnats on man and beast throughout Egypt. The magicians could not do the same and confessed, \"This is the finger of God.\""],
    "plague-04-swarms-flies.jpg": ["Plague 4 · Swarms of Flies over Egypt", "Exodus 8:20–32", "Swarms of flies filled the houses of the Egyptians and corrupted the land, but the LORD set apart the land of Goshen, where His people lived, so that no swarms of flies were there."],
    "plague-05-livestock-egypt.jpg": ["Plague 5 · The Death of Egypt's Livestock", "Exodus 9:1–7", "A very grievous pestilence struck the horses, donkeys, camels, cattle and sheep of Egypt in the field, a judgment on the sacred Apis bull and Hathor. Of the cattle of the children of Israel not one died."],
    "plague-06-boils-ashes.jpg": ["Plague 6 · Boils from the Ashes of the Furnace", "Exodus 9:8–12", "Moses sprinkled ashes of the furnace toward heaven in the sight of Pharaoh, and it became a boil breaking forth on man and beast. The magicians could not stand before Moses because of the boils."],
    "plague-07-hail-and-fire.jpg": ["Plague 7 · Hail and Fire Mingled over Egypt", "Exodus 9:13–35", "The LORD sent thunder and hail, and fire ran along upon the ground, the worst storm since Egypt became a nation. Only in the land of Goshen, where the children of Israel were, was there no hail."],
    "plague-08-locusts-egypt.jpg": ["Plague 8 · Locusts Strip the Land of Egypt", "Exodus 10:1–20", "An east wind brought locusts that covered the face of the whole earth and ate every plant and fruit of the trees that the hail had left, so that nothing green remained in Egypt."],
    "plague-09-three-days-darkness.jpg": ["Plague 9 · Three Days of Darkness over Egypt", "Exodus 10:21–29", "Moses stretched out his hand toward heaven, and there was a thick darkness in all the land of Egypt for three days, a darkness which may be felt, a judgment on Ra, the sun god. But all the children of Israel had light in their dwellings."],
    // GS-328: earlier illustrations, included so the gallery catalog contains every painting.
    "antonia-retaining-wall.jpg": ["Herod's Temple, the Outer Retaining Wall & the Antonia Fortress", "Josephus, Wars 5.5.8; 7.1.1", "The white-and-gold Temple sanctuary stood in the center of the platform, the four-towered Antonia Fortress joined its northwest corner, and massive retaining walls held up the platform. The Temple itself was thrown down; the wall standing in Jerusalem today is part of that outer retaining wall, not the Temple."],
    "babel-tower-scattering.jpg": ["The Tower of Babel & the Scattering of the Nations", "Genesis 11:1–9", "The whole earth was of one language, and the people built a city and a tower whose top reached unto heaven. The LORD confounded their language and scattered them abroad upon the face of all the earth."],
    "cestius-gallus-retreat-pella.jpg": ["Cestius Gallus Withdraws · Jerusalem's Christians Flee to Pella", "Luke 21:20–21; Eusebius, Church History 3.5.3", "When the Roman army surrounding Jerusalem suddenly withdrew in November AD 66, Jerusalem's Christians took the open window Jesus foretold and fled across the Jordan to Pella, before Vespasian (AD 67) and Titus (AD 70) returned."],
    "daniel-lions-den-babylon.jpg": ["Daniel in the Lions' Den in Babylon", "Daniel 6:16–23", "In Babylon, Daniel was cast into the den of lions for praying to his God, and God sent His angel to shut the lions' mouths so that they did not hurt him."],
    "david-goliath-elah.jpg": ["David & Goliath in the Valley of Elah", "1 Samuel 17:40–50", "Young shepherd David took his sling and a stone from the brook and struck down the Philistine champion Goliath, while the armies of Israel and the Philistines watched from the hillsides."],
    "empty-tomb-resurrection.jpg": ["Resurrection Morning · The Empty Tomb", "Matthew 28:1–6; Luke 24:1–6", "At dawn on the first day of the week the stone was rolled away, and the angel said, \"He is not here: for he is risen, as he said.\""],
    "jericho-walls-falling.jpg": ["The Walls of Jericho Fall Flat", "Joshua 6:1–20", "On the seventh day the priests blew the trumpets, the people shouted with a great shout, and the wall of Jericho fell down flat, so that the people went up into the city."],
    "jesus-baptism-jordan.jpg": ["The Baptism of Jesus at the Jordan River · AD 27", "Matthew 3:13–17; Luke 3:21–22; Daniel 9:25", "John baptized Jesus in the Jordan, and the heavens were opened: the Spirit of God descended like a dove and the voice from heaven said, \"This is my beloved Son, in whom I am well pleased.\" This begins the 70th week of Daniel 9."],
    "maccabees-temple-hanukkah.jpg": ["Rededication of the Temple · The First Hanukkah, December 164 BC", "1 Maccabees 4:52–59; John 10:22", "Judas Maccabeus and the priests cleansed the sanctuary and lit the golden menorah again. The Feast of Dedication (Hanukkah) that Jesus attended in John 10:22 commemorates this rededication."],
    "magna-carta-runnymede.jpg": ["Magna Carta Sealed at Runnymede, June 15, 1215", "Magna Carta (1215), clauses 1 & 39", "King John sealed Magna Carta at Runnymede beside the Thames, with Archbishop Stephen Langton mediating. It affirmed that the king is under the law — a principle rooted in the biblical higher law given at Sinai."],
    "masada-roman-ramp.jpg": ["Masada · The Roman Siege Ramp & Camps, AD 73–74", "Josephus, Wars 7.8–9", "Flavius Silva surrounded Masada with a wall and camps and built a great earthen siege ramp up the western cliff. When the Romans broke through, the revolt's last fortress had fallen."],
    "mount-sinai-ten-commandments.jpg": ["Mount Sinai · The LORD Descends in Fire & Gives the Law", "Exodus 19:16–20; 20:1–17", "Mount Sinai was altogether on a smoke, because the LORD descended upon it in fire, and the LORD spoke the Ten Commandments to Israel and made His covenant with them."],
    "noahs-ark-ararat.jpg": ["Noah's Ark Rests on the Mountains of Ararat", "Genesis 8:4; 9:13", "\"And the ark rested in the seventh month, on the seventeenth day of the month, upon the mountains of Ararat.\" (Gen 8:4) After the Flood, God set His bow in the cloud as the token of His covenant."],
    "paul-mars-hill-athens.jpg": ["Paul on Mars Hill (the Areopagus), Athens", "Acts 17:16–34", "Paul stood in the midst of Mars' hill and declared to the Athenians the God \"whom therefore ye ignorantly worship\", the Lord of heaven and earth who \"giveth to all life, and breath, and all things.\""],
    "pentecost-upper-room.jpg": ["The Day of Pentecost · The Holy Spirit in the Upper Room", "Acts 2:1–4", "When the day of Pentecost was fully come, there came a sound from heaven as of a rushing mighty wind, and cloven tongues like as of fire sat upon each of them, and they were all filled with the Holy Ghost."],
    "red-sea-crossing.jpg": ["Israel Crosses the Red Sea on Dry Ground", "Exodus 14:21–29", "Moses stretched out his hand over the sea, and the LORD caused the sea to go back and made the sea dry land. The children of Israel went through the midst of the sea on dry ground, with the waters a wall unto them on their right hand and on their left."],
    "sermon-on-the-mount-galilee.jpg": ["The Sermon on the Mount Overlooking the Sea of Galilee", "Matthew 5–7; Luke 6:20–49", "Seeing the multitudes, Jesus went up into a mountain and taught His disciples the Beatitudes, the Lord's Prayer and the way of the Kingdom, ending with the wise man who built his house upon a rock."],
    "solomons-temple-jerusalem.jpg": ["Solomon's Temple on Mount Moriah, Jerusalem", "1 Kings 6–8; 2 Chronicles 7:1–3", "Solomon built the First Temple with its two bronze pillars and the bronze Sea in the courtyard; at its dedication the glory of the LORD filled the house."],
    "temple-burning-ad70.jpg": ["Herod's Temple Burning · August AD 70", "Matthew 24:2; Luke 19:44; Josephus, Wars 6.4–7.1", "In August AD 70 the walls were breached and Herod's Temple was set on fire and fully destroyed, fulfilling Jesus's words that not one stone would be left upon another."],
    "temple-veil-torn.jpg": ["The Temple Veil Torn at the Crucifixion", "Matthew 27:50–51; Hebrews 10:19–20", "When Jesus gave up His spirit, the veil of the Temple was torn in two from the top to the bottom, opening the way into God's presence through His sacrifice."],
    "events-tools-expulsion-eden.jpg": ["Expulsion from the Garden of Eden","Genesis 3:14–24","After the Fall, God promised that the seed of the woman would bruise the serpent's head, and Adam and Eve were sent out of Eden."],
    "events-tools-abraham-covenant-animals.jpg": ["God's Covenant with Abram","Genesis 15:7–21","Abram divided the sacrificial animals, and a smoking furnace and a burning lamp passed between the pieces as God made His covenant with him."],
    "events-tools-phinehas.jpg": ["The Priestly Covenant with Phinehas","Numbers 25:6–13","God gave Phinehas and his descendants a covenant of peace and an everlasting priesthood."],
    "events-tools-ahijah-cloak.jpg": ["Ahijah Tears His Garment","1 Kings 11:29–39","Ahijah tore his new garment into twelve pieces and gave ten to Jeroboam, foretelling the division of the kingdom."],
    "events-tools-jeroboam-altar.jpg": ["The Man of God at Jeroboam's Altar","1 Kings 13:1–5","A man of God from Judah cried against the altar at Bethel and foretold that Josiah would be born to the house of David."],
    "events-tools-isaiah-immanuel.jpg": ["The Prophet Isaiah","Isaiah 7:10–14; Isaiah 9:6–7","Isaiah declared that a virgin would conceive and bear a son, and that His name would be called Immanuel."],
    "events-tools-annunciation.jpg": ["Gabriel Announces the Birth of Jesus to Mary","Luke 1:26–38","The angel Gabriel came to Mary in Nazareth and announced that she would bear a son and call His name Jesus."],
    "events-tools-simeon-anna.jpg": ["Simeon and Anna in the Temple","Luke 2:25–38","Simeon took the infant Jesus in his arms and blessed God, and Anna gave thanks and spoke of the child."],
    "events-tools-abimelech-dream.jpg": ["Abimelech Restores Sarah to Abraham","Genesis 20:1–18","God came to Abimelech in a dream by night and warned him to restore Sarah to Abraham."],
    "events-tools-joseph-dreams.jpg": ["Joseph's Dreams of Sheaves and Stars","Genesis 37:5–11","Joseph dreamed that his brothers' sheaves bowed to his sheaf, and that the sun, moon, and eleven stars bowed before him."],
    "events-tools-joshua-commander.jpg": ["Joshua Meets the Commander of the LORD's Army","Joshua 5:13–15","Near Jericho, Joshua fell on his face before the captain of the host of the LORD, who stood with a drawn sword."],
    "events-tools-solomon-dream.jpg": ["Solomon Asks for Wisdom","1 Kings 3:5–15","At Gibeon the LORD appeared to Solomon in a dream, and Solomon asked for an understanding heart to judge the people."],
    "events-tools-ezekiel-chariot.jpg": ["Ezekiel's Vision of the Chariot Throne","Ezekiel 1:1–28","By the river Chebar, Ezekiel saw living creatures, wheels within wheels, and the likeness of the glory of the LORD."],
    "events-tools-golden-calf.jpg": ["The Golden Calf and Its Judgment","Exodus 32:1–35","Israel worshiped a golden calf while Moses was on Mount Sinai; Moses broke the tablets and destroyed the calf."],
    "events-tools-nadab-abihu.jpg": ["The Judgment of Nadab and Abihu","Leviticus 10:1–3","Nadab and Abihu offered strange fire before the LORD, and fire went out from the LORD and devoured them."],
    "events-tools-korah.jpg": ["The Rebellion of Korah","Numbers 16:1–40","When Korah, Dathan, and Abiram rebelled against Moses, the earth opened and swallowed them."],
    "events-tools-uzzah.jpg": ["Uzzah and the Ark","2 Samuel 6:1–11","Uzzah put out his hand to steady the Ark of God, and the anger of the LORD struck him there."],
    "events-tools-haman.jpg": ["Haman Hanged on His Own Gallows","Esther 7:1–10","Haman, who had prepared gallows for Mordecai, was hanged on those same gallows."],
    "events-tools-ananias-sapphira.jpg": ["Ananias and Sapphira","Acts 5:1–11","Ananias and Sapphira lied about the price of their land and fell down dead before the apostles."],
    "events-tools-rephidim.jpg": ["The Battle of Rephidim","Exodus 17:8–16","Joshua fought Amalek at Rephidim while Aaron and Hur held up the hands of Moses."],
    "events-tools-abijah-jeroboam.jpg": ["Abijah Defeats Jeroboam at Mount Zemaraim","2 Chronicles 13:1–20","Judah cried to the LORD, and God delivered Jeroboam and Israel into the hand of Abijah."],
    "events-tools-asa-zerah.jpg": ["King Asa Destroys the Idols","2 Chronicles 14:8–15","Asa cried to the LORD, and the LORD defeated the great army of Zerah the Ethiopian near Mareshah."],
    "events-tools-jehoshaphat.jpg": ["Jehoshaphat's Victory in the Valley of Beracah","2 Chronicles 20:1–30","Jehoshaphat appointed singers to praise the LORD, and the LORD set ambushes against the armies coming against Judah."],
    "events-tools-josiah-megiddo.jpg": ["Josiah Falls at Megiddo","2 Kings 23:28–30; 2 Chronicles 35:20–27","King Josiah went out against Pharaoh Necho and was mortally wounded by archers at Megiddo."],
    "events-tools-aaron-rod.jpg": ["Aaron's Rod Buds","Numbers 17:1–11","Aaron's rod budded, blossomed, and yielded almonds, showing that God had chosen the house of Levi."],
    "events-tools-floating-axe.jpg": ["Elisha Makes the Axe Head Float","2 Kings 6:1–7","Elisha cut down a stick and cast it into the Jordan, and the borrowed iron axe head floated."],
    "events-tools-tomyris-cyrus.jpg": ["Tomyris and Cyrus the Great","6th century BC","Tomyris, queen of the Massagetae, defeated the army of Cyrus the Great."],
    "events-tools-moytura.jpg": ["The Battles of Moytura","Irish tradition","Irish tradition tells of the Tuatha Dé Danann, who fought at the battles of Moytura against the Fir Bolg and the Fomorians."],
    "events-tools-cimbri-teutones.jpg": ["The Cimbri and Teutones","113–101 BC","The migrating Cimbri and Teutones defeated Roman armies at Noreia and Arausio before Marius defeated them."],
    "events-tools-teutoburg.jpg": ["The Battle of the Teutoburg Forest","AD 9","A Germanic alliance led by Arminius destroyed three Roman legions in the Teutoburg Forest."],
    "events-tools-adrianople.jpg": ["The Battle of Adrianople","AD 378","The Goths defeated the Roman army at Adrianople, where the emperor Valens was killed."],
    "events-tools-boudica.jpg": ["Boudica and the Britons","AD 60–61","Boudica led a revolt of the Britons against Roman rule."],
    "events-tools-clovis-vouille.jpg": ["Clovis and the Franks","AD 507","Clovis and the Franks defeated the Visigoths at Vouillé and took most of Gaul."],
    "events-tools-bannockburn.jpg": ["The Battle of Bannockburn","AD 1314","Robert the Bruce and the Scots defeated Edward II of England at Bannockburn."],
    "events-tools-viking.jpg": ["Viking Ships","8th–11th centuries","Viking seafarers traveled from Scandinavia across the North Sea and beyond."],
    "events-tools-tabernacle-court.jpg": ["The Court of the Tabernacle","Exodus 27:9–19; Exodus 38:9–20","The court of the Tabernacle was enclosed by fine linen hangings, with its gate on the east side."],
    "events-tools-bronze-altar.jpg": ["The Brazen Altar","Exodus 27:1–8; Leviticus 1:1–9","Burnt offerings were offered on the bronze altar in the court of the Tabernacle."],
    "events-tools-bronze-laver.jpg": ["The Tabernacle Courtyard and Its Furnishings","Exodus 30:17–21; Exodus 38:8","The priests washed their hands and feet at the bronze laver between the Tabernacle and the altar."],
    "events-tools-menorah.jpg": ["The Golden Lampstand","Exodus 25:31–40","The lampstand of pure gold had seven lamps and stood in the Holy Place."],
    "events-tools-showbread.jpg": ["The Table of Showbread","Exodus 25:23–30; Leviticus 24:5–9","Twelve loaves of showbread were set before the LORD on the table in the Holy Place."],
    "events-tools-incense-altar.jpg": ["The Altar of Incense","Exodus 30:1–10","Sweet incense was burned morning and evening on the golden altar before the veil."],
    "events-tools-ark-mercy-seat.jpg": ["The Ark of the Covenant and the Mercy Seat","Exodus 25:10–22","Two golden cherubim spread their wings over the mercy seat on the Ark of the Covenant."],
    "events-tools-aaron-priest.jpg": ["Aaron the High Priest","Exodus 28:1–43; Hebrews 5:4","Aaron was called by God to serve as high priest and wore the holy garments of his office."],
    "events-tools-scapegoat.jpg": ["The Day of Atonement","Leviticus 16:1–34","On the Day of Atonement the high priest entered the Most Holy Place, and the scapegoat carried the people's iniquities into the wilderness."],
    "events-tools-holy-place.jpg": ["The Lampstand and Altar of Incense","Exodus 26:31–35; Hebrews 9:1–5","The Holy Place held the lampstand, the table of showbread, and the altar of incense."],
    "events-tools-tree-of-jesse.jpg": ["The Tree of Jesse","Isaiah 11:1–2; Luke 3:23–38","The Tree of Jesse depicts the ancestry of Jesus through the line of Jesse and David."],
    "events-tools-cubit-rod.jpg": ["An Ancient Measuring Rod","Ezekiel 40:3–5; Deuteronomy 3:11","Ancient builders and craftsmen used standard measures such as the cubit."],
    "events-tools-sukkot.jpg": ["The Feast of Tabernacles","Leviticus 23:33–43; Nehemiah 8:13–18","During the Feast of Tabernacles, Israel lived in booths to remember the journey from Egypt."],
    "events-tools-judas-betrayal.jpg": ["Judas Betrays Jesus","Matthew 26:14–16, 47–50","Judas agreed to betray Jesus for thirty pieces of silver and identified Him with a kiss."],
    "events-tools-burial-jesus.jpg": ["The Burial of Jesus","Matthew 27:57–61; Isaiah 53:9","Joseph of Arimathea laid the body of Jesus in his own new tomb."],
    "events-tools-four-horsemen.jpg": ["The Four Horsemen","Revelation 6:1–8","As the Lamb opened the seals, four horsemen went out on white, red, black, and pale horses."],
    "events-tools-woman-dragon.jpg": ["The Woman and the Dragon","Revelation 12:1–9","John saw a woman clothed with the sun and a great red dragon, and Michael and his angels fought against the dragon."],
    "events-tools-lamb-throne.jpg": ["The Lamb before the Heavenly Throne","Revelation 4:1–5:14","John saw the Lamb who had been slain take the sealed book before the throne of God."],
    "events-tools-hermon.jpg": ["Mount Hermon","Deuteronomy 3:8–9; Psalm 133:3","Mount Hermon rises at the northern edge of the land of Israel."],
    "events-tools-nazareth.jpg": ["Nazareth","Luke 2:39–51; Matthew 2:23","Jesus grew up in Nazareth of Galilee."],
    "events-tools-athaliah.jpg": ["Athaliah and the Crowning of Joash","2 Kings 11:1–20","Athaliah seized the throne of Judah; Joash was hidden in the Temple and later crowned king."],
    "events-tools-jehoiakim-scroll.jpg": ["Jehoiakim Burns Jeremiah's Scroll","Jeremiah 36:20–32","King Jehoiakim cut up the scroll of Jeremiah's words and burned it in the fire."],
    "events-tools-uzziah.jpg": ["Uzziah Struck with Leprosy","2 Chronicles 26:16–21","King Uzziah entered the Temple to burn incense and was struck with leprosy."],
    "events-tools-manasseh-king.jpg": ["King Manasseh of Judah","2 Kings 21:1–18; 2 Chronicles 33:1–20","Manasseh did much evil, was carried captive to Babylon, and humbled himself before God."],
    "events-tools-bar-kokhba.jpg": ["The Bar Kokhba Revolt","AD 132–136","Simon bar Kokhba led the Jewish revolt against Rome that ended at Betar."],
    "events-tools-trajan.jpg": ["Trajan's Column","AD 98–117","Trajan's Column commemorates the campaigns of the emperor Trajan, under whom the Roman Empire reached its greatest extent."],
    "events-tools-holy-roman-empire.jpg": ["The Holy Roman Empire","AD 962–1806","The Holy Roman Empire united many territories of central Europe."],
    "events-tools-james-apostle.jpg": ["James, the Brother of Jesus","Acts 15:13–21; James 1:1","James, a leader of the church in Jerusalem, is traditionally regarded as the writer of the Epistle of James."],
    "events-tools-ulfilas.jpg": ["The Gothic Bible","4th century AD","Ulfilas translated the Bible into Gothic; much of the surviving text is preserved in the Codex Argenteus."],
    "events-tools-lindisfarne.jpg": ["The Lindisfarne Gospels","c. AD 715–720","The Lindisfarne Gospels are an illuminated Latin gospel book made at Lindisfarne."],
    "events-tools-geneva-bible.jpg": ["The Geneva Bible","AD 1560","The Geneva Bible was an English translation produced by Protestant reformers in Geneva."],
    "events-tools-luther-bible.jpg": ["Luther's German Bible","AD 1522–1534","Martin Luther translated the Bible into German."],
    "events-tools-rome-founding.jpg": ["The Founding of Rome","Traditional 753 BC","Roman tradition held that Romulus founded Rome in 753 BC."],
    "events-tools-parthenon.jpg": ["The Parthenon in Athens","5th century BC","The Parthenon on the Acropolis is a lasting monument of classical Athens."],
    "events-tools-qin-han.jpg": ["Qin and Han Dynasty China","221 BC – AD 220","The Qin unified China, and the Han dynasty that followed expanded trade along the Silk Road."],
    "events-tools-colosseum.jpg": ["The Colosseum in Rome","1st–2nd centuries AD","The Colosseum was built in Rome during the height of the Roman Empire."],
    "events-tools-third-century-crisis.jpg": ["The Roman Empire in the Third Century","AD 235–284","The Roman Empire endured repeated wars, invasions, and changes of emperor during the third century."],
    "events-tools-diocletian.jpg": ["Diocletian's Persecution","AD 303–313","Diocletian began the last and most severe Roman persecution of Christians."],
    "events-tools-mecca.jpg": ["Mecca and the Rise of Islam","7th century AD","Islam arose in Arabia in the seventh century and spread rapidly across the Middle East."],
    "events-tools-exploration.jpg": ["The Age of Exploration","15th–17th centuries","European voyages opened sea routes across the Atlantic and around Africa to Asia."],
    "events-tools-industrial.jpg": ["The Industrial Revolution","18th–19th centuries","Steam power and factories transformed manufacturing and transportation during the Industrial Revolution."],
    "events-tools-british-empire.jpg": ["The British Empire","19th–20th centuries","The British Empire reached its greatest territorial extent in the early twentieth century."],
    "events-tools-us-presidents.jpg": ["George Washington, First President of the United States","AD 1789–1797","George Washington served as the first president of the United States from 1789 to 1797."],
    "events-tools-world-war-one.jpg": ["The First World War","AD 1914–1918","The First World War reshaped Europe and the Middle East, ending the Ottoman Empire."],
    "events-tools-world-war-two.jpg": ["The Second World War","AD 1939–1945","The Second World War was fought across Europe, Africa, Asia, and the Pacific."],
    "events-tools-cold-war.jpg": ["The Cold War and the Berlin Wall","AD 1947–1991","The Berlin Wall became a symbol of the division between East and West during the Cold War."],
    "events-tools-space-age.jpg": ["The Space Age","AD 1957–present","The launch of the first artificial satellite in 1957 began the Space Age, followed by the first crewed Moon landing in 1969."],
    "events-tools-digital-era.jpg": ["The Digital and Global Era","Late 20th century–present","Computers and global communications transformed daily life and the spread of information."],
    "events-tools-abimelech-shechem.jpg": ["Abimelech at Shechem and Thebez","Judges 9:1–57","Abimelech destroyed Shechem and was killed at Thebez when a woman cast a millstone down from the tower."],
    "events-tools-sheba.jpg": ["Sheba's Rebellion","2 Samuel 20:1–22","Sheba led Israel in revolt against David and was killed at Abel-beth-maachah."],
    "events-tools-elasa.jpg": ["Judas Maccabeus","1 Maccabees 9:1–22","Judas Maccabeus led the Jewish revolt against the Seleucids and fell at the Battle of Elasa."],
  };

  var SCENE_KEYS = {
    // GS-348: United Kingdom and Divided Kingdom & Exile.
    "era:be-kings|Gibeah of Saul": ["exodus-judges-gibeah.jpg"],
    "era:be-kings|Jabesh-gilead": ["kingdoms-jabesh.jpg"],
    "era:be-kings|Michmash": ["church-history-arch-michmash.jpg"],
    "era:be-kings|Nob": ["kingdoms-nob.jpg"],
    "era:be-kings|Gath": ["exodus-judges-gath.jpg"],
    "era:be-kings|Keilah": ["exodus-judges-shephelah.jpg"],
    "era:be-kings|Ziklag": ["kingdoms-ziklag.jpg"],
    "era:be-kings|Mount Gilboa": ["kingdoms-gilboa.jpg"],
    "era:be-kings|Hebron": ["kingdoms-hebron-david.jpg"],
    "era:be-kings|Kiriath-jearim": ["exodus-judges-kiriath.jpg"],
    "era:be-kings|Rabbah (Ammon)": ["exodus-judges-amman.jpg"],
    "era:be-kings|Damascus": ["exodus-judges-arameans.jpg"],
    "era:be-kings|Hazor": ["kingdoms-hazor.jpg"],
    "era:be-kings|Megiddo": ["church-history-arch-megiddo-gate.jpg"],
    "era:be-kings|Gezer": ["exodus-judges-gezer.jpg"],
    "era:be-kings|Beth-shemesh (Solomon's district)": ["exodus-judges-ark-return.jpg"],
    "era:be-kings|Taanach": ["exodus-judges-taanach.jpg"],
    "era:be-kings|Ezion-geber": ["exodus-judges-aqaba.jpg"],
    "era:be-battles-philistines|Vale of Siddim (Battle of the Nine Kings)": ["creation-patriarchs-siddim.jpg"],
    "era:be-battles-philistines|Jericho & Ai (Conquest Battles)": ["jericho-walls-falling.jpg"],
    "era:be-battles-philistines|Gibeon & Valley of Aijalon": ["joshua-sun-stand-still-gibeon.jpg"],
    "era:be-battles-philistines|Megiddo & Kishon River": ["deborah-barak-kishon-river.jpg"],
    "era:be-battles-philistines|Aphek & Ebenezer (Capture of the Ark)": ["church-history-arch-philistine-ark.jpg"],
    "era:be-battles-philistines|Michmash (Jonathan's Raid)": ["church-history-arch-michmash.jpg"],
    "era:be-battles-philistines|Mount Gilboa (Death of Saul & Jonathan)": ["kingdoms-gilboa.jpg"],
    "era:be-battles-philistines|Valley of Rephaim (David Defeats Philistines)": ["kingdoms-rephaim.jpg"],
    "era:be-battles-philistines|Ekron (Philistine City)": ["exodus-judges-ekron.jpg"],
    "era:be-battles-philistines|Gath (Philistine Royal City)": ["exodus-judges-gath.jpg"],
    "era:be-battles-philistines|Ashdod (Philistine City)": ["exodus-judges-dagon.jpg"],
    "era:be-battles-philistines|Ashkelon (Philistine Coastal City)": ["exodus-judges-samson-ashkelon.jpg"],
    "era:be-battles-philistines|Gaza (Philistine Stronghold)": ["exodus-judges-gaza.jpg"],
    "era:be-battles-philistines|Zobah & Damascus (David's Aramean Victories)": ["exodus-judges-arameans.jpg"],
    "era:be-burial-sites|Cave of Machpelah (Hebron)": ["kingdoms-machpelah.jpg"],
    "era:be-burial-sites|Rachel's Tomb (near Bethlehem)": ["creation-patriarchs-rachel-tomb.jpg"],
    "era:be-burial-sites|Mount Hor (Aaron's Burial)": ["exodus-judges-mount-hor.jpg"],
    "era:be-burial-sites|Mount Nebo (Moses's Burial)": ["exodus-judges-nebo.jpg"],
    "era:be-burial-sites|Joseph's Tomb (Shechem)": ["creation-patriarchs-joseph-dies.jpg"],
    "era:be-burial-sites|Timnath-serah (Joshua's Tomb)": ["kingdoms-joshua-tomb.jpg"],
    "era:be-burial-sites|Ramah (Samuel's Burial)": ["kingdoms-samuel-tomb.jpg"],
    "era:be-burial-sites|Jabesh-gilead & Zela (Saul & Jonathan)": ["kingdoms-jabesh.jpg"],
    "era:be-burial-sites|City of David (Tomb of David & Kings of Judah)": ["kingdoms-david-tomb.jpg"],
    "era:be-burial-sites|Samaria (Tombs of the Kings of Israel)": ["intertest-samaria-ostraca.jpg"],
    "era:be-burial-sites|Jerusalem (Joseph of Arimathea's Tomb)": ["empty-tomb-resurrection-morning.jpg"],
    "bt-terr-united|Solomon's Sphere of Influence / Tributary Zone": ["queen-of-sheba-solomon-jerusalem.jpg"],
    "bt-terr-united|United Kingdom of Israel (Saul, David & Solomon)": ["solomons-temple-dedication-jerusalem.jpg"],
    "bt-terr-united|Philistia": ["exodus-judges-philistine-pottery.jpg"],
    "bt-terr-united|Phoenicia (King Hiram of Tyre)": ["danite-phoenician-mediterranean-ships.jpg"],
    "bt-terr-united|Aram-Damascus": ["exodus-judges-arameans.jpg"],
    "bt-terr-united|Ammon": ["exodus-judges-ammon.jpg"],
    "bt-terr-united|Moab": ["exodus-judges-moab.jpg"],
    "bt-terr-united|Edom": ["creation-patriarchs-edom.jpg"],
    "bt-wk-era-3|Ainu": ["intertest-ainu-ceremony.jpg"],
    "bt-wk-era-3|Aramean Kingdoms": ["exodus-judges-arameans.jpg"],
    "bt-wk-era-3|Arameans": ["exodus-judges-arameans.jpg"],
    "bt-wk-era-3|Assyria": ["empire-assur-ziggurat-ruins.jpg"],
    "bt-wk-era-3|Austronesians": ["creation-patriarchs-austronesians.jpg"],
    "bt-wk-era-3|Babylonia": ["intertest-euphrates-babylonia.jpg"],
    "bt-wk-era-3|Berbers": ["exodus-judges-berbers.jpg"],
    "bt-wk-era-3|Burmese": ["exodus-judges-burma.jpg"],
    "bt-wk-era-3|Celtiberians": ["exodus-judges-celtiberians.jpg"],
    "bt-wk-era-3|Chavin Culture": ["intertest-chavin-vessel.jpg"],
    "bt-wk-era-3|Chinchoros": ["creation-patriarchs-chinchorro.jpg"],
    "bt-wk-era-3|Chorrera": ["intertest-chorrera-figurine.jpg"],
    "bt-wk-era-3|Cimmerians": ["exodus-judges-cimmerians.jpg"],
    "bt-wk-era-3|Dravidians": ["intertest-adichanallur.jpg"],
    "bt-wk-era-3|Egypt (Third Intermediate)": ["kingdoms-egypt3.jpg"],
    "bt-wk-era-3|El Paraiso": ["exodus-judges-el-paraiso.jpg"],
    "bt-wk-era-3|Elam": ["church-history-arch-elam.jpg"],
    "bt-wk-era-3|Gandhara grave culture": ["kingdoms-gandhara.jpg"],
    "bt-wk-era-3|Greek City-States": ["kingdoms-greece.jpg"],
    "bt-wk-era-3|Guanches": ["intertest-guanches.jpg"],
    "bt-wk-era-3|Hittites": ["creation-patriarchs-hittites.jpg"],
    "bt-wk-era-3|Illyrians": ["exodus-judges-illyrians.jpg"],
    "bt-wk-era-3|Jomon Japan": ["creation-patriarchs-jomon.jpg"],
    "bt-wk-era-3|Karasuk culture": ["exodus-judges-karasuk.jpg"],
    "bt-wk-era-3|Khoisan": ["intertest-san-rock-paintings.jpg"],
    "bt-wk-era-3|Kingdom of David and Solomon": ["solomon-wisdom-judgment-court.jpg"],
    "bt-wk-era-3|Kush": ["intertest-kush-meroe.jpg"],
    "bt-wk-era-3|Northern European Bronze Age": ["exodus-judges-nordic.jpg"],
    "bt-wk-era-3|Olmec Civilization": ["exodus-judges-olmec.jpg"],
    "bt-wk-era-3|Paleo-Koreans": ["creation-patriarchs-korea.jpg"],
    "bt-wk-era-3|Pampas cultures": ["intertest-pampas-querandi.jpg"],
    "bt-wk-era-3|Phrygians": ["exodus-judges-phrygia.jpg"],
    "bt-wk-era-3|Saami": ["intertest-saami-lavvu.jpg"],
    "bt-wk-era-3|Saba": ["intertest-saba-inscription.jpg"],
    "bt-wk-era-3|Thrace": ["life-jesus-odrysian.jpg"],
    "bt-wk-era-3|Tibetans": ["intertest-zhangzhung-kailash.jpg"],
    "bt-wk-era-3|Urartu": ["exodus-judges-urartu.jpg"],
    "bt-wk-era-3|Urnfield cultures": ["exodus-judges-urnfield.jpg"],
    "bt-wk-era-3|Vedic Aryans": ["exodus-judges-vedic.jpg"],
    "bt-wk-era-3|Wu": ["exodus-judges-wu.jpg"],
    "bt-wk-era-3|Zhou Dynasty": ["exodus-judges-zhou.jpg"],
    "bt-wk-era-3|Zhou Dynasty China": ["exodus-judges-zhou.jpg"],
    "ba-jrn-david-saul|1. Gibeah of Saul (Escape by Window)": ["kingdoms-michal.jpg"],
    "ba-jrn-david-saul|2. Naioth in Ramah (Samuel)": ["kingdoms-naioth.jpg"],
    "ba-jrn-david-saul|3. Nob (Showbread & Goliath's Sword)": ["kingdoms-nob.jpg"],
    "ba-jrn-david-saul|4. Gath (King Achish)": ["exodus-judges-gath.jpg"],
    "ba-jrn-david-saul|6. Mizpeh of Moab": ["exodus-judges-moab.jpg"],
    "ba-jrn-david-saul|7. Forest of Hereth": ["exodus-judges-judea.jpg"],
    "ba-jrn-david-saul|8. Keilah (Rescued from Philistines)": ["exodus-judges-shephelah.jpg"],
    "ba-jrn-david-saul|9. Wilderness of Ziph (Horesh)": ["kingdoms-ziph.jpg"],
    "ba-jrn-david-saul|10. Wilderness of Maon (Rock of Escape)": ["kingdoms-maon.jpg"],
    "ba-jrn-david-saul|11. En-gedi (Saul Spared in Cave)": ["david-hiding-en-gedi-caves.jpg"],
    "ba-jrn-david-saul|12. Carmel & Maon (Nabal & Abigail)": ["kingdoms-abigail.jpg"],
    "ba-jrn-david-saul|13. Hill of Hachilah (Spear & Water Jar)": ["kingdoms-hachilah.jpg"],
    "ba-jrn-david-saul|14. Ziklag (16 Months in Philistia)": ["kingdoms-ziklag.jpg"],
    "ba-jrn-david-saul|15. Aphek (Dismissed Before Gilboa)": ["kingdoms-aphek.jpg"],
    "ba-jrn-david-saul|16. Hebron (Anointed King of Judah)": ["kingdoms-hebron-david.jpg"],
    "bp-solomon-districts|District 1: Mount Ephraim (Ben-hur)": ["deborah-palm-tree-ephraim.jpg"],
    "bp-solomon-districts|District 2: Makaz, Shaalbim & Beth-shemesh (Ben-dekar)": ["exodus-judges-ark-return.jpg"],
    "bp-solomon-districts|District 3: Aruboth, Sochoh & Hepher (Ben-hesed)": ["kingdoms-sochoh.jpg"],
    "bp-solomon-districts|District 4: Region of Dor (Ben-abinadab)": ["kingdoms-dor.jpg"],
    "bp-solomon-districts|District 5: Taanach, Megiddo & Beth-shean (Baana)": ["exodus-judges-taanach.jpg"],
    "bp-solomon-districts|District 6: Ramoth-gilead & Bashan (Ben-geber)": ["exodus-judges-golan.jpg"],
    "bp-solomon-districts|District 7: Mahanaim (Ahinadab)": ["creation-patriarchs-mahanaim.jpg"],
    "bp-solomon-districts|District 8: Naphtali (Ahimaaz)": ["exodus-judges-upper-galilee.jpg"],
    "bp-solomon-districts|District 9: Asher & Aloth (Baanah)": ["exodus-judges-achziv.jpg"],
    "bp-solomon-districts|District 10: Issachar (Jehoshaphat)": ["exodus-judges-daberath.jpg"],
    "bp-solomon-districts|District 11: Benjamin (Shimei)": ["exodus-judges-geba.jpg"],
    "bp-solomon-districts|District 12: Gilead / Sihon & Og (Geber)": ["exodus-judges-gilead.jpg"],
    "bp-solomon-districts|Hazor (Fortified Chariot City)": ["kingdoms-hazor.jpg"],
    "bp-solomon-districts|Megiddo (Fortified Chariot City)": ["church-history-arch-megiddo-gate.jpg"],
    "bp-solomon-districts|Gezer (Fortified Chariot City)": ["exodus-judges-gezer.jpg"],
    "bp-solomon-districts|Lower Beth-horon": ["judas-maccabeus-beth-horon-166bc.jpg"],
    "bp-solomon-districts|Baalath": ["exodus-judges-shephelah.jpg"],
    "bp-solomon-districts|Tamar (Negev Wilderness)": ["kingdoms-tamar.jpg"],
    "bld:gibeah-nob": ["kingdoms-nob.jpg"],
    "bld:ziklag": ["kingdoms-ziklag.jpg"],
    "bld:gilboa": ["kingdoms-gilboa.jpg"],
    "bld:hebron": ["kingdoms-hebron-david.jpg"],
    "bld:rabbah-bathsheba": ["kingdoms-nathan.jpg"],
    "bld:mahanaim-absalom": ["kingdoms-absalom.jpg"],
    "bld:araunah-threshing-floor": ["kingdoms-araunah.jpg"],
    "bld:gihon-solomon": ["kingdoms-gihon.jpg"],
    "bld:tyre-lebanon": ["exodus-judges-lebanon.jpg"],
    "bld:tel-dan-stele": ["church-history-arch-tel-dan.jpg"],
    "era:be-prophets|Tishbe in Gilead": ["exodus-judges-gilead.jpg"],
    "era:be-prophets|Zarephath": ["kingdoms-zarephath.jpg"],
    "era:be-prophets|Jezreel": ["kingdoms-naboth.jpg"],
    "era:be-prophets|Beersheba": ["kingdoms-elijah-wilderness.jpg"],
    "era:be-prophets|Mount Horeb (Sinai)": ["kingdoms-elijah-horeb.jpg"],
    "era:be-prophets|Abel-meholah": ["kingdoms-elisha-call.jpg"],
    "era:be-prophets|Bethel": ["creation-patriarchs-bethel-return.jpg"],
    "era:be-prophets|Shunem": ["kingdoms-shunem.jpg"],
    "era:be-prophets|Gilgal (Elisha)": ["kingdoms-elisha-gilgal.jpg"],
    "era:be-prophets|Samaria": ["church-history-arch-samaria-famine.jpg"],
    "era:be-prophets|Damascus": ["kingdoms-hazael.jpg"],
    "era:be-exile|Shechem (kingdom divided)": ["kingdoms-rehoboam.jpg"],
    "era:be-exile|Jezreel (revolt of Jehu)": ["kingdoms-jehu.jpg"],
    "era:be-exile|Ramoth-gilead": ["kingdoms-ramoth.jpg"],
    "era:be-exile|Damascus": ["intertest-damascus.jpg"],
    "era:be-exile|Galilee and Naphtali": ["exodus-judges-upper-galilee.jpg"],
    "era:be-exile|Nineveh": ["empire-nineveh-lamassu-sennacherib.jpg"],
    "era:be-exile|Lachish": ["church-history-arch-lachish-reliefs.jpg"],
    "era:be-exile|Carchemish": ["intertest-carchemish-euphrates.jpg"],
    "era:be-exile|Riblah": ["kingdoms-riblah.jpg"],
    "bm:dan-don": ["kingdoms-don.jpg"],
    "bm:dan-dnieper": ["kingdoms-dnieper.jpg"],
    "bm:dan-dniester": ["kingdoms-dniester.jpg"],
    "bm:dan-danube": ["kingdoms-danube.jpg"],
    "bm:dan-danzig": ["kingdoms-danzig.jpg"],
    "bm:dan-donegal": ["kingdoms-donegal.jpg"],
    "bm:ev-ancient-dna": ["creation-patriarchs-semites.jpg"],
    "bm:ev-assyrian-archives": ["kingdoms-nimrud-archive.jpg"],
    "bm:ev-josephus": ["kingdoms-josephus.jpg"],
    "bm:ev-smithsonian-1856": ["kingdoms-america-mounds.jpg"],
    "bt-terr-divided|Neo-Assyrian Empire": ["empire-nineveh-lamassu-sennacherib.jpg"],
    "bt-terr-divided|Neo-Babylonian Empire": ["empire-babylon-ishtar-gate.jpg"],
    "bt-terr-divided|Philistia": ["exodus-judges-philistine-pottery.jpg"],
    "bt-terr-divided|Phoenicia": ["exodus-judges-byblos.jpg"],
    "bt-terr-divided|Aram-Damascus": ["exodus-judges-arameans.jpg"],
    "bt-terr-divided|Ammon": ["exodus-judges-ammon.jpg"],
    "bt-terr-divided|Moab": ["church-history-arch-mesha.jpg"],
    "bt-terr-divided|Edom": ["exodus-judges-bozrah.jpg"],
    "bt-terr-divided|Northern Kingdom of Israel (Samaria)": ["hosea-samaria-northern-kingdom.jpg"],
    "bt-terr-divided|Southern Kingdom of Judah (Jerusalem)": ["life-jesus-city-of-david.jpg"],
    "bt-wk-era-4|Ainu": ["intertest-ainu-ceremony.jpg"],
    "bt-wk-era-4|Aramean Kingdoms": ["exodus-judges-arameans.jpg"],
    "bt-wk-era-4|Arameans": ["exodus-judges-arameans.jpg"],
    "bt-wk-era-4|Assyria": ["empire-nineveh-lamassu-sennacherib.jpg"],
    "bt-wk-era-4|Austronesians": ["creation-patriarchs-austronesians.jpg"],
    "bt-wk-era-4|Babylonia": ["empire-babylon-ishtar-gate.jpg"],
    "bt-wk-era-4|Berbers": ["exodus-judges-berbers.jpg"],
    "bt-wk-era-4|Burmese": ["exodus-judges-burma.jpg"],
    "bt-wk-era-4|Celtiberians": ["exodus-judges-celtiberians.jpg"],
    "bt-wk-era-4|Chavin Culture": ["intertest-chavin-vessel.jpg"],
    "bt-wk-era-4|Chernoles culture": ["kingdoms-chernoles.jpg"],
    "bt-wk-era-4|Chinchoros": ["creation-patriarchs-chinchorro.jpg"],
    "bt-wk-era-4|Chorrera": ["intertest-chorrera-figurine.jpg"],
    "bt-wk-era-4|Cimmerians": ["exodus-judges-cimmerians.jpg"],
    "bt-wk-era-4|Divided Kingdoms (Israel & Judah)": ["kingdoms-rehoboam.jpg"],
    "bt-wk-era-4|Dravidians": ["intertest-adichanallur.jpg"],
    "bt-wk-era-4|Egypt (Kushite & Saite)": ["kingdoms-egypt4.jpg"],
    "bt-wk-era-4|El Paraiso": ["exodus-judges-el-paraiso.jpg"],
    "bt-wk-era-4|Elam": ["church-history-arch-elam.jpg"],
    "bt-wk-era-4|Greek City-States": ["kingdoms-greece.jpg"],
    "bt-wk-era-4|Guanches": ["intertest-guanches.jpg"],
    "bt-wk-era-4|Hittites": ["creation-patriarchs-hittites.jpg"],
    "bt-wk-era-4|Illyrians": ["exodus-judges-illyrians.jpg"],
    "bt-wk-era-4|Jomon Japan": ["creation-patriarchs-jomon.jpg"],
    "bt-wk-era-4|Karasuk culture": ["exodus-judges-karasuk.jpg"],
    "bt-wk-era-4|Khoisan": ["intertest-san-rock-paintings.jpg"],
    "bt-wk-era-4|Kush": ["intertest-kush-meroe.jpg"],
    "bt-wk-era-4|La Tène culture": ["kingdoms-latene.jpg"],
    "bt-wk-era-4|Lusatian culture": ["kingdoms-lusatian.jpg"],
    "bt-wk-era-4|Milograd culture": ["intertest-milograd-vessel.jpg"],
    "bt-wk-era-4|Northern European Bronze Age": ["exodus-judges-nordic.jpg"],
    "bt-wk-era-4|Olmec Civilization": ["exodus-judges-olmec.jpg"],
    "bt-wk-era-4|Paleo-Koreans": ["creation-patriarchs-korea.jpg"],
    "bt-wk-era-4|Pampas cultures": ["intertest-pampas-querandi.jpg"],
    "bt-wk-era-4|Phrygians": ["exodus-judges-phrygia.jpg"],
    "bt-wk-era-4|Proto-Scythian culture": ["scythian-cimmerian-steppe-riders.jpg"],
    "bt-wk-era-4|Saami": ["intertest-saami-lavvu.jpg"],
    "bt-wk-era-4|Saba": ["intertest-saba-inscription.jpg"],
    "bt-wk-era-4|Thrace": ["life-jesus-odrysian.jpg"],
    "bt-wk-era-4|Tibetans": ["intertest-zhangzhung-kailash.jpg"],
    "bt-wk-era-4|Urartu": ["exodus-judges-urartu.jpg"],
    "bt-wk-era-4|Urnfield cultures": ["exodus-judges-urnfield.jpg"],
    "bt-wk-era-4|Vedic Aryans": ["exodus-judges-vedic.jpg"],
    "bt-wk-era-4|Wu": ["exodus-judges-wu.jpg"],
    "bt-wk-era-4|Zhou Dynasty": ["exodus-judges-zhou.jpg"],
    "bt-wk-era-4|Zhou Dynasty China": ["exodus-judges-zhou.jpg"],
    "bp-age-babylon-persia|Neo-Babylonian Core Kingdom": ["empire-babylon-ishtar-gate.jpg"],
    "bp-age-babylon-persia|Babylon (Capital — Head of Gold)": ["babylon-basoli-city-of-babylon.jpg"],
    "bp-age-babylon-persia|Carchemish (Babylonian Victory)": ["intertest-carchemish-euphrates.jpg"],
    "bp-age-babylon-persia|Babylon Peak Expansion (Levant & Judah)": ["kingdoms-babylon-exile.jpg"],
    "bp-age-babylon-persia|Babylon (Peak Empire)": ["fiery-furnace-babylon.jpg"],
    "bp-age-babylon-persia|Jerusalem (Fall & Exile)": ["jeremiah-weeping-jerusalem-586bc.jpg"],
    "bp-age-babylon-persia|Tyre (13-Year Siege)": ["empire-tyre-causeway-ruins.jpg"],
    "bp-age-babylon-persia|Medo-Persian Coalition (Bear Raised on One Side)": ["four-beasts-daniel-7-vision.jpg"],
    "bp-age-babylon-persia|Susa / Shushan (Persian Capital)": ["empire-susa-palace-darius-ruins.jpg"],
    "bp-age-babylon-persia|Ecbatana (Median Capital)": ["intertest-ecbatana-gold.jpg"],
    "bp-age-babylon-persia|Persepolis (Ceremonial Capital)": ["empire-persepolis-gate-of-all-nations.jpg"],
    "bp-age-babylon-persia|Medo-Persia Peak + The 3 Ribs (Babylon, Lydia, Egypt)": ["intertest-persian-daric.jpg"],
    "bp-age-babylon-persia|Sardis — Rib #1 (Lydia Conquered)": ["sardis-acropolis-temple-artemis.jpg"],
    "bp-age-babylon-persia|Babylon — Rib #2 (Fall of Babylon)": ["kingdoms-cyrus-babylon.jpg"],
    "bp-age-babylon-persia|Memphis — Rib #3 (Egypt Conquered)": ["kingdoms-memphis.jpg"],
    "bp-deportations|Assyrian Deportation of Northern Israel (734–722 BC → Halah & Gozan)": ["assyrian-exile-samaria-722bc.jpg"],
    "bp-deportations|Assyrian Deportation to the Cities of the Medes (722 BC)": ["early-church-media.jpg"],
    "bp-deportations|Babylonian Deportations of Judah (605, 597 & 586 BC → Babylon)": ["kingdoms-babylon-exile.jpg"],
    "bp-deportations|Judean Exiles at Nippur & the Chebar Canal (Tel-abib)": ["creation-patriarchs-nippur.jpg"],
    "bec:qarqar": ["church-history-arch-black-obelisk.jpg"],
    "bec:tiglath": ["kingdoms-tiglath.jpg"],
    "bec:samaria-fall": ["assyrian-exile-samaria-722bc.jpg"],
    "bec:lachish-siege": ["church-history-arch-lachish-reliefs.jpg"],
    "bec:nineveh-jonah": ["creation-patriarchs-gilgamesh.jpg"],
    "bec:nineveh-fall": ["kingdoms-nahum.jpg"],
    "bec:assur": ["empire-assur-ziggurat-ruins.jpg"],
    "bec:calah": ["kingdoms-nimrud.jpg"],
    "bec:dur-sharrukin": ["kingdoms-khorsabad.jpg"],
    "bec:samaria-capital": ["intertest-samaria-ostraca.jpg"],
    "bec:megiddo": ["church-history-arch-megiddo-gate.jpg"],
    "bec:hazor": ["kingdoms-hazor.jpg"],
    "bec:lachish-fortress": ["kingdoms-lachish.jpg"],
    "bec:neo-assyrian": ["empire-nineveh-lamassu-sennacherib.jpg"],
    "bec:carchemish": ["intertest-carchemish-euphrates.jpg"],
    "bec:first-deportation": ["kingdoms-babylon-exile.jpg"],
    "bec:jehoiachin": ["church-history-arch-jehoiachin.jpg"],
    "bec:lachish-letters": ["church-history-arch-lachish-letters.jpg"],
    "bec:gedaliah": ["exodus-judges-mizpah.jpg"],
    "bec:tahpanhes": ["kingdoms-tahpanhes.jpg"],
    "bec:babylon-fall": ["kingdoms-cyrus-babylon.jpg"],
    "bec:jehoiachin-freed": ["kingdoms-jehoiachin.jpg"],
    "bec:riblah": ["kingdoms-riblah.jpg"],
    "bec:neo-babylonian": ["empire-babylon-ishtar-gate.jpg"],
    "bwp:obadiah": ["exodus-judges-bozrah.jpg"],
    "bwp:joel": ["kingdoms-joel.jpg"],
    "bwp:nahum": ["kingdoms-nahum.jpg"],
    "bwp:zephaniah": ["kingdoms-zephaniah.jpg"],
    "bwp:tahpanhes": ["kingdoms-tahpanhes.jpg"],
    // GS-347: Exodus, Conquest & Judges.
    "era:cp-exodus-route-traditional-sites|Pithom / Succoth": ["exodus-judges-israel-in-egypt.jpg"],
    "era:cp-exodus-route-traditional-sites|Marah (Springs of Moses)": ["creation-patriarchs-marah.jpg"],
    "era:cp-exodus-route-traditional-sites|Elim": ["exodus-judges-elim.jpg"],
    "era:cp-exodus-route-traditional-sites|Rephidim": ["exodus-judges-water-rock.jpg"],
    "era:cp-exodus-route-traditional-sites|Kadesh-barnea": ["exodus-judges-zin.jpg"],
    "era:cp-exodus-route-traditional-sites|Jordan River Crossing": ["crossing-jordan-ark-gilgal.jpg"],
    "era:be-joshua|Kadesh-barnea": ["twelve-spies-eschol-grapes.jpg"],
    "era:be-joshua|Rehob (toward Lebo-hamath)": ["exodus-judges-lebanon.jpg"],
    "era:be-joshua|Shittim": ["exodus-judges-rahab.jpg"],
    "era:be-joshua|Ai": ["exodus-judges-ai.jpg"],
    "era:be-joshua|Mount Ebal": ["exodus-judges-ebal.jpg"],
    "era:be-joshua|Beth-horon": ["judas-maccabeus-beth-horon-166bc.jpg"],
    "era:be-joshua|Makkedah": ["exodus-judges-shephelah-cave.jpg"],
    "era:be-joshua|Lachish": ["church-history-arch-lachish-reliefs.jpg"],
    "era:be-joshua|Debir": ["exodus-judges-yattir.jpg"],
    "era:be-joshua|Waters of Merom": ["exodus-judges-hula.jpg"],
    "era:be-joshua|Hazor": ["creation-patriarchs-canaan.jpg"],
    "era:be-judges|Jericho (City of Palms)": ["exodus-judges-ehud.jpg"],
    "era:be-judges|Moab": ["exodus-judges-moab.jpg"],
    "era:be-judges|Harosheth-hagoyim": ["exodus-judges-harosheth.jpg"],
    "era:be-judges|Ophrah": ["exodus-judges-gideon.jpg"],
    "era:be-judges|Hill of Moreh (Midianite camp)": ["exodus-judges-moreh.jpg"],
    "era:be-judges|Beth-shittah": ["exodus-judges-beth-shan.jpg"],
    "era:be-judges|Succoth (east of the Jordan)": ["creation-patriarchs-succoth.jpg"],
    "era:be-judges|Karkor": ["creation-patriarchs-syrian-desert.jpg"],
    "era:be-judges|Mizpah of Gilead": ["exodus-judges-jephthah.jpg"],
    "era:be-judges|Aroer": ["exodus-judges-arnon.jpg"],
    "era:be-judges|Rabbah (Ammon)": ["exodus-judges-amman.jpg"],
    "era:be-judges|Zorah": ["exodus-judges-samson-birth.jpg"],
    "era:be-judges|Timnah": ["exodus-judges-samson-lion.jpg"],
    "era:be-judges|Ashkelon": ["exodus-judges-samson-ashkelon.jpg"],
    "era:be-judges|Lehi": ["exodus-judges-samson-jawbone.jpg"],
    "era:be-judges|Sorek Valley": ["exodus-judges-delilah.jpg"],
    "era:be-judges|Gibeah": ["exodus-judges-gibeah.jpg"],
    "era:be-ruth-samuel|Ramah (Ramathaim)": ["exodus-judges-samuel-birth.jpg"],
    "era:be-ruth-samuel|Ebenezer": ["exodus-judges-ebenezer.jpg"],
    "era:be-ruth-samuel|Ashdod": ["exodus-judges-dagon.jpg"],
    "era:be-ruth-samuel|Gath": ["exodus-judges-gath.jpg"],
    "era:be-ruth-samuel|Ekron": ["exodus-judges-ekron.jpg"],
    "era:be-ruth-samuel|Beth-shemesh": ["exodus-judges-ark-return.jpg"],
    "era:be-ruth-samuel|Kiriath-jearim": ["exodus-judges-kiriath.jpg"],
    "era:be-ruth-samuel|Mizpah": ["exodus-judges-mizpah.jpg"],
    "era:be-ruth-samuel|Gilgal": ["crossing-jordan-ark-gilgal.jpg"],
    "era:be-highways-geo|Mount Ararat": ["noahs-ark-ararat.jpg"],
    "era:be-highways-geo|Euphrates River": ["intertest-carchemish-euphrates.jpg"],
    "era:be-highways-geo|Tigris River": ["creation-patriarchs-tigris.jpg"],
    "era:be-highways-geo|Nile River": ["exodus-judges-nile.jpg"],
    "era:be-highways-geo|Mount Sinai (Horeb)": ["moses-burning-bush-horeb.jpg"],
    "era:be-highways-geo|Ezion-geber / Gulf of Aqaba (King's Highway South)": ["exodus-judges-aqaba.jpg"],
    "era:be-highways-geo|Bozrah & Edom (King's Highway)": ["exodus-judges-bozrah.jpg"],
    "era:be-highways-geo|Dibon & Moab (King's Highway)": ["exodus-judges-dibon.jpg"],
    "era:be-highways-geo|Rabbah of Ammon (King's Highway)": ["exodus-judges-amman.jpg"],
    "era:be-highways-geo|Damascus (King's Highway & Via Maris Junction)": ["intertest-damascus.jpg"],
    "era:be-highways-geo|Hazor (Via Maris North)": ["creation-patriarchs-canaan.jpg"],
    "era:be-highways-geo|Mount Hermon": ["transfiguration-mount-hermon.jpg"],
    "era:be-highways-geo|Mount Tabor": ["life-jesus-mount-tabor.jpg"],
    "era:be-highways-geo|Mount of Olives": ["ascension-mount-of-olives.jpg"],
    "era:be-highways-geo|Mount Carmel": ["elijah-mount-carmel-fire.jpg"],
    "bt-terr-tribes|Tribe of Asher": ["/bible-migrations/img/tribe-asher.png"],
    "bt-terr-tribes|Tribe of Naphtali": ["/bible-migrations/img/tribe-naphtali.png"],
    "bt-terr-tribes|Tribe of Dan (Northern / Laish)": ["/bible-migrations/img/tribe-dan.png"],
    "bt-terr-tribes|Tribe of Zebulun": ["/bible-migrations/img/tribe-zebulun.png"],
    "bt-terr-tribes|Tribe of Issachar": ["/bible-migrations/img/tribe-issachar.png"],
    "bt-terr-tribes|East Manasseh (Bashan & Gilead)": ["/bible-migrations/img/tribe-manasseh.png"],
    "bt-terr-tribes|West Manasseh": ["/bible-migrations/img/tribe-manasseh.png"],
    "bt-terr-tribes|Tribe of Ephraim": ["/bible-migrations/img/tribe-ephraim.png"],
    "bt-terr-tribes|Tribe of Dan (Original Coastal Allotment)": ["/bible-migrations/img/tribe-dan.png"],
    "bt-terr-tribes|Tribe of Benjamin": ["/bible-migrations/img/tribe-benjamin.png"],
    "bt-terr-tribes|Tribe of Gad": ["/bible-migrations/img/tribe-gad.png"],
    "bt-terr-tribes|Tribe of Reuben": ["/bible-migrations/img/tribe-reuben.png"],
    "bt-terr-tribes|Tribe of Judah": ["/bible-migrations/img/tribe-judah.png"],
    "bt-terr-tribes|Tribe of Simeon": ["/bible-migrations/img/tribe-simeon.png"],
    "bt-terr-tribes|Philistia (Five Philistine Cities)": ["church-history-arch-philistine-ark.jpg"],
    "bt-terr-tribes|Phoenicia (Tyre & Sidon)": ["danite-phoenician-mediterranean-ships.jpg"],
    "bt-terr-tribes|Aram (Damascus)": ["intertest-damascus.jpg"],
    "bt-terr-tribes|Kingdom of Ammon": ["exodus-judges-ammon.jpg"],
    "bt-terr-tribes|Kingdom of Moab": ["church-history-arch-mesha.jpg"],
    "bt-terr-tribes|Kingdom of Edom": ["creation-patriarchs-edom.jpg"],
    "bt-terr-tribes|Amalek & Midian (Negev / Sinai Border)": ["creation-patriarchs-amalek.jpg"],
    "bt-wk-era-2|Ainu": ["intertest-ainu-ceremony.jpg"],
    "bt-wk-era-2|Aramean Kingdoms": ["intertest-damascus.jpg"],
    "bt-wk-era-2|Arameans": ["exodus-judges-arameans.jpg"],
    "bt-wk-era-2|Assyria": ["empire-assur-ziggurat-ruins.jpg"],
    "bt-wk-era-2|Austronesians": ["creation-patriarchs-austronesians.jpg"],
    "bt-wk-era-2|Babylonia": ["exodus-judges-kassite.jpg"],
    "bt-wk-era-2|Berbers": ["exodus-judges-berbers.jpg"],
    "bt-wk-era-2|Burmese": ["exodus-judges-burma.jpg"],
    "bt-wk-era-2|Canaan & Early Israel": ["creation-patriarchs-canaan.jpg"],
    "bt-wk-era-2|Celtiberians": ["exodus-judges-celtiberians.jpg"],
    "bt-wk-era-2|Chinchoros": ["creation-patriarchs-chinchorro.jpg"],
    "bt-wk-era-2|Chorrera": ["intertest-chorrera-figurine.jpg"],
    "bt-wk-era-2|Cimmerians": ["exodus-judges-cimmerians.jpg"],
    "bt-wk-era-2|Dravidians": ["intertest-adichanallur.jpg"],
    "bt-wk-era-2|El Paraiso": ["exodus-judges-el-paraiso.jpg"],
    "bt-wk-era-2|Elam": ["church-history-arch-elam.jpg"],
    "bt-wk-era-2|Greek City-States": ["church-history-arch-mycenae.jpg"],
    "bt-wk-era-2|Guanches": ["intertest-guanches.jpg"],
    "bt-wk-era-2|Hittites": ["creation-patriarchs-hittites.jpg"],
    "bt-wk-era-2|Illyrians": ["exodus-judges-illyrians.jpg"],
    "bt-wk-era-2|Jomon Japan": ["creation-patriarchs-jomon.jpg"],
    "bt-wk-era-2|Karasuk culture": ["exodus-judges-karasuk.jpg"],
    "bt-wk-era-2|Khoisan": ["intertest-san-rock-paintings.jpg"],
    "bt-wk-era-2|Kush": ["intertest-kush-meroe.jpg"],
    "bt-wk-era-2|New Kingdom Egypt": ["exodus-judges-new-kingdom.jpg"],
    "bt-wk-era-2|Northern European Bronze Age": ["exodus-judges-nordic.jpg"],
    "bt-wk-era-2|Olmec Civilization": ["exodus-judges-olmec.jpg"],
    "bt-wk-era-2|Paleo-Koreans": ["creation-patriarchs-korea.jpg"],
    "bt-wk-era-2|Pampas cultures": ["intertest-pampas-querandi.jpg"],
    "bt-wk-era-2|Phrygians": ["exodus-judges-phrygia.jpg"],
    "bt-wk-era-2|Poverty point culture": ["exodus-judges-poverty-point.jpg"],
    "bt-wk-era-2|Saami": ["intertest-saami-lavvu.jpg"],
    "bt-wk-era-2|Saba": ["intertest-saba-inscription.jpg"],
    "bt-wk-era-2|Shang Dynasty China": ["exodus-judges-shang.jpg"],
    "bt-wk-era-2|Thrace": ["life-jesus-odrysian.jpg"],
    "bt-wk-era-2|Tibetans": ["intertest-zhangzhung-kailash.jpg"],
    "bt-wk-era-2|Urartu": ["exodus-judges-urartu.jpg"],
    "bt-wk-era-2|Urnfield cultures": ["exodus-judges-urnfield.jpg"],
    "bt-wk-era-2|Vedic Aryans": ["exodus-judges-vedic.jpg"],
    "bt-wk-era-2|Wu": ["exodus-judges-wu.jpg"],
    "bt-wk-era-2|Zhou Dynasty": ["exodus-judges-zhou.jpg"],
    "bej:ahmose": ["creation-patriarchs-ahmos.jpg"],
    "bej:pithom": ["exodus-judges-israel-in-egypt.jpg"],
    "bej:goshen-slaves": ["creation-patriarchs-goshen.jpg"],
    "bej:hatshepsut": ["exodus-judges-finding-moses.jpg"],
    "bej:amenhotep2": ["exodus-judges-amenhotep.jpg"],
    "bej:dream-stele": ["exodus-judges-dream-stele.jpg"],
    "bej-shape:bej-slavery-exodus|new-kingdom": ["exodus-judges-new-kingdom.jpg"],
    "bej-shape:bej-slavery-exodus|goshen-bondage": ["exodus-judges-israel-in-egypt.jpg"],
    "bej:egypt-1400": ["exodus-judges-tutankhamun.jpg"],
    "bej:mitanni-pin": ["exodus-judges-mitanni.jpg"],
    "bej:kassite-pin": ["exodus-judges-kassite.jpg"],
    "bej:hattusa": ["creation-patriarchs-hittites.jpg"],
    "bej:joshua-dies": ["exodus-judges-ebal.jpg"],
    "bej:akhetaten": ["exodus-judges-amarna.jpg"],
    "bej:byblos": ["exodus-judges-byblos.jpg"],
    "bej:beirut": ["exodus-judges-beirut.jpg"],
    "bej:sidon": ["early-church-sidon.jpg"],
    "bej:tyre": ["empire-tyre-causeway-ruins.jpg"],
    "bej:apiru": ["exodus-judges-apiru.jpg"],
    "bej:kadesh": ["exodus-judges-kadesh-battle.jpg"],
    "bej:israel-stele": ["church-history-arch-merneptah.jpg"],
    "bej:ashdod": ["exodus-judges-philistine-pottery.jpg"],
    "bej:gaza": ["exodus-judges-gaza.jpg"],
    "bej-shape:bej-judges-world|egypt": ["exodus-judges-new-kingdom.jpg"],
    "bej-shape:bej-judges-world|egypt-levant": ["exodus-judges-new-kingdom.jpg"],
    "bej-shape:bej-judges-world|mitanni": ["exodus-judges-mitanni.jpg"],
    "bej-shape:bej-judges-world|hittites": ["creation-patriarchs-hittites.jpg"],
    "bej-shape:bej-judges-world|hittite-south": ["exodus-judges-kadesh-battle.jpg"],
    "bej-shape:bej-judges-world|kassite": ["exodus-judges-kassite.jpg"],
    "ba-jrn-stations42|1. Rameses": ["exodus-judges-leaving-egypt.jpg"],
    "ba-jrn-stations42|2. Succoth": ["creation-patriarchs-goshen.jpg"],
    "ba-jrn-stations42|3. Etham": ["creation-patriarchs-shur.jpg"],
    "ba-jrn-stations42|4. Pi-hahiroth (before Baal-zephon)": ["parting-of-the-red-sea-exodus.jpg"],
    "ba-jrn-stations42|5. Marah": ["creation-patriarchs-marah.jpg"],
    "ba-jrn-stations42|6. Elim": ["exodus-judges-elim.jpg"],
    "ba-jrn-stations42|7. Encampment by the Red Sea": ["exodus-judges-suez.jpg"],
    "ba-jrn-stations42|8. Wilderness of Sin": ["manna-quail-wilderness-sin.jpg"],
    "ba-jrn-stations42|9. Dophkah": ["exodus-judges-serabit.jpg"],
    "ba-jrn-stations42|10. Alush": ["exodus-judges-wadi-feiran.jpg"],
    "ba-jrn-stations42|11. Rephidim": ["exodus-judges-water-rock.jpg"],
    "ba-jrn-stations42|12. Wilderness of Sinai": ["wilderness-tabernacle-camp-sinai.jpg"],
    "ba-jrn-stations42|13. Kibroth-hattaavah": ["exodus-judges-sinai-south.jpg"],
    "ba-jrn-stations42|14. Hazeroth": ["exodus-judges-sinai-camp.jpg"],
    "ba-jrn-stations42|15. Rithmah": ["exodus-judges-paran.jpg"],
    "ba-jrn-stations42|16. Rimmon-perez": ["exodus-judges-negev-wadi.jpg"],
    "ba-jrn-stations42|17. Libnah": ["exodus-judges-ramon.jpg"],
    "ba-jrn-stations42|18. Rissah": ["exodus-judges-paran.jpg"],
    "ba-jrn-stations42|19. Kehelathah": ["exodus-judges-negev-acacia.jpg"],
    "ba-jrn-stations42|20. Mount Shepher": ["exodus-judges-ramon.jpg"],
    "ba-jrn-stations42|21. Haradah": ["creation-patriarchs-negev.jpg"],
    "ba-jrn-stations42|22. Makheloth": ["exodus-judges-paran.jpg"],
    "ba-jrn-stations42|23. Tahath": ["exodus-judges-negev-wadi.jpg"],
    "ba-jrn-stations42|24. Terah": ["exodus-judges-negev-acacia.jpg"],
    "ba-jrn-stations42|25. Mithkah": ["creation-patriarchs-negev.jpg"],
    "ba-jrn-stations42|26. Hashmonah": ["exodus-judges-zin.jpg"],
    "ba-jrn-stations42|27. Moseroth": ["exodus-judges-arabah.jpg"],
    "ba-jrn-stations42|28. Bene-jaakan": ["exodus-judges-timna.jpg"],
    "ba-jrn-stations42|29. Hor-haggidgad": ["exodus-judges-timna.jpg"],
    "ba-jrn-stations42|30. Jotbathah": ["exodus-judges-yotvata.jpg"],
    "ba-jrn-stations42|31. Abronah": ["exodus-judges-arabah.jpg"],
    "ba-jrn-stations42|32. Ezion-geber": ["exodus-judges-aqaba.jpg"],
    "ba-jrn-stations42|33. Kadesh (Wilderness of Zin)": ["exodus-judges-zin.jpg"],
    "ba-jrn-stations42|34. Mount Hor": ["exodus-judges-mount-hor.jpg"],
    "ba-jrn-stations42|35. Zalmonah": ["exodus-judges-dana.jpg"],
    "ba-jrn-stations42|36. Punon": ["exodus-judges-dana.jpg"],
    "ba-jrn-stations42|37. Oboth": ["exodus-judges-tafila.jpg"],
    "ba-jrn-stations42|38. Iye-abarim": ["exodus-judges-zered.jpg"],
    "ba-jrn-stations42|39. Dibon-gad": ["exodus-judges-dibon.jpg"],
    "ba-jrn-stations42|40. Almon-diblathaim": ["exodus-judges-madaba.jpg"],
    "ba-jrn-stations42|41. Mountains of Abarim (before Nebo)": ["exodus-judges-nebo.jpg"],
    "ba-jrn-stations42|42. Plains of Moab (Beth-jeshimoth to Abel-shittim)": ["exodus-judges-jordan-valley.jpg"],
    "ba-jrn-samson|1. Zorah (Birth & Nazirite Vow)": ["exodus-judges-samson-birth.jpg"],
    "ba-jrn-samson|2. Timnah (The Lion & Wedding Riddle)": ["exodus-judges-samson-lion.jpg"],
    "ba-jrn-samson|3. Ashkelon (30 Philistines)": ["exodus-judges-samson-ashkelon.jpg"],
    "ba-jrn-samson|4. Fields of Timnah (300 Foxes)": ["exodus-judges-foxes.jpg"],
    "ba-jrn-samson|5. Cleft of the Rock of Etam": ["exodus-judges-samson-etam.jpg"],
    "ba-jrn-samson|6. Lehi / Ramath-lehi (Jawbone Victory)": ["exodus-judges-samson-jawbone.jpg"],
    "ba-jrn-samson|7. Gaza (City Gates Carried Off)": ["exodus-judges-samson-gates2.jpg"],
    "ba-jrn-samson|8. Hill Facing Hebron": ["exodus-judges-samson-gates.jpg"],
    "ba-jrn-samson|9. Valley of Sorek (Delilah)": ["exodus-judges-delilah.jpg"],
    "ba-jrn-samson|10. Gaza Prison & Temple of Dagon": ["samson-temple-dagon.jpg"],
    "ba-jrn-samson|11. Burial Between Zorah and Eshtaol": ["exodus-judges-samson-death.jpg"],
    "bp-exodus-routes|Traditional Southern Route (Jabal Musa)": ["exodus-judges-sinai-mountain.jpg"],
    "bp-exodus-routes|BibleMapper / 11-Day Route (Deut 1:2 → Gebel Khashm et-Tarif)": ["exodus-judges-sinai-camp.jpg"],
    "bp-exodus-routes|Northern Route (Lake Sirbonis / Bardawil)": ["exodus-judges-bardawil.jpg"],
    "bp-exodus-routes|Central Sinai Route (Bitter Lakes → Central Plateau)": ["exodus-judges-paran.jpg"],
    "bp-exodus-routes|Midian / Saudi Route (Gulf of Aqaba → Jabal al-Lawz)": ["exodus-judges-lawz.jpg"],
    "bp-exodus-routes|Post-Sinai Wilderness Phase (Mount Sinai → Kadesh-barnea → Abel-shittim)": ["exodus-judges-zin.jpg"],
    "bp-exodus-routes|Jabal Musa (Traditional Sinai)": ["exodus-judges-sinai-mountain.jpg"],
    "bp-exodus-routes|Gebel Khashm et-Tarif (11-Day Candidate)": ["exodus-judges-paran.jpg"],
    "bp-exodus-routes|Jabal al-Lawz (Midian / Arabia)": ["exodus-judges-lawz.jpg"],
    "bp-exodus-routes|Har Karkom (Negev)": ["exodus-judges-karkom.jpg"],
    "bp-exodus-routes|Jebel Sin Bishar (Western Sinai)": ["exodus-judges-serabit.jpg"],
    "bp-exodus-routes|Jebel Serbal (Wadi Feiran)": ["exodus-judges-serbal.jpg"],
    "bp-exodus-routes|Ras es Safsafeh (Plain of er-Raha)": ["mount-sinai-ten-commandments.jpg"],
    "bp-exodus-routes|Lake Sirbonis / Bardawil": ["exodus-judges-bardawil.jpg"],
    "bp-exodus-routes|Bitter Lakes / Lake Timsah": ["exodus-judges-bitter-lakes.jpg"],
    "bp-exodus-routes|Gulf of Suez (Northern Arm)": ["exodus-judges-suez.jpg"],
    "bp-exodus-routes|Gulf of Aqaba (Nuweiba)": ["exodus-judges-nuweiba.jpg"],
    "bp-exodus-routes|Day Day 1 (Abib 14) — Passover Lamb Slain in Goshen": ["passover-egypt-night.jpg"],
    "bp-exodus-routes|Day Day 2 (Abib 15) — Departure from Rameses with a High Hand": ["exodus-judges-leaving-egypt.jpg"],
    "bp-exodus-routes|Day Days 3–7 — Succoth → Etham → Pi-hahiroth & Red Sea Crossing": ["red-sea-crossing.jpg"],
    "bp-exodus-routes|Day Day 31 (Month 2, Day 15) — Wilderness of Sin — Quail & Manna Begin": ["manna-quail-wilderness-sin.jpg"],
    "bp-exodus-routes|Day Days 35–44 — Rephidim — Water from Rock & Battle with Amalek": ["exodus-judges-water-rock.jpg"],
    "bp-exodus-routes|Day Day 45–60 (Month 3) — Arrival at Mount Sinai & Giving of the Law": ["ten-commandments-mount-sinai.jpg"],
    "bp-exodus-routes|Day Year 2 (11 Days from Horeb) — Way of Mount Seir to Kadesh-barnea": ["creation-patriarchs-edom.jpg"],
    "bp-levitical-cities|Hebron": ["exodus-judges-hebron.jpg"],
    "bp-levitical-cities|Libnah": ["exodus-judges-libnah.jpg"],
    "bp-levitical-cities|Jattir": ["exodus-judges-yattir.jpg"],
    "bp-levitical-cities|Eshtemoa": ["exodus-judges-judea.jpg"],
    "bp-levitical-cities|Holon": ["exodus-judges-judea.jpg"],
    "bp-levitical-cities|Debir": ["exodus-judges-yattir.jpg"],
    "bp-levitical-cities|Ain (Ashan)": ["creation-patriarchs-beersheba.jpg"],
    "bp-levitical-cities|Juttah": ["life-jesus-judean-hills.jpg"],
    "bp-levitical-cities|Beth-shemesh": ["exodus-judges-ark-return.jpg"],
    "bp-levitical-cities|Gibeon": ["exodus-judges-gibeon.jpg"],
    "bp-levitical-cities|Geba": ["exodus-judges-geba.jpg"],
    "bp-levitical-cities|Anathoth": ["exodus-judges-anathoth.jpg"],
    "bp-levitical-cities|Almon": ["life-jesus-judean-hills.jpg"],
    "bp-levitical-cities|Shechem": ["creation-patriarchs-shechem.jpg"],
    "bp-levitical-cities|Gezer": ["exodus-judges-gezer.jpg"],
    "bp-levitical-cities|Kibzaim": ["deborah-palm-tree-ephraim.jpg"],
    "bp-levitical-cities|Beth-horon": ["judas-maccabeus-beth-horon-166bc.jpg"],
    "bp-levitical-cities|Eltekeh": ["exodus-judges-ekron.jpg"],
    "bp-levitical-cities|Gibbethon": ["exodus-judges-shephelah.jpg"],
    "bp-levitical-cities|Aijalon": ["exodus-judges-aijalon.jpg"],
    "bp-levitical-cities|Gath-rimmon (Dan)": ["exodus-judges-sharon.jpg"],
    "bp-levitical-cities|Taanach": ["exodus-judges-taanach.jpg"],
    "bp-levitical-cities|Gath-rimmon / Ibleam": ["exodus-judges-samaria.jpg"],
    "bp-levitical-cities|Golan": ["exodus-judges-golan.jpg"],
    "bp-levitical-cities|Beeshterah (Ashtaroth)": ["exodus-judges-jezreel.jpg"],
    "bp-levitical-cities|Kishon": ["deborah-barak-kishon-river.jpg"],
    "bp-levitical-cities|Dabareh (Daberath)": ["exodus-judges-daberath.jpg"],
    "bp-levitical-cities|Jarmuth (Issachar)": ["exodus-judges-jezreel.jpg"],
    "bp-levitical-cities|En-gannim": ["exodus-judges-moreh.jpg"],
    "bp-levitical-cities|Mishal": ["exodus-judges-achziv.jpg"],
    "bp-levitical-cities|Abdon": ["exodus-judges-upper-galilee.jpg"],
    "bp-levitical-cities|Helkath": ["exodus-judges-achziv.jpg"],
    "bp-levitical-cities|Rehob": ["danite-phoenician-mediterranean-ships.jpg"],
    "bp-levitical-cities|Kedesh in Galilee": ["exodus-judges-kedesh.jpg"],
    "bp-levitical-cities|Hammoth-dor": ["life-jesus-galilee-landscape.jpg"],
    "bp-levitical-cities|Kartan": ["exodus-judges-upper-galilee.jpg"],
    "bp-levitical-cities|Jokneam": ["exodus-judges-jokneam.jpg"],
    "bp-levitical-cities|Kartah": ["exodus-judges-jezreel.jpg"],
    "bp-levitical-cities|Dimnah": ["life-jesus-mount-tabor.jpg"],
    "bp-levitical-cities|Nahalal": ["exodus-judges-jezreel.jpg"],
    "bp-levitical-cities|Bezer": ["exodus-judges-madaba.jpg"],
    "bp-levitical-cities|Jahazah": ["exodus-judges-dibon.jpg"],
    "bp-levitical-cities|Kedemoth": ["exodus-judges-dibon.jpg"],
    "bp-levitical-cities|Mephaath": ["exodus-judges-mephaath.jpg"],
    "bp-levitical-cities|Ramoth-gilead": ["exodus-judges-gilead.jpg"],
    "bp-levitical-cities|Mahanaim": ["creation-patriarchs-mahanaim.jpg"],
    "bp-levitical-cities|Heshbon": ["exodus-judges-heshbon.jpg"],
    "bp-levitical-cities|Jazer": ["exodus-judges-jabbok.jpg"],
    // GS-346: Creation, Flood & Babel and Patriarchs & Egypt.
    "era:be-creation-eden|Tigris River (Hiddekel)": ["creation-patriarchs-tigris.jpg"],
    "era:be-creation-eden|Euphrates River": ["intertest-euphrates-babylonia.jpg"],
    "era:be-creation-eden|Havilah & Pishon Region (traditional)": ["creation-patriarchs-havilah.jpg"],
    "era:be-creation-eden|Cush & Gihon Region (traditional)": ["creation-patriarchs-blue-nile.jpg"],
    "era:be-creation-eden|City of Enoch & Early Generations": ["creation-patriarchs-cain-city.jpg"],
    "era:be-flood-babel|Asshur (Assyria — Shem)": ["empire-assur-ziggurat-ruins.jpg"],
    "era:be-flood-babel|Elam (Shem)": ["church-history-arch-elam.jpg"],
    "era:be-flood-babel|Aram (Syria — Shem)": ["intertest-damascus.jpg"],
    "era:be-flood-babel|Canaan (Ham)": ["creation-patriarchs-canaan.jpg"],
    "era:be-flood-babel|Mizraim (Egypt — Ham)": ["church-history-arch-egyptian-pyramids.jpg"],
    "era:be-flood-babel|Cush (Upper Nile — Ham)": ["intertest-kush-meroe.jpg"],
    "era:be-flood-babel|Gomer & Tubal (Anatolia — Japheth)": ["scythian-cimmerian-steppe-riders.jpg"],
    "era:be-flood-babel|Madai (Media — Japheth)": ["early-church-media.jpg"],
    "era:be-flood-babel|Javan (Greece — Japheth)": ["church-history-arch-mycenae.jpg"],
    "era:be-flood-babel|Tarshish (Western Mediterranean — Japheth)": ["creation-patriarchs-tarshish.jpg"],
    "bt-wk-era-0|Aboriginal Tasmanians": ["creation-patriarchs-tasmanians.jpg"],
    "bt-wk-era-0|Afanasevo": ["creation-patriarchs-afanasevo.jpg"],
    "bt-wk-era-0|Ainu": ["intertest-ainu-ceremony.jpg"],
    "bt-wk-era-0|Austronesians": ["creation-patriarchs-austronesians.jpg"],
    "bt-wk-era-0|Bantu": ["creation-patriarchs-bantu.jpg"],
    "bt-wk-era-0|Dapenkeng Culture": ["creation-patriarchs-dapenkeng.jpg"],
    "bt-wk-era-0|Dravidians": ["intertest-adichanallur.jpg"],
    "bt-wk-era-0|Elam": ["church-history-arch-elam.jpg"],
    "bt-wk-era-0|Hurrian Kingdoms": ["creation-patriarchs-hurrians.jpg"],
    "bt-wk-era-0|Indus Valley Civilization": ["creation-patriarchs-indus.jpg"],
    "bt-wk-era-0|Jomon Japan": ["creation-patriarchs-jomon.jpg"],
    "bt-wk-era-0|Kerma": ["creation-patriarchs-kerma.jpg"],
    "bt-wk-era-0|Khoisan": ["intertest-san-rock-paintings.jpg"],
    "bt-wk-era-0|Minoan Crete": ["creation-patriarchs-minoan.jpg"],
    "bt-wk-era-0|Namazga": ["creation-patriarchs-namazga.jpg"],
    "bt-wk-era-0|Norte Chico (Caral)": ["creation-patriarchs-caral.jpg"],
    "bt-wk-era-0|Old Kingdom Egypt": ["church-history-arch-egyptian-pyramids.jpg"],
    "bt-wk-era-0|Semites": ["creation-patriarchs-semites.jpg"],
    "bt-wk-era-0|Sumer & Ur": ["creation-patriarchs-standard-ur.jpg"],
    "bt-wk-era-0|Valdivia": ["creation-patriarchs-valdivia.jpg"],
    "bt-wk-era-0|Yamnaya culture": ["creation-patriarchs-yamnaya.jpg"],
    "bgc:nineveh-library": ["creation-patriarchs-gilgamesh.jpg"],
    "bgc:babylon-enuma": ["creation-patriarchs-enuma-elish.jpg"],
    "bgc:nippur": ["creation-patriarchs-nippur.jpg"],
    "bgc:shuruppak": ["creation-patriarchs-shuruppak.jpg"],
    "bgc:uruk": ["creation-patriarchs-uruk.jpg"],
    "bgc:eridu": ["creation-patriarchs-sumerian-king-list.jpg"],
    "bgc:ziggurat-ur": ["creation-patriarchs-ziggurat-ur.jpg"],
    "bgc:nisir": ["creation-patriarchs-nisir.jpg"],
    "bgc:ararat": ["noahs-ark-ararat.jpg"],
    "bgc:haran": ["creation-patriarchs-harran.jpg"],
    "bgc:mari": ["creation-patriarchs-mari.jpg"],
    "bgc:nuzi": ["creation-patriarchs-nuzi.jpg"],
    "bgc:shechem": ["creation-patriarchs-shechem.jpg"],
    "bgc:beersheba": ["creation-patriarchs-beersheba.jpg"],
    "bgc:babylon-hammurabi": ["creation-patriarchs-hammurabi.jpg"],
    "bgc:susa": ["creation-patriarchs-hammurabi.jpg"],
    "bgc-shape:bgc-genesis-context|sumer": ["creation-patriarchs-standard-ur.jpg"],
    "bgc-shape:bgc-genesis-context|akkad": ["creation-patriarchs-akkad.jpg"],
    "bgc-shape:bgc-genesis-context|mari-upper": ["creation-patriarchs-mari.jpg"],
    "bgc-shape:bgc-genesis-context|old-babylon": ["creation-patriarchs-hammurabi.jpg"],
    "bgc-shape:bgc-genesis-context|canaan": ["creation-patriarchs-canaan.jpg"],
    "bcf:preflood-canopy": ["creation-patriarchs-preflood.jpg"],
    "bcf:mid-atlantic-ridge": ["creation-patriarchs-mid-atlantic.jpg"],
    "bcf:grand-canyon": ["creation-patriarchs-grand-canyon.jpg"],
    "bcf:mount-st-helens": ["creation-patriarchs-st-helens.jpg"],
    "bcf:joggins-polystrate": ["creation-patriarchs-joggins.jpg"],
    "bcf:everest-marine": ["creation-patriarchs-everest.jpg"],
    "bcf:siberian-mammoths": ["creation-patriarchs-mammoth.jpg"],
    "bcf:flood-legends": ["creation-patriarchs-flood-legends.jpg"],
    "bcf:fossil-graveyards": ["creation-patriarchs-green-river.jpg"],
    "era:be-patriarchs|Haran (Padan-Aram)": ["creation-patriarchs-harran.jpg"],
    "era:be-patriarchs|Shechem": ["creation-patriarchs-shechem.jpg"],
    "era:be-patriarchs|Dan": ["creation-patriarchs-dan.jpg"],
    "era:be-patriarchs|Beersheba": ["creation-patriarchs-beersheba.jpg"],
    "era:be-patriarchs|Gerar": ["creation-patriarchs-gerar.jpg"],
    "era:be-patriarchs|Goshen": ["creation-patriarchs-goshen.jpg"],
    "era:be-sodom|Tall el-Hammam (northern proposal)": ["creation-patriarchs-tall-hammam.jpg"],
    "era:be-sodom|Numeira (southern proposal)": ["creation-patriarchs-numeira.jpg"],
    "era:be-sodom|Zoar": ["creation-patriarchs-zoar.jpg"],
    "era:be-sodom|Hebron (Abraham intercedes)": ["creation-patriarchs-abraham-intercedes.jpg"],
    "era:be-sodom|Valley of Siddim (battle of the kings)": ["creation-patriarchs-siddim.jpg"],
    "era:be-sodom|Lot's flight from Sodom": ["creation-patriarchs-lot-flight.jpg"],
    "era:be-shur-havilah|Beer-lahai-roi (Hagar and the angel)": ["creation-patriarchs-hagar.jpg"],
    "era:be-shur-havilah|Gerar": ["creation-patriarchs-gerar.jpg"],
    "era:be-shur-havilah|Wilderness of Shur": ["creation-patriarchs-shur.jpg"],
    "era:be-shur-havilah|Marah": ["creation-patriarchs-marah.jpg"],
    "era:be-shur-havilah|Havilah": ["creation-patriarchs-havilah.jpg"],
    "era:be-shur-havilah|Amalekite territory (Saul's campaign)": ["creation-patriarchs-amalek.jpg"],
    "era:be-shur-havilah|Telaim": ["creation-patriarchs-telaim.jpg"],
    "bt-terr-patriarchs|Old / Middle Kingdom Egypt & Goshen": ["creation-patriarchs-middle-kingdom.jpg"],
    "bt-terr-patriarchs|Land of Canaan (Canaanite City-States)": ["creation-patriarchs-canaan.jpg"],
    "bt-terr-patriarchs|Amorite Kingdoms": ["creation-patriarchs-amorites.jpg"],
    "bt-terr-patriarchs|Hittite Anatolia": ["creation-patriarchs-hittites.jpg"],
    "bt-terr-patriarchs|Aram-Naharaim (Haran / Paddan-aram)": ["creation-patriarchs-rebekah.jpg"],
    "bt-terr-patriarchs|Mesopotamia (Ur & Babylon)": ["creation-patriarchs-ziggurat-ur.jpg"],
    "bt-wk-era-1|Afanasevo": ["creation-patriarchs-afanasevo.jpg"],
    "bt-wk-era-1|Ainu": ["intertest-ainu-ceremony.jpg"],
    "bt-wk-era-1|Anatolian tribes": ["creation-patriarchs-anatolia.jpg"],
    "bt-wk-era-1|Andronovo": ["creation-patriarchs-andronovo.jpg"],
    "bt-wk-era-1|Austronesians": ["creation-patriarchs-austronesians.jpg"],
    "bt-wk-era-1|Bantu": ["creation-patriarchs-bantu.jpg"],
    "bt-wk-era-1|Beaker": ["creation-patriarchs-beaker.jpg"],
    "bt-wk-era-1|Canaan": ["creation-patriarchs-canaan.jpg"],
    "bt-wk-era-1|Catacomb culture": ["creation-patriarchs-catacomb.jpg"],
    "bt-wk-era-1|Chinchorro culture": ["creation-patriarchs-chinchorro.jpg"],
    "bt-wk-era-1|Dapenkeng Culture": ["creation-patriarchs-dapenkeng.jpg"],
    "bt-wk-era-1|Dravidians": ["intertest-adichanallur.jpg"],
    "bt-wk-era-1|Elam": ["church-history-arch-elam.jpg"],
    "bt-wk-era-1|Hittites": ["creation-patriarchs-hittites.jpg"],
    "bt-wk-era-1|Hurrian Kingdoms": ["creation-patriarchs-hurrians.jpg"],
    "bt-wk-era-1|Indus Valley Civilization": ["creation-patriarchs-indus.jpg"],
    "bt-wk-era-1|Jomon Japan": ["creation-patriarchs-jomon.jpg"],
    "bt-wk-era-1|Kerma": ["creation-patriarchs-kerma.jpg"],
    "bt-wk-era-1|Khoisan": ["intertest-san-rock-paintings.jpg"],
    "bt-wk-era-1|Koreans": ["creation-patriarchs-korea.jpg"],
    "bt-wk-era-1|Middle Kingdom Egypt": ["creation-patriarchs-middle-kingdom.jpg"],
    "bt-wk-era-1|Minoan Crete": ["creation-patriarchs-minoan.jpg"],
    "bt-wk-era-1|Namazga": ["creation-patriarchs-namazga.jpg"],
    "bt-wk-era-1|Norte Chico (Caral)": ["creation-patriarchs-caral.jpg"],
    "bt-wk-era-1|Oxus": ["creation-patriarchs-oxus.jpg"],
    "bt-wk-era-1|Semites": ["creation-patriarchs-semites.jpg"],
    "bt-wk-era-1|Sintashta": ["creation-patriarchs-sintashta.jpg"],
    "bt-wk-era-1|Sumer & Ur III": ["creation-patriarchs-ur-iii.jpg"],
    "bt-wk-era-1|Thai": ["intertest-tai-dai.jpg"],
    "bt-wk-era-1|Tibeto-Burmanese": ["intertest-zhangzhung-kailash.jpg"],
    "bt-wk-era-1|Valdivia": ["creation-patriarchs-valdivia.jpg"],
    "bt-wk-era-1|Xia Dynasty China": ["creation-patriarchs-xia.jpg"],
    "bt-wk-era-1|Únětice": ["creation-patriarchs-unetice.jpg"],
    "bej:abraham-egypt": ["church-history-arch-abram-egypt.jpg"],
    "bej:hyksos-arrive": ["creation-patriarchs-hyksos.jpg"],
    "bej:haran": ["creation-patriarchs-jacob-harran.jpg"],
    "bej:thebes-17": ["creation-patriarchs-thebes.jpg"],
    "bej:famine": ["church-history-arch-joseph-granaries.jpg"],
    "bej:goshen-settle": ["creation-patriarchs-jacob-egypt.jpg"],
    "bej:horseshoe-pin": ["creation-patriarchs-delta-houses.jpg"],
    "bej:jacob-dies": ["creation-patriarchs-jacob-dies.jpg"],
    "bej:joseph-dies": ["creation-patriarchs-joseph-dies.jpg"],
    "bej:hyksos-expelled": ["creation-patriarchs-ahmos.jpg"],
    "bej-shape:bej-joseph-hyksos|hyksos-north": ["creation-patriarchs-hyksos.jpg"],
    "bej-shape:bej-joseph-hyksos|thebes-south": ["creation-patriarchs-thebes.jpg"],
    "bej-shape:bej-joseph-hyksos|goshen": ["creation-patriarchs-jacob-egypt.jpg"],
    "bej-shape:bej-joseph-hyksos|horseshoe": ["creation-patriarchs-delta-houses.jpg"],
    "bjb:sabeans": ["creation-patriarchs-job-messengers.jpg"],
    "bjb:chaldeans": ["creation-patriarchs-job-messengers.jpg"],
    "bjb:teman": ["creation-patriarchs-edom.jpg"],
    "bjb:shuah": ["creation-patriarchs-syrian-desert.jpg"],
    "bjb:naamah": ["creation-patriarchs-negev.jpg"],
    "bjb:buz": ["creation-patriarchs-hauran.jpg"],
    "bjb:behemoth": ["creation-patriarchs-behemoth.jpg"],
    "ba-jrn-jacob|1. Beersheba (Departure)": ["creation-patriarchs-beersheba.jpg"],
    "ba-jrn-jacob|2. Bethel (Jacob's Ladder)": ["jacobs-ladder-bethel.jpg"],
    "ba-jrn-jacob|3. Haran / Paddan-aram (20 Years)": ["creation-patriarchs-jacob-harran.jpg"],
    "ba-jrn-jacob|4. Crossing the Euphrates": ["intertest-carchemish-euphrates.jpg"],
    "ba-jrn-jacob|5. Mizpah / Galeed (Gilead)": ["creation-patriarchs-galeed.jpg"],
    "ba-jrn-jacob|6. Mahanaim (Two Camps)": ["creation-patriarchs-mahanaim.jpg"],
    "ba-jrn-jacob|7. Peniel at the Jabbok Ford": ["jacob-wrestling-angel-peniel.jpg"],
    "ba-jrn-jacob|8. Reconciliation with Esau": ["creation-patriarchs-esau.jpg"],
    "ba-jrn-jacob|9. Succoth": ["creation-patriarchs-succoth.jpg"],
    "ba-jrn-jacob|10. Shechem (Parcel of Land)": ["creation-patriarchs-shechem.jpg"],
    "ba-jrn-jacob|11. Return to Bethel": ["creation-patriarchs-bethel-return.jpg"],
    "ba-jrn-jacob|12. Bethlehem (Rachel's Tomb) & Hebron": ["creation-patriarchs-rachel-tomb.jpg"],
    "ba-archaeology|Dead Sea Scrolls (Qumran Caves)": ["dead-sea-scrolls-qumran-jar-caves.jpg"],
    "ba-manuscripts|Qumran Great Isaiah Scroll (1QIsa-a)": ["dead-sea-scrolls-qumran-jar-caves.jpg"],
    // GS-345: Church History, Archaeology, Languages & Manuscripts.
    "bch:antioch-ignatius": ["church-history-arch-ignatius.jpg"],
    "bch:smyrna-polycarp": ["smyrna-polycarp-roman-arena.jpg"],
    "bch:rome-justin": ["church-history-arch-justin-martyr.jpg"],
    "bch:lyon-irenaeus": ["church-history-arch-irenaeus.jpg"],
    "bch:carthage-tertullian-cyprian": ["church-history-arch-tertullian.jpg"],
    "bch:alexandria-canon": ["church-history-arch-athanasius.jpg"],
    "bch:antony-monasticism": ["church-history-arch-antony.jpg"],
    "bch:milan-edict": ["church-history-arch-edict-of-milan.jpg"],
    "bch:constantinople-council": ["church-history-arch-council-constantinople.jpg"],
    "bch:bethlehem-jerome": ["church-history-arch-jerome.jpg"],
    "bch:hippo-augustine": ["church-history-arch-augustine.jpg"],
    "bch:carthage-pelagian": ["church-history-arch-carthage-basilica.jpg"],
    "bch:chalcedon-council": ["church-history-arch-chalcedon.jpg"],
    "bch:armagh-patrick": ["church-history-arch-patrick.jpg"],
    "bch:gregory-canterbury": ["early-church-gregory-rome.jpg"],
    "bch:early-christian-world": ["church-history-arch-early-christian-catacombs.jpg"],
    "bch:celtic-britain-ireland": ["church-history-arch-glendalough.jpg"],
    "bch:fulda-boniface": ["church-history-arch-boniface.jpg"],
    "bch:aachen-charlemagne": ["early-church-aachen.jpg"],
    "bch:winchester-alfred": ["church-history-arch-alfred.jpg"],
    "bch:great-schism": ["early-church-hagia-sophia.jpg"],
    "bch:anselm-bernard-francis": ["church-history-arch-francis.jpg"],
    "bch:paris-aquinas": ["church-history-arch-aquinas.jpg"],
    "bch:avignon-schism": ["church-history-arch-avignon.jpg"],
    "bch:prague-hus": ["church-history-arch-hus-preaching.jpg"],
    "bch:constance-hus": ["church-history-arch-hus-constance.jpg"],
    "bch:florence-savonarola": ["church-history-arch-savonarola.jpg"],
    "bch:basel-erasmus": ["church-history-arch-erasmus.jpg"],
    "bch:medieval-christendom": ["early-church-medieval-christendom.jpg"],
    "bch:british-isles-medieval": ["church-history-arch-book-of-kells.jpg"],
    "bch:crusades-conflicts-lands": ["church-history-arch-crusader-kingdoms.jpg"],
    "bch:worms-diet": ["church-history-arch-diet-of-worms.jpg"],
    "bch:zurich-zwingli": ["church-history-arch-zwingli.jpg"],
    "bch:vilvoorde-tyndale": ["wycliffe-tyndale-bible-translation.jpg"],
    "bch:geneva-calvin": ["church-history-arch-calvin.jpg"],
    "bch:oxford-martyrs": ["church-history-arch-oxford-martyrs.jpg"],
    "bch:edinburgh-knox": ["church-history-arch-john-knox.jpg"],
    "bch:huguenots-nantes": ["church-history-arch-huguenots.jpg"],
    "bch:thirty-years-war": ["church-history-arch-peace-of-westphalia.jpg"],
    "bch:bedford-bunyan": ["church-history-arch-john-bunyan.jpg"],
    "bch:wesley-newton-brainerd": ["church-history-arch-john-wesley.jpg"],
    "bch:serampore-carey": ["church-history-arch-william-carey.jpg"],
    "bch:burma-judson": ["church-history-arch-adoniram-judson.jpg"],
    "bch:livingstone-africa": ["church-history-arch-david-livingstone.jpg"],
    "bch:china-taylor": ["church-history-arch-hudson-taylor.jpg"],
    "bch:london-spurgeon": ["church-history-arch-charles-spurgeon.jpg"],
    "bch:reformation-europe": ["church-history-arch-reformation-wall.jpg"],
    "bch:atlantic-awakening": ["great-awakening-open-air-preaching.jpg"],
    "bam:jamestown": ["church-history-arch-jamestown.jpg"],
    "bam:boston": ["church-history-arch-massachusetts-bay.jpg"],
    "bam:providence": ["church-history-arch-roger-williams.jpg"],
    "bam:northampton": ["church-history-arch-jonathan-edwards.jpg"],
    "bam:black-robe": ["colonial-pastors-preaching-liberty.jpg"],
    "bam:cane-ridge": ["church-history-arch-cane-ridge.jpg"],
    "bam:haystack": ["church-history-arch-haystack.jpg"],
    "bam:nez-perce-delegation": ["church-history-arch-nez-perce-delegation.jpg"],
    "bam:jason-lee": ["church-history-arch-jason-lee.jpg"],
    "bam:whitman": ["church-history-arch-whitman-mission.jpg"],
    "bam:spalding": ["church-history-arch-lapwai-printing.jpg"],
    "bam:moody": ["church-history-arch-moody.jpg"],
    "bla:jerusalem": ["solomon-wisdom-judgment-court.jpg"],
    "bla:constantinople": ["church-history-arch-justinian.jpg"],
    "bla:winchester": ["church-history-arch-alfred-law.jpg"],
    "bla:runnymede": ["magna-carta-runnymede.jpg"],
    "bla:geneva": ["church-history-arch-calvin.jpg"],
    "bla:scotland": ["lex-rex-law-is-king-1644.jpg"],
    "bla:leiden": ["church-history-arch-leiden-pilgrims.jpg"],
    "bla:oxford": ["church-history-arch-blackstone.jpg"],
    "bla:hartford": ["church-history-arch-fundamental-orders.jpg"],
    "bla:boston": ["church-history-arch-body-of-liberties.jpg"],
    "bla:harvard": ["church-history-arch-harvard-law.jpg"],
    "bla:holmes": ["church-history-arch-holmes.jpg"],
    "bch:azusa-street": ["church-history-arch-azusa.jpg"],
    "bch:edinburgh-1910": ["church-history-arch-edinburgh-1910.jpg"],
    "bch:barmen-bonhoeffer": ["church-history-arch-bonhoeffer.jpg"],
    "bch:israel-1948": ["church-history-arch-israel-1948.jpg"],
    "bch:billy-graham": ["church-history-arch-billy-graham.jpg"],
    "bch:wycliffe-translators": ["church-history-arch-wycliffe-translators.jpg"],
    "bch:china-house-church": ["church-history-arch-chinese-church.jpg"],
    "bch:seoul-korea": ["church-history-arch-korean-church.jpg"],
    "bch:africa-growth": ["church-history-arch-african-church.jpg"],
    "bch:latin-america-growth": ["church-history-arch-latin-american-church.jpg"],
    "bch:africa-christianity": ["church-history-arch-african-church-nairobi.jpg"],
    "bch:latin-america-christianity": ["church-history-arch-latin-american-congregation.jpg"],
    "ba-archaeology|Tel Dan Stele ('House of David')": ["church-history-arch-tel-dan.jpg"],
    "ba-archaeology|Mesha Stele (Moabite Stone)": ["church-history-arch-mesha.jpg"],
    "ba-archaeology|Cyrus Cylinder": ["church-history-arch-cyrus-cylinder.jpg"],
    "ba-archaeology|Hezekiah's Tunnel & Siloam Inscription": ["church-history-arch-siloam-inscription.jpg"],
    "ba-archaeology|Pilate Stone": ["life-jesus-pilate-stone.jpg"],
    "ba-archaeology|Caiaphas Ossuary": ["life-jesus-caiaphas-ossuary.jpg"],
    "ba-archaeology|Merneptah Stele ('Israel Stele')": ["church-history-arch-merneptah.jpg"],
    "ba-archaeology|Lachish Letters (Ostraca)": ["church-history-arch-lachish-letters.jpg"],
    "ba-archaeology|Ketef Hinnom Silver Scrolls": ["church-history-arch-ketef-hinnom.jpg"],
    "ba-archaeology|Black Obelisk of Shalmaneser III": ["church-history-arch-black-obelisk.jpg"],
    "ba-archaeology|Taylor Prism of Sennacherib": ["church-history-arch-taylor-prism.jpg"],
    "ba-archaeology|Lachish Reliefs of Sennacherib": ["church-history-arch-lachish-reliefs.jpg"],
    "ba-archaeology|Nabonidus Cylinder (Belshazzar)": ["church-history-arch-nabonidus.jpg"],
    "ba-archaeology|King Hezekiah Royal Bulla": ["church-history-arch-hezekiah-bulla.jpg"],
    "ba-archaeology|Isaiah the Prophet Bulla": ["church-history-arch-isaiah-bulla.jpg"],
    "ba-archaeology|Pool of Siloam (Second Temple)": ["life-jesus-pool-of-siloam.jpg"],
    "ba-archaeology|Pool of Bethesda (Five Porticoes)": ["life-jesus-pool-of-bethesda.jpg"],
    "ba-archaeology|Capernaum Synagogue & Peter's House": ["life-jesus-capernaum-synagogue.jpg"],
    "ba-archaeology|Sea of Galilee 1st-Century Boat": ["church-history-arch-galilee-boat.jpg"],
    "ba-archaeology|Erastus Inscription": ["early-church-erastus-corinth.jpg"],
    "ba-archaeology|Gallio Inscription (Delphi)": ["early-church-gallio-delphi.jpg"],
    "ba-archaeology|Politarch Inscription (Thessalonica)": ["early-church-thessalonica-inscription.jpg"],
    "ba-archaeology|Sergius Paulus Inscriptions": ["church-history-arch-sergius-paulus.jpg"],
    "ba-archaeology|Temple Warning Inscription (Soreg)": ["church-history-arch-temple-warning.jpg"],
    "ba-archaeology|Megiddo Six-Chambered Solomonic Gate": ["church-history-arch-megiddo-gate.jpg"],
    "ba-archaeology|Gezer Calendar": ["church-history-arch-gezer-calendar.jpg"],
    "ba-archaeology|Khirbet Qeiyafa Ostracon": ["church-history-arch-qeiyafa.jpg"],
    "ba-archaeology|Deir Alla Balaam Inscription": ["church-history-arch-deir-alla.jpg"],
    "ba-archaeology|Jehoiachin Ration Tablets": ["church-history-arch-jehoiachin.jpg"],
    "ba-table-of-nations|Lineage of Shem (Semitic Peoples)": ["church-history-arch-table-of-nations.jpg"],
    "ba-table-of-nations|Lineage of Ham (Canaan, Egypt, Cush, Put)": ["church-history-arch-egyptian-pyramids.jpg"],
    "ba-table-of-nations|Lineage of Japheth (Mediterranean, Anatolia & North)": ["church-history-arch-mycenae.jpg"],
    "ba-table-of-nations|Arphaxad / Ur (Shem)": ["abraham-leaving-ur-caravan.jpg"],
    "ba-table-of-nations|Asshur / Assyria (Shem)": ["empire-assur-ziggurat-ruins.jpg"],
    "ba-table-of-nations|Elam / Susa (Shem)": ["church-history-arch-elam.jpg"],
    "ba-table-of-nations|Aram / Syria (Shem)": ["intertest-damascus.jpg"],
    "ba-table-of-nations|Mizraim / Egypt (Ham)": ["church-history-arch-egyptian-pyramids.jpg"],
    "ba-table-of-nations|Cush / Nubia (Ham)": ["intertest-kush-meroe.jpg"],
    "ba-table-of-nations|Canaan / Sidon to Gaza (Ham)": ["early-church-sidon.jpg"],
    "ba-table-of-nations|Put / Libya (Ham)": ["early-church-cyrene.jpg"],
    "ba-table-of-nations|Javan / Ionia & Greece (Japheth)": ["church-history-arch-mycenae.jpg"],
    "ba-table-of-nations|Kittim / Cyprus (Japheth)": ["church-history-arch-kition.jpg"],
    "ba-table-of-nations|Madai / Media (Japheth)": ["early-church-media.jpg"],
    "ba-table-of-nations|Gomer, Tubal & Meshech (Japheth)": ["scythian-cimmerian-steppe-riders.jpg"],
    "ba-natural-events|Destruction of Sodom & Gomorrah": ["sodom-gomorrah-judgment.jpg"],
    "ba-natural-events|Famine in Canaan (Abram goes to Egypt)": ["church-history-arch-abram-egypt.jpg"],
    "ba-natural-events|Famine in Gerar (Isaac)": ["church-history-arch-isaac-gerber.jpg"],
    "ba-natural-events|Seven-Year Nile Famine (Joseph in Egypt)": ["church-history-arch-joseph-granaries.jpg"],
    "ba-natural-events|Plague 1–3: Nile Blood, Frogs & Gnats": ["plague-01-nile-blood.jpg"],
    "ba-natural-events|Plague 4–6: Flies, Livestock Pestilence & Boils": ["plague-05-livestock-egypt.jpg"],
    "ba-natural-events|Plague 7–8: Fiery Hailstorm & Locust Swarm": ["plague-08-locusts-egypt.jpg"],
    "ba-natural-events|Plague 9–10: Three Days of Darkness & Passover": ["plague-09-three-days-darkness.jpg"],
    "ba-natural-events|Mount Sinai Quake & Theophany": ["mount-sinai-ten-commandments.jpg"],
    "ba-natural-events|Jordan River Dammed at Adam (Landslide)": ["crossing-jordan-ark-gilgal.jpg"],
    "ba-natural-events|Walls of Jericho Collapse": ["jericho-walls-falling.jpg"],
    "ba-natural-events|Beth-Horon Hailstorm & Joshua's Long Day": ["joshua-sun-stand-still-gibeon.jpg"],
    "ba-natural-events|Famine in Bethlehem (Book of Ruth)": ["ruth-and-naomi-bethlehem-fields.jpg"],
    "ba-natural-events|Plague of the Philistine Cities (Ark Captivity)": ["church-history-arch-philistine-ark.jpg"],
    "ba-natural-events|Michmash Earthquake (Jonathan's Raid)": ["church-history-arch-michmash.jpg"],
    "ba-natural-events|Three-Year Famine in David's Reign": ["church-history-arch-david-famine.jpg"],
    "ba-natural-events|Three-and-a-Half-Year Drought of Elijah": ["elijah-brook-cherith-ravens.jpg"],
    "ba-natural-events|Samaria Siege Famine": ["church-history-arch-samaria-famine.jpg"],
    "ba-natural-events|Assyrian Bur-Sagale Total Solar Eclipse": ["church-history-arch-solar-eclipse.jpg"],
    "ba-natural-events|Amos's Great Earthquake (Uzziah's Reign)": ["church-history-arch-amos-earthquake.jpg"],
    "ba-natural-events|Hezekiah's Sundial Shadow Reversal": ["church-history-arch-hezekiah-sundial.jpg"],
    "ba-natural-events|Pestilence in Sennacherib's Camp": ["hezekiah-sennacherib-jerusalem.jpg"],
    "ba-natural-events|Babylonian Siege Famine of Jerusalem": ["jeremiah-weeping-jerusalem-586bc.jpg"],
    "ba-natural-events|Judean Earthquake of 31 BC (Herod's Reign)": ["church-history-arch-qumran-earthquake.jpg"],
    "ba-natural-events|Crucifixion Darkness & Jerusalem Earthquake (AD 31 / AD 33)": ["calvary-three-crosses-golgotha.jpg"],
    "ba-natural-events|Famine Under Emperor Claudius (Agabus)": ["church-history-arch-claudius-famine.jpg"],
    "ba-natural-events|Philippi Prison Earthquake": ["paul-silas-philippi-prison-earthquake.jpg"],
    "ba-natural-events|Laodicea & Colossae Earthquake (AD 60)": ["laodicea-lukewarm-aqueduct-ruins.jpg"],
    "ba-early-church|First Council of Nicaea": ["council-of-nicaea-ad325.jpg"],
    "ba-early-church|First Council of Constantinople": ["church-history-arch-council-constantinople.jpg"],
    "ba-early-church|Council of Ephesus": ["church-history-arch-council-ephesus.jpg"],
    "ba-early-church|Council of Chalcedon": ["church-history-arch-chalcedon.jpg"],
    "ba-early-church|Council of Carthage (NT Canon)": ["church-history-arch-carthage-basilica.jpg"],
    "ba-early-church|Rome (Clement & Early Martyrs)": ["church-history-arch-clement-rome.jpg"],
    "ba-early-church|Antioch (Ignatius & John Chrysostom)": ["church-history-arch-ignatius.jpg"],
    "ba-early-church|Alexandria (Athanasius, Clement & Origen)": ["church-history-arch-athanasius.jpg"],
    "ba-early-church|Smyrna (Martyrdom of Polycarp)": ["smyrna-polycarp-roman-arena.jpg"],
    "ba-early-church|Lyon, Gaul (Irenaeus)": ["church-history-arch-irenaeus.jpg"],
    "ba-early-church|Carthage (Tertullian & Cyprian)": ["church-history-arch-tertullian.jpg"],
    "ba-early-church|Hippo Regius (Augustine)": ["church-history-arch-augustine.jpg"],
    "ba-early-church|Bethlehem (Jerome & the Latin Vulgate)": ["church-history-arch-jerome.jpg"],
    "ba-early-church|Caesarea Maritima (Origen & Eusebius)": ["empire-caesarea-maritima-ruins.jpg"],
    "ba-early-church|Milan (Edict of Milan & Ambrose)": ["church-history-arch-edict-of-milan.jpg"],
    "ba-early-church|Edessa (Syriac Church & Peshitta)": ["church-history-arch-edessa-peshitta.jpg"],
    "ba-early-church|Vagharshapat, Armenia (First Christian Nation)": ["church-history-arch-etchmiadzin.jpg"],
    "ba-early-church|Aksum, Ethiopia (Ezana & Frumentius)": ["church-history-arch-aksum-christian.jpg"],
    "ba-early-church|Muziris / Malabar Coast, India (St. Thomas)": ["church-history-arch-malabar-church.jpg"],
    "ba-early-church|Cappadocia (Basil, Gregory of Nazianzus & Nyssa)": ["church-history-arch-cappadocian-fathers.jpg"],
    "ba-manuscripts|Rylands Library Papyrus P52": ["church-history-arch-p52.jpg"],
    "ba-manuscripts|Oxyrhynchus Papyri (P1, P13, P15, P115+)": ["church-history-arch-oxyrynchus.jpg"],
    "ba-manuscripts|Chester Beatty Papyri (P45, P46, P47)": ["church-history-arch-chester-beatty.jpg"],
    "ba-manuscripts|Bodmer Papyri (P66 & P75)": ["church-history-arch-bodmer.jpg"],
    "ba-manuscripts|Codex Sinaiticus (Aleph / 01)": ["church-history-arch-sinaiticus.jpg"],
    "ba-manuscripts|Codex Vaticanus (B / 03)": ["church-history-arch-vaticanus.jpg"],
    "ba-manuscripts|Codex Alexandrinus (A / 02)": ["church-history-arch-alexandrinus.jpg"],
    "ba-manuscripts|En-Gedi Leviticus Scroll": ["church-history-arch-en-gedi.jpg"],
    "ba-manuscripts|Nash Papyrus": ["church-history-arch-nash.jpg"],
    "ba-manuscripts|Aleppo Codex (Keter Aram Tzova)": ["church-history-arch-aleppo.jpg"],
    "ba-manuscripts|Leningrad Codex (B19A)": ["church-history-arch-leningrad.jpg"],
    "ba-manuscripts|Cairo Geniza Biblical Fragments": ["church-history-arch-cairo-geniza.jpg"],
    "ba-manuscripts|Codex Bezae Cantabrigiensis (D / 05)": ["church-history-arch-bezae.jpg"],
    // GS-344: Early Church & Revelation (AD 30 – AD 100).
    "era:be-apostles|Damascus": ["road-to-damascus-paul.jpg"],
    "era:be-apostles|Samaria": ["early-church-philip-samaria.jpg"],
    "era:be-apostles|Azotus (Ashdod)": ["early-church-ashdod.jpg"],
    "era:be-apostles|Lydda": ["early-church-aeneas-lydda.jpg"],
    "era:be-apostles|Joppa": ["early-church-tabitha-joppa.jpg"],
    "era:be-apostles|Antioch (Syria)": ["early-church-antioch-church.jpg"],
    "era:be-paul|Jerusalem": ["stephen-first-martyr-jerusalem.jpg"],
    "era:be-paul|Arabia (Nabataea)": ["intertest-nabataean-petra.jpg"],
    "era:be-paul|Tarsus": ["early-church-tarsus-roman-road.jpg"],
    "era:be-paul|Antioch (Syria)": ["early-church-antioch-church.jpg"],
    "era:be-paul|Seleucia": ["early-church-seleucia-pieria.jpg"],
    "era:be-paul|Salamis (Cyprus)": ["early-church-salamis-cyprus.jpg"],
    "era:be-paul|Paphos (Cyprus)": ["early-church-paphos-elymas.jpg"],
    "era:be-paul|Perga": ["early-church-perga.jpg"],
    "era:be-paul|Pisidian Antioch": ["early-church-pisidian-antioch.jpg"],
    "era:be-paul|Iconium": ["early-church-iconium.jpg"],
    "era:be-paul|Lystra": ["early-church-lystra.jpg"],
    "era:be-paul|Derbe": ["early-church-derbe.jpg"],
    "era:be-paul|Attalia": ["early-church-attalia.jpg"],
    "era:be-paul|Troas": ["early-church-troas.jpg"],
    "era:be-paul|Thessalonica": ["early-church-thessalonica-inscription.jpg"],
    "era:be-paul|Berea": ["early-church-berea.jpg"],
    "era:be-paul|Ephesus": ["early-church-ephesus-paul-preaching.jpg"],
    "era:be-paul|Miletus": ["early-church-miletus.jpg"],
    "era:be-paul|Tyre": ["empire-tyre-causeway-ruins.jpg"],
    "era:be-paul|Caesarea": ["empire-caesarea-maritima-ruins.jpg"],
    "era:be-paul|Sidon": ["early-church-sidon.jpg"],
    "era:be-paul|Myra": ["early-church-myra.jpg"],
    "era:be-paul|Fair Havens (Crete)": ["early-church-fair-havens.jpg"],
    "era:be-paul|Syracuse": ["early-church-syracuse.jpg"],
    "era:be-paul|Puteoli": ["early-church-puteoli.jpg"],
    "era:be-pentecost|Parthia": ["intertest-parthian-cataphract.jpg"],
    "era:be-pentecost|Media": ["early-church-media.jpg"],
    "era:be-pentecost|Elam": ["empire-susa-palace-darius-ruins.jpg"],
    "era:be-pentecost|Mesopotamia": ["intertest-euphrates-babylonia.jpg"],
    "era:be-pentecost|Judea": ["life-jesus-judean-hills.jpg"],
    "era:be-pentecost|Cappadocia": ["early-church-cappadocia.jpg"],
    "era:be-pentecost|Pontus": ["early-church-pontus.jpg"],
    "era:be-pentecost|Asia": ["early-church-ephesus-paul-preaching.jpg"],
    "era:be-pentecost|Phrygia": ["early-church-phrygia.jpg"],
    "era:be-pentecost|Pamphylia": ["early-church-pamphylia.jpg"],
    "era:be-pentecost|Egypt": ["intertest-alexandria-pharos.jpg"],
    "era:be-pentecost|Libya near Cyrene": ["early-church-cyrene.jpg"],
    "era:be-pentecost|Rome": ["intertest-roman-forum.jpg"],
    "era:be-pentecost|Crete": ["early-church-crete-gortyn.jpg"],
    "era:be-pentecost|Arabia": ["intertest-nabataean-petra.jpg"],
    "era:be-bible-books|Mount Sinai & Plains of Moab (Pentateuch)": ["ten-commandments-mount-sinai.jpg"],
    "era:be-bible-books|Anathoth & Egypt (Jeremiah & Lamentations)": ["jeremiah-weeping-jerusalem-586bc.jpg"],
    "era:be-bible-books|Antioch of Syria (Galatians & Gospel of Matthew)": ["early-church-antioch-church.jpg"],
    "era:be-bible-books|Corinth (1 & 2 Thessalonians, Romans)": ["early-church-corinth.jpg"],
    "era:be-bible-books|Ephesus (1 Corinthians, Gospel & Letters of John)": ["early-church-john-writing.jpg"],
    "era:be-bible-books|Caesarea Maritima (Luke's Research)": ["early-church-luke-writing.jpg"],
    "bt-terr-roman|Roman Province of Judea": ["ancient-jerusalem-second-temple-model.jpg"],
    "bt-terr-roman|Roman Province of Syria": ["intertest-antioch-tyche.jpg"],
    "bt-terr-roman|Cilicia (Tarsus)": ["early-church-tarsus-roman-road.jpg"],
    "bt-terr-roman|Cyprus": ["early-church-paphos.jpg"],
    "bt-terr-roman|Roman Province of Galatia": ["early-church-galatia.jpg"],
    "bt-terr-roman|Roman Province of Asia (Seven Churches)": ["early-church-seven-churches.jpg"],
    "bt-terr-roman|Roman Province of Macedonia": ["intertest-pella-lion-hunt.jpg"],
    "bt-terr-roman|Roman Province of Achaia (Greece)": ["early-church-corinth.jpg"],
    "bt-terr-roman|Crete": ["early-church-crete-gortyn.jpg"],
    "bt-terr-roman|Italia (Rome)": ["intertest-roman-forum.jpg"],
    "bt-terr-roman|Roman Province of Egypt (Alexandria)": ["intertest-alexandria-pharos.jpg"],
    "bt-wk-era-6|Ainu": ["intertest-ainu-ceremony.jpg"],
    "bt-wk-era-6|Alans": ["early-church-alans.jpg"],
    "bt-wk-era-6|Arakan": ["intertest-arakan-coins.jpg"],
    "bt-wk-era-6|Armenia": ["life-jesus-armenia.jpg"],
    "bt-wk-era-6|Blemmyes": ["intertest-beja-shield.jpg"],
    "bt-wk-era-6|Boihaenum": ["life-jesus-boihaenum.jpg"],
    "bt-wk-era-6|Bosporan Kingdom": ["intertest-bosporan-panticapaeum.jpg"],
    "bt-wk-era-6|Copena": ["life-jesus-copena.jpg"],
    "bt-wk-era-6|Couture Complex": ["life-jesus-couture-complex.jpg"],
    "bt-wk-era-6|Curonians": ["intertest-curonian-apuole.jpg"],
    "bt-wk-era-6|Dacia": ["life-jesus-dacia.jpg"],
    "bt-wk-era-6|Dumnonii": ["life-jesus-dumnonii.jpg"],
    "bt-wk-era-6|Fourche Maline Culture": ["life-jesus-fourche-maline.jpg"],
    "bt-wk-era-6|Gaya": ["early-church-gaya.jpg"],
    "bt-wk-era-6|Glades Culture": ["intertest-glades-southern-florida-mask.jpg"],
    "bt-wk-era-6|Goodall Focus": ["life-jesus-goodall-focus.jpg"],
    "bt-wk-era-6|Guanches": ["intertest-guanches.jpg"],
    "bt-wk-era-6|Hadramaut": ["intertest-hadramaut-shabwa.jpg"],
    "bt-wk-era-6|Hainan": ["life-jesus-hainan.jpg"],
    "bt-wk-era-6|Han Dynasty China": ["intertest-han-pottery-manor.jpg"],
    "bt-wk-era-6|Himyarite Kingdom": ["life-jesus-himyar.jpg"],
    "bt-wk-era-6|Hopewell Culture": ["life-jesus-hopewell.jpg"],
    "bt-wk-era-6|Indian Kingdoms": ["life-jesus-indian-kingdoms.jpg"],
    "bt-wk-era-6|Kalinga": ["life-jesus-kalinga.jpg"],
    "bt-wk-era-6|Khoisan": ["intertest-san-rock-paintings.jpg"],
    "bt-wk-era-6|Kingdom of Aksum": ["life-jesus-aksum.jpg"],
    "bt-wk-era-6|Kingdom of Kush (Meroe)": ["intertest-kush-meroe.jpg"],
    "bt-wk-era-6|Koguryo": ["life-jesus-koguryo.jpg"],
    "bt-wk-era-6|Kushan Empire": ["early-church-kushan.jpg"],
    "bt-wk-era-6|Laurel complex": ["life-jesus-laurel-complex.jpg"],
    "bt-wk-era-6|Marksville Culture": ["life-jesus-marksville.jpg"],
    "bt-wk-era-6|Maya Civilization": ["intertest-maya-el-mirador.jpg"],
    "bt-wk-era-6|Mill Creek Culture": ["life-jesus-mill-creek.jpg"],
    "bt-wk-era-6|Miller": ["life-jesus-miller.jpg"],
    "bt-wk-era-6|Milograd culture": ["intertest-milograd-vessel.jpg"],
    "bt-wk-era-6|Moche Civilization": ["life-jesus-moche.jpg"],
    "bt-wk-era-6|Monte Albán": ["intertest-monte-alban.jpg"],
    "bt-wk-era-6|Nabataean Kingdom": ["intertest-nabataean-petra.jpg"],
    "bt-wk-era-6|Nazca Culture": ["life-jesus-nazca.jpg"],
    "bt-wk-era-6|Paekche": ["early-church-baekje.jpg"],
    "bt-wk-era-6|Paleo-Inuit": ["life-jesus-paleo-inuit.jpg"],
    "bt-wk-era-6|Pampas cultures": ["intertest-pampas-querandi.jpg"],
    "bt-wk-era-6|Parthian Empire": ["intertest-parthian-cataphract.jpg"],
    "bt-wk-era-6|Point Peninsula": ["life-jesus-point-peninsula.jpg"],
    "bt-wk-era-6|Pomeranian culture": ["intertest-pomeranian-face-urn.jpg"],
    "bt-wk-era-6|Porter": ["life-jesus-porter.jpg"],
    "bt-wk-era-6|Roman Empire": ["intertest-roman-forum.jpg"],
    "bt-wk-era-6|Saami": ["intertest-saami-lavvu.jpg"],
    "bt-wk-era-6|Saka Kingdom": ["life-jesus-saka.jpg"],
    "bt-wk-era-6|Satavahana Empire": ["life-jesus-satavahana.jpg"],
    "bt-wk-era-6|Saugeen Complex": ["life-jesus-saugeen.jpg"],
    "bt-wk-era-6|Scythians": ["intertest-scythian-pectoral.jpg"],
    "bt-wk-era-6|Silla": ["life-jesus-silla.jpg"],
    "bt-wk-era-6|Simhala": ["intertest-simhala-anuradhapura.jpg"],
    "bt-wk-era-6|Southern Xiongnu": ["early-church-southern-xiongnu.jpg"],
    "bt-wk-era-6|Suren Kingdom": ["life-jesus-suren.jpg"],
    "bt-wk-era-6|Swift Creek Culture": ["life-jesus-swift-creek.jpg"],
    "bt-wk-era-6|Teotihuacan": ["intertest-teotihuacan-moon.jpg"],
    "bt-wk-era-6|Yayoi": ["early-church-yayoi.jpg"],
    "bt-wk-era-6|Yueban": ["early-church-yueban.jpg"],
    "ba-jrn-peter|1. Jerusalem (Pentecost & Early Church)": ["pentecost-upper-room.jpg"],
    "ba-jrn-peter|2. Samaria (Confirming Philip's Mission)": ["early-church-philip-samaria.jpg"],
    "ba-jrn-peter|3. Lydda (Aeneas Healed)": ["early-church-aeneas-lydda.jpg"],
    "ba-jrn-peter|4. Joppa (Tabitha Raised & Sheet Vision)": ["early-church-peter-vision-joppa.jpg"],
    "ba-jrn-peter|5. Caesarea Maritima (Cornelius's Household)": ["peter-cornelius-caesarea-maritima.jpg"],
    "ba-jrn-peter|6. Jerusalem (Prison Escape & Council)": ["early-church-peter-prison.jpg"],
    "ba-jrn-peter|7. Antioch of Syria": ["early-church-antioch-church.jpg"],
    "ba-jrn-peter|8. Pontus & Galatia (1 Peter Audience)": ["early-church-pontus.jpg"],
    "ba-jrn-peter|9. Bithynia & Asia (1 Peter Audience)": ["early-church-bithynia.jpg"],
    "ba-jrn-peter|10. Corinth (Cephas Party Mentioned)": ["early-church-corinth.jpg"],
    "ba-jrn-peter|11. Rome ('Babylon' — 1 & 2 Peter, Martyrdom)": ["early-church-peter-martyrdom.jpg"],
    "bp-age-rome-divided|Roman Republic to Peak Imperial Rome": ["rome-cole-consummation-of-empire.jpg"],
    "bp-age-rome-divided|Rome (Capital of the Iron Monarchy)": ["empire-augustus-prima-porta-rome.jpg"],
    "bp-age-rome-divided|Pydna (Rome Defeats Greece)": ["early-church-pydna.jpg"],
    "bp-age-rome-divided|Jerusalem (Under Roman Rule)": ["intertest-pompey-jerusalem.jpg"],
    "bp-age-rome-divided|Constantinople (Eastern Capital)": ["early-church-constantinople.jpg"],
    "bp-age-rome-divided|10 Kingdoms of Western Rome & 3 Plucked-Up Arian Kingdoms": ["early-church-western-rome-fall.jpg"],
    "bp-age-rome-divided|Ravenna — Heruli Plucked Up (#1)": ["early-church-ravenna.jpg"],
    "bp-age-rome-divided|Carthage — Vandals Plucked Up (#2)": ["early-church-vandals-carthage.jpg"],
    "bp-age-rome-divided|Rome — Ostrogoths Driven Out (#3)": ["early-church-ostrogoths-rome.jpg"],
    "bp-age-rome-divided|Medieval Christendom after the Western Roman Empire": ["early-church-medieval-christendom.jpg"],
    "bp-age-rome-divided|Rome — Medieval Church Center": ["early-church-gregory-rome.jpg"],
    "bp-age-rome-divided|Aachen — Court of Charlemagne": ["early-church-aachen.jpg"],
    "bp-age-rome-divided|Constantinople — East–West Church Split": ["early-church-hagia-sophia.jpg"],
    "bp-roman-legions|Legio X Fretensis": ["early-church-legio-x-fretensis.jpg"],
    "bp-roman-legions|Legio XII Fulminata": ["early-church-legio-xii-fulminata.jpg"],
    "bp-roman-legions|Legio III Gallica": ["early-church-legio-iii-gallica.jpg"],
    "bp-roman-legions|Legio VI Ferrata": ["early-church-legio-vi-ferrata.jpg"],
    "bp-roman-legions|Legio XV Apollinaris": ["early-church-legio-xv-apollinaris.jpg"],
    "bp-roman-legions|Legio V Macedonica": ["early-church-legio-v-macedonica.jpg"],
    "bp-roman-legions|Legio III Cyrenaica": ["early-church-legio-iii-cyrenaica.jpg"],
    "bp-roman-legions|Legio XXII Deiotariana": ["early-church-legio-xxii-deiotariana.jpg"],
    "bgr:antioch-christians": ["early-church-antioch-church.jpg"],
    "bgr:caligula-statue": ["early-church-caligula.jpg"],
    "bgr:claudius-expulsion": ["early-church-claudius.jpg"],
    "bgr:gallio-delphi": ["early-church-gallio-delphi.jpg"],
    "bgr:erastus-corinth": ["early-church-erastus-corinth.jpg"],
    "bgr:ephesus-artemis": ["early-church-temple-artemis.jpg"],
    "bgr:caesarea-paul-trial": ["early-church-paul-agrippa.jpg"],
    "bgr:puteoli-landing": ["early-church-puteoli.jpg"],
    "bgr:rome-great-fire": ["early-church-great-fire-rome.jpg"],
    "bgr:mamertine-martyrdom": ["early-church-mamertine-prison.jpg"],
    "bgr:nero-four-emperors": ["early-church-nero-death.jpg"],
    "bgr:roman-empire": ["intertest-roman-forum.jpg"],
    "brc:rome-nero": ["early-church-great-fire-rome.jpg"],
    "brc:jerusalem": ["temple-burning-ad70.jpg"],
    "brc:pella": ["cestius-gallus-retreat-pella.jpg"],
    "brc:masada": ["masada-roman-ramp.jpg"],
    "brc:rome-flavian": ["early-church-arch-titus.jpg"],
    "brc:ephesus-sebastoi": ["early-church-sebastoi-ephesus.jpg"],
    "brc:asia-seven-churches": ["early-church-seven-churches.jpg"],
    "brc:imperial-cult-sphere": ["early-church-imperial-cult.jpg"],
    "ba-jrn-gospel-harmony|Phase 4: Early Judean Ministry & Cana": ["wedding-at-cana-water-to-wine.jpg"],
    "ba-jrn-gospel-harmony|Phase 9: Later Perean Ministry & Raising Lazarus": ["raising-of-lazarus-bethany.jpg"],
    "ba-jrn-gospel-harmony|Phase 11: Crucifixion & Resurrection": ["empty-tomb-resurrection-morning.jpg"],
    // GS-343: Life of Jesus (5 BC – AD 33).
    "bg:mount-beatitudes": ["sermon-on-the-mount-galilee.jpg"],
    "bg:nain-widow": ["life-jesus-raising-son-of-nain.jpg"],
    "bg:kursi-legion": ["life-jesus-gadarene-demoniac.jpg"],
    "bg:bethesda-pool": ["life-jesus-pool-of-bethesda.jpg"],
    "bg:caesarea-philippi": ["life-jesus-peters-confession.jpg"],
    "bg:siloam-blind": ["life-jesus-healing-man-born-blind.jpg"],
    "bg:jericho-bartimaeus": ["life-jesus-healing-blind-bartimaeus.jpg", "life-jesus-zacchaeus.jpg"],
    "bg:olives-parables": ["parable-ten-virgins.jpg", "parable-talents.jpg"],
    "bg:pw-bethany-anointing": ["life-jesus-anointing-at-bethany.jpg"],
    "bg:pw-olivet-discourse": ["life-jesus-tribute-penny.jpg", "life-jesus-olivet-discourse.jpg"],
    "bg:pw-caiaphas": ["life-jesus-caiaphas-trial.jpg"],
    "bg:pw-pilate": ["life-jesus-trial-before-pilate.jpg"],
    "era:be-miracles-jesus|Capernaum (Paralytic & Centurion's Servant)": ["life-jesus-paralytic-capernaum.jpg", "life-jesus-centurion.jpg"],
    "era:be-miracles-jesus|Nain (Raising the Widow's Son)": ["life-jesus-raising-son-of-nain.jpg"],
    "era:be-miracles-jesus|Gadara / Gerasa (Casting Out Legion)": ["life-jesus-gadarene-demoniac.jpg"],
    "era:be-miracles-jesus|Region of Tyre & Sidon (Canaanite Woman's Daughter)": ["life-jesus-canaanite-woman.jpg"],
    "era:be-miracles-jesus|Pool of Siloam, Jerusalem (Man Born Blind)": ["life-jesus-healing-man-born-blind.jpg"],
    "era:be-miracles-jesus|Jericho (Healing Blind Bartimaeus)": ["life-jesus-healing-blind-bartimaeus.jpg"],
    "era:be-jerusalem-3d|City of David": ["life-jesus-city-of-david.jpg"],
    "era:be-jerusalem-3d|Antonia Fortress": ["antonia-retaining-wall.jpg"],
    "era:be-jerusalem-3d|Pool of Siloam": ["life-jesus-pool-of-siloam.jpg"],
    "era:be-jerusalem-3d|Pool of Bethesda": ["life-jesus-pool-of-bethesda.jpg"],
    "era:be-jerusalem-3d|Kidron Valley": ["life-jesus-kidron-valley.jpg"],
    "bt-terr-jesus|Roman Province of Judea (Judea, Samaria & Idumea)": ["empire-caesarea-maritima-ruins.jpg"],
    "bt-terr-jesus|Galilee (Herod Antipas)": ["life-jesus-galilee-landscape.jpg"],
    "bt-terr-jesus|Perea (Herod Antipas)": ["life-jesus-machaerus.jpg"],
    "bt-terr-jesus|Iturea, Trachonitis & Gaulanitis (Philip)": ["intertest-gamla.jpg"],
    "bt-terr-jesus|The Decapolis": ["life-jesus-decapolis-gerasa.jpg"],
    "bt-terr-jesus|Phoenicia (Tyre & Sidon)": ["empire-tyre-causeway-ruins.jpg"],
    "bt-terr-jesus|Nabataean Kingdom": ["intertest-nabataean-petra.jpg"],
    "ba-jrn-gospel-harmony|Phase 1: Birth in Bethlehem": ["nativity-bethlehem-shepherds.jpg"],
    "ba-jrn-gospel-harmony|Phase 2: Flight to Egypt & Childhood in Nazareth": ["life-jesus-flight-into-egypt.jpg"],
    "ba-jrn-gospel-harmony|Phase 3: Baptism & Temptation": ["jesus-baptism-jordan.jpg", "life-jesus-temptation-in-wilderness.jpg"],
    "ba-jrn-gospel-harmony|Phase 5: Great Galilean Ministry I (Capernaum)": ["life-jesus-capernaum-synagogue.jpg"],
    "ba-jrn-gospel-harmony|Phase 6: Great Galilean Ministry II (Parables & 5,000)": ["feeding-five-thousand-galilee.jpg"],
    "ba-jrn-gospel-harmony|Phase 7: Northern Retirement (Tyre, Caesarea Philippi & Transfiguration)": ["transfiguration-mount-hermon.jpg"],
    "ba-jrn-gospel-harmony|Phase 8: Later Judean Ministry (Feast of Tabernacles)": ["life-jesus-healing-man-born-blind.jpg"],
    "ba-jrn-gospel-harmony|Phase 10: Passion Week in Jerusalem": ["triumphal-entry-palm-sunday.jpg"],
    "ba-jrn-gospel-harmony|Phase 12: 40 Days & Ascension (Mount of Olives)": ["ascension-mount-of-olives.jpg"],
    "bgr:rome-augustus": ["empire-augustus-prima-porta-rome.jpg"],
    "bgr:census-augustus": ["life-jesus-census-of-bethlehem.jpg"],
    "bgr:caesarea-maritima": ["empire-caesarea-maritima-ruins.jpg"],
    "bgr:masada": ["intertest-masada-northern-palace.jpg"],
    "bgr:herodium": ["intertest-herodium.jpg"],
    "bgr:sepphoris-tiberias": ["life-jesus-sepphoris.jpg"],
    "bgr:machaerus-john": ["life-jesus-machaerus.jpg"],
    "bgr:pilate-stone": ["life-jesus-pilate-stone.jpg"],
    "bgr:caiaphas-ossuary": ["life-jesus-caiaphas-ossuary.jpg"],
    "bgr:capernaum-centurion": ["life-jesus-centurion.jpg", "life-jesus-capernaum-synagogue.jpg"],
    "bgr:antonia-praetorium": ["antonia-retaining-wall.jpg"],
    "bgr:roman-roads-sealanes": ["ancient-roman-road-via-maris.jpg"],
    "bgr:herodian-kingdom": ["life-jesus-herod-the-great.jpg"],
    "bt-wk-jesus|Ainu": ["intertest-ainu-ceremony.jpg"],
    "bt-wk-jesus|Arakan": ["intertest-arakan-coins.jpg"],
    "bt-wk-jesus|Armenia": ["life-jesus-armenia.jpg"],
    "bt-wk-jesus|Blemmyes": ["intertest-beja-shield.jpg"],
    "bt-wk-jesus|Boihaenum": ["life-jesus-boihaenum.jpg"],
    "bt-wk-jesus|Bosporan Kingdom": ["intertest-bosporan-panticapaeum.jpg"],
    "bt-wk-jesus|Copena": ["life-jesus-copena.jpg"],
    "bt-wk-jesus|Couture Complex": ["life-jesus-couture-complex.jpg"],
    "bt-wk-jesus|Curonians": ["intertest-curonian-apuole.jpg"],
    "bt-wk-jesus|Dacia": ["life-jesus-dacia.jpg"],
    "bt-wk-jesus|Dumnonii": ["life-jesus-dumnonii.jpg"],
    "bt-wk-jesus|Fourche Maline Culture": ["life-jesus-fourche-maline.jpg"],
    "bt-wk-jesus|Glades Culture": ["intertest-glades-southern-florida-mask.jpg"],
    "bt-wk-jesus|Goodall Focus": ["life-jesus-goodall-focus.jpg"],
    "bt-wk-jesus|Guanches": ["intertest-guanches.jpg"],
    "bt-wk-jesus|Hadramaut": ["intertest-hadramaut-shabwa.jpg"],
    "bt-wk-jesus|Hainan": ["life-jesus-hainan.jpg"],
    "bt-wk-jesus|Han Dynasty China": ["intertest-han-pottery-manor.jpg"],
    "bt-wk-jesus|Himyarite Kingdom": ["life-jesus-himyar.jpg"],
    "bt-wk-jesus|Hopewell Culture": ["life-jesus-hopewell.jpg"],
    "bt-wk-jesus|Indian Kingdoms": ["life-jesus-indian-kingdoms.jpg"],
    "bt-wk-jesus|Judea (Herodian / Roman)": ["ancient-jerusalem-second-temple-model.jpg"],
    "bt-wk-jesus|Kalinga": ["life-jesus-kalinga.jpg"],
    "bt-wk-jesus|Khoisan": ["intertest-san-rock-paintings.jpg"],
    "bt-wk-jesus|Kingdom of Aksum": ["life-jesus-aksum.jpg"],
    "bt-wk-jesus|Kingdom of Kush (Meroe)": ["intertest-kush-meroe.jpg"],
    "bt-wk-jesus|Koguryo": ["life-jesus-koguryo.jpg"],
    "bt-wk-jesus|Laurel complex": ["life-jesus-laurel-complex.jpg"],
    "bt-wk-jesus|Marksville Culture": ["life-jesus-marksville.jpg"],
    "bt-wk-jesus|Mascat": ["life-jesus-mascat.jpg"],
    "bt-wk-jesus|Maya Civilization": ["intertest-maya-el-mirador.jpg"],
    "bt-wk-jesus|Mill Creek Culture": ["life-jesus-mill-creek.jpg"],
    "bt-wk-jesus|Miller": ["life-jesus-miller.jpg"],
    "bt-wk-jesus|Milograd culture": ["intertest-milograd-vessel.jpg"],
    "bt-wk-jesus|Moche Civilization": ["life-jesus-moche.jpg"],
    "bt-wk-jesus|Monte Albán": ["intertest-monte-alban.jpg"],
    "bt-wk-jesus|Nabataean Kingdom": ["intertest-nabataean-petra.jpg"],
    "bt-wk-jesus|Nazca Culture": ["life-jesus-nazca.jpg"],
    "bt-wk-jesus|Odrysian Kingdom": ["life-jesus-odrysian.jpg"],
    "bt-wk-jesus|Paleo-Inuit": ["life-jesus-paleo-inuit.jpg"],
    "bt-wk-jesus|Pampas cultures": ["intertest-pampas-querandi.jpg"],
    "bt-wk-jesus|Parthian Empire": ["intertest-parthian-cataphract.jpg"],
    "bt-wk-jesus|Point Peninsula": ["life-jesus-point-peninsula.jpg"],
    "bt-wk-jesus|Pomeranian culture": ["intertest-pomeranian-face-urn.jpg"],
    "bt-wk-jesus|Porter": ["life-jesus-porter.jpg"],
    "bt-wk-jesus|Roman Empire": ["intertest-roman-forum.jpg"],
    "bt-wk-jesus|Saami": ["intertest-saami-lavvu.jpg"],
    "bt-wk-jesus|Saka Kingdom": ["life-jesus-saka.jpg"],
    "bt-wk-jesus|Satavahana Empire": ["life-jesus-satavahana.jpg"],
    "bt-wk-jesus|Saugeen Complex": ["life-jesus-saugeen.jpg"],
    "bt-wk-jesus|Silla": ["life-jesus-silla.jpg"],
    "bt-wk-jesus|Simhala": ["intertest-simhala-anuradhapura.jpg"],
    "bt-wk-jesus|Suren Kingdom": ["life-jesus-suren.jpg"],
    "bt-wk-jesus|Swift Creek Culture": ["life-jesus-swift-creek.jpg"],
    "bt-wk-jesus|Teotihuacan": ["intertest-teotihuacan-moon.jpg"],
    "bt-wk-jesus|Xiongnu": ["intertest-xiongnu-buckle.jpg"],
    // GS-342: Return, Empires & Maccabees (586–5 BC).
    "bgr:pella-alexander": ["empire-alexander-the-great-bust.jpg"],
    "bgr:issus-tyre": ["empire-battle-of-issus-alexander-mosaic.jpg", "empire-tyre-causeway-ruins.jpg"],
    "bgr:diadochi-ipsus": ["intertest-battle-of-ipsus.jpg"],
    "bgr:panium-syrian-wars": ["intertest-banias-temple-of-pan.jpg"],
    "bgr:antiochus-desecration": ["intertest-antiochus-iv.jpg"],
    "bgr:hanukkah": ["maccabees-temple-hanukkah.jpg"],
    "bgr:hasmonean-independence": ["intertest-hasmonean-coin.jpg"],
    "bgr:qumran-scrolls": ["intertest-great-isaiah-scroll.jpg"],
    "bgr:pompey-jerusalem": ["intertest-pompey-jerusalem.jpg"],
    "bgr:antioch-seleucid": ["intertest-antioch-tyche.jpg"],
    "bgr:hellenistic-judea": ["intertest-maresha.jpg"],
    "bgr:hasmonean": ["intertest-alexander-jannaeus-coin.jpg"],
    "bsy:malachi": ["intertest-malachi.jpg"],
    "bsy:gerizim": ["intertest-mount-gerizim.jpg"],
    "bsy:alexander": ["empire-tyre-causeway-ruins.jpg", "empire-battle-of-issus-alexander-mosaic.jpg"],
    "bsy:diadochi": ["intertest-battle-of-ipsus.jpg"],
    "bsy:synagogue": ["intertest-gamla.jpg"],
    "bsy:panium": ["intertest-banias-temple-of-pan.jpg"],
    "bsy:antiochus": ["intertest-antiochus-iv.jpg"],
    "bsy:hanukkah": ["maccabees-temple-hanukkah.jpg"],
    "bsy:hasmonean": ["intertest-hasmonean-coin.jpg", "intertest-essene-qumran-quarters.jpg"],
    "bsy:pompey": ["intertest-pompey-jerusalem.jpg"],
    "bsy:pax-romana": ["empire-augustus-prima-porta-rome.jpg"],
    "era:be-return-exile|Ahava Canal": ["intertest-euphrates-babylonia.jpg"],
    "era:be-return-exile|Ecbatana (Achmetha)": ["intertest-ecbatana-gold.jpg"],
    "era:be-return-exile|Carchemish (Euphrates Crossing)": ["intertest-carchemish-euphrates.jpg"],
    "era:be-return-exile|Damascus (Province Beyond the River)": ["intertest-damascus.jpg"],
    "era:be-return-exile|Samaria (Opposition to Rebuilding)": ["intertest-samaria-ostraca.jpg"],
    "bec:second-temple": ["intertest-zerubbabel-temple.jpg"],
    "bec:persepolis": ["empire-persepolis-gate-of-all-nations.jpg"],
    "bec:elephantine": ["intertest-elephantine-papyrus.jpg"],
    "bec:royal-road": ["intertest-persian-daric.jpg"],
    "bec:gaugamela": ["intertest-battle-of-gaugamela.jpg"],
    "bec:ecbatana": ["intertest-ecbatana-gold.jpg"],
    "bec:achaemenid": ["empire-persepolis-gate-of-all-nations.jpg", "empire-susa-palace-darius-ruins.jpg"],
    "era:be-maccabees-herod|Masada (Herod's Desert Fortress)": ["intertest-masada-northern-palace.jpg"],
    "era:be-maccabees-herod|Sebaste (Herod's Rebuilt Samaria)": ["intertest-sebaste-columns.jpg"],
    "era:be-maccabees-herod|Herodium (Herod's Fortress & Tomb)": ["intertest-herodium.jpg"],
    "era:be-maccabees-herod|Caesarea Maritima (Herod's Harbor City)": ["empire-caesarea-maritima-ruins.jpg"],
    "era:be-maccabees-herod|Jericho (Herod's Winter Palace)": ["intertest-jericho-herodian.jpg"],
    "era:be-maccabees-herod|Caesarea Philippi (Tetrarchy of Philip)": ["intertest-banias-temple-of-pan.jpg"],
    "bp-age-greece-diadochi|Macedonian Empire — Alexander's Swift Conquest": ["empire-alexander-the-great-bust.jpg"],
    "bp-age-greece-diadochi|Pella (Macedon — Origin of the He-Goat)": ["intertest-pella-lion-hunt.jpg"],
    "bp-age-greece-diadochi|Gaugamela / Arbela (Decisive Victory)": ["intertest-battle-of-gaugamela.jpg"],
    "bp-age-greece-diadochi|Alexandria (Founded by Alexander)": ["intertest-alexandria-pharos.jpg"],
    "bp-age-greece-diadochi|Babylon (Death of Alexander)": ["empire-babylon-ishtar-gate.jpg", "intertest-alexander-babylon.jpg"],
    "bp-age-greece-diadochi|The 4 Greek Diadochi Kingdoms (4 Heads / 4 Horns)": ["intertest-battle-of-ipsus.jpg"],
    "bp-age-greece-diadochi|Thessalonica (Cassander)": ["intertest-cassander-coin.jpg"],
    "bp-age-greece-diadochi|Pergamum / Thrace (Lysimachus)": ["intertest-lysimachus-coin.jpg"],
    "bp-age-greece-diadochi|Alexandria (Ptolemy — King of the South)": ["empire-alexandria-ptolemy-bust-ruins.jpg"],
    "bp-age-greece-diadochi|Antioch (Seleucus — King of the North)": ["empire-seleucus-i-nicator-bust.jpg", "intertest-antioch-tyche.jpg"],
    "bt-terr-empires|Achaemenid Persian Empire": ["empire-persepolis-gate-of-all-nations.jpg"],
    "bt-terr-empires|Macedonian / Greek Empire (Alexander)": ["empire-alexander-the-great-bust.jpg"],
    "bt-terr-empires|Seleucid Empire (Syria & Mesopotamia)": ["empire-seleucus-i-nicator-bust.jpg"],
    "bt-terr-empires|Ptolemaic Kingdom (Egypt & Judea)": ["empire-alexandria-ptolemy-bust-ruins.jpg"],
    "bt-terr-empires|Hasmonean (Maccabean) Kingdom": ["intertest-hasmonean-coin.jpg"],
    "bt-terr-empires|Kingdom of Herod the Great": ["herod-rebuilding-second-temple.jpg"],
    "bt-terr-empires|Yehud Medinata (Persian Province of Judah)": ["intertest-yehud-coins.jpg"],
    "bt-wk-era-5|Adena Culture": ["intertest-adena-mound.jpg"],
    "bt-wk-era-5|Ainu": ["intertest-ainu-ceremony.jpg"],
    "bt-wk-era-5|Arabs": ["intertest-tayma-stele.jpg"],
    "bt-wk-era-5|Arakan": ["intertest-arakan-coins.jpg"],
    "bt-wk-era-5|Bactria": ["intertest-bactria-ai-khanoum.jpg"],
    "bt-wk-era-5|Blemmyes": ["intertest-beja-shield.jpg"],
    "bt-wk-era-5|Bosporan Kingdom": ["intertest-bosporan-panticapaeum.jpg"],
    "bt-wk-era-5|Carthaginian Empire": ["intertest-carthage-tophet.jpg"],
    "bt-wk-era-5|Celts": ["intertest-celtic-gundestrup.jpg"],
    "bt-wk-era-5|Chavin Culture": ["intertest-chavin-vessel.jpg"],
    "bt-wk-era-5|Chorrera": ["intertest-chorrera-figurine.jpg"],
    "bt-wk-era-5|Curonians": ["intertest-curonian-apuole.jpg"],
    "bt-wk-era-5|Dardania": ["intertest-dardanian-coin.jpg"],
    "bt-wk-era-5|Glades Culture": ["intertest-glades-southern-florida-mask.jpg"],
    "bt-wk-era-5|Guanches": ["intertest-guanches.jpg"],
    "bt-wk-era-5|Hadramaut": ["intertest-hadramaut-shabwa.jpg"],
    "bt-wk-era-5|Han Dynasty China": ["intertest-han-pottery-manor.jpg"],
    "bt-wk-era-5|Iron Age chieftainships": ["intertest-adichanallur.jpg"],
    "bt-wk-era-5|Khoisan": ["intertest-san-rock-paintings.jpg"],
    "bt-wk-era-5|Kingdom of Gala": ["intertest-masinissa.jpg"],
    "bt-wk-era-5|Kingdom of Kush (Meroe)": ["intertest-kush-meroe.jpg"],
    "bt-wk-era-5|Kingdom of Syphax": ["intertest-syphax.jpg"],
    "bt-wk-era-5|Maan": ["intertest-minaean-stele.jpg"],
    "bt-wk-era-5|Macedon & Greece": ["intertest-pella-lion-hunt.jpg"],
    "bt-wk-era-5|Malays": ["intertest-malay-people.jpg"],
    "bt-wk-era-5|Mauretania": ["intertest-mauretania-mausoleum.jpg"],
    "bt-wk-era-5|Mauryan Empire": ["intertest-maurya-lion-capital.jpg"],
    "bt-wk-era-5|Maya Civilization": ["intertest-maya-el-mirador.jpg"],
    "bt-wk-era-5|Milograd culture": ["intertest-milograd-vessel.jpg"],
    "bt-wk-era-5|Min-Yue": ["intertest-minyue-palace.jpg"],
    "bt-wk-era-5|Mon-Khmer": ["intertest-sa-huynh.jpg"],
    "bt-wk-era-5|Monte Albán": ["intertest-monte-alban.jpg"],
    "bt-wk-era-5|Nabataean Kingdom": ["intertest-nabataean-petra.jpg"],
    "bt-wk-era-5|Nan-Yue": ["intertest-nanyue-jade.jpg"],
    "bt-wk-era-5|Norsemen": ["intertest-scandinavian-iron-age.jpg"],
    "bt-wk-era-5|Pampas cultures": ["intertest-pampas-querandi.jpg"],
    "bt-wk-era-5|Papuan": ["intertest-papuan-kuk.jpg"],
    "bt-wk-era-5|Paracas": ["intertest-paracas-textile.jpg"],
    "bt-wk-era-5|Parthian Empire": ["intertest-parthian-cataphract.jpg"],
    "bt-wk-era-5|Pergamon": ["intertest-pergamon-acropolis.jpg"],
    "bt-wk-era-5|Pomeranian culture": ["intertest-pomeranian-face-urn.jpg"],
    "bt-wk-era-5|Ptolemaic Kingdom": ["empire-alexandria-ptolemy-bust-ruins.jpg"],
    "bt-wk-era-5|Qataban": ["intertest-qataban-inscription.jpg"],
    "bt-wk-era-5|Roman Republic": ["intertest-roman-forum.jpg"],
    "bt-wk-era-5|Saami": ["intertest-saami-lavvu.jpg"],
    "bt-wk-era-5|Saba": ["intertest-saba-inscription.jpg"],
    "bt-wk-era-5|Scythians": ["intertest-scythian-pectoral.jpg"],
    "bt-wk-era-5|Seleucid Kingdom": ["empire-seleucus-i-nicator-bust.jpg"],
    "bt-wk-era-5|Simhala": ["intertest-simhala-anuradhapura.jpg"],
    "bt-wk-era-5|Teotihuacan": ["intertest-teotihuacan-moon.jpg"],
    "bt-wk-era-5|Thai": ["intertest-tai-dai.jpg"],
    "bt-wk-era-5|Tungus": ["intertest-tungus-evenk.jpg"],
    "bt-wk-era-5|Turkic Tribes": ["intertest-pazyryk-carpet.jpg"],
    "bt-wk-era-5|Wankarani": ["intertest-wankarani-llama.jpg"],
    "bt-wk-era-5|Xiongnu": ["intertest-xiongnu-buckle.jpg"],
    "bt-wk-era-5|Yuezhi": ["intertest-yuezhi-coin.jpg"],
    "bt-wk-era-5|Zhangzhung Kingdom": ["intertest-zhangzhung-kailash.jpg"],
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
    "era:cp-exodus-route-traditional-sites|Mount Sinai (Jabal Musa)": ["wilderness-tabernacle-camp-sinai.jpg", "ten-commandments-mount-sinai.jpg", "tabernacle-wilderness-sinai.jpg"],
    "era:cp-exodus-route-traditional-sites|Mount Hor": ["brazen-serpent-wilderness.jpg"],
    "era:cp-exodus-route-traditional-sites|Pi-Ramesses (Raamses)": ["passover-egypt-night.jpg"],
    "bej:rameses": ["passover-egypt-night.jpg"],
    "bej:moses-flees": ["moses-burning-bush-horeb.jpg"],
    "era:cp-exodus-route-traditional-sites|Plains of Moab": ["balaam-angel-vineyard-path.jpg"],
    "era:be-joshua|Hebron (Valley of Eshcol)": ["twelve-spies-eschol-grapes.jpg"],
    "era:be-joshua|Gilgal (Jordan crossing)": ["crossing-jordan-ark-gilgal.jpg"],
    "era:be-joshua|Gibeon": ["joshua-sun-stand-still-gibeon.jpg"],
    "era:be-judges|Kishon River": ["deborah-palm-tree-ephraim.jpg", "deborah-barak-kishon-river.jpg"],
    "era:be-judges|Spring of Harod": ["gideon-300-midian.jpg"],
    "era:be-judges|Gaza": ["samson-temple-dagon.jpg"],
    "era:be-ruth-samuel|Bethlehem": ["ruth-and-naomi-bethlehem-fields.jpg", "ruth-boaz-bethlehem.jpg"],
    "era:be-ruth-samuel|Shiloh": ["hannah-praying-at-shiloh.jpg", "hannah-praying-shiloh-tabernacle.jpg"],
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
    "bwp:amos": ["amos-shepherd-prophet-tekoa.jpg", "amos-tekoa-shepherd-prophet.jpg"],
    "bwp:hosea": ["hosea-samaria-northern-kingdom.jpg", "hosea-prophesying-samaria-market.jpg"],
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
    "era:be-exile|Babylon": ["daniel-in-the-lions-den.jpg", "fiery-furnace-babylon.jpg", "babylon-de-morgan-waters-of-babylon.jpg"],
    "bec:babylon-city": ["daniel-in-the-lions-den.jpg", "fiery-furnace-babylon.jpg", "babylon-degas-semiramis-building-babylon.jpg"],
    "bec:tema": ["belshazzar-handwriting-on-wall.jpg"],
    "bec:ezekiel-chebar": ["ezekiel-valley-dry-bones.jpg"],
    // Return, empires & silent years
    "era:be-return-exile|Babylon (Cyrus's Decree)": ["cyrus-decree-return-babylon.jpg", "cyrus-decree-babylon-539bc.jpg"],
    "bec:cyrus-cylinder": ["cyrus-decree-return-babylon.jpg", "cyrus-decree-babylon-539bc.jpg"],
    "era:be-return-exile|Susa (Shushan \u2014 Esther & Nehemiah)": ["queen-esther-before-king-susa.jpg", "esther-before-king-susa.jpg"],
    "bec:susa": ["queen-esther-before-king-susa.jpg", "esther-before-king-susa.jpg"],
    "era:be-return-exile|Jerusalem (Rebuilt Temple & Walls)": ["ezra-reading-law-water-gate.jpg", "ezra-reads-law-water-gate-platform.jpg", "zechariah-golden-lampstand-vision.jpg", "nehemiah-rebuilding-walls.jpg"],
    "bec:nehemiah": ["nehemiah-rebuilding-walls.jpg"],
    "bec:ezra-return": ["ezra-reading-law-water-gate.jpg", "ezra-reads-law-water-gate-platform.jpg"],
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
    "era:be-world-empires|Alexandria (Ptolemaic Center & Septuagint)": ["septuagint-alexandria-library.jpg", "empire-alexandria-ptolemy-bust-ruins.jpg"],
    "era:be-world-empires|Gaugamela (Fall of Persia)": ["empire-gaugamela-battle-darius-alexander.jpg"],
    "era:be-world-empires|Antioch on the Orontes (Seleucid & Roman East)": ["empire-seleucus-i-nicator-bust.jpg"],
    "era:be-world-empires|Rome (Roman Empire Capital)": ["empire-augustus-prima-porta-rome.jpg"],
    "era:be-world-empires|Caesarea Maritima (Roman Seat in Judea)": ["empire-caesarea-maritima-ruins.jpg"],
    "bsy:beth-horon": ["judas-maccabeus-beth-horon-166bc.jpg", "battle-of-emmaus-maccabees-165bc.jpg"],
    "era:be-maccabees-herod|Emmaus (Maccabean Victory)": ["battle-of-emmaus-maccabees-165bc.jpg", "eleazar-war-elephant-beth-zechariah.jpg"],
    "bsy:qumran": ["dead-sea-scrolls-qumran-caves.jpg", "dead-sea-scrolls-qumran-jar-caves.jpg"],
    "bch:qumran-scrolls": ["dead-sea-scrolls-qumran-caves.jpg", "dead-sea-scrolls-qumran-jar-caves.jpg"],
    "era:be-maccabees-herod|Qumran (Dead Sea Scrolls Community)": ["dead-sea-scrolls-qumran-caves.jpg", "dead-sea-scrolls-qumran-jar-caves.jpg"],
    "bsy:herod": ["herod-rebuilding-second-temple.jpg"],
    "bgr:herod-temple": ["herod-rebuilding-second-temple.jpg"],
    "era:be-maccabees-herod|Jerusalem Temple (Rededication & Herod's Expansion)": ["herod-rebuilding-second-temple.jpg"],
    // Migrations
    "bm:ev-2-esdras": ["arsareth-carpathian-valley.jpg"],
    "bm:gw-russia": ["scythian-cimmerian-steppe-riders.jpg", "caucasus-dariel-gorge-migration.jpg"],
    "bm:dan": ["danite-phoenician-mediterranean-ships.jpg"],
    "bm:zebulun": ["danite-phoenician-mediterranean-ships.jpg"],
    "bm:doc-arbroath": ["stone-of-scone-tara-coronation.jpg", "declaration-of-arbroath-1320.jpg"],
    // Life of Jesus
    "bg:tl-bethlehem-birth": ["wise-men-magi-star-bethlehem.jpg", "nativity-bethlehem-shepherds.jpg"],
    "bg:sea-galilee-storm": ["jesus-walking-on-water-galilee.jpg", "jesus-calming-storm-galilee.jpg"],
    "bg:tabgha-5000": ["feeding-five-thousand-galilee.jpg"],
    "bg:transfiguration": ["transfiguration-mount-hermon.jpg"],
    "bg:good-samaritan-road": ["good-samaritan-jericho-road.jpg"],
    "bg:perea-prodigal": ["parable-of-the-lost-sheep-shepherd.jpg", "prodigal-son-father-embrace.jpg"],
    "bg:pw-triumphal-entry": ["triumphal-entry-palm-sunday.jpg"],
    "bg:pw-temple-cleansing": ["jesus-cleansing-temple-court.jpg"],
    "bg:pw-upper-room": ["last-supper-upper-room.jpg"],
    "bg:pw-gethsemane": ["gethsemane-olive-trees.jpg"],
    "bg:pw-golgotha": ["calvary-three-crosses-golgotha.jpg"],
    "bg:pw-resurrection": ["empty-tomb-resurrection-morning.jpg", "doubting-thomas-upper-room.jpg"],
    "bg:pw-ascension": ["ascension-mount-of-olives.jpg"],
    "era:be-jerusalem-3d|Garden of Gethsemane": ["gethsemane-olive-trees.jpg"],
    "era:be-jerusalem-3d|Golgotha (Calvary)": ["calvary-three-crosses-golgotha.jpg"],
    "era:be-jerusalem-3d|Upper Room (Mount Zion)": ["last-supper-upper-room.jpg"],
    "era:be-jerusalem-3d|Mount of Olives": ["ascension-mount-of-olives.jpg"],
    "era:be-miracles-jesus|Sea of Galilee (Calming the Storm & Walking on Water)": ["jesus-walking-on-water-galilee.jpg", "jesus-calming-storm-galilee.jpg"],
    "era:be-miracles-jesus|Bethsaida (Feeding the 5,000 & Healing a Blind Man)": ["feeding-five-thousand-galilee.jpg"],
    "era:be-miracles-jesus|Mount of Transfiguration (Hermon / Tabor)": ["transfiguration-mount-hermon.jpg"],
    // Early church & Revelation
    "era:be-apostles|Jerusalem (Pentecost)": ["day-of-pentecost-upper-room.jpg", "stephen-first-martyr-jerusalem.jpg"],
    "era:be-apostles|Caesarea": ["peter-cornelius-caesarea-maritima.jpg"],
    "era:be-paul|Damascus": ["road-to-damascus-paul.jpg"],
    "era:be-paul|Corinth": ["paul-corinth-tentmaking-agora.jpg"],
    "era:be-paul|Malta": ["paul-shipwreck-malta.jpg"],
    "era:be-paul|Rome": ["paul-rome-house-arrest-letters.jpg"],
    "bgr:rome-house-arrest": ["paul-rome-house-arrest-letters.jpg"],
    "bgr:malta-shipwreck": ["paul-shipwreck-malta.jpg"],
    "era:be-bible-books|Island of Patmos (Book of Revelation)": ["john-writing-revelation-patmos.jpg", "new-jerusalem-revelation-vision.jpg", "john-patmos-revelation.jpg"],
    "brc:patmos": ["john-writing-revelation-patmos.jpg", "new-jerusalem-revelation-vision.jpg", "john-patmos-revelation.jpg"],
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
    "bla:scotus": ["law-and-legal-theory-ten-commandments.jpg", "us-supreme-court-moses-ten-commandments.jpg"],
    // GS-317: new pictures.
    "bld:bethlehem-anointing": ["samuel-anointing-david-bethlehem.jpg"],
    "bld:ezion-geber-sheba": ["queen-of-sheba-solomon-jerusalem.jpg"],
    "bld:elah-goliath": ["david-and-goliath-elah-valley.jpg"],
    "bld:adullam": ["david-cave-of-adullam-judea.jpg"],
    "bld:solomons-temple": ["solomons-temple-dedication-jerusalem.jpg"],
    "era:be-kings|Valley of Elah": ["david-and-goliath-elah-valley.jpg"],
    "era:be-kings|Cave of Adullam": ["david-cave-of-adullam-judea.jpg"],
    "era:be-battles-philistines|Valley of Elah (David & Goliath)": ["david-and-goliath-elah-valley.jpg"],
    "era:be-prophets|Jordan River (Naaman)": ["naaman-healed-jordan-river.jpg"],
    "bec:artaxerxes": ["daniel-70-weeks-jerusalem-decree.jpg"],
    "bec:jerusalem-fall": ["fall-of-jerusalem-ad70-temple.jpg"],
    "bwp:fall-jerusalem": ["fall-of-jerusalem-ad70-temple.jpg"],
    "bsy:septuagint": ["septuagint-alexandria-library.jpg"],
    "bgr:alexandria-septuagint": ["septuagint-alexandria-library.jpg"],
    "bsy:modiin": ["mattathias-modein-revolt-167bc.jpg"],
    "bgr:modiin-mattathias": ["mattathias-modein-revolt-167bc.jpg"],
    "era:be-maccabees-herod|Modi'in (Maccabean Revolt Begins)": ["mattathias-modein-revolt-167bc.jpg"],
    "era:be-maccabees-herod|Beth-horon (Judas Maccabeus Victory)": ["judas-maccabeus-beth-horon-166bc.jpg"],
    "bec:pasargadae": ["cyrus-decree-return-babylon.jpg"],
    "bcf:mount-ararat": ["noahs-ark-mount-ararat-rainbow.jpg"],
    "era:be-flood-babel|Mountains of Ararat": ["noahs-ark-mount-ararat-rainbow.jpg"],
    "bcf:peleg-babel": ["tower-of-babel-shinar-plain.jpg"],
    "era:be-flood-babel|Plain of Shinar & Tower of Babel": ["tower-of-babel-shinar-plain.jpg"],
    "era:be-patriarchs|Ur of the Chaldeans": ["abraham-leaving-ur-caravan.jpg"],
    "bgc:ur-abraham": ["abraham-leaving-ur-caravan.jpg"],
    "era:be-patriarchs|Dothan": ["joseph-coat-of-many-colors.jpg"],
    "bej:joseph-sold": ["joseph-coat-of-many-colors.jpg"],
    "bjb:restoration": ["job-restored-land-of-uz.jpg"],
    "bjb:uz": ["job-restored-land-of-uz.jpg"],
    "era:cp-exodus-route-traditional-sites|Red Sea Crossing": ["parting-of-the-red-sea-exodus.jpg"],
    "bej:crossing": ["parting-of-the-red-sea-exodus.jpg"],
    "bej:nuweiba": ["parting-of-the-red-sea-exodus.jpg"],
    "bla:sinai": ["ten-commandments-mount-sinai.jpg", "wilderness-tabernacle-camp-sinai.jpg"],
    "era:be-joshua|Jericho": ["walls-of-jericho-joshua-trumpets.jpg"],
    "era:be-tribes|Kedesh (City of Refuge)": ["cities-of-refuge-levitical-gates.jpg"],
    "era:be-tribes|Shechem (City of Refuge)": ["cities-of-refuge-levitical-gates.jpg"],
    "era:be-tribes|Hebron (City of Refuge)": ["cities-of-refuge-levitical-gates.jpg"],
    "era:be-tribes|Bezer (City of Refuge)": ["cities-of-refuge-levitical-gates.jpg"],
    "era:be-tribes|Ramoth-gilead (City of Refuge)": ["cities-of-refuge-levitical-gates.jpg"],
    "era:be-tribes|Golan (City of Refuge)": ["cities-of-refuge-levitical-gates.jpg"],
    "era:be-judges|Mount Tabor": ["deborah-palm-tree-ephraim.jpg"],
    "bg:tl-egypt-flight": ["wise-men-magi-star-bethlehem.jpg"],
    "bg:tl-nazareth-temple": ["boy-jesus-in-the-temple.jpg"],
    "bg:capernaum-hq": ["jesus-calling-fishermen-galilee.jpg"],
    "bg:cana-wedding": ["wedding-at-cana-water-to-wine.jpg"],
    "era:be-miracles-jesus|Cana of Galilee (Water into Wine & Official's Son)": ["wedding-at-cana-water-to-wine.jpg"],
    "bg:sychar-jacobs-well": ["jesus-woman-at-jacobs-well.jpg"],
    "bg:bethany-lazarus": ["raising-of-lazarus-bethany.jpg"],
    "era:be-miracles-jesus|Bethany (Raising of Lazarus)": ["raising-of-lazarus-bethany.jpg"],
    "era:be-burial-sites|Bethany (Tomb of Lazarus)": ["raising-of-lazarus-bethany.jpg"],
    "bg:pw-emmaus": ["road-to-emmaus-sunset.jpg"],
    "era:be-miracles-jesus|Empty Tomb, Jerusalem (The Resurrection)": ["empty-tomb-resurrection-morning.jpg"],
    "era:be-jerusalem-3d|Temple Mount (Herod's Temple)": ["ancient-jerusalem-second-temple-model.jpg"],
    "bg:cove-sower": ["parable-of-the-sower-galilee.jpg"],
    "era:be-apostles|Gaza Road": ["philip-ethiopian-eunuch-gaza-road.jpg"],
    "era:be-paul|Philippi": ["lydia-by-river-philippi.jpg", "paul-silas-philippi-prison-earthquake.jpg"],
    "era:be-pentecost|Jerusalem (Pentecost gathering)": ["day-of-pentecost-upper-room.jpg"],
    "era:be-paul|Athens": ["paul-preaching-mars-hill-athens.jpg"],
    "era:be-bible-books|Jerusalem (Psalms, Proverbs, Isaiah & James)": ["where-bible-books-were-written-scrolls.jpg"],
    "era:be-bible-books|Rome (Prison Epistles, Mark, Acts & 1\u20132 Peter)": ["where-bible-books-were-written-scrolls.jpg"],
    "brc:megiddo": ["new-jerusalem-revelation-vision.jpg"],
    "bch:iona-lindisfarne": ["iona-abbey-early-celtic-church.jpg"],
    "bch:wittenberg-luther": ["martin-luther-wittenberg-1517.jpg"],
    "bch:plymouth-pilgrims": ["mayflower-compact-plymouth-1620.jpg"],
    "bam:plymouth": ["mayflower-compact-plymouth-1620.jpg"],
    "bla:plymouth": ["mayflower-compact-plymouth-1620.jpg"],
    "bla:declaration": ["liberty-bell-independence-hall-1776.jpg"],
    "bam:philadelphia": ["liberty-bell-independence-hall-1776.jpg"],
    "bam:circuit-riders": ["american-frontier-circuit-rider.jpg"],
    "bla:constitution": ["law-and-legal-theory-ten-commandments.jpg"],
    // GS-323: Biblical Roots of American Liberty & the Constitution.
    "blr:lib-geneva": ["lex-rex-law-is-king-1644.jpg"],
    "blr:lib-edinburgh": ["lex-rex-law-is-king-1644.jpg"],
    "blr:lib-plymouth": ["mayflower-compact-plymouth-1620.jpg"],
    "blr:lib-hartford": ["lex-rex-law-is-king-1644.jpg"],
    "blr:lib-northampton": ["great-awakening-open-air-preaching.jpg"],
    "blr:lib-boston": ["colonial-pastors-preaching-liberty.jpg"],
    "blr:lib-lexington": ["lexington-concord-dawn-1775.jpg"],
    "blr:lib-charlotte": ["colonial-pastors-preaching-liberty.jpg"],
    "blr:lib-declaration": ["liberty-bell-independence-hall-1776.jpg"],
    "blr:lib-constitution": ["constitutional-convention-1787.jpg"],
    "blr:lib-bill-of-rights": ["constitutional-convention-1787.jpg"],
    // GS-324: Crusades & Christian-Islamic Conflicts (AD 636-1683).
    "bch:crus-yarmouk": ["battle-of-tours-ad732.jpg"],
    "bch:crus-jerusalem-umar": ["ancient-jerusalem-second-temple-model.jpg"],
    "bch:crus-constantinople-717": ["fall-of-constantinople-1453.jpg"],
    "bch:crus-tours": ["battle-of-tours-ad732.jpg"],
    "bch:crus-clermont": ["first-crusade-jerusalem-1099.jpg"],
    "bch:crus-antioch": ["first-crusade-jerusalem-1099.jpg"],
    "bch:crus-jerusalem-1099": ["first-crusade-jerusalem-1099.jpg"],
    "bch:crus-hattin": ["hattin-third-crusade-levant.jpg"],
    "bch:crus-acre-arsuf": ["hattin-third-crusade-levant.jpg"],
    "bch:crus-constantinople-1204": ["fall-of-constantinople-1453.jpg"],
    "bch:crus-acre-1291": ["hattin-third-crusade-levant.jpg"],
    "bch:crus-reconquista": ["hattin-third-crusade-levant.jpg"],
    "bch:crus-constantinople-1453": ["fall-of-constantinople-1453.jpg"],
    "bch:crus-vienna-1529": ["battle-of-vienna-1683.jpg"],
    "bch:crus-lepanto": ["battle-of-lepanto-1571.jpg"],
    "bch:crus-vienna-1683": ["battle-of-vienna-1683.jpg"],
    "bm:doc-scone": ["stone-of-scone-tara-coronation.jpg"],
    "era:be-tribes|Judah": ["twelve-tribes-camp-banners-wilderness.jpg"],
    "bm:judah": ["twelve-tribes-camp-banners-wilderness.jpg"],
    "bm:reuben": ["twelve-tribes-camp-banners-wilderness.jpg"],
    "bm:levi": ["twelve-tribes-camp-banners-wilderness.jpg"],
    "era:be-highways-geo|Megiddo (Via Maris Pass)": ["ancient-roman-road-via-maris.jpg"],
    "era:be-highways-geo|Gaza (Via Maris Coastal Road)": ["ancient-roman-road-via-maris.jpg"],
    "era:be-highways-geo|Jordan River": ["jordan-river-sea-of-galilee-waters.jpg"],
    "era:be-highways-geo|Mount Nebo": ["promised-land-covenant-borders-vista.jpg"],
    "era:cp-exodus-route-traditional-sites|Mount Nebo": ["promised-land-covenant-borders-vista.jpg"],
    "bwg:helena": ["women-of-god-faith-history.jpg"],
    "bwg:monica": ["women-of-god-faith-history.jpg"],
    "bwg:clotilde": ["women-of-god-faith-history.jpg"],
    "bwg:hildegard": ["women-of-god-faith-history.jpg"],
    "bwg:elizabeth": ["women-of-god-faith-history.jpg"],
    "bwg:renee": ["women-of-god-faith-history.jpg"],
    "bwg:idelette": ["women-of-god-faith-history.jpg"],
    "bwg:jeanne": ["women-of-god-faith-history.jpg"],
    "bwg:sarah-edwards": ["women-of-god-faith-history.jpg"],
    "bwg:sarah-osborn": ["women-of-god-faith-history.jpg"],
    "bwg:abigail": ["women-of-god-faith-history.jpg"],
    "bwg:gladys": ["women-of-god-faith-history.jpg"],
    "bch:tours-islam": ["battle-of-tours-ad732.jpg"],
    "bch:crusades": ["first-crusade-jerusalem-1099.jpg"],
    "bej:midian-sinai": ["wilderness-tabernacle-camp-sinai.jpg"],
    "era:be-ruth-samuel|Moab": ["ruth-and-naomi-bethlehem-fields.jpg"],
    "era:be-bible-books|Susa (Book of Esther)": ["queen-esther-before-king-susa.jpg"],
    "era:be-bible-books|Philippi / Macedonia (2 Corinthians & 1 Timothy)": ["lydia-by-river-philippi.jpg"],
    // GS-327: Ten Plagues of Egypt (Exodus 7-12) - each pin shows its own painting.
    "bex:plague-01-blood": ["plague-01-nile-blood.jpg"],
    "bex:plague-02-frogs": ["plague-02-frogs-egypt.jpg"],
    "bex:plague-03-gnats": ["plague-03-gnats-dust.jpg"],
    "bex:plague-04-flies": ["plague-04-swarms-flies.jpg"],
    "bex:plague-05-livestock": ["plague-05-livestock-egypt.jpg"],
    "bex:plague-06-boils": ["plague-06-boils-ashes.jpg"],
    "bex:plague-07-hail": ["plague-07-hail-and-fire.jpg"],
    "bex:plague-08-locusts": ["plague-08-locusts-egypt.jpg"],
    "bex:plague-09-darkness": ["plague-09-three-days-darkness.jpg"],
    "bex:plague-10-passover": ["passover-egypt-night.jpg"],
    // GS-328: False Gods & Idols of the Bible.
    "bfg:golden-calf-sinai": ["ten-commandments-mount-sinai.jpg"],
    "bfg:baal-peor": ["balaam-angel-vineyard-path.jpg"],
    "bfg:dagon-ashdod": ["samson-temple-dagon.jpg"],
    "bfg:ashtoreth-sidon": ["empire-tyre-causeway-ruins.jpg"],
    "bfg:chemosh-moab": ["queen-of-sheba-solomon-jerusalem.jpg"],
    "bfg:molech-hinnom": ["josiah-rediscovering-book-of-law.jpg"],
    "bfg:golden-calves-bethel-dan": ["hosea-samaria-northern-kingdom.jpg"],
    "bfg:baal-asherah-carmel": ["elijah-mount-carmel-fire.jpg"],
    "bfg:nisroch-nineveh": ["empire-nineveh-lamassu-sennacherib.jpg"],
    "bfg:bel-nebo-babylon": ["fiery-furnace-babylon.jpg"],
    "bfg:tammuz-queen-heaven": ["jeremiah-weeping-jerusalem-586bc.jpg"],
    "bfg:zeus-hermes-lystra": ["paul-corinth-tentmaking-agora.jpg"],
    "bfg:unknown-god-athens": ["paul-preaching-mars-hill-athens.jpg"],
    "bfg:artemis-ephesus": ["ephesus-seven-churches-revelation.jpg"],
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


  // GS-349: illustrations for events, study tools, migrations and timelines.
  var STUDY_KEYS = {
    "ba-ev-covenants|Adamic Covenant (Protoevangelium)": ["events-tools-expulsion-eden.jpg"],
    "ba-ev-covenants|Abrahamic Covenant (Call at Haran)": ["abraham-leaving-ur-caravan.jpg"],
    "ba-ev-covenants|Abrahamic Covenant Ratified (Torch & Furnace)": ["events-tools-abraham-covenant-animals.jpg"],
    "ba-ev-covenants|Covenant of Circumcision": ["abraham-covenant-stars.jpg"],
    "ba-ev-covenants|Covenant Renewed with Isaac & Jacob": ["jacobs-ladder-bethel.jpg"],
    "ba-ev-covenants|Mosaic Covenant at Mount Sinai": ["mount-sinai-ten-commandments.jpg"],
    "ba-ev-covenants|Priestly Covenant with Phinehas": ["events-tools-phinehas.jpg"],
    "ba-ev-covenants|Palestinian / Land Covenant (Moab)": ["promised-land-covenant-borders-vista.jpg"],
    "ba-ev-covenants|Covenant Renewal at Shechem": ["exodus-judges-ebal.jpg"],
    "ba-ev-covenants|Davidic Covenant (Eternal Throne)": ["kingdoms-nathan.jpg"],
    "ba-ev-covenants|New Covenant Prophesied": ["last-supper-upper-room.jpg"],
    "ba-ev-covenants|New Covenant Inaugurated (Last Supper)": ["last-supper-upper-room.jpg"],
    "ba-ev-prophecies|Jacob's Scepter Prophecy (Judah)": ["creation-patriarchs-jacob-dies.jpg"],
    "ba-ev-prophecies|Balaam's Star & Scepter Oracle": ["balaam-angel-vineyard-path.jpg"],
    "ba-ev-prophecies|Moses: A Prophet Like Me": ["exodus-judges-nebo.jpg"],
    "ba-ev-prophecies|Hannah's Song of the Anointed King": ["hannah-praying-at-shiloh.jpg"],
    "ba-ev-prophecies|Ahijah Tears His Cloak (10 Tribes)": ["events-tools-ahijah-cloak.jpg"],
    "ba-ev-prophecies|Man of God Names Josiah 300 Years Early": ["events-tools-jeroboam-altar.jpg"],
    "ba-ev-prophecies|Elijah Prophesies Drought": ["elijah-brook-cherith-ravens.jpg"],
    "ba-ev-prophecies|Jonah's Warning to Nineveh": ["jonah-nineveh-gates.jpg"],
    "ba-ev-prophecies|Amos's Oracles Against the Nations": ["amos-tekoa-shepherd-prophet.jpg"],
    "ba-ev-prophecies|Hosea's Sign-Marriage Prophecy": ["hosea-samaria-northern-kingdom.jpg"],
    "ba-ev-prophecies|Isaiah: Virgin Birth (Immanuel)": ["events-tools-isaiah-immanuel.jpg"],
    "ba-ev-prophecies|Micah: Ruler Born in Bethlehem": ["micah-bethlehem-prophecy-hills.jpg"],
    "ba-ev-prophecies|Isaiah: Suffering Servant & Cyrus Named": ["intertest-great-isaiah-scroll.jpg"],
    "ba-ev-prophecies|Nahum Foretells the Fall of Nineveh": ["empire-nineveh-lamassu-sennacherib.jpg"],
    "ba-ev-prophecies|Jeremiah: 70 Years of Babylonian Exile": ["kingdoms-babylon-exile.jpg"],
    "ba-ev-prophecies|Ezekiel: Valley of Dry Bones": ["ezekiel-valley-dry-bones.jpg"],
    "ba-ev-prophecies|Haggai & Zechariah: Rebuild the Temple": ["intertest-zerubbabel-temple.jpg"],
    "ba-ev-prophecies|Malachi: Messenger Before the LORD": ["intertest-malachi.jpg"],
    "ba-ev-prophecies|Gabriel's Annunciation to Mary": ["events-tools-annunciation.jpg"],
    "ba-ev-prophecies|Simeon & Anna's Temple Prophecies": ["events-tools-simeon-anna.jpg"],
    "ba-ev-prophecies|John the Baptist: Behold the Lamb of God": ["life-jesus-john-lamb-of-god.jpg"],
    "ba-ev-prophecies|Jesus Foretells Destruction of Jerusalem": ["fall-of-jerusalem-ad70-temple.jpg"],
    "ba-ev-prophecies|Agabus Prophesies Famine & Paul's Arrest": ["church-history-arch-claudius-famine.jpg"],
    "ba-ev-prophecies|Revelation of Jesus Christ to John": ["john-patmos-revelation.jpg"],
    "ba-ev-visions|Abram's Vision & Smoking Fire Pot": ["events-tools-abraham-covenant-animals.jpg"],
    "ba-ev-visions|Abimelech's Warning Dream": ["events-tools-abimelech-dream.jpg"],
    "ba-ev-visions|Jacob's Ladder Dream": ["jacobs-ladder-bethel.jpg"],
    "ba-ev-visions|Joseph's Sheaves & Stars Dreams": ["events-tools-joseph-dreams.jpg"],
    "ba-ev-visions|Pharaoh's Seven Cows & Grain Dreams": ["church-history-arch-joseph-granaries.jpg"],
    "ba-ev-visions|Jacob's Night Vision at Beersheba": ["creation-patriarchs-beersheba.jpg"],
    "ba-ev-visions|Moses and the Burning Bush": ["moses-burning-bush-horeb.jpg"],
    "ba-ev-visions|Joshua & the Commander of the LORD's Army": ["events-tools-joshua-commander.jpg"],
    "ba-ev-visions|Midianite Barley Loaf Dream": ["gideon-300-midian.jpg"],
    "ba-ev-visions|Young Samuel's Night Call": ["exodus-judges-samuel-birth.jpg"],
    "ba-ev-visions|Solomon's Dream of Wisdom": ["events-tools-solomon-dream.jpg"],
    "ba-ev-visions|Micaiah's Vision of the Heavenly Council": ["kingdoms-ramoth.jpg"],
    "ba-ev-visions|Elisha's Servant Sees Chariots of Fire": ["elisha-chariots-of-fire-dothan.jpg"],
    "ba-ev-visions|Isaiah's Throne Room Vision": ["isaiah-temple-vision.jpg"],
    "ba-ev-visions|Ezekiel's Chariot-Throne Vision": ["events-tools-ezekiel-chariot.jpg"],
    "ba-ev-visions|Nebuchadnezzar's Statue Dream": ["babylon-hauslab-nebuchadnezzar-dream.jpg"],
    "ba-ev-visions|Zechariah's Eight Night Visions": ["zechariah-golden-lampstand-vision.jpg"],
    "ba-ev-visions|Joseph's Angelic Dreams (Birth & Flight)": ["life-jesus-flight-into-egypt.jpg"],
    "ba-ev-visions|The Transfiguration": ["transfiguration-mount-hermon.jpg"],
    "ba-ev-visions|Stephen Sees Heaven Opened": ["stephen-first-martyr-jerusalem.jpg"],
    "ba-ev-visions|Saul's Vision on the Damascus Road": ["road-to-damascus-paul.jpg"],
    "ba-ev-visions|Peter's Sheet Vision & Cornelius's Vision": ["early-church-peter-vision-joppa.jpg"],
    "ba-ev-visions|Paul's Macedonian Call Vision": ["early-church-troas.jpg"],
    "ba-ev-visions|John's Vision of the Glorified Christ": ["john-writing-revelation-patmos.jpg"],
    "ba-ev-judgments|Expulsion from Eden": ["events-tools-expulsion-eden.jpg"],
    "ba-ev-judgments|Destruction of Sodom & Gomorrah": ["sodom-gomorrah-judgment.jpg"],
    "ba-ev-judgments|The Ten Plagues of Egypt": ["plague-07-hail-and-fire.jpg"],
    "ba-ev-judgments|Pharaoh's Army Drowned in the Red Sea": ["parting-of-the-red-sea-exodus.jpg"],
    "ba-ev-judgments|Golden Calf Judgment": ["events-tools-golden-calf.jpg"],
    "ba-ev-judgments|Nadab and Abihu (Unauthorized Fire)": ["events-tools-nadab-abihu.jpg"],
    "ba-ev-judgments|Kibroth-hattaavah (Plague of Quail)": ["manna-quail-wilderness-sin.jpg"],
    "ba-ev-judgments|Kadesh-barnea: 40 Years Wilderness Sentence": ["twelve-spies-eschol-grapes.jpg"],
    "ba-ev-judgments|Rebellion of Korah, Dathan & Abiram": ["events-tools-korah.jpg"],
    "ba-ev-judgments|Fiery Serpents (Bronze Serpent)": ["brazen-serpent-wilderness.jpg"],
    "ba-ev-judgments|Plague of Baal-peor": ["events-tools-phinehas.jpg"],
    "ba-ev-judgments|Fall of Jericho & Achan's Sin": ["jericho-walls-falling.jpg"],
    "ba-ev-judgments|Ark Plagues on Philistine Cities": ["exodus-judges-dagon.jpg"],
    "ba-ev-judgments|Uzzah Struck at Perez-uzzah": ["events-tools-uzzah.jpg"],
    "ba-ev-judgments|Prophets of Baal at Mount Carmel": ["elijah-mount-carmel-fire.jpg"],
    "ba-ev-judgments|Fall of Samaria to Assyria": ["assyrian-exile-samaria-722bc.jpg"],
    "ba-ev-judgments|Angel Strikes 185,000 Assyrians": ["hezekiah-sennacherib-jerusalem.jpg"],
    "ba-ev-judgments|Destruction of Jerusalem & Solomon's Temple": ["jeremiah-weeping-jerusalem-586bc.jpg"],
    "ba-ev-judgments|Belshazzar's Feast & Fall of Babylon": ["belshazzar-handwriting-on-wall.jpg"],
    "ba-ev-judgments|Haman Hanged on His Own Gallows": ["events-tools-haman.jpg"],
    "ba-ev-judgments|Ananias and Sapphira": ["events-tools-ananias-sapphira.jpg"],
    "ba-ev-judgments|Death of Herod Agrippa I": ["empire-caesarea-maritima-ruins.jpg"],
    "ba-ev-judgments|Elymas the Sorcerer Struck Blind": ["early-church-paphos-elymas.jpg"],
    "ba-ev-miracles-battles|Battle of the Vale of Siddim (Four Kings vs Five)": ["creation-patriarchs-siddim.jpg"],
    "ba-ev-miracles-battles|Battle of Rephidim (Amalek)": ["events-tools-rephidim.jpg"],
    "ba-ev-miracles-battles|Battles of Jahaz & Edrei (Sihon & Og)": ["exodus-judges-heshbon.jpg"],
    "ba-ev-miracles-battles|Ambush & Capture of Ai": ["exodus-judges-ai.jpg"],
    "ba-ev-miracles-battles|Battle of Gibeon & Sun Stands Still": ["joshua-sun-stand-still-gibeon.jpg"],
    "ba-ev-miracles-battles|Battle at the Waters of Merom": ["exodus-judges-hula.jpg"],
    "ba-ev-miracles-battles|Gideon's 300 at the Spring of Harod": ["gideon-300-midian.jpg"],
    "ba-ev-miracles-battles|Jonathan's Raid at Michmash Pass": ["church-history-arch-michmash.jpg"],
    "ba-ev-miracles-battles|David's Victory in the Valley of Salt (Edom)": ["exodus-judges-dana.jpg"],
    "ba-ev-miracles-battles|Battle of Mount Zemaraim (Abijah vs Jeroboam)": ["events-tools-abijah-jeroboam.jpg"],
    "ba-ev-miracles-battles|Asa Defeats Zerah the Cushite at Mareshah": ["events-tools-asa-zerah.jpg"],
    "ba-ev-miracles-battles|Jehoshaphat's Choir Victory at Beracah": ["events-tools-jehoshaphat.jpg"],
    "ba-ev-miracles-battles|Battle of Ramoth-gilead (Ahab Falls)": ["kingdoms-ramoth.jpg"],
    "ba-ev-miracles-battles|Battle of Megiddo (Josiah vs Pharaoh Neco)": ["events-tools-josiah-megiddo.jpg"],
    "ba-ev-miracles-battles|Battle of Carchemish (Babylon Defeats Egypt)": ["intertest-carchemish-euphrates.jpg"],
    "ba-ev-miracles-battles|Bitter Waters of Marah Made Sweet": ["creation-patriarchs-marah.jpg"],
    "ba-ev-miracles-battles|Manna from Heaven & Water from the Rock": ["manna-quail-wilderness-sin.jpg"],
    "ba-ev-miracles-battles|Aaron's Rod Buds with Almonds": ["events-tools-aaron-rod.jpg"],
    "ba-ev-miracles-battles|Balaam's Donkey Speaks": ["balaam-angel-vineyard-path.jpg"],
    "ba-ev-miracles-battles|Parting of the Jordan River at Flood Stage": ["crossing-jordan-ark-gilgal.jpg"],
    "ba-ev-miracles-battles|Elijah Raises the Widow's Son at Zarephath": ["kingdoms-zarephath.jpg"],
    "ba-ev-miracles-battles|Elijah Taken Up in a Whirlwind": ["elijah-chariot-of-fire-jordan.jpg"],
    "ba-ev-miracles-battles|Elisha Raises the Shunammite's Son": ["kingdoms-shunem.jpg"],
    "ba-ev-miracles-battles|Floating Axe Head": ["events-tools-floating-axe.jpg"],
    "ba-ev-miracles-battles|Hezekiah's Sundial Shadow Turns Back": ["church-history-arch-hezekiah-sundial.jpg"],
    "ba-ev-miracles-battles|Shadrach, Meshach & Abednego in the Fiery Furnace": ["fiery-furnace-babylon.jpg"],
    "bm-play-tribe-migrations|Assyrian Campaigns of Tiglath-Pileser III": ["kingdoms-tiglath.jpg"],
    "bm-play-tribe-migrations|Siege & Fall of Samaria": ["assyrian-exile-samaria-722bc.jpg"],
    "bm-play-tribe-migrations|Cimmerian & Scythian Clashes with Assyria & Urartu": ["scythian-cimmerian-steppe-riders.jpg"],
    "bm-play-tribe-migrations|Cimmerian Capture of Sardis": ["sardis-acropolis-temple-artemis.jpg"],
    "bm-play-tribe-migrations|Scythian Struggles with the Median Empire": ["scythian-cimmerian-steppe-riders.jpg"],
    "bm-play-tribe-migrations|Battle of Cyrus the Great against the Massagetae": ["events-tools-tomyris-cyrus.jpg"],
    "bm-play-tribe-migrations|Darius I's Scythian Campaign": ["behistun-rock-inscription-media.jpg"],
    "bm-play-tribe-migrations|First Battle of Moytura (Mag Tuired)": ["events-tools-moytura.jpg"],
    "bm-play-tribe-migrations|Battle of Noreia": ["events-tools-cimbri-teutones.jpg"],
    "bm-play-tribe-migrations|Battle of Arausio": ["events-tools-cimbri-teutones.jpg"],
    "bm-play-tribe-migrations|Battle of Aquae Sextiae": ["events-tools-cimbri-teutones.jpg"],
    "bm-play-tribe-migrations|Siege of Numantia": ["exodus-judges-celtiberians.jpg"],
    "bm-play-tribe-migrations|Battle of the Teutoburg Forest": ["events-tools-teutoburg.jpg"],
    "bm-play-tribe-migrations|Gothic Crossing of the Danube & Battle of Adrianople": ["events-tools-adrianople.jpg"],
    "bm-play-tribe-migrations|Celtic Britons Resist Rome: Caratacus & Boudica": ["events-tools-boudica.jpg"],
    "bm-play-tribe-migrations|Battle of Vouillé": ["events-tools-clovis-vouille.jpg"],
    "bm-play-tribe-migrations|Second Battle of Moytura (Mag Tuired)": ["events-tools-moytura.jpg"],
    "bm-play-tribe-migrations|Battle of Tailtiu against the Milesians": ["kingdoms-donegal.jpg"],
    "bm-play-tribe-migrations|Early Nordic & Viking-Age Clashes": ["events-tools-viking.jpg"],
    "bm-play-tribe-migrations|Battle of Bannockburn": ["events-tools-bannockburn.jpg"],
    "bcf-adam-to-jesus|Adam": ["garden-of-eden-creation.jpg"],
    "bcf-adam-to-jesus|Seth": ["cain-abel-altars.jpg"],
    "bcf-adam-to-jesus|Enosh": ["creation-patriarchs-cain-city.jpg"],
    "bcf-adam-to-jesus|Kenan": ["adam-to-jesus-generations-scroll.jpg"],
    "bcf-adam-to-jesus|Mahalalel": ["creation-patriarchs-cain-city.jpg"],
    "bcf-adam-to-jesus|Jared": ["adam-to-jesus-generations-scroll.jpg"],
    "bcf-adam-to-jesus|Enoch": ["creation-patriarchs-preflood.jpg"],
    "bcf-adam-to-jesus|Methuselah": ["creation-patriarchs-preflood.jpg"],
    "bcf-adam-to-jesus|Lamech": ["noahs-ark-ararat.jpg"],
    "bcf-adam-to-jesus|Noah": ["noahs-ark-mount-ararat-rainbow.jpg"],
    "bcf-adam-to-jesus|Shem": ["noahs-ark-mount-ararat-rainbow.jpg"],
    "bcf-adam-to-jesus|Arphaxad": ["church-history-arch-table-of-nations.jpg"],
    "bcf-adam-to-jesus|Salah": ["church-history-arch-table-of-nations.jpg"],
    "bcf-adam-to-jesus|Eber": ["church-history-arch-table-of-nations.jpg"],
    "bcf-adam-to-jesus|Peleg": ["tower-of-babel-shinar-plain.jpg"],
    "bcf-adam-to-jesus|Reu": ["babel-tower-scattering.jpg"],
    "bcf-adam-to-jesus|Serug": ["creation-patriarchs-ziggurat-ur.jpg"],
    "bcf-adam-to-jesus|Nahor": ["creation-patriarchs-harran.jpg"],
    "bcf-adam-to-jesus|Terah": ["creation-patriarchs-harran.jpg"],
    "bcf-adam-to-jesus|Abraham": ["abraham-covenant-stars.jpg"],
    "bcf-adam-to-jesus|Isaac": ["abraham-isaac-moriah.jpg"],
    "bcf-adam-to-jesus|Jacob (Israel)": ["creation-patriarchs-jacob-egypt.jpg"],
    "bcf-adam-to-jesus|Joseph": ["joseph-pharaoh-egypt.jpg"],
    "bg-play-life-of-jesus|Bethany Beyond the Jordan — Baptism & 40-Day Temptation (Dan 9:25)": ["jesus-baptism-jordan.jpg"],
    "bp-battles-animated|First Battle of Hormah": ["exodus-judges-zin.jpg"],
    "bp-battles-animated|Victory over the King of Arad": ["creation-patriarchs-negev.jpg"],
    "bp-battles-animated|Conquest of Sihon (Jahaz) & Og (Edrei)": ["exodus-judges-heshbon.jpg"],
    "bp-battles-animated|Siege & Fall of Jericho": ["walls-of-jericho-joshua-trumpets.jpg"],
    "bp-battles-animated|Joshua's 31 Kings (Beth-horon & Merom)": ["joshua-sun-stand-still-gibeon.jpg"],
    "bp-battles-animated|Captures of Libnah, Lachish & Eglon": ["exodus-judges-libnah.jpg"],
    "bp-battles-animated|Gideon's Night Attack (Hill of Moreh)": ["gideon-300-midian.jpg"],
    "bp-battles-animated|Abimelech's Sack of Shechem & Thebez": ["events-tools-abimelech-shechem.jpg"],
    "bp-battles-animated|Israel vs. Benjamin at Gibeah": ["exodus-judges-gibeah.jpg"],
    "bp-battles-animated|Saul's Rescue of Jabesh-gilead": ["kingdoms-jabesh.jpg"],
    "bp-battles-animated|Saul's Campaign against the Amalekites": ["creation-patriarchs-amalek.jpg"],
    "bp-battles-animated|Battle at the Pool of Gibeon": ["exodus-judges-gibeon.jpg"],
    "bp-battles-animated|David vs. House of Ish-bosheth (Mahanaim)": ["creation-patriarchs-mahanaim.jpg"],
    "bp-battles-animated|David's Ammonite & Aramean Wars (Rabbah & Helam)": ["exodus-judges-amman.jpg"],
    "bp-battles-animated|Absalom's Rebellion (Wood of Ephraim)": ["kingdoms-absalom.jpg"],
    "bp-battles-animated|Sheba's Rebellion (Abel-beth-maachah)": ["events-tools-sheba.jpg"],
    "bp-battles-animated|Pharaoh Shishak's Invasion of Judah & Israel": ["kingdoms-egypt3.jpg"],
    "bp-battles-animated|Abijah vs. Jeroboam (Mount Zemaraim)": ["events-tools-abijah-jeroboam.jpg"],
    "bp-battles-animated|Ahab's Wars with Aram (Aphek & Ramoth-gilead)": ["kingdoms-ramoth.jpg"],
    "bp-battles-animated|Moabite-Ammonite Alliance (Valley of Berachah)": ["events-tools-jehoshaphat.jpg"],
    "bp-battles-animated|Israel, Judah & Edom vs. Mesha of Moab (Kir-hareseth)": ["church-history-arch-mesha.jpg"],
    "bp-battles-animated|Edom & Libnah Revolt under Jehoram": ["exodus-judges-bozrah.jpg"],
    "bp-battles-animated|Philistine & Arab Raid on Jerusalem": ["exodus-judges-philistine-pottery.jpg"],
    "bp-battles-animated|Jehu's Chariot Charge & Purge (Jezreel)": ["kingdoms-jehu.jpg"],
    "bp-battles-animated|Amaziah at Valley of Salt & Beth-shemesh": ["exodus-judges-ark-return.jpg"],
    "bp-battles-animated|Syro-Ephraimite War (Rezin & Pekah vs. Ahaz)": ["intertest-damascus.jpg"],
    "bp-battles-animated|Nebuchadnezzar's Final Siege of Jerusalem": ["jeremiah-weeping-jerusalem-586bc.jpg"],
    "bp-battles-animated|Battle of Elasa (Judas Maccabeus)": ["events-tools-elasa.jpg"],
    "bp-battles-animated|Pompey's Capture of Jerusalem": ["intertest-pompey-jerusalem.jpg"],
    "bp-battles-animated|First Jewish War & Titus's Siege of Jerusalem": ["fall-of-jerusalem-ad70-temple.jpg"],
    "bp-battles-animated|Bar Kokhba Revolt (Betar)": ["events-tools-bar-kokhba.jpg"],
    "bp-battles-animated|Joshua's Conquest & Jericho Siege": ["walls-of-jericho-joshua-trumpets.jpg"],
    "bp-battles-animated|Gideon's Night Attack & Midianite Rout": ["gideon-300-midian.jpg"],
    "bp-battles-animated|David's Ammonite & Aramean Campaigns": ["exodus-judges-amman.jpg"],
    "bp-battles-animated|campaign|Nebuchadnezzar's Final Siege of Jerusalem": ["kingdoms-riblah.jpg"],
    "bp-battles-animated|Titus's Roman Siege of Jerusalem (AD 66–73)": ["fall-of-jerusalem-ad70-temple.jpg"],
    "btl-kings-prophets|Saul": ["kingdoms-gilboa.jpg"],
    "btl-kings-prophets|David": ["ark-entering-jerusalem-david.jpg"],
    "btl-kings-prophets|Solomon": ["solomon-wisdom-judgment-court.jpg"],
    "btl-kings-prophets|Jeroboam I": ["events-tools-jeroboam-altar.jpg"],
    "btl-kings-prophets|Nadab": ["kingdoms-rehoboam.jpg"],
    "btl-kings-prophets|Baasha": ["events-tools-asa-zerah.jpg"],
    "btl-kings-prophets|Elah": ["exodus-judges-samaria.jpg"],
    "btl-kings-prophets|Zimri": ["exodus-judges-samaria.jpg"],
    "btl-kings-prophets|Omri": ["intertest-samaria-ostraca.jpg"],
    "btl-kings-prophets|Ahab": ["kingdoms-naboth.jpg"],
    "btl-kings-prophets|Ahaziah (Israel)": ["exodus-judges-ekron.jpg"],
    "btl-kings-prophets|Joram (Jehoram)": ["kingdoms-jehu.jpg"],
    "btl-kings-prophets|Jehu": ["kingdoms-jehu.jpg"],
    "btl-kings-prophets|Jehoahaz (Israel)": ["kingdoms-hazael.jpg"],
    "btl-kings-prophets|Jehoash (Joash)": ["elisha-chariots-of-fire-dothan.jpg"],
    "btl-kings-prophets|Jeroboam II": ["amos-tekoa-shepherd-prophet.jpg"],
    "btl-kings-prophets|Zechariah": ["intertest-samaria-ostraca.jpg"],
    "btl-kings-prophets|Shallum": ["intertest-samaria-ostraca.jpg"],
    "btl-kings-prophets|Menahem": ["kingdoms-tiglath.jpg"],
    "btl-kings-prophets|Pekahiah": ["intertest-samaria-ostraca.jpg"],
    "btl-kings-prophets|Pekah": ["kingdoms-tiglath.jpg"],
    "btl-kings-prophets|Hoshea": ["assyrian-exile-samaria-722bc.jpg"],
    "btl-kings-prophets|Rehoboam": ["kingdoms-rehoboam.jpg"],
    "btl-kings-prophets|Abijah (Abijam)": ["events-tools-abijah-jeroboam.jpg"],
    "btl-kings-prophets|Asa": ["events-tools-asa-zerah.jpg"],
    "btl-kings-prophets|Jehoshaphat": ["events-tools-jehoshaphat.jpg"],
    "btl-kings-prophets|Jehoram (Judah)": ["exodus-judges-bozrah.jpg"],
    "btl-kings-prophets|Ahaziah (Judah)": ["kingdoms-jehu.jpg"],
    "btl-kings-prophets|Athaliah (Usurper)": ["events-tools-athaliah.jpg"],
    "btl-kings-prophets|Joash (Jehoash)": ["events-tools-athaliah.jpg"],
    "btl-kings-prophets|Amaziah": ["exodus-judges-dana.jpg"],
    "btl-kings-prophets|Uzziah (Azariah)": ["events-tools-uzziah.jpg"],
    "btl-kings-prophets|Jotham": ["exodus-judges-judea.jpg"],
    "btl-kings-prophets|Ahaz": ["events-tools-isaiah-immanuel.jpg"],
    "btl-kings-prophets|Hezekiah": ["hezekiah-sennacherib-jerusalem.jpg"],
    "btl-kings-prophets|Manasseh": ["events-tools-manasseh-king.jpg"],
    "btl-kings-prophets|Amon": ["events-tools-manasseh-king.jpg"],
    "btl-kings-prophets|Josiah": ["josiah-rediscovering-book-of-law.jpg"],
    "btl-kings-prophets|Jehoahaz (Judah)": ["events-tools-josiah-megiddo.jpg"],
    "btl-kings-prophets|Jehoiakim": ["events-tools-jehoiakim-scroll.jpg"],
    "btl-kings-prophets|Jehoiachin": ["church-history-arch-jehoiachin.jpg"],
    "btl-kings-prophets|Zedekiah": ["kingdoms-riblah.jpg"],
    "btl-kings-prophets|Samuel": ["samuel-anointing-david-bethlehem.jpg"],
    "btl-kings-prophets|Nathan": ["kingdoms-nathan.jpg"],
    "btl-kings-prophets|Ahijah": ["events-tools-ahijah-cloak.jpg"],
    "btl-kings-prophets|Elijah": ["elijah-mount-carmel-fire.jpg"],
    "btl-kings-prophets|Elisha": ["kingdoms-elisha-call.jpg"],
    "btl-kings-prophets|Obadiah": ["exodus-judges-bozrah.jpg"],
    "btl-kings-prophets|Joel": ["kingdoms-joel.jpg"],
    "btl-kings-prophets|Jonah": ["jonah-nineveh-gates.jpg"],
    "btl-kings-prophets|Amos": ["amos-tekoa-shepherd-prophet.jpg"],
    "btl-kings-prophets|Hosea": ["hosea-prophesying-samaria-market.jpg"],
    "btl-kings-prophets|Isaiah": ["isaiah-temple-vision.jpg"],
    "btl-kings-prophets|Micah": ["micah-bethlehem-prophecy-hills.jpg"],
    "btl-kings-prophets|Nahum": ["kingdoms-nahum.jpg"],
    "btl-kings-prophets|Zephaniah": ["kingdoms-zephaniah.jpg"],
    "btl-kings-prophets|Habakkuk": ["habakkuk-watchtower-judah.jpg"],
    "btl-kings-prophets|Jeremiah": ["jeremiah-weeping-jerusalem-586bc.jpg"],
    "btl-kings-prophets|Daniel": ["daniel-lions-den-babylon.jpg"],
    "btl-kings-prophets|Ezekiel": ["ezekiel-valley-dry-bones.jpg"],
    "btl-parallel-timeline|Creation & Eden": ["garden-of-eden-creation.jpg"],
    "btl-parallel-timeline|The Great Flood (Noah)": ["noahs-ark-mount-ararat-rainbow.jpg"],
    "btl-parallel-timeline|Tower of Babel & Dispersion": ["tower-of-babel-shinar-plain.jpg"],
    "btl-parallel-timeline|Call of Abraham": ["abraham-leaving-ur-caravan.jpg"],
    "btl-parallel-timeline|Jacob & Joseph in Egypt": ["creation-patriarchs-jacob-egypt.jpg"],
    "btl-parallel-timeline|The Exodus & Mount Sinai": ["ten-commandments-mount-sinai.jpg"],
    "btl-parallel-timeline|Conquest of Canaan (Joshua)": ["walls-of-jericho-joshua-trumpets.jpg"],
    "btl-parallel-timeline|United Monarchy Established": ["solomons-temple-jerusalem.jpg"],
    "btl-parallel-timeline|Divided Kingdom (Israel & Judah)": ["kingdoms-rehoboam.jpg"],
    "btl-parallel-timeline|Fall of Samaria (Assyrian Exile)": ["assyrian-exile-samaria-722bc.jpg"],
    "btl-parallel-timeline|Fall of Jerusalem & First Temple": ["jeremiah-weeping-jerusalem-586bc.jpg"],
    "btl-parallel-timeline|Decree of Cyrus & Return": ["intertest-zerubbabel-temple.jpg"],
    "btl-parallel-timeline|Maccabean Revolt & Hanukkah": ["maccabees-temple-hanukkah.jpg"],
    "btl-parallel-timeline|Birth of Jesus in Bethlehem": ["nativity-bethlehem-shepherds.jpg"],
    "btl-parallel-timeline|Crucifixion, Resurrection & Pentecost": ["day-of-pentecost-upper-room.jpg"],
    "btl-parallel-timeline|Paul's Missionary Journeys": ["paul-preaching-mars-hill-athens.jpg"],
    "btl-parallel-timeline|Destruction of Second Temple": ["fall-of-jerusalem-ad70-temple.jpg"],
    "btl-parallel-timeline|John on Patmos (Revelation)": ["john-patmos-revelation.jpg"],
    "btl-parallel-timeline|Apostolic Fathers: Ignatius of Antioch": ["church-history-arch-ignatius.jpg"],
    "btl-parallel-timeline|Martyrdom of Polycarp of Smyrna": ["smyrna-polycarp-roman-arena.jpg"],
    "btl-parallel-timeline|Irenaeus & the New Testament Canon": ["church-history-arch-irenaeus.jpg"],
    "btl-parallel-timeline|Edict of Milan": ["church-history-arch-edict-of-milan.jpg"],
    "btl-parallel-timeline|Council of Nicaea": ["council-of-nicaea-ad325.jpg"],
    "btl-parallel-timeline|Jerome's Latin Vulgate": ["church-history-arch-jerome.jpg"],
    "btl-parallel-timeline|Augustine of Hippo": ["church-history-arch-augustine.jpg"],
    "btl-parallel-timeline|Patrick's Mission to Ireland": ["church-history-arch-patrick.jpg"],
    "btl-parallel-timeline|Council of Chalcedon": ["church-history-arch-chalcedon.jpg"],
    "btl-parallel-timeline|Celtic Monasteries: Iona & Lindisfarne": ["iona-abbey-early-celtic-church.jpg"],
    "btl-parallel-timeline|Boniface's Mission to Germany": ["church-history-arch-boniface.jpg"],
    "btl-parallel-timeline|Charlemagne Crowned Emperor": ["early-church-aachen.jpg"],
    "btl-parallel-timeline|Great Schism: East & West": ["early-church-hagia-sophia.jpg"],
    "btl-parallel-timeline|Peter Waldo & the Waldenses": ["waldensians-alpine-valley-preachers.jpg"],
    "btl-parallel-timeline|Thomas Aquinas": ["church-history-arch-aquinas.jpg"],
    "btl-parallel-timeline|Wycliffe's English Bible": ["wycliffe-tyndale-bible-translation.jpg"],
    "btl-parallel-timeline|Jan Hus at Constance": ["church-history-arch-hus-constance.jpg"],
    "btl-parallel-timeline|Gutenberg Bible": ["gutenberg-bible-printing-press-1455.jpg"],
    "btl-parallel-timeline|Erasmus's Greek New Testament": ["church-history-arch-erasmus.jpg"],
    "btl-parallel-timeline|Luther's 95 Theses": ["martin-luther-wittenberg-1517.jpg"],
    "btl-parallel-timeline|Tyndale's English New Testament": ["wycliffe-tyndale-bible-translation.jpg"],
    "btl-parallel-timeline|Calvin in Geneva": ["church-history-arch-reformation-wall.jpg"],
    "btl-parallel-timeline|John Knox & the Scottish Reformation": ["church-history-arch-john-knox.jpg"],
    "btl-parallel-timeline|King James Bible": ["king-james-bible-translators-1611.jpg"],
    "btl-parallel-timeline|Pilgrims Land at Plymouth": ["mayflower-compact-plymouth-1620.jpg"],
    "btl-parallel-timeline|First Great Awakening": ["great-awakening-open-air-preaching.jpg"],
    "btl-parallel-timeline|William Carey in India": ["church-history-arch-william-carey.jpg"],
    "btl-parallel-timeline|Adoniram Judson in Burma": ["church-history-arch-adoniram-judson.jpg"],
    "btl-parallel-timeline|Hudson Taylor & the China Inland Mission": ["church-history-arch-hudson-taylor.jpg"],
    "btl-parallel-timeline|Charles Spurgeon in London": ["church-history-arch-charles-spurgeon.jpg"],
    "btl-parallel-timeline|Azusa Street Revival": ["church-history-arch-azusa.jpg"],
    "btl-parallel-timeline|Edinburgh World Missionary Conference": ["church-history-arch-edinburgh-1910.jpg"],
    "btl-parallel-timeline|Confessing Church & Dietrich Bonhoeffer": ["church-history-arch-bonhoeffer.jpg"],
    "btl-parallel-timeline|Dead Sea Scrolls Discovered": ["dead-sea-scrolls-qumran-caves.jpg"],
    "btl-parallel-timeline|Modern State of Israel": ["church-history-arch-israel-1948.jpg"],
    "btl-parallel-timeline|Billy Graham Crusades": ["church-history-arch-billy-graham.jpg"],
    "btl-parallel-timeline|Wycliffe Bible Translators": ["church-history-arch-wycliffe-translators.jpg"],
    "btl-parallel-timeline|Chinese House Churches": ["church-history-arch-chinese-church.jpg"],
    "btl-parallel-timeline|Global South Church Growth": ["church-history-arch-korean-church.jpg"],
    "btl-parallel-timeline|Othniel & Ehud (Early Judges)": ["exodus-judges-ehud.jpg"],
    "btl-parallel-timeline|Deborah & Barak": ["deborah-barak-kishon-river.jpg"],
    "btl-parallel-timeline|Gideon": ["gideon-300-midian.jpg"],
    "btl-parallel-timeline|Samson & Samuel": ["exodus-judges-delilah.jpg"],
    "btl-parallel-timeline|King Saul": ["kingdoms-gilboa.jpg"],
    "btl-parallel-timeline|King David": ["life-jesus-city-of-david.jpg"],
    "btl-parallel-timeline|King Solomon": ["solomons-temple-jerusalem.jpg"],
    "btl-parallel-timeline|Ahab (Israel) & Jehoshaphat (Judah)": ["elijah-mount-carmel-fire.jpg"],
    "btl-parallel-timeline|Jeroboam II (Israel) & Uzziah (Judah)": ["church-history-arch-amos-earthquake.jpg"],
    "btl-parallel-timeline|King Hezekiah": ["hezekiah-sennacherib-jerusalem.jpg"],
    "btl-parallel-timeline|King Josiah": ["josiah-rediscovering-book-of-law.jpg"],
    "btl-parallel-timeline|Zerubbabel, Ezra & Nehemiah": ["nehemiah-rebuilding-walls.jpg"],
    "btl-parallel-timeline|Hasmonean Dynasty": ["intertest-hasmonean-coin.jpg"],
    "btl-parallel-timeline|Herod the Great": ["herod-rebuilding-second-temple.jpg"],
    "btl-parallel-timeline|Pontius Pilate & Herod Antipas": ["life-jesus-trial-before-pilate.jpg"],
    "btl-parallel-timeline|Trajan & Hadrian (Roman Empire at its Height)": ["events-tools-trajan.jpg"],
    "btl-parallel-timeline|Constantine the Great": ["constantine-milvian-bridge-ad312.jpg"],
    "btl-parallel-timeline|Justinian I (Byzantine Empire)": ["church-history-arch-justinian.jpg"],
    "btl-parallel-timeline|Charlemagne & the Carolingians": ["early-church-aachen.jpg"],
    "btl-parallel-timeline|Holy Roman Empire": ["events-tools-holy-roman-empire.jpg"],
    "btl-parallel-timeline|Tudor & Stuart Monarchs of England": ["king-james-bible-translators-1611.jpg"],
    "btl-parallel-timeline|British Empire": ["events-tools-british-empire.jpg"],
    "btl-parallel-timeline|Presidents of the United States": ["events-tools-us-presidents.jpg"],
    "btl-parallel-timeline|Job (Traditional Early Date)": ["job-restored-land-of-uz.jpg"],
    "btl-parallel-timeline|Pentateuch (Gen–Deut)": ["mount-sinai-ten-commandments.jpg"],
    "btl-parallel-timeline|Joshua, Judges & Ruth": ["ruth-boaz-bethlehem.jpg"],
    "btl-parallel-timeline|Psalms, Proverbs, Song & Ecclesiastes": ["solomon-wisdom-judgment-court.jpg"],
    "btl-parallel-timeline|Early Prophets (Obadiah, Joel, Jonah, Amos, Hosea)": ["jonah-nineveh-gates.jpg"],
    "btl-parallel-timeline|Isaiah & Micah": ["micah-bethlehem-prophecy-hills.jpg"],
    "btl-parallel-timeline|Nahum, Zephaniah, Habakkuk, Jeremiah & Lamentations": ["jeremiah-weeping-jerusalem-586bc.jpg"],
    "btl-parallel-timeline|Ezekiel, Daniel & 1–2 Kings": ["church-history-arch-jehoiachin.jpg"],
    "btl-parallel-timeline|Haggai, Zechariah, Esther, Ezra, Nehemiah, 1–2 Chr & Malachi": ["nehemiah-rebuilding-walls.jpg"],
    "btl-parallel-timeline|James & Galatians": ["events-tools-james-apostle.jpg"],
    "btl-parallel-timeline|Paul's Major Epistles (Thess, Cor, Rom)": ["paul-corinth-tentmaking-agora.jpg"],
    "btl-parallel-timeline|Synoptic Gospels & Acts (Mark, Matt, Luke, Acts)": ["early-church-luke-writing.jpg"],
    "btl-parallel-timeline|Prison & Pastoral Epistles, Hebrews, 1–2 Peter, Jude": ["paul-rome-house-arrest-letters.jpg"],
    "btl-parallel-timeline|Gospel of John, 1–3 John & Revelation": ["john-patmos-revelation.jpg"],
    "btl-parallel-timeline|Writings of the Apostolic Fathers": ["smyrna-polycarp-roman-arena.jpg"],
    "btl-parallel-timeline|Old Latin & Syriac Versions": ["church-history-arch-edessa-peshitta.jpg"],
    "btl-parallel-timeline|Jerome's Vulgate Translation": ["church-history-arch-jerome.jpg"],
    "btl-parallel-timeline|Gothic Bible (Ulfilas)": ["events-tools-ulfilas.jpg"],
    "btl-parallel-timeline|Lindisfarne Gospels": ["events-tools-lindisfarne.jpg"],
    "btl-parallel-timeline|Gutenberg Bible (Printed Vulgate)": ["gutenberg-bible-printing-press-1455.jpg"],
    "btl-parallel-timeline|Luther's German Bible": ["events-tools-luther-bible.jpg"],
    "btl-parallel-timeline|Tyndale's New Testament": ["wycliffe-tyndale-bible-translation.jpg"],
    "btl-parallel-timeline|Geneva Bible": ["events-tools-geneva-bible.jpg"],
    "btl-parallel-timeline|Carey & Judson Mission Translations": ["church-history-arch-william-carey.jpg"],
    "btl-parallel-timeline|Modern Translations & Wycliffe Bible Translators": ["church-history-arch-wycliffe-translators.jpg"],
    "btl-parallel-timeline|Sumerian City-States & Cuneiform": ["creation-patriarchs-uruk.jpg"],
    "btl-parallel-timeline|Old Kingdom Egypt & Great Pyramids": ["church-history-arch-egyptian-pyramids.jpg"],
    "btl-parallel-timeline|Indus Valley Civilization (Harappa & Mohenjo-daro)": ["creation-patriarchs-indus.jpg"],
    "btl-parallel-timeline|Akkadian Empire (Sargon the Great)": ["creation-patriarchs-akkad.jpg"],
    "btl-parallel-timeline|Middle Kingdom Egypt": ["creation-patriarchs-middle-kingdom.jpg"],
    "btl-parallel-timeline|Old Babylonian Empire (Hammurabi)": ["creation-patriarchs-hammurabi.jpg"],
    "btl-parallel-timeline|Shang Dynasty China": ["exodus-judges-shang.jpg"],
    "btl-parallel-timeline|New Kingdom Egypt (18th–19th Dynasties)": ["exodus-judges-new-kingdom.jpg"],
    "btl-parallel-timeline|Hittite Empire & Mycenaean Greece": ["creation-patriarchs-hittites.jpg"],
    "btl-parallel-timeline|Olmec Civilization (Mesoamerica)": ["exodus-judges-olmec.jpg"],
    "btl-parallel-timeline|Zhou Dynasty China": ["exodus-judges-zhou.jpg"],
    "btl-parallel-timeline|Neo-Assyrian Empire": ["empire-assur-ziggurat-ruins.jpg"],
    "btl-parallel-timeline|Founding of Rome (Traditional)": ["events-tools-rome-founding.jpg"],
    "btl-parallel-timeline|Neo-Babylonian Empire (Nebuchadnezzar II)": ["empire-babylon-ishtar-gate.jpg"],
    "btl-parallel-timeline|Achaemenid Persian Empire (Cyrus the Great)": ["empire-persepolis-gate-of-all-nations.jpg"],
    "btl-parallel-timeline|Classical Greece (Athens & Sparta)": ["events-tools-parthenon.jpg"],
    "btl-parallel-timeline|Alexander the Great & Hellenistic Kingdoms": ["empire-battle-of-issus-alexander-mosaic.jpg"],
    "btl-parallel-timeline|Maurya Empire (India · Ashoka)": ["intertest-maurya-lion-capital.jpg"],
    "btl-parallel-timeline|Qin & Han Dynasty China": ["events-tools-qin-han.jpg"],
    "btl-parallel-timeline|Preclassic Maya (El Mirador)": ["intertest-maya-el-mirador.jpg"],
    "btl-parallel-timeline|Roman Empire (Augustus to Trajan)": ["empire-augustus-prima-porta-rome.jpg"],
    "btl-parallel-timeline|Roman Empire at its Height": ["events-tools-colosseum.jpg"],
    "btl-parallel-timeline|Crisis of the Third Century": ["events-tools-third-century-crisis.jpg"],
    "btl-parallel-timeline|Diocletian's Great Persecution": ["events-tools-diocletian.jpg"],
    "btl-parallel-timeline|Fall of the Western Roman Empire": ["early-church-western-rome-fall.jpg"],
    "btl-parallel-timeline|Byzantine Empire & Justinian": ["church-history-arch-justinian.jpg"],
    "btl-parallel-timeline|Rise of Islam": ["events-tools-mecca.jpg"],
    "btl-parallel-timeline|Battle of Tours": ["battle-of-tours-ad732.jpg"],
    "btl-parallel-timeline|Viking Age": ["events-tools-viking.jpg"],
    "btl-parallel-timeline|Crusades": ["first-crusade-jerusalem-1099.jpg"],
    "btl-parallel-timeline|Magna Carta": ["magna-carta-runnymede.jpg"],
    "btl-parallel-timeline|Fall of Constantinople": ["fall-of-constantinople-1453.jpg"],
    "btl-parallel-timeline|Printing Press in Europe": ["gutenberg-bible-printing-press-1455.jpg"],
    "btl-parallel-timeline|Age of Exploration": ["events-tools-exploration.jpg"],
    "btl-parallel-timeline|Thirty Years War": ["church-history-arch-peace-of-westphalia.jpg"],
    "btl-parallel-timeline|American Revolution": ["liberty-bell-independence-hall-1776.jpg"],
    "btl-parallel-timeline|Industrial Revolution": ["events-tools-industrial.jpg"],
    "btl-parallel-timeline|British Empire at its Height": ["events-tools-british-empire.jpg"],
    "btl-parallel-timeline|World War I": ["events-tools-world-war-one.jpg"],
    "btl-parallel-timeline|World War II": ["events-tools-world-war-two.jpg"],
    "btl-parallel-timeline|Cold War": ["events-tools-cold-war.jpg"],
    "btl-parallel-timeline|Space Age": ["events-tools-space-age.jpg"],
    "btl-parallel-timeline|Digital & Global Era": ["events-tools-digital-era.jpg"],
    "btl-guided-stories|1. God Creates the World & Eden": ["garden-of-eden-creation.jpg"],
    "btl-guided-stories|2. Noah Builds the Giant Ark": ["noahs-ark-mount-ararat-rainbow.jpg"],
    "btl-guided-stories|3. The Tower of Babel": ["tower-of-babel-shinar-plain.jpg"],
    "btl-guided-stories|4. Abraham Follows God's Starry Promise": ["abraham-covenant-stars.jpg"],
    "btl-guided-stories|5. Joseph's Colorful Coat & Egypt's Rescue": ["joseph-coat-of-many-colors.jpg"],
    "btl-guided-stories|6. Baby Moses in the Basket & Burning Bush": ["exodus-judges-finding-moses.jpg"],
    "btl-guided-stories|7. Crossing the Red Sea on Dry Ground": ["red-sea-crossing.jpg"],
    "btl-guided-stories|8. The Ten Commandments at Mount Sinai": ["mount-sinai-ten-commandments.jpg"],
    "btl-guided-stories|9. The Walls of Jericho Tumble Down": ["jericho-walls-falling.jpg"],
    "btl-guided-stories|10. Gideon's 300 Torches & Pitchers": ["gideon-300-midian.jpg"],
    "btl-guided-stories|11. Ruth's Kindness in Bethlehem": ["ruth-and-naomi-bethlehem-fields.jpg"],
    "btl-guided-stories|12. Young David & the Giant Goliath": ["david-and-goliath-elah-valley.jpg"],
    "btl-guided-stories|13. King Solomon Builds the Golden Temple": ["solomons-temple-jerusalem.jpg"],
    "btl-guided-stories|14. Elijah & Fire from Heaven on Mount Carmel": ["elijah-mount-carmel-fire.jpg"],
    "btl-guided-stories|15. Jonah & the Great Fish": ["jonah-nineveh-gates.jpg"],
    "btl-guided-stories|16. Daniel in the Lions' Den": ["daniel-in-the-lions-den.jpg"],
    "btl-guided-stories|17. Jesus Is Born in Bethlehem": ["nativity-bethlehem-shepherds.jpg"],
    "btl-guided-stories|18. Jesus Calms the Storm & Feeds 5,000": ["jesus-calming-storm-galilee.jpg"],
    "btl-guided-stories|19. The Empty Tomb on Easter Morning": ["empty-tomb-resurrection.jpg"],
    "btl-guided-stories|20. Paul's Shipwreck Adventure on Malta": ["paul-shipwreck-malta.jpg"],
    "btl-guided-stories|Session 1: Annunciation in Nazareth": ["events-tools-annunciation.jpg"],
    "btl-guided-stories|Session 2: Birth in Bethlehem": ["nativity-bethlehem-shepherds.jpg"],
    "btl-guided-stories|Session 3: Baptism at the Jordan": ["jesus-baptism-jordan.jpg"],
    "btl-guided-stories|Session 4: First Sign at Cana": ["wedding-at-cana-water-to-wine.jpg"],
    "btl-guided-stories|Session 5: Woman at Jacob's Well": ["jesus-woman-at-jacobs-well.jpg"],
    "btl-guided-stories|Session 6: Capernaum Ministry & Call of Disciples": ["jesus-calling-fishermen-galilee.jpg"],
    "btl-guided-stories|Session 7: Sermon on the Mount": ["sermon-on-the-mount-galilee.jpg"],
    "btl-guided-stories|Session 8: Peter's Confession & Transfiguration": ["transfiguration-mount-hermon.jpg"],
    "btl-guided-stories|Session 9: Raising of Lazarus at Bethany": ["raising-of-lazarus-bethany.jpg"],
    "btl-guided-stories|Session 10: Triumphal Entry & Last Supper": ["triumphal-entry-palm-sunday.jpg"],
    "btl-guided-stories|Session 11: Gethsemane, Golgotha & Empty Tomb": ["calvary-three-crosses-golgotha.jpg"],
    "btl-guided-stories|Session 12: Great Commission & Ascension": ["ascension-mount-of-olives.jpg"],
    "btl-guided-stories|1. Birthplace in Tarsus": ["early-church-tarsus-roman-road.jpg"],
    "btl-guided-stories|2. Conversion on the Damascus Road": ["road-to-damascus-paul.jpg"],
    "btl-guided-stories|3. Sending Church at Antioch": ["early-church-antioch-church.jpg"],
    "btl-guided-stories|4. Paphos, Cyprus": ["early-church-paphos-elymas.jpg"],
    "btl-guided-stories|5. Pisidian Antioch & Galatia": ["early-church-pisidian-antioch.jpg"],
    "btl-guided-stories|6. Philippi (First Church in Europe)": ["lydia-by-river-philippi.jpg"],
    "btl-guided-stories|7. Thessalonica & Berea": ["early-church-berea.jpg"],
    "btl-guided-stories|8. Mars Hill (Areopagus) in Athens": ["paul-mars-hill-athens.jpg"],
    "btl-guided-stories|9. 18 Months in Corinth": ["paul-corinth-tentmaking-agora.jpg"],
    "btl-guided-stories|10. Three Years in Ephesus": ["early-church-temple-artemis.jpg"],
    "btl-guided-stories|11. Arrest in Jerusalem & Caesarea": ["early-church-paul-agrippa.jpg"],
    "btl-guided-stories|12. Rome: Preaching Unhindered": ["paul-rome-house-arrest-letters.jpg"],
    "btl-guided-stories|1. The Tabernacle Built at Mount Sinai": ["tabernacle-wilderness-sinai.jpg"],
    "btl-guided-stories|2. Central Sanctuary at Shiloh": ["hannah-praying-shiloh-tabernacle.jpg"],
    "btl-guided-stories|3. Priestly City of Nob": ["kingdoms-nob.jpg"],
    "btl-guided-stories|4. The High Place at Gibeon": ["events-tools-solomon-dream.jpg"],
    "btl-guided-stories|5. David Brings the Ark to Mount Zion": ["ark-entering-jerusalem-david.jpg"],
    "btl-guided-stories|6. Solomon's First Temple Dedicated": ["solomons-temple-dedication-jerusalem.jpg"],
    "btl-guided-stories|7. Destruction by Babylon": ["jeremiah-weeping-jerusalem-586bc.jpg"],
    "btl-guided-stories|8. Zerubbabel's Second Temple": ["intertest-zerubbabel-temple.jpg"],
    "btl-guided-stories|9. Herod's Grand Expansion & Jesus in the Courts": ["ancient-jerusalem-second-temple-model.jpg"],
    "btl-guided-stories|10. AD 70 Destruction & the Living Temple": ["fall-of-jerusalem-ad70-temple.jpg"],
    "btl-tabernacle-priesthood|court": ["events-tools-tabernacle-court.jpg"],
    "btl-tabernacle-priesthood|gate": ["events-tools-tabernacle-court.jpg"],
    "btl-tabernacle-priesthood|altar": ["events-tools-bronze-altar.jpg"],
    "btl-tabernacle-priesthood|laver": ["events-tools-bronze-laver.jpg"],
    "btl-tabernacle-priesthood|holy": ["events-tools-holy-place.jpg"],
    "btl-tabernacle-priesthood|lampstand": ["events-tools-menorah.jpg"],
    "btl-tabernacle-priesthood|showbread": ["events-tools-showbread.jpg"],
    "btl-tabernacle-priesthood|incense": ["events-tools-incense-altar.jpg"],
    "btl-tabernacle-priesthood|mostholy": ["events-tools-ark-mercy-seat.jpg"],
    "btl-tabernacle-priesthood|veil": ["temple-veil-torn.jpg"],
    "btl-tabernacle-priesthood|ark": ["events-tools-ark-mercy-seat.jpg"],
    "btl-tabernacle-priesthood|mercy": ["events-tools-ark-mercy-seat.jpg"],
    "btl-tabernacle-priesthood|atonement": ["events-tools-scapegoat.jpg"],
    "btl-tabernacle-priesthood|priest-0": ["gethsemane-olive-trees.jpg"],
    "btl-tabernacle-priesthood|priest-1": ["events-tools-aaron-priest.jpg"],
    "btl-tabernacle-priesthood|priest-2": ["melchizedek-blessing-abraham.jpg"],
    "btl-tabernacle-priesthood|priest-3": ["ascension-mount-of-olives.jpg"],
    "btl-tabernacle-priesthood|priest-4": ["events-tools-scapegoat.jpg"],
    "btl-tabernacle-priesthood|priest-5": ["calvary-three-crosses-golgotha.jpg"],
    "btl-tabernacle-priesthood|priest-6": ["temple-veil-torn.jpg"],
    "btl-messianic-prophecies|Seed of the woman": ["events-tools-expulsion-eden.jpg"],
    "btl-messianic-prophecies|Descendant of Abraham": ["abraham-covenant-stars.jpg"],
    "btl-messianic-prophecies|Descendant of Isaac": ["abraham-isaac-moriah.jpg"],
    "btl-messianic-prophecies|From the tribe of Judah": ["creation-patriarchs-jacob-dies.jpg"],
    "btl-messianic-prophecies|Son of David, with an everlasting throne": ["kingdoms-hebron-david.jpg"],
    "btl-messianic-prophecies|Born of a virgin": ["events-tools-annunciation.jpg"],
    "btl-messianic-prophecies|Born in Bethlehem": ["nativity-bethlehem-shepherds.jpg"],
    "btl-messianic-prophecies|Called out of Egypt": ["life-jesus-flight-into-egypt.jpg"],
    "btl-messianic-prophecies|A forerunner prepares the way": ["life-jesus-john-lamb-of-god.jpg"],
    "btl-messianic-prophecies|A light in Galilee": ["life-jesus-capernaum-synagogue.jpg"],
    "btl-messianic-prophecies|Anointed to preach good news": ["life-jesus-capernaum-synagogue.jpg"],
    "btl-messianic-prophecies|A prophet like Moses": ["mount-sinai-ten-commandments.jpg"],
    "btl-messianic-prophecies|A gentle servant": ["triumphal-entry-palm-sunday.jpg"],
    "btl-messianic-prophecies|Teaching in parables": ["parable-of-the-sower-galilee.jpg"],
    "btl-messianic-prophecies|Riding into Jerusalem on a donkey": ["triumphal-entry-palm-sunday.jpg"],
    "btl-messianic-prophecies|Betrayed by a close friend": ["events-tools-judas-betrayal.jpg"],
    "btl-messianic-prophecies|Sold for thirty pieces of silver": ["events-tools-judas-betrayal.jpg"],
    "btl-messianic-prophecies|Silent before His accusers": ["life-jesus-caiaphas-trial.jpg"],
    "btl-messianic-prophecies|Struck and spit upon": ["life-jesus-trial-before-pilate.jpg"],
    "btl-messianic-prophecies|Hands and feet pierced": ["calvary-three-crosses-golgotha.jpg"],
    "btl-messianic-prophecies|Mocked by onlookers": ["calvary-three-crosses-golgotha.jpg"],
    "btl-messianic-prophecies|Garments divided and lots cast": ["calvary-three-crosses-golgotha.jpg"],
    "btl-messianic-prophecies|Given gall and vinegar": ["calvary-three-crosses-golgotha.jpg"],
    "btl-messianic-prophecies|Pierced, and not a bone broken": ["calvary-three-crosses-golgotha.jpg"],
    "btl-messianic-prophecies|Buried with the rich": ["events-tools-burial-jesus.jpg"],
    "btl-messianic-prophecies|Raised, not left to see corruption": ["empty-tomb-resurrection.jpg"],
    "btl-messianic-prophecies|Ascended and seated at God's right hand": ["ascension-mount-of-olives.jpg"],
    "btl-revelation-ot-roots|Seven golden lampstands": ["events-tools-menorah.jpg"],
    "btl-revelation-ot-roots|One like unto the Son of man": ["john-patmos-revelation.jpg"],
    "btl-revelation-ot-roots|Four living creatures": ["events-tools-ezekiel-chariot.jpg"],
    "btl-revelation-ot-roots|Throne in heaven and the rainbow": ["events-tools-lamb-throne.jpg"],
    "btl-revelation-ot-roots|Twenty-four elders": ["events-tools-lamb-throne.jpg"],
    "btl-revelation-ot-roots|Golden altar and incense of the prayers of saints": ["events-tools-incense-altar.jpg"],
    "btl-revelation-ot-roots|The Lamb as it had been slain": ["events-tools-lamb-throne.jpg"],
    "btl-revelation-ot-roots|The sealed book": ["events-tools-lamb-throne.jpg"],
    "btl-revelation-ot-roots|The two witnesses, olive trees and candlesticks": ["zechariah-golden-lampstand-vision.jpg"],
    "btl-revelation-ot-roots|The ark of his testament seen in the temple": ["events-tools-ark-mercy-seat.jpg"],
    "btl-revelation-ot-roots|The song of Moses and the song of the Lamb": ["parting-of-the-red-sea-exodus.jpg"],
    "btl-revelation-ot-roots|Tree of life": ["garden-of-eden-creation.jpg"],
    "btl-revelation-ot-roots|The great dragon, that old serpent": ["events-tools-woman-dragon.jpg"],
    "btl-revelation-ot-roots|Woman clothed with the sun, moon and stars": ["events-tools-woman-dragon.jpg"],
    "btl-revelation-ot-roots|Michael and his angels": ["events-tools-woman-dragon.jpg"],
    "btl-revelation-ot-roots|Alpha and Omega, the first and the last": ["john-writing-revelation-patmos.jpg"],
    "btl-revelation-ot-roots|Trumpets and bowls mirroring the plagues of Egypt": ["plague-07-hail-and-fire.jpg"],
    "btl-revelation-ot-roots|Hidden manna": ["manna-quail-wilderness-sin.jpg"],
    "btl-revelation-ot-roots|The doctrine of Balaam": ["balaam-angel-vineyard-path.jpg"],
    "btl-revelation-ot-roots|Sealing of the servants of God in their foreheads": ["passover-egypt-night.jpg"],
    "btl-revelation-ot-roots|Locusts from the bottomless pit": ["plague-08-locusts-egypt.jpg"],
    "btl-revelation-ot-roots|The Lion of the tribe of Juda": ["creation-patriarchs-jacob-dies.jpg"],
    "btl-revelation-ot-roots|Four horses: white, red, black and pale": ["events-tools-four-horsemen.jpg"],
    "btl-revelation-ot-roots|Four beasts and the Son of man": ["four-beasts-daniel-7-vision.jpg"],
    "btl-revelation-ot-roots|That woman Jezebel": ["kingdoms-jehu.jpg"],
    "btl-revelation-ot-roots|Babylon the great is fallen": ["empire-babylon-ishtar-gate.jpg"],
    "btl-revelation-ot-roots|Armageddon (Har-Megiddo)": ["church-history-arch-megiddo-gate.jpg"],
    "btl-revelation-ot-roots|Gog and Magog": ["events-tools-ezekiel-chariot.jpg"],
    "btl-revelation-ot-roots|A new heaven and a new earth": ["new-jerusalem-revelation-vision.jpg"],
    "btl-revelation-ot-roots|New Jerusalem coming down from God": ["new-jerusalem-revelation-vision.jpg"],
    "btl-revelation-ot-roots|God shall wipe away all tears": ["new-jerusalem-revelation-vision.jpg"],
    "btl-revelation-ot-roots|River of water of life": ["garden-of-eden-creation.jpg"],
    "btl-genealogy|Adam to Jesus (Matthew vs. Luke)": ["adam-to-jesus-generations-scroll.jpg"],
    "btl-genealogy|The Patriarchs (Terah → Jacob)": ["creation-patriarchs-jacob-harran.jpg"],
    "btl-genealogy|The 12 Tribes of Israel (Sons of Jacob)": ["twelve-tribes-camp-banners-wilderness.jpg"],
    "btl-genealogy|House of David (Jesse → Zerubbabel)": ["events-tools-tree-of-jesse.jpg"],
    "btl-genealogy|Herodian Dynasty alongside Jesus & John": ["life-jesus-herod-the-great.jpg"],
    "btl-genealogy-lifespans|Adam": ["garden-of-eden-creation.jpg"],
    "btl-genealogy-lifespans|Seth": ["cain-abel-altars.jpg"],
    "btl-genealogy-lifespans|Enosh": ["creation-patriarchs-cain-city.jpg"],
    "btl-genealogy-lifespans|Kenan": ["adam-to-jesus-generations-scroll.jpg"],
    "btl-genealogy-lifespans|Mahalalel": ["creation-patriarchs-cain-city.jpg"],
    "btl-genealogy-lifespans|Jared": ["adam-to-jesus-generations-scroll.jpg"],
    "btl-genealogy-lifespans|Enoch": ["creation-patriarchs-preflood.jpg"],
    "btl-genealogy-lifespans|Methuselah": ["creation-patriarchs-preflood.jpg"],
    "btl-genealogy-lifespans|Lamech": ["noahs-ark-ararat.jpg"],
    "btl-genealogy-lifespans|Noah": ["noahs-ark-mount-ararat-rainbow.jpg"],
    "btl-genealogy-lifespans|Shem": ["noahs-ark-mount-ararat-rainbow.jpg"],
    "btl-genealogy-lifespans|Arpachshad": ["church-history-arch-table-of-nations.jpg"],
    "btl-genealogy-lifespans|Shelah": ["church-history-arch-table-of-nations.jpg"],
    "btl-genealogy-lifespans|Eber": ["church-history-arch-table-of-nations.jpg"],
    "btl-genealogy-lifespans|Peleg": ["tower-of-babel-shinar-plain.jpg"],
    "btl-genealogy-lifespans|Reu": ["babel-tower-scattering.jpg"],
    "btl-genealogy-lifespans|Serug": ["creation-patriarchs-ziggurat-ur.jpg"],
    "btl-genealogy-lifespans|Nahor": ["creation-patriarchs-harran.jpg"],
    "btl-genealogy-lifespans|Terah": ["creation-patriarchs-harran.jpg"],
    "btl-genealogy-lifespans|Abraham": ["abraham-covenant-stars.jpg"],
    "btl-genealogy-lifespans|Isaac": ["abraham-isaac-moriah.jpg"],
    "btl-genealogy-lifespans|Jacob": ["creation-patriarchs-jacob-egypt.jpg"],
    "btl-jesus-genealogy|Adam|Genesis 1:27; 2:7; Luke 3:38": ["garden-of-eden-creation.jpg"],
    "btl-jesus-genealogy|Seth|Genesis 5": ["cain-abel-altars.jpg"],
    "btl-jesus-genealogy|Enos (Enosh)|Genesis 5": ["creation-patriarchs-cain-city.jpg"],
    "btl-jesus-genealogy|Cainan|Genesis 5": ["adam-to-jesus-generations-scroll.jpg"],
    "btl-jesus-genealogy|Maleleel (Mahalalel)|Genesis 5": ["creation-patriarchs-cain-city.jpg"],
    "btl-jesus-genealogy|Jared|Genesis 5": ["adam-to-jesus-generations-scroll.jpg"],
    "btl-jesus-genealogy|Enoch|Genesis 5": ["creation-patriarchs-preflood.jpg"],
    "btl-jesus-genealogy|Mathusala (Methuselah)|Genesis 5": ["creation-patriarchs-preflood.jpg"],
    "btl-jesus-genealogy|Lamech|Genesis 5": ["noahs-ark-ararat.jpg"],
    "btl-jesus-genealogy|Noe (Noah)|Genesis 5": ["noahs-ark-mount-ararat-rainbow.jpg"],
    "btl-jesus-genealogy|Sem (Shem)|Genesis 5:32; 11:10": ["noahs-ark-mount-ararat-rainbow.jpg"],
    "btl-jesus-genealogy|Arphaxad|Genesis 11:10–26": ["church-history-arch-table-of-nations.jpg"],
    "btl-jesus-genealogy|Cainan|Genesis 11:10–26": ["church-history-arch-table-of-nations.jpg"],
    "btl-jesus-genealogy|Sala (Salah)|Genesis 11:10–26": ["church-history-arch-table-of-nations.jpg"],
    "btl-jesus-genealogy|Heber (Eber)|Genesis 11:10–26": ["church-history-arch-table-of-nations.jpg"],
    "btl-jesus-genealogy|Phalec (Peleg)|Genesis 11:10–26": ["tower-of-babel-shinar-plain.jpg"],
    "btl-jesus-genealogy|Ragau (Reu)|Genesis 11:10–26": ["babel-tower-scattering.jpg"],
    "btl-jesus-genealogy|Saruch (Serug)|Genesis 11:10–26": ["creation-patriarchs-ziggurat-ur.jpg"],
    "btl-jesus-genealogy|Nachor (Nahor)|Genesis 11:10–26": ["creation-patriarchs-harran.jpg"],
    "btl-jesus-genealogy|Thara (Terah)|Genesis 11:10–26": ["creation-patriarchs-harran.jpg"],
    "btl-jesus-genealogy|Abraham|Genesis 11:10–26": ["abraham-covenant-stars.jpg"],
    "btl-jesus-genealogy|Isaac|Genesis 21:3; 25:19–26": ["abraham-isaac-moriah.jpg"],
    "btl-jesus-genealogy|Jacob|Genesis 25:26; 29:35": ["creation-patriarchs-jacob-egypt.jpg"],
    "btl-jesus-genealogy|Juda (Judah)|Genesis 29:35; 49:10": ["creation-patriarchs-jacob-dies.jpg"],
    "btl-jesus-genealogy|Phares (Perez)|Genesis 38:29": ["twelve-tribes-camp-banners-wilderness.jpg"],
    "btl-jesus-genealogy|Esrom (Hezron)|Ruth 4:18–19": ["twelve-tribes-camp-banners-wilderness.jpg"],
    "btl-jesus-genealogy|Aram (Ram)|Ruth 4:19": ["twelve-tribes-camp-banners-wilderness.jpg"],
    "btl-jesus-genealogy|Aminadab|Ruth 4:19–20": ["twelve-tribes-camp-banners-wilderness.jpg"],
    "btl-jesus-genealogy|Naasson (Nahshon)|Ruth 4:20": ["twelve-tribes-camp-banners-wilderness.jpg"],
    "btl-jesus-genealogy|Salmon|Ruth 4:20–21": ["ruth-boaz-bethlehem.jpg"],
    "btl-jesus-genealogy|Booz (Boaz) & Ruth|Ruth 4:13–21": ["ruth-boaz-bethlehem.jpg"],
    "btl-jesus-genealogy|Obed|Ruth 4:17, 21–22": ["ruth-boaz-bethlehem.jpg"],
    "btl-jesus-genealogy|Jesse|Ruth 4:22; 1 Samuel 16:11–13": ["events-tools-tree-of-jesse.jpg"],
    "btl-jesus-genealogy|King David|1 Samuel 16:13; 2 Samuel 7:12–16": ["samuel-anointing-david-bethlehem.jpg"],
    "btl-jesus-genealogy|Solomon|Matthew 1:6": ["solomon-wisdom-judgment-court.jpg"],
    "btl-jesus-genealogy|Roboam (Rehoboam)|Matthew 1:7": ["kingdoms-rehoboam.jpg"],
    "btl-jesus-genealogy|Abia (Abijam)|Matthew 1:7": ["events-tools-abijah-jeroboam.jpg"],
    "btl-jesus-genealogy|Asa|Matthew 1:7": ["events-tools-asa-zerah.jpg"],
    "btl-jesus-genealogy|Josaphat (Jehoshaphat)|Matthew 1:8": ["events-tools-jehoshaphat.jpg"],
    "btl-jesus-genealogy|Joram|Matthew 1:8": ["exodus-judges-bozrah.jpg"],
    "btl-jesus-genealogy|Ozias (Uzziah)|Matthew 1:8": ["events-tools-uzziah.jpg"],
    "btl-jesus-genealogy|Joatham (Jotham)|Matthew 1:9": ["exodus-judges-judea.jpg"],
    "btl-jesus-genealogy|Achaz (Ahaz)|Matthew 1:9": ["events-tools-isaiah-immanuel.jpg"],
    "btl-jesus-genealogy|Ezekias (Hezekiah)|Matthew 1:9": ["church-history-arch-hezekiah-bulla.jpg"],
    "btl-jesus-genealogy|Manasses (Manasseh)|Matthew 1:10": ["events-tools-manasseh-king.jpg"],
    "btl-jesus-genealogy|Amon|Matthew 1:10": ["events-tools-manasseh-king.jpg"],
    "btl-jesus-genealogy|Josias (Josiah)|Matthew 1:10": ["josiah-rediscovering-book-of-law.jpg"],
    "btl-jesus-genealogy|Jechonias (Jeconiah)|Matthew 1:11": ["church-history-arch-jehoiachin.jpg"],
    "btl-jesus-genealogy|Salathiel (Shealtiel)|Matthew 1:12": ["kingdoms-babylon-exile.jpg"],
    "btl-jesus-genealogy|Zorobabel (Zerubbabel)|Matthew 1:12": ["intertest-zerubbabel-temple.jpg"],
    "btl-jesus-genealogy|Abiud|Matthew 1:13": ["events-tools-tree-of-jesse.jpg"],
    "btl-jesus-genealogy|Eliakim|Matthew 1:13": ["events-tools-tree-of-jesse.jpg"],
    "btl-jesus-genealogy|Azor|Matthew 1:13": ["events-tools-tree-of-jesse.jpg"],
    "btl-jesus-genealogy|Sadoc (Zadok)|Matthew 1:14": ["events-tools-tree-of-jesse.jpg"],
    "btl-jesus-genealogy|Achim|Matthew 1:14": ["events-tools-tree-of-jesse.jpg"],
    "btl-jesus-genealogy|Eliud|Matthew 1:14": ["events-tools-tree-of-jesse.jpg"],
    "btl-jesus-genealogy|Eleazar|Matthew 1:15": ["events-tools-tree-of-jesse.jpg"],
    "btl-jesus-genealogy|Matthan|Matthew 1:15": ["events-tools-tree-of-jesse.jpg"],
    "btl-jesus-genealogy|Jacob|Matthew 1:15": ["events-tools-tree-of-jesse.jpg"],
    "btl-jesus-genealogy|Joseph, husband of Mary|Matthew 1:16": ["life-jesus-census-of-bethlehem.jpg"],
    "btl-jesus-genealogy|Jesus Christ|Matthew 1:16": ["nativity-bethlehem-shepherds.jpg"],
    "btl-jesus-genealogy|Nathan|Luke 3:31": ["events-tools-tree-of-jesse.jpg"],
    "btl-jesus-genealogy|Mattatha|Luke 3:31": ["events-tools-tree-of-jesse.jpg"],
    "btl-jesus-genealogy|Menan|Luke 3:31": ["events-tools-tree-of-jesse.jpg"],
    "btl-jesus-genealogy|Melea|Luke 3:31": ["events-tools-tree-of-jesse.jpg"],
    "btl-jesus-genealogy|Eliakim|Luke 3:30": ["events-tools-tree-of-jesse.jpg"],
    "btl-jesus-genealogy|Jonan|Luke 3:30": ["events-tools-tree-of-jesse.jpg"],
    "btl-jesus-genealogy|Joseph|Luke 3:30": ["events-tools-tree-of-jesse.jpg"],
    "btl-jesus-genealogy|Juda (Judah)|Luke 3:30": ["events-tools-tree-of-jesse.jpg"],
    "btl-jesus-genealogy|Simeon|Luke 3:30": ["events-tools-tree-of-jesse.jpg"],
    "btl-jesus-genealogy|Levi|Luke 3:29": ["events-tools-tree-of-jesse.jpg"],
    "btl-jesus-genealogy|Matthat|Luke 3:29": ["events-tools-tree-of-jesse.jpg"],
    "btl-jesus-genealogy|Jorim|Luke 3:29": ["events-tools-tree-of-jesse.jpg"],
    "btl-jesus-genealogy|Eliezer|Luke 3:29": ["events-tools-tree-of-jesse.jpg"],
    "btl-jesus-genealogy|Jose|Luke 3:29": ["events-tools-tree-of-jesse.jpg"],
    "btl-jesus-genealogy|Er|Luke 3:28": ["events-tools-tree-of-jesse.jpg"],
    "btl-jesus-genealogy|Elmodam|Luke 3:28": ["events-tools-tree-of-jesse.jpg"],
    "btl-jesus-genealogy|Cosam|Luke 3:28": ["events-tools-tree-of-jesse.jpg"],
    "btl-jesus-genealogy|Addi|Luke 3:28": ["events-tools-tree-of-jesse.jpg"],
    "btl-jesus-genealogy|Melchi|Luke 3:28": ["events-tools-tree-of-jesse.jpg"],
    "btl-jesus-genealogy|Neri|Luke 3:27": ["events-tools-tree-of-jesse.jpg"],
    "btl-jesus-genealogy|Salathiel (Shealtiel)|Luke 3:27": ["kingdoms-babylon-exile.jpg"],
    "btl-jesus-genealogy|Zorobabel (Zerubbabel)|Luke 3:27": ["intertest-zerubbabel-temple.jpg"],
    "btl-jesus-genealogy|Rhesa|Luke 3:27": ["events-tools-tree-of-jesse.jpg"],
    "btl-jesus-genealogy|Joanna|Luke 3:27": ["events-tools-tree-of-jesse.jpg"],
    "btl-jesus-genealogy|Juda (Judah)|Luke 3:26": ["events-tools-tree-of-jesse.jpg"],
    "btl-jesus-genealogy|Joseph|Luke 3:26": ["events-tools-tree-of-jesse.jpg"],
    "btl-jesus-genealogy|Semei|Luke 3:26": ["events-tools-tree-of-jesse.jpg"],
    "btl-jesus-genealogy|Mattathias|Luke 3:26": ["adam-to-jesus-generations-scroll.jpg"],
    "btl-jesus-genealogy|Maath|Luke 3:26": ["events-tools-tree-of-jesse.jpg"],
    "btl-jesus-genealogy|Nagge|Luke 3:25": ["events-tools-tree-of-jesse.jpg"],
    "btl-jesus-genealogy|Esli|Luke 3:25": ["adam-to-jesus-generations-scroll.jpg"],
    "btl-jesus-genealogy|Naum|Luke 3:25": ["adam-to-jesus-generations-scroll.jpg"],
    "btl-jesus-genealogy|Amos|Luke 3:25": ["adam-to-jesus-generations-scroll.jpg"],
    "btl-jesus-genealogy|Mattathias|Luke 3:25": ["adam-to-jesus-generations-scroll.jpg"],
    "btl-jesus-genealogy|Joseph|Luke 3:24": ["events-tools-tree-of-jesse.jpg"],
    "btl-jesus-genealogy|Janna|Luke 3:24": ["events-tools-tree-of-jesse.jpg"],
    "btl-jesus-genealogy|Melchi|Luke 3:24": ["events-tools-tree-of-jesse.jpg"],
    "btl-jesus-genealogy|Levi|Luke 3:24": ["events-tools-tree-of-jesse.jpg"],
    "btl-jesus-genealogy|Matthat|Luke 3:24": ["events-tools-tree-of-jesse.jpg"],
    "btl-jesus-genealogy|Heli|Luke 3:23": ["events-tools-tree-of-jesse.jpg"],
    "btl-jesus-genealogy|Joseph (as was supposed)|Luke 3:23": ["life-jesus-census-of-bethlehem.jpg"],
    "btl-jesus-genealogy|Mary|Luke 1:26–38; Luke 2:7": ["events-tools-annunciation.jpg"],
    "btl-jesus-genealogy|Jesus Christ|Luke 3:23; Luke 1:35": ["jesus-baptism-jordan.jpg"],
    "btl-weights-feasts|unit|Common Cubit (Amah)": ["events-tools-cubit-rod.jpg"],
    "btl-weights-feasts|unit|Royal / Long Cubit": ["events-tools-cubit-rod.jpg"],
    "btl-weights-feasts|unit|Span (Zeret)": ["events-tools-cubit-rod.jpg"],
    "btl-weights-feasts|unit|Handbreadth (Tepach)": ["events-tools-cubit-rod.jpg"],
    "btl-weights-feasts|unit|Measuring Reed (Qaneh)": ["events-tools-cubit-rod.jpg"],
    "btl-weights-feasts|unit|Stadium / Furlong (Stadion)": ["ancient-roman-road-via-maris.jpg"],
    "btl-weights-feasts|unit|Sabbath Day's Journey": ["ascension-mount-of-olives.jpg"],
    "btl-weights-feasts|unit|Roman Mile (Milion)": ["ancient-roman-road-via-maris.jpg"],
    "btl-weights-feasts|unit|Gerah": ["ancient-biblical-coins-weights-shekel.jpg"],
    "btl-weights-feasts|unit|Bekah (Half-Shekel)": ["ancient-biblical-coins-weights-shekel.jpg"],
    "btl-weights-feasts|unit|Shekel (Sanctuary Standard)": ["ancient-biblical-coins-weights-shekel.jpg"],
    "btl-weights-feasts|unit|Mina (Maneh / Pound)": ["parable-ten-minas.jpg"],
    "btl-weights-feasts|unit|Talent (Kikkar)": ["parable-talents.jpg"],
    "btl-weights-feasts|unit|Log (Liquid)": ["wedding-at-cana-water-to-wine.jpg"],
    "btl-weights-feasts|unit|Omer (Dry)": ["manna-quail-wilderness-sin.jpg"],
    "btl-weights-feasts|unit|Hin (Liquid)": ["wedding-at-cana-water-to-wine.jpg"],
    "btl-weights-feasts|unit|Seah (Dry)": ["parable-leaven.jpg"],
    "btl-weights-feasts|unit|Ephah (Dry) / Bath (Liquid)": ["ruth-and-naomi-bethlehem-fields.jpg"],
    "btl-weights-feasts|unit|Homer / Kor (Dry or Liquid)": ["church-history-arch-joseph-granaries.jpg"],
    "btl-weights-feasts|unit|Lepton (Widow's Mite)": ["ancient-biblical-coins-weights-shekel.jpg"],
    "btl-weights-feasts|unit|Assarion (Farthing)": ["ancient-biblical-coins-weights-shekel.jpg"],
    "btl-weights-feasts|unit|Denarius / Greek Drachma": ["life-jesus-tribute-penny.jpg"],
    "btl-weights-feasts|unit|Didrachma (Temple Tax)": ["ancient-biblical-coins-weights-shekel.jpg"],
    "btl-weights-feasts|unit|Stater / Tyrian Shekel": ["ancient-biblical-coins-weights-shekel.jpg"],
    "btl-weights-feasts|unit|Silver Talent (6,000 Denarii)": ["ancient-biblical-coins-weights-shekel.jpg"],
    "btl-weights-feasts|month|1": ["ruth-and-naomi-bethlehem-fields.jpg"],
    "btl-weights-feasts|month|2": ["solomons-temple-jerusalem.jpg"],
    "btl-weights-feasts|month|3": ["parable-wheat-and-tares.jpg"],
    "btl-weights-feasts|month|4": ["twelve-spies-eschol-grapes.jpg"],
    "btl-weights-feasts|month|5": ["jeremiah-weeping-jerusalem-586bc.jpg"],
    "btl-weights-feasts|month|6": ["twelve-spies-eschol-grapes.jpg"],
    "btl-weights-feasts|month|7": ["events-tools-sukkot.jpg"],
    "btl-weights-feasts|month|8": ["gethsemane-olive-trees.jpg"],
    "btl-weights-feasts|month|9": ["maccabees-temple-hanukkah.jpg"],
    "btl-weights-feasts|month|10": ["jeremiah-weeping-jerusalem-586bc.jpg"],
    "btl-weights-feasts|month|11": ["events-tools-aaron-rod.jpg"],
    "btl-weights-feasts|month|12": ["queen-esther-before-king-susa.jpg"],
    "btl-weights-feasts|feast|Passover (Pesach)": ["passover-egypt-night.jpg"],
    "btl-weights-feasts|feast|Feast of Unleavened Bread (Matzot)": ["hebrew-feasts-menorah-shofar.jpg"],
    "btl-weights-feasts|feast|Feast of Firstfruits (Bikkurim)": ["ruth-and-naomi-bethlehem-fields.jpg"],
    "btl-weights-feasts|feast|Feast of Weeks / Pentecost (Shavuot)": ["day-of-pentecost-upper-room.jpg"],
    "btl-weights-feasts|feast|Feast of Trumpets (Yom Teruah / Rosh Hashanah)": ["hebrew-feasts-menorah-shofar.jpg"],
    "btl-weights-feasts|feast|Day of Atonement (Yom Kippur)": ["events-tools-scapegoat.jpg"],
    "btl-weights-feasts|feast|Feast of Tabernacles / Booths (Sukkot)": ["events-tools-sukkot.jpg"],
    "btl-weights-feasts|feast|Hanukkah (Feast of Dedication)": ["maccabees-temple-hanukkah.jpg"],
    "btl-weights-feasts|feast|Purim (Feast of Lots)": ["queen-esther-before-king-susa.jpg"],
    "btl-elevation|Dead Sea": ["creation-patriarchs-siddim.jpg"],
    "btl-elevation|Dead Sea North": ["dead-sea-scrolls-qumran-jar-caves.jpg"],
    "btl-elevation|Jericho": ["intertest-jericho-herodian.jpg"],
    "btl-elevation|Jordan Valley Mid": ["exodus-judges-jordan-valley.jpg"],
    "btl-elevation|Beth-shan Valley": ["exodus-judges-beth-shan.jpg"],
    "btl-elevation|Sea of Galilee": ["life-jesus-galilee-landscape.jpg"],
    "btl-elevation|Capernaum": ["life-jesus-capernaum-synagogue.jpg"],
    "btl-elevation|Hula Valley": ["exodus-judges-hula.jpg"],
    "btl-elevation|Dan": ["creation-patriarchs-dan.jpg"],
    "btl-elevation|Mount Hermon": ["events-tools-hermon.jpg"],
    "btl-elevation|Mount Hermon Slope": ["events-tools-hermon.jpg"],
    "btl-elevation|Jerusalem": ["life-jesus-olivet-discourse.jpg"],
    "btl-elevation|Mount of Olives": ["life-jesus-olivet-discourse.jpg"],
    "btl-elevation|Ma'ale Adumim Pass": ["good-samaritan-jericho-road.jpg"],
    "btl-elevation|Bethlehem": ["micah-bethlehem-prophecy-hills.jpg"],
    "btl-elevation|Hebron": ["exodus-judges-hebron.jpg"],
    "btl-elevation|Beersheba": ["creation-patriarchs-beersheba.jpg"],
    "btl-elevation|Bethel": ["creation-patriarchs-bethel-return.jpg"],
    "btl-elevation|Shiloh": ["hannah-praying-shiloh-tabernacle.jpg"],
    "btl-elevation|Shechem / Mt. Gerizim": ["intertest-mount-gerizim.jpg"],
    "btl-elevation|Samaria": ["intertest-sebaste-columns.jpg"],
    "btl-elevation|Jezreel Valley": ["exodus-judges-jezreel.jpg"],
    "btl-elevation|Nazareth": ["events-tools-nazareth.jpg"],
    "btl-elevation|Mount Tabor": ["life-jesus-mount-tabor.jpg"],
    "btl-elevation|Mount Carmel": ["elijah-mount-carmel-fire.jpg"],
    "btl-elevation|Safed / Upper Galilee": ["exodus-judges-upper-galilee.jpg"],
    "btl-elevation|Caesarea Maritima": ["empire-caesarea-maritima-ruins.jpg"],
    "btl-elevation|Joppa / Med Coast": ["early-church-tabitha-joppa.jpg"],
    "btl-elevation|Mediterranean Coast (Ashdod)": ["early-church-ashdod.jpg"],
    "btl-elevation|Mediterranean Sea": ["danite-phoenician-mediterranean-ships.jpg"],
    "btl-elevation|Shephelah Foothills": ["exodus-judges-shephelah.jpg"],
    "btl-elevation|Latrun / Emmaus": ["road-to-emmaus-sunset.jpg"],
    "btl-elevation|Mount Nebo": ["exodus-judges-nebo.jpg"],
    "btl-elevation|Amman (Rabbah)": ["exodus-judges-amman.jpg"],
    "btl-elevation|Damascus": ["intertest-damascus.jpg"],
    "btl-elevation|Mount Sinai": ["exodus-judges-sinai-mountain.jpg"],
    "btl-elevation-presets|Jericho to Jerusalem": ["good-samaritan-jericho-road.jpg"],
    "btl-elevation-presets|Mediterranean Sea to Dead Sea": ["exodus-judges-shephelah.jpg"],
    "btl-elevation-presets|Nazareth to Jerusalem": ["events-tools-nazareth.jpg"],
    "btl-elevation-presets|Mount Hermon to Sea of Galilee": ["jordan-river-sea-of-galilee-waters.jpg"],
    "btl-elevation-presets|Caesarea to Jerusalem": ["empire-caesarea-maritima-ruins.jpg"],
    "btl-parallel-church|AD 100–600 · Early Church, Fathers & Councils": ["council-of-nicaea-ad325.jpg"],
    "btl-parallel-church|AD 600–1500 · Medieval Church & Pre-Reformers": ["early-church-gregory-rome.jpg"],
    "btl-parallel-church|AD 1500–1900 · Reformation, Awakenings & Global Missions": ["church-history-arch-reformation-wall.jpg"],
    "btl-parallel-church|AD 1900–Present · Modern Church, Bible Translation & Israel": ["church-history-arch-israel-1948.jpg"],
    "bt-play-tribe-migrations|Assyrian Campaigns of Tiglath-Pileser III": ["kingdoms-tiglath.jpg"],
    "bt-play-tribe-migrations|Siege & Fall of Samaria": ["assyrian-exile-samaria-722bc.jpg"],
    "bt-play-tribe-migrations|Cimmerian & Scythian Clashes with Assyria & Urartu": ["scythian-cimmerian-steppe-riders.jpg"],
    "bt-play-tribe-migrations|Cimmerian Capture of Sardis": ["sardis-acropolis-temple-artemis.jpg"],
    "bt-play-tribe-migrations|Scythian Struggles with the Median Empire": ["scythian-cimmerian-steppe-riders.jpg"],
    "bt-play-tribe-migrations|Battle of Cyrus the Great against the Massagetae": ["events-tools-tomyris-cyrus.jpg"],
    "bt-play-tribe-migrations|Darius I's Scythian Campaign": ["behistun-rock-inscription-media.jpg"],
    "bt-play-tribe-migrations|First Battle of Moytura (Mag Tuired)": ["events-tools-moytura.jpg"],
    "bt-play-tribe-migrations|Battle of Noreia": ["events-tools-cimbri-teutones.jpg"],
    "bt-play-tribe-migrations|Battle of Arausio": ["events-tools-cimbri-teutones.jpg"],
    "bt-play-tribe-migrations|Battle of Aquae Sextiae": ["events-tools-cimbri-teutones.jpg"],
    "bt-play-tribe-migrations|Siege of Numantia": ["exodus-judges-celtiberians.jpg"],
    "bt-play-tribe-migrations|Battle of the Teutoburg Forest": ["events-tools-teutoburg.jpg"],
    "bt-play-tribe-migrations|Gothic Crossing of the Danube & Battle of Adrianople": ["events-tools-adrianople.jpg"],
    "bt-play-tribe-migrations|Celtic Britons Resist Rome: Caratacus & Boudica": ["events-tools-boudica.jpg"],
    "bt-play-tribe-migrations|Battle of Vouillé": ["events-tools-clovis-vouille.jpg"],
    "bt-play-tribe-migrations|Second Battle of Moytura (Mag Tuired)": ["events-tools-moytura.jpg"],
    "bt-play-tribe-migrations|Battle of Tailtiu against the Milesians": ["kingdoms-donegal.jpg"],
    "bt-play-tribe-migrations|Early Nordic & Viking-Age Clashes": ["events-tools-viking.jpg"],
    "bt-play-tribe-migrations|Battle of Bannockburn": ["events-tools-bannockburn.jpg"],
    "be-tribes|Manasseh (east)": ["twelve-tribes-camp-banners-wilderness.jpg"],
    "be-tribes|Reuben": ["twelve-tribes-camp-banners-wilderness.jpg"],
    "be-tribes|Gad": ["twelve-tribes-camp-banners-wilderness.jpg"],
    "be-tribes|Simeon": ["twelve-tribes-camp-banners-wilderness.jpg"],
    "be-tribes|Benjamin": ["twelve-tribes-camp-banners-wilderness.jpg"],
    "be-tribes|Dan": ["twelve-tribes-camp-banners-wilderness.jpg"],
    "be-tribes|Ephraim": ["twelve-tribes-camp-banners-wilderness.jpg"],
    "be-tribes|Manasseh (west)": ["twelve-tribes-camp-banners-wilderness.jpg"],
    "be-tribes|Issachar": ["twelve-tribes-camp-banners-wilderness.jpg"],
    "be-tribes|Zebulun": ["twelve-tribes-camp-banners-wilderness.jpg"],
    "be-tribes|Asher": ["twelve-tribes-camp-banners-wilderness.jpg"],
    "be-tribes|Naphtali": ["twelve-tribes-camp-banners-wilderness.jpg"],
    "bcf-adam-to-jesus|jesus-birth": ["nativity-bethlehem-shepherds.jpg"],
    "btl-jesus-genealogy|woman|Tamar": ["creation-patriarchs-jacob-dies.jpg"],
    "btl-jesus-genealogy|woman|Rahab": ["exodus-judges-rahab.jpg"],
    "btl-jesus-genealogy|woman|Ruth": ["ruth-boaz-bethlehem.jpg"],
    "btl-jesus-genealogy|woman|Bathsheba": ["kingdoms-nathan.jpg"],
    "btl-jesus-genealogy|woman|Mary": ["events-tools-annunciation.jpg"],
    "migration-stage|0": ["twelve-tribes-camp-banners-wilderness.jpg"],
    "migration-stage|1": ["assyrian-exile-samaria-722bc.jpg"],
    "migration-stage|2": ["caucasus-dariel-gorge-migration.jpg"],
    "migration-stage|3": ["stone-of-scone-tara-coronation.jpg"],
    "migration-stage|4": ["events-tools-exploration.jpg"],
    "kjv-book|0": ["garden-of-eden-creation.jpg"],
    "kjv-book|1": ["parting-of-the-red-sea-exodus.jpg"],
    "kjv-book|2": ["events-tools-aaron-priest.jpg"],
    "kjv-book|3": ["twelve-spies-eschol-grapes.jpg"],
    "kjv-book|4": ["promised-land-covenant-borders-vista.jpg"],
    "kjv-book|5": ["jericho-walls-falling.jpg"],
    "kjv-book|6": ["gideon-300-midian.jpg"],
    "kjv-book|7": ["ruth-boaz-bethlehem.jpg"],
    "kjv-book|8": ["samuel-anointing-david-bethlehem.jpg"],
    "kjv-book|9": ["ark-entering-jerusalem-david.jpg"],
    "kjv-book|10": ["solomons-temple-jerusalem.jpg"],
    "kjv-book|11": ["elisha-chariots-of-fire-dothan.jpg"],
    "kjv-book|12": ["kingdoms-hebron-david.jpg"],
    "kjv-book|13": ["josiah-rediscovering-book-of-law.jpg"],
    "kjv-book|14": ["ezra-reading-law-water-gate.jpg"],
    "kjv-book|15": ["nehemiah-rebuilding-walls.jpg"],
    "kjv-book|16": ["queen-esther-before-king-susa.jpg"],
    "kjv-book|17": ["job-restored-land-of-uz.jpg"],
    "kjv-book|18": ["samuel-anointing-david-bethlehem.jpg"],
    "kjv-book|19": ["solomon-wisdom-judgment-court.jpg"],
    "kjv-book|20": ["events-tools-solomon-dream.jpg"],
    "kjv-book|21": ["twelve-spies-eschol-grapes.jpg"],
    "kjv-book|22": ["isaiah-temple-vision.jpg"],
    "kjv-book|23": ["jeremiah-weeping-jerusalem-586bc.jpg"],
    "kjv-book|24": ["jeremiah-weeping-jerusalem-586bc.jpg"],
    "kjv-book|25": ["ezekiel-valley-dry-bones.jpg"],
    "kjv-book|26": ["daniel-lions-den-babylon.jpg"],
    "kjv-book|27": ["hosea-prophesying-samaria-market.jpg"],
    "kjv-book|28": ["kingdoms-joel.jpg"],
    "kjv-book|29": ["amos-tekoa-shepherd-prophet.jpg"],
    "kjv-book|30": ["exodus-judges-bozrah.jpg"],
    "kjv-book|31": ["jonah-nineveh-gates.jpg"],
    "kjv-book|32": ["micah-bethlehem-prophecy-hills.jpg"],
    "kjv-book|33": ["kingdoms-nahum.jpg"],
    "kjv-book|34": ["habakkuk-watchtower-judah.jpg"],
    "kjv-book|35": ["kingdoms-zephaniah.jpg"],
    "kjv-book|36": ["intertest-zerubbabel-temple.jpg"],
    "kjv-book|37": ["zechariah-golden-lampstand-vision.jpg"],
    "kjv-book|38": ["intertest-malachi.jpg"],
    "kjv-book|39": ["sermon-on-the-mount-galilee.jpg"],
    "kjv-book|40": ["jesus-calming-storm-galilee.jpg"],
    "kjv-book|41": ["nativity-bethlehem-shepherds.jpg"],
    "kjv-book|42": ["raising-of-lazarus-bethany.jpg"],
    "kjv-book|43": ["day-of-pentecost-upper-room.jpg"],
    "kjv-book|44": ["paul-rome-house-arrest-letters.jpg"],
    "kjv-book|45": ["paul-corinth-tentmaking-agora.jpg"],
    "kjv-book|46": ["paul-corinth-tentmaking-agora.jpg"],
    "kjv-book|47": ["early-church-pisidian-antioch.jpg"],
    "kjv-book|48": ["early-church-temple-artemis.jpg"],
    "kjv-book|49": ["lydia-by-river-philippi.jpg"],
    "kjv-book|50": ["paul-rome-house-arrest-letters.jpg"],
    "kjv-book|51": ["early-church-berea.jpg"],
    "kjv-book|52": ["early-church-berea.jpg"],
    "kjv-book|53": ["ephesus-seven-churches-revelation.jpg"],
    "kjv-book|54": ["paul-rome-house-arrest-letters.jpg"],
    "kjv-book|55": ["early-church-pisidian-antioch.jpg"],
    "kjv-book|56": ["paul-rome-house-arrest-letters.jpg"],
    "kjv-book|57": ["melchizedek-blessing-abraham.jpg"],
    "kjv-book|58": ["events-tools-james-apostle.jpg"],
    "kjv-book|59": ["early-church-peter-vision-joppa.jpg"],
    "kjv-book|60": ["transfiguration-mount-hermon.jpg"],
    "kjv-book|61": ["early-church-john-writing.jpg"],
    "kjv-book|62": ["early-church-john-writing.jpg"],
    "kjv-book|63": ["early-church-john-writing.jpg"],
    "kjv-book|64": ["creation-patriarchs-preflood.jpg"],
    "kjv-book|65": ["john-patmos-revelation.jpg"],
    "ba-ev-parables|The Sower & the Four Soils": ["parable-of-the-sower-galilee.jpg"],
    "ba-ev-parables|Wheat and Tares (Weeds)": ["parable-wheat-and-tares.jpg"],
    "ba-ev-parables|Mustard Seed & Leaven": ["parable-mustard-seed.jpg"],
    "ba-ev-parables|Hidden Treasure & Pearl of Great Price": ["parable-hidden-treasure.jpg"],
    "ba-ev-parables|The Dragnet": ["parable-dragnet.jpg"],
    "ba-ev-parables|Two Debtors": ["parable-two-debtors.jpg"],
    "ba-ev-parables|The Unforgiving Servant": ["parable-unforgiving-servant.jpg"],
    "ba-ev-parables|The Good Samaritan": ["good-samaritan-jericho-road.jpg"],
    "ba-ev-parables|Friend at Midnight": ["parable-friend-at-midnight.jpg"],
    "ba-ev-parables|The Rich Fool": ["parable-rich-fool.jpg"],
    "ba-ev-parables|The Barren Fig Tree": ["parable-barren-fig-tree.jpg"],
    "ba-ev-parables|The Great Banquet": ["parable-great-banquet.jpg"],
    "ba-ev-parables|Lost Sheep, Lost Coin & Prodigal Son": ["parable-of-the-lost-sheep-shepherd.jpg"],
    "ba-ev-parables|The Shrewd Manager": ["parable-shrewd-manager.jpg"],
    "ba-ev-parables|Rich Man and Lazarus": ["parable-rich-man-and-lazarus.jpg"],
    "ba-ev-parables|Persistent Widow & Unjust Judge": ["parable-persistent-widow.jpg"],
    "ba-ev-parables|Pharisee and Tax Collector": ["parable-pharisee-and-tax-collector.jpg"],
    "ba-ev-parables|Workers in the Vineyard": ["parable-workers-in-the-vineyard.jpg"],
    "ba-ev-parables|The Ten Minas": ["parable-ten-minas.jpg"],
    "ba-ev-parables|Two Sons & Wicked Tenants": ["parable-two-sons.jpg"],
    "ba-ev-parables|The Wedding Feast": ["parable-wedding-feast.jpg"],
    "ba-ev-parables|Ten Virgins & The Talents": ["parable-ten-virgins.jpg"],
    "ba-ev-parables|Sheep and the Goats": ["parable-sheep-and-goats.jpg"],
    "ba-ev-covenants|Noahic Covenant (The Rainbow)": ["covenant-rainbow-altar-stones.jpg"],
    "ba-ev-prophecies|Daniel: Seventy Weeks (Messiah the Prince)": ["daniel-70-weeks-jerusalem-decree.jpg"],
    "ba-ev-visions|Daniel's Vision of the Four Beasts & Son of Man": ["four-beasts-daniel-7-vision.jpg"],
    "ba-ev-judgments|The Great Flood": ["noahs-ark-mount-ararat-rainbow.jpg"],
    "ba-ev-judgments|Confusion of Languages at Babel": ["tower-of-babel-shinar-plain.jpg"],
    "ba-ev-judgments|Fall of Jerusalem to Rome (Prophesied Judgment)": ["fall-of-jerusalem-ad70-temple.jpg"],
    "ba-ev-miracles-battles|Deborah & Barak at Mount Tabor / Kishon": ["deborah-palm-tree-ephraim.jpg"],
    "ba-ev-miracles-battles|Parting of the Red Sea": ["parting-of-the-red-sea-exodus.jpg"],
    "ba-ev-miracles-battles|Naaman Healed of Leprosy in the Jordan": ["naaman-healed-jordan-river.jpg"],
    "ba-ev-miracles-battles|Daniel Delivered from the Lions' Den": ["daniel-in-the-lions-den.jpg"],
    "ba-jrn-jacob|1. Beersheba (Departure)": ["creation-patriarchs-beersheba.jpg"],
    "ba-jrn-jacob|2. Bethel (Jacob's Ladder)": ["jacobs-ladder-bethel.jpg"],
    "ba-jrn-jacob|3. Haran / Paddan-aram (20 Years)": ["creation-patriarchs-jacob-harran.jpg"],
    "ba-jrn-jacob|4. Crossing the Euphrates": ["intertest-carchemish-euphrates.jpg"],
    "ba-jrn-jacob|5. Mizpah / Galeed (Gilead)": ["creation-patriarchs-galeed.jpg"],
    "ba-jrn-jacob|6. Mahanaim (Two Camps)": ["creation-patriarchs-mahanaim.jpg"],
    "ba-jrn-jacob|7. Peniel at the Jabbok Ford": ["jacob-wrestling-angel-peniel.jpg"],
    "ba-jrn-jacob|8. Reconciliation with Esau": ["creation-patriarchs-esau.jpg"],
    "ba-jrn-jacob|9. Succoth": ["creation-patriarchs-succoth.jpg"],
    "ba-jrn-jacob|10. Shechem (Parcel of Land)": ["creation-patriarchs-shechem.jpg"],
    "ba-jrn-jacob|11. Return to Bethel": ["creation-patriarchs-bethel-return.jpg"],
    "ba-jrn-jacob|12. Bethlehem (Rachel's Tomb) & Hebron": ["creation-patriarchs-rachel-tomb.jpg"],
    "ba-jrn-stations42|1. Rameses": ["exodus-judges-leaving-egypt.jpg"],
    "ba-jrn-stations42|2. Succoth": ["creation-patriarchs-goshen.jpg"],
    "ba-jrn-stations42|3. Etham": ["creation-patriarchs-shur.jpg"],
    "ba-jrn-stations42|4. Pi-hahiroth (before Baal-zephon)": ["parting-of-the-red-sea-exodus.jpg"],
    "ba-jrn-stations42|5. Marah": ["creation-patriarchs-marah.jpg"],
    "ba-jrn-stations42|6. Elim": ["exodus-judges-elim.jpg"],
    "ba-jrn-stations42|7. Encampment by the Red Sea": ["exodus-judges-suez.jpg"],
    "ba-jrn-stations42|8. Wilderness of Sin": ["manna-quail-wilderness-sin.jpg"],
    "ba-jrn-stations42|9. Dophkah": ["exodus-judges-serabit.jpg"],
    "ba-jrn-stations42|10. Alush": ["exodus-judges-wadi-feiran.jpg"],
    "ba-jrn-stations42|11. Rephidim": ["exodus-judges-water-rock.jpg"],
    "ba-jrn-stations42|12. Wilderness of Sinai": ["wilderness-tabernacle-camp-sinai.jpg"],
    "ba-jrn-stations42|13. Kibroth-hattaavah": ["exodus-judges-sinai-south.jpg"],
    "ba-jrn-stations42|14. Hazeroth": ["exodus-judges-sinai-camp.jpg"],
    "ba-jrn-stations42|15. Rithmah": ["exodus-judges-paran.jpg"],
    "ba-jrn-stations42|16. Rimmon-perez": ["exodus-judges-negev-wadi.jpg"],
    "ba-jrn-stations42|17. Libnah": ["exodus-judges-ramon.jpg"],
    "ba-jrn-stations42|18. Rissah": ["exodus-judges-paran.jpg"],
    "ba-jrn-stations42|19. Kehelathah": ["exodus-judges-negev-acacia.jpg"],
    "ba-jrn-stations42|20. Mount Shepher": ["exodus-judges-ramon.jpg"],
    "ba-jrn-stations42|21. Haradah": ["creation-patriarchs-negev.jpg"],
    "ba-jrn-stations42|22. Makheloth": ["exodus-judges-paran.jpg"],
    "ba-jrn-stations42|23. Tahath": ["exodus-judges-negev-wadi.jpg"],
    "ba-jrn-stations42|24. Terah": ["exodus-judges-negev-acacia.jpg"],
    "ba-jrn-stations42|25. Mithkah": ["creation-patriarchs-negev.jpg"],
    "ba-jrn-stations42|26. Hashmonah": ["exodus-judges-zin.jpg"],
    "ba-jrn-stations42|27. Moseroth": ["exodus-judges-arabah.jpg"],
    "ba-jrn-stations42|28. Bene-jaakan": ["exodus-judges-timna.jpg"],
    "ba-jrn-stations42|29. Hor-haggidgad": ["exodus-judges-timna.jpg"],
    "ba-jrn-stations42|30. Jotbathah": ["exodus-judges-yotvata.jpg"],
    "ba-jrn-stations42|31. Abronah": ["exodus-judges-arabah.jpg"],
    "ba-jrn-stations42|32. Ezion-geber": ["exodus-judges-aqaba.jpg"],
    "ba-jrn-stations42|33. Kadesh (Wilderness of Zin)": ["exodus-judges-zin.jpg"],
    "ba-jrn-stations42|34. Mount Hor": ["exodus-judges-mount-hor.jpg"],
    "ba-jrn-stations42|35. Zalmonah": ["exodus-judges-dana.jpg"],
    "ba-jrn-stations42|36. Punon": ["exodus-judges-dana.jpg"],
    "ba-jrn-stations42|37. Oboth": ["exodus-judges-tafila.jpg"],
    "ba-jrn-stations42|38. Iye-abarim": ["exodus-judges-zered.jpg"],
    "ba-jrn-stations42|39. Dibon-gad": ["exodus-judges-dibon.jpg"],
    "ba-jrn-stations42|40. Almon-diblathaim": ["exodus-judges-madaba.jpg"],
    "ba-jrn-stations42|41. Mountains of Abarim (before Nebo)": ["exodus-judges-nebo.jpg"],
    "ba-jrn-stations42|42. Plains of Moab (Beth-jeshimoth to Abel-shittim)": ["exodus-judges-jordan-valley.jpg"],
    "ba-jrn-samson|1. Zorah (Birth & Nazirite Vow)": ["exodus-judges-samson-birth.jpg"],
    "ba-jrn-samson|2. Timnah (The Lion & Wedding Riddle)": ["exodus-judges-samson-lion.jpg"],
    "ba-jrn-samson|3. Ashkelon (30 Philistines)": ["exodus-judges-samson-ashkelon.jpg"],
    "ba-jrn-samson|4. Fields of Timnah (300 Foxes)": ["exodus-judges-foxes.jpg"],
    "ba-jrn-samson|5. Cleft of the Rock of Etam": ["exodus-judges-samson-etam.jpg"],
    "ba-jrn-samson|6. Lehi / Ramath-lehi (Jawbone Victory)": ["exodus-judges-samson-jawbone.jpg"],
    "ba-jrn-samson|7. Gaza (City Gates Carried Off)": ["exodus-judges-samson-gates2.jpg"],
    "ba-jrn-samson|8. Hill Facing Hebron": ["exodus-judges-samson-gates.jpg"],
    "ba-jrn-samson|9. Valley of Sorek (Delilah)": ["exodus-judges-delilah.jpg"],
    "ba-jrn-samson|10. Gaza Prison & Temple of Dagon": ["samson-temple-dagon.jpg"],
    "ba-jrn-samson|11. Burial Between Zorah and Eshtaol": ["exodus-judges-samson-death.jpg"],
    "ba-jrn-david-saul|1. Gibeah of Saul (Escape by Window)": ["kingdoms-michal.jpg"],
    "ba-jrn-david-saul|2. Naioth in Ramah (Samuel)": ["kingdoms-naioth.jpg"],
    "ba-jrn-david-saul|3. Nob (Showbread & Goliath's Sword)": ["kingdoms-nob.jpg"],
    "ba-jrn-david-saul|4. Gath (King Achish)": ["exodus-judges-gath.jpg"],
    "ba-jrn-david-saul|5. Cave of Adullam": ["david-cave-of-adullam-judea.jpg"],
    "ba-jrn-david-saul|6. Mizpeh of Moab": ["exodus-judges-moab.jpg"],
    "ba-jrn-david-saul|7. Forest of Hereth": ["exodus-judges-judea.jpg"],
    "ba-jrn-david-saul|8. Keilah (Rescued from Philistines)": ["exodus-judges-shephelah.jpg"],
    "ba-jrn-david-saul|9. Wilderness of Ziph (Horesh)": ["kingdoms-ziph.jpg"],
    "ba-jrn-david-saul|10. Wilderness of Maon (Rock of Escape)": ["kingdoms-maon.jpg"],
    "ba-jrn-david-saul|11. En-gedi (Saul Spared in Cave)": ["david-hiding-en-gedi-caves.jpg"],
    "ba-jrn-david-saul|12. Carmel & Maon (Nabal & Abigail)": ["kingdoms-abigail.jpg"],
    "ba-jrn-david-saul|13. Hill of Hachilah (Spear & Water Jar)": ["kingdoms-hachilah.jpg"],
    "ba-jrn-david-saul|14. Ziklag (16 Months in Philistia)": ["kingdoms-ziklag.jpg"],
    "ba-jrn-david-saul|15. Aphek (Dismissed Before Gilboa)": ["kingdoms-aphek.jpg"],
    "ba-jrn-david-saul|16. Hebron (Anointed King of Judah)": ["kingdoms-hebron-david.jpg"],
    "ba-jrn-gospel-harmony|Phase 1: Birth in Bethlehem": ["nativity-bethlehem-shepherds.jpg"],
    "ba-jrn-gospel-harmony|Phase 2: Flight to Egypt & Childhood in Nazareth": ["life-jesus-flight-into-egypt.jpg"],
    "ba-jrn-gospel-harmony|Phase 3: Baptism & Temptation": ["jesus-baptism-jordan.jpg"],
    "ba-jrn-gospel-harmony|Phase 4: Early Judean Ministry & Cana": ["wedding-at-cana-water-to-wine.jpg"],
    "ba-jrn-gospel-harmony|Phase 5: Great Galilean Ministry I (Capernaum)": ["life-jesus-capernaum-synagogue.jpg"],
    "ba-jrn-gospel-harmony|Phase 6: Great Galilean Ministry II (Parables & 5,000)": ["feeding-five-thousand-galilee.jpg"],
    "ba-jrn-gospel-harmony|Phase 7: Northern Retirement (Tyre, Caesarea Philippi & Transfiguration)": ["transfiguration-mount-hermon.jpg"],
    "ba-jrn-gospel-harmony|Phase 8: Later Judean Ministry (Feast of Tabernacles)": ["life-jesus-healing-man-born-blind.jpg"],
    "ba-jrn-gospel-harmony|Phase 9: Later Perean Ministry & Raising Lazarus": ["raising-of-lazarus-bethany.jpg"],
    "ba-jrn-gospel-harmony|Phase 10: Passion Week in Jerusalem": ["triumphal-entry-palm-sunday.jpg"],
    "ba-jrn-gospel-harmony|Phase 11: Crucifixion & Resurrection": ["empty-tomb-resurrection-morning.jpg"],
    "ba-jrn-gospel-harmony|Phase 12: 40 Days & Ascension (Mount of Olives)": ["ascension-mount-of-olives.jpg"],
    "ba-jrn-peter|1. Jerusalem (Pentecost & Early Church)": ["pentecost-upper-room.jpg"],
    "ba-jrn-peter|2. Samaria (Confirming Philip's Mission)": ["early-church-philip-samaria.jpg"],
    "ba-jrn-peter|3. Lydda (Aeneas Healed)": ["early-church-aeneas-lydda.jpg"],
    "ba-jrn-peter|4. Joppa (Tabitha Raised & Sheet Vision)": ["early-church-peter-vision-joppa.jpg"],
    "ba-jrn-peter|5. Caesarea Maritima (Cornelius's Household)": ["peter-cornelius-caesarea-maritima.jpg"],
    "ba-jrn-peter|6. Jerusalem (Prison Escape & Council)": ["early-church-peter-prison.jpg"],
    "ba-jrn-peter|7. Antioch of Syria": ["early-church-antioch-church.jpg"],
    "ba-jrn-peter|8. Pontus & Galatia (1 Peter Audience)": ["early-church-pontus.jpg"],
    "ba-jrn-peter|9. Bithynia & Asia (1 Peter Audience)": ["early-church-bithynia.jpg"],
    "ba-jrn-peter|10. Corinth (Cephas Party Mentioned)": ["early-church-corinth.jpg"],
    "ba-jrn-peter|11. Rome ('Babylon' — 1 & 2 Peter, Martyrdom)": ["early-church-peter-martyrdom.jpg"]
  };
  var STUDY_GEO = {"files":["intertest-damascus.jpg","exodus-judges-madaba.jpg","exodus-judges-upper-galilee.jpg","creation-patriarchs-dan.jpg","creation-patriarchs-syrian-desert.jpg","naaman-healed-jordan-river.jpg","jesus-baptism-jordan.jpg","exodus-judges-jordan-valley.jpg","deborah-barak-kishon-river.jpg","exodus-judges-jabbok.jpg","exodus-judges-arabah.jpg","creation-patriarchs-tigris.jpg","exodus-judges-achziv.jpg","early-church-gallio-delphi.jpg","david-and-goliath-elah-valley.jpg","creation-patriarchs-negev.jpg","jordan-river-sea-of-galilee-waters.jpg","life-jesus-galilee-landscape.jpg","exodus-judges-mizpah.jpg","exodus-judges-zin.jpg","tower-of-babel-shinar-plain.jpg","exodus-judges-gezer.jpg","creation-patriarchs-siddim.jpg","exodus-judges-judea.jpg","pergamum-acropolis-altar-hill.jpg","battle-of-lepanto-1571.jpg","church-history-arch-aksum-christian.jpg","david-cave-of-adullam-judea.jpg","good-samaritan-jericho-road.jpg","empire-tyre-causeway-ruins.jpg","creation-patriarchs-numeira.jpg","exodus-judges-aijalon.jpg","creation-patriarchs-beersheba.jpg","life-jesus-kidron-valley.jpg","life-jesus-judean-hills.jpg","church-history-arch-athanasius.jpg","exodus-judges-jezreel.jpg","life-jesus-mount-tabor.jpg","exodus-judges-serbal.jpg","queen-esther-before-king-susa.jpg","elijah-mount-carmel-fire.jpg","intertest-carchemish-euphrates.jpg","lydia-by-river-philippi.jpg","exodus-judges-yattir.jpg","ascension-mount-of-olives.jpg","exodus-judges-anathoth.jpg","early-church-sidon.jpg","abraham-isaac-moriah.jpg","intertest-antioch-tyche.jpg","early-church-pisidian-antioch.jpg","kingdoms-aphek.jpg","jesus-calling-fishermen-galilee.jpg","exodus-judges-beirut.jpg","exodus-judges-arnon.jpg","creation-patriarchs-havilah.jpg","exodus-judges-dana.jpg","kingdoms-hazael.jpg","creation-patriarchs-harran.jpg","noahs-ark-ararat.jpg","paul-mars-hill-athens.jpg","exodus-judges-ebal.jpg","church-history-arch-megiddo-gate.jpg","exodus-judges-bitter-lakes.jpg","exodus-judges-samaria.jpg","intertest-mount-gerizim.jpg","intertest-battle-of-ipsus.jpg","early-church-ashdod.jpg","exodus-judges-samson-ashkelon.jpg","kingdoms-dnieper.jpg","early-church-seven-churches.jpg","empire-assur-ziggurat-ruins.jpg","early-church-troas.jpg","life-jesus-machaerus.jpg","exodus-judges-libnah.jpg","events-tools-parthenon.jpg","early-church-attalia.jpg","exodus-judges-mount-hor.jpg","exodus-judges-kadesh-battle.jpg","exodus-judges-daberath.jpg","transfiguration-mount-hermon.jpg","promised-land-covenant-borders-vista.jpg","kingdoms-rephaim.jpg","kingdoms-tahpanhes.jpg","empire-babylon-ishtar-gate.jpg","early-church-mamertine-prison.jpg","life-jesus-olivet-discourse.jpg","creation-patriarchs-hagar.jpg","exodus-judges-sharon.jpg","early-church-berea.jpg","creation-patriarchs-gerar.jpg","exodus-judges-lebanon.jpg","life-jesus-anointing-at-bethany.jpg","exodus-judges-gilead.jpg","kingdoms-gilboa.jpg","creation-patriarchs-bethel-return.jpg","kingdoms-maon.jpg","life-jesus-pool-of-bethesda.jpg","judas-maccabeus-beth-horon-166bc.jpg","micah-bethlehem-prophecy-hills.jpg","creation-patriarchs-shechem.jpg","exodus-judges-beth-shan.jpg","kingdoms-hazor.jpg","noahs-ark-mount-ararat-rainbow.jpg","constantine-milvian-bridge-ad312.jpg","exodus-judges-bozrah.jpg","exodus-judges-bardawil.jpg","belshazzar-handwriting-on-wall.jpg","life-jesus-pilate-stone.jpg","church-history-arch-black-obelisk.jpg","ezekiel-valley-dry-bones.jpg","wedding-at-cana-water-to-wine.jpg","life-jesus-capernaum-synagogue.jpg","early-church-crete-gortyn.jpg","early-church-cappadocia.jpg","church-history-arch-carthage-basilica.jpg","early-church-fair-havens.jpg","paul-corinth-tentmaking-agora.jpg","abraham-leaving-ur-caravan.jpg","intertest-euphrates-babylonia.jpg","elijah-brook-cherith-ravens.jpg","sermon-on-the-mount-galilee.jpg","biblical-languages-hebrew-greek-scroll.jpg","life-jesus-chorazin.jpg","early-church-tarsus-roman-road.jpg","life-jesus-city-of-david.jpg","exodus-judges-nile.jpg","church-history-arch-qumran-earthquake.jpg","john-patmos-revelation.jpg","laodicea-lukewarm-aqueduct-ruins.jpg","early-church-corinth.jpg","kingdoms-riblah.jpg","intertest-kush-meroe.jpg","wilderness-tabernacle-camp-sinai.jpg","church-history-arch-kition.jpg","early-church-cyrene.jpg","dalmatia-moll-ragusa.jpg","church-history-arch-tel-dan.jpg","jesus-walking-on-water-galilee.jpg","early-church-derbe.jpg","exodus-judges-dibon.jpg","manna-quail-wilderness-sin.jpg","elisha-chariots-of-fire-dothan.jpg","exodus-judges-tafila.jpg","intertest-ecbatana-gold.jpg","events-tools-expulsion-eden.jpg","exodus-judges-hula.jpg","exodus-judges-zered.jpg","exodus-judges-ekron.jpg","church-history-arch-elam.jpg","exodus-judges-aqaba.jpg","exodus-judges-elim.jpg","road-to-emmaus-sunset.jpg","david-hiding-en-gedi-caves.jpg","early-church-sebastoi-ephesus.jpg","life-jesus-ephraim-taybeh.jpg","creation-patriarchs-uruk.jpg","creation-patriarchs-sumerian-king-list.jpg","exodus-judges-samson-etam.jpg","empire-augustus-prima-porta-rome.jpg","garden-of-eden-creation.jpg","paul-rome-house-arrest-letters.jpg","early-church-galatia.jpg","exodus-judges-gath.jpg","exodus-judges-gaza.jpg","exodus-judges-geba.jpg","exodus-judges-byblos.jpg","life-jesus-gennesaret-healing.jpg","gethsemane-olive-trees.jpg","exodus-judges-gibeah.jpg","exodus-judges-gibeon.jpg","danite-phoenician-mediterranean-ships.jpg","kingdoms-gihon.jpg","kingdoms-elisha-gilgal.jpg","sardis-acropolis-temple-artemis.jpg","exodus-judges-golan.jpg","calvary-three-crosses-golgotha.jpg","sodom-gomorrah-judgment.jpg","creation-patriarchs-goshen.jpg","exodus-judges-mitanni.jpg","paul-preaching-mars-hill-athens.jpg","behistun-rock-inscription-media.jpg","empire-alexander-the-great-bust.jpg","empire-seleucus-i-nicator-bust.jpg","early-church-legio-xii-fulminata.jpg","church-history-arch-nash.jpg","life-jesus-sepphoris.jpg","creation-patriarchs-hittites.jpg","exodus-judges-sinai-camp.jpg","church-history-arch-amos-earthquake.jpg","creation-patriarchs-hauran.jpg","exodus-judges-hebron.jpg","exodus-judges-jokneam.jpg","exodus-judges-heshbon.jpg","early-church-iconium.jpg","cyrus-decree-return-babylon.jpg","kingdoms-jabesh.jpg","ephesus-seven-churches-revelation.jpg","jericho-walls-falling.jpg","intertest-jericho-herodian.jpg","life-jesus-temptation-in-wilderness.jpg","early-church-peter-vision-joppa.jpg","creation-patriarchs-succoth.jpg","exodus-judges-kedesh.jpg","exodus-judges-negev-acacia.jpg","exodus-judges-sinai-south.jpg","creation-patriarchs-nippur.jpg","exodus-judges-kiriath.jpg","empire-alexandria-ptolemy-bust-ruins.jpg","church-history-arch-lachish-reliefs.jpg","exodus-judges-samson-jawbone.jpg","early-church-myra.jpg","early-church-lystra.jpg","kingdoms-machpelah.jpg","life-jesus-magdala.jpg","creation-patriarchs-mahanaim.jpg","paul-shipwreck-malta.jpg","creation-patriarchs-marah.jpg","mount-sinai-ten-commandments.jpg","kingdoms-memphis.jpg","exodus-judges-mephaath.jpg","scythian-cimmerian-steppe-riders.jpg","church-history-arch-michmash.jpg","dead-sea-scrolls-qumran-caves.jpg","early-church-miletus.jpg","creation-patriarchs-nisir.jpg","exodus-judges-ehud.jpg","exodus-judges-moreh.jpg","events-tools-hermon.jpg","ten-commandments-mount-sinai.jpg","exodus-judges-nebo.jpg","exodus-judges-sinai-mountain.jpg","events-tools-abijah-jeroboam.jpg","council-of-nicaea-ad325.jpg","creation-patriarchs-job-messengers.jpg","life-jesus-raising-son-of-nain.jpg","events-tools-nazareth.jpg","empire-nineveh-lamassu-sennacherib.jpg","kingdoms-nob.jpg","church-history-arch-isaiah-bulla.jpg","early-church-pamphylia.jpg","early-church-paphos.jpg","exodus-judges-paran.jpg","intertest-elephantine-papyrus.jpg","early-church-perga.jpg","philadelphia-open-door-archway.jpg","plague-04-swarms-flies.jpg","early-church-pontus.jpg","early-church-puteoli.jpg","exodus-judges-amman.jpg","exodus-judges-leaving-egypt.jpg","kingdoms-ramoth.jpg","parting-of-the-red-sea-exodus.jpg","events-tools-rephidim.jpg","kingdoms-nimrud.jpg","early-church-syracuse.jpg","intertest-roman-forum.jpg","early-church-salamis-cyprus.jpg","melchizedek-blessing-abraham.jpg","hosea-prophesying-samaria-market.jpg","dead-sea-scrolls-qumran-jar-caves.jpg","early-church-seleucia-pieria.jpg","exodus-judges-shephelah-cave.jpg","hannah-praying-at-shiloh.jpg","creation-patriarchs-shur.jpg","life-jesus-silla.jpg","life-jesus-pool-of-siloam.jpg","smyrna-polycarp-roman-arena.jpg","hattin-third-crusade-levant.jpg","exodus-judges-israel-in-egypt.jpg","exodus-judges-nuweiba.jpg","esther-before-king-susa.jpg","exodus-judges-taanach.jpg","kingdoms-tamar.jpg","creation-patriarchs-tarshish.jpg","amos-tekoa-shepherd-prophet.jpg","creation-patriarchs-middle-kingdom.jpg","early-church-thessalonica-inscription.jpg","thyatira-purple-dye-guild-market.jpg","empire-battle-of-issus-alexander-mosaic.jpg","ezra-reading-law-water-gate.jpg","kingdoms-zarephath.jpg","kingdoms-ziklag.jpg","empire-susa-palace-darius-ruins.jpg","plague-03-gnats-dust.jpg","creation-patriarchs-zoar.jpg","events-tools-aaron-priest.jpg","solomons-temple-jerusalem.jpg","jeremiah-weeping-jerusalem-586bc.jpg","twelve-tribes-camp-banners-wilderness.jpg","gideon-300-midian.jpg","cain-abel-altars.jpg","samuel-anointing-david-bethlehem.jpg","twelve-spies-eschol-grapes.jpg","ark-entering-jerusalem-david.jpg","josiah-rediscovering-book-of-law.jpg","kingdoms-hebron-david.jpg","nehemiah-rebuilding-walls.jpg","church-history-arch-table-of-nations.jpg","abraham-covenant-stars.jpg","jacobs-ladder-bethel.jpg","nativity-bethlehem-shepherds.jpg","solomon-wisdom-judgment-court.jpg","adam-to-jesus-generations-scroll.jpg","jesus-calming-storm-galilee.jpg","day-of-pentecost-upper-room.jpg","kingdoms-zephaniah.jpg","creation-patriarchs-jacob-egypt.jpg","balaam-angel-vineyard-path.jpg","job-restored-land-of-uz.jpg","daniel-lions-den-babylon.jpg","zechariah-golden-lampstand-vision.jpg","ruth-boaz-bethlehem.jpg","raising-of-lazarus-bethany.jpg","creation-patriarchs-preflood.jpg","creation-patriarchs-esau.jpg","events-tools-haman.jpg","hezekiah-sennacherib-jerusalem.jpg","isaiah-temple-vision.jpg","jacob-wrestling-angel-peniel.jpg","intertest-zerubbabel-temple.jpg","kingdoms-joel.jpg","life-jesus-john-lamb-of-god.jpg","jonah-nineveh-gates.jpg","joseph-coat-of-many-colors.jpg","events-tools-joshua-commander.jpg","events-tools-korah.jpg","creation-patriarchs-lot-flight.jpg","events-tools-annunciation.jpg","exodus-judges-finding-moses.jpg","moses-burning-bush-horeb.jpg","events-tools-phinehas.jpg","creation-patriarchs-jacob-harran.jpg","creation-patriarchs-rebekah.jpg","exodus-judges-samson-lion.jpg","events-tools-abimelech-dream.jpg","road-to-damascus-paul.jpg","where-bible-books-were-written-scrolls.jpg","creation-patriarchs-jacob-dies.jpg","kingdoms-david-tomb.jpg","wise-men-magi-star-bethlehem.jpg","life-jesus-census-of-bethlehem.jpg","crossing-jordan-ark-gilgal.jpg","walls-of-jericho-joshua-trumpets.jpg","joseph-pharaoh-egypt.jpg","hannah-praying-shiloh-tabernacle.jpg","kingdoms-babylon-exile.jpg","covenant-jeremiah.jpg","atlas-babylon.jpg","exodus-judges-gideon.jpg","deborah-palm-tree-ephraim.jpg","solomons-temple-dedication-jerusalem.jpg","queen-of-sheba-solomon-jerusalem.jpg","hosea-samaria-northern-kingdom.jpg","atlas-samaria-ruins.jpg","daniel-70-weeks-jerusalem-decree.jpg","creation-patriarchs-semites.jpg","cities-of-refuge-levitical-gates.jpg","cyrus-decree-babylon-539bc.jpg","atlas-susa.jpg"],"places":[["Abana",33.514,36.305,0,0],["Abarim",31.754,35.715,1,1],["Abdon",33.048,35.162,2,0],["Abel-beth-maacah",33.258,35.581,3,0],["Abel-keramim",31.876,36.005,4,0],["Abel-meholah",32.374,35.561,5,0],["Abel-mizraim",31.915,35.53,6,0],["Abel-shittim",31.84,35.674,7,0],["Abiezer",32.606,35.29,8,0],["Abila",31.906,35.856,9,0],["Abila Lysaniou",33.627,36.106,0,0],["Abilene",33.627,36.106,0,0],["Abronah",29.673,35.014,10,0],["Accad",33.026,44.392,11,0],["Acco",32.921,35.088,12,0],["Achaia",38.72,22.54,13,0],["Achshaph",32.759,35.09,12,0],["Achzib 1",31.642,34.953,14,0],["Achzib 2",33.048,35.103,12,0],["Adadah",31.152,34.979,15,0],["Adam",32.104,35.547,5,0],["Adamah",32.8,35.46,16,0],["Adami-nekeb",32.749,35.459,17,0],["Adasa",31.849,35.164,18,0],["Addar",30.583,34.484,19,0],["Addon",32.543,44.422,20,0],["Adithaim",31.963,34.952,21,0],["Admah",31.209,35.449,22,0],["Adoraim",31.505,35.028,23,0],["Adramyttium",39.501,26.933,24,0],["Adriatic Sea",38.0,19.0,25,0],["Adulis",15.263,39.661,26,0],["Adullam",31.652,35.002,27,1],["Adummim",31.817,35.361,28,1],["Aenon",32.382,35.528,5,0],["Ahava",32.543,44.422,20,0],["Ahlab",33.318,35.243,29,0],["Ai 1",31.917,35.261,18,0],["Ai 2",31.134,35.64,30,0],["Ai 3",31.917,35.261,18,0],["Aiath",31.917,35.261,18,0],["Aija",31.917,35.261,18,0],["Aijalon 1",31.841,35.024,31,1],["Aijalon 2",32.814,35.309,17,0],["Ain 1",32.719,35.668,17,0],["Ain 2",31.383,34.866,32,0],["Ain 3",31.281,34.797,32,0],["Akeldama",31.768,35.233,33,0],["Akrabbim",30.907,35.131,15,0],["Alemeth",31.825,35.273,34,0],["Alexandria",31.183,29.896,35,1],["Allammelech",32.772,35.156,36,0],["Allon",32.721,35.411,37,0],["Allon-bacuth",31.923,35.241,18,0],["Almon",31.825,35.273,34,0],["Almon-diblathaim",31.639,35.827,1,0],["Alush",28.77,33.767,38,0],["Ama",31.782,47.869,39,0],["Amad",32.672,35.023,40,0],["Amalek",30.648,34.422,19,0],["Amam",31.218,34.907,15,0],["Amana",33.689,36.032,0,0],["Amate",31.782,47.869,39,0],["Amaw",36.701,38.087,41,0],["Ammah",31.841,35.279,34,0],["Ammon",31.955,35.934,4,0],["Amphipolis",40.82,23.847,42,0],["Anab",31.412,34.955,43,0],["Anaharath",32.653,35.466,8,0],["Ananiah",31.772,35.256,44,0],["Anathoth",31.808,35.258,45,1],["Anem",32.676,35.547,17,0],["Aner",32.522,35.219,46,0],["Angle",31.777,35.234,47,0],["Anim",31.354,35.063,43,0],["Antioch 1",36.227,36.172,48,1],["Antioch 2",38.306,31.189,49,1],["Aphek 1",32.846,35.112,12,0],["Aphek 2",32.105,34.93,50,1],["Aphek 3",32.784,35.637,51,0],["Aphek 4",34.069,35.886,52,0],["Aphekah",31.456,34.998,43,0],["Aphik",32.846,35.112,12,0],["Apollonia",40.624,23.47,42,0],["Ar",31.36,35.783,53,0],["Arab",31.432,35.03,23,0],["Arabah",30.417,35.151,10,1],["Arabia 1",23.0,46.0,54,0],["Arabia 2",30.07,35.35,55,0],["Arad 1",31.281,35.125,43,0],["Arad 2",31.281,35.125,43,0],["Aram",33.511,36.306,56,1],["Aram-naharaim",36.864,39.033,57,0],["Ararat",39.703,44.3,58,1],["Arbela",32.815,35.484,16,0],["Areopagus",37.972,23.724,59,1],["Argob",32.969,36.455,36,0],["Ariel",31.777,35.234,47,0],["Arimathea",32.028,35.019,60,0],["Armageddon",32.585,35.184,61,0],["Arnon",31.466,35.573,53,1],["Aroer 1",31.471,35.819,53,0],["Aroer 2",31.97,35.871,9,0],["Aroer 3",31.152,34.979,15,0],["Aroer 4",31.152,34.979,15,0],["Arpad",36.472,37.095,48,0],["Arsinoe",30.225,32.469,62,0],["Arubboth",32.407,35.134,63,0],["Arumah",32.148,35.322,64,0],["Arvad",34.856,35.858,65,0],["Ashan",31.281,34.797,32,0],["Ashdod",31.757,34.658,66,1],["Ashkelon",31.664,34.546,67,1],["Ashkenaz",44.943,34.121,68,0],["Ashnah 1",31.785,35.006,31,0],["Ashnah 2",31.559,34.976,23,0],["Ashtaroth",32.804,36.016,36,0],["Ashteroth-karnaim",32.804,36.016,36,0],["Asia",38.4,28.3,69,1],["Asshur",35.457,43.263,70,0],["Assos",39.491,26.337,71,0],["Assyria",36.359,43.153,11,0],["Atad",31.915,35.53,6,0],["Ataroth 1",31.575,35.666,72,0],["Ataroth 2",31.881,35.228,18,0],["Ataroth 3",32.14,35.485,16,0],["Ataroth-addar",31.88,35.218,18,0],["Athach",31.616,34.878,73,0],["Atharim",30.879,34.78,15,0],["Athens",37.972,23.727,74,1],["Atroth-beth-joab",31.704,35.208,34,0],["Atroth-shophan",31.591,35.687,72,0],["Attalia",36.881,30.704,75,1],["Aven",31.923,35.241,18,0],["Avith",30.206,35.602,76,0],["Avva",34.685,36.691,77,0],["Avvim",31.917,35.261,18,0],["Ayyah",31.917,35.261,18,0],["Azal",31.761,35.232,33,0],["Azekah",31.7,34.936,14,0],["Azmaveth",31.835,35.262,34,0],["Azmon",30.688,34.333,19,0],["Aznoth-tabor",32.727,35.384,78,0],["Baalah 1",31.142,34.912,15,0],["Baalah 2",31.809,35.104,31,0],["Baalath 1",31.838,34.782,21,0],["Baalath 2",31.838,34.782,21,0],["Baalath-beer",30.991,34.911,15,0],["Baale-judah",31.809,35.104,31,0],["Baal-gad",33.468,35.748,3,0],["Baal-hamon",31.777,35.234,47,0],["Baal-hazor",31.979,35.286,18,0],["Baal-hermon",33.4,35.85,79,0],["Baal-meon",31.68,35.735,80,0],["Baal-peor",31.777,35.739,80,0],["Baal-perazim",31.742,35.183,81,0],["Baal-shalishah",32.11,35.012,60,0],["Baal-tamar",31.831,35.241,34,0],["Baal-zephon",30.861,32.171,82,0],["Babel",32.543,44.422,20,1],["Babylon 1",32.543,44.422,83,1],["Babylon 2",41.892,12.485,84,0],["Babylon 3",41.892,12.485,84,0],["Babylonia",32.543,44.422,20,0],["Bahurim",31.791,35.257,85,0],["Balah",31.142,34.912,15,0],["Bamoth",31.732,35.741,80,0],["Bamoth-baal",31.732,35.741,80,0],["Bashan",32.781,35.935,36,0],["Batanea",32.852,36.199,36,0],["Bath-rabbim",31.801,35.809,80,0],["Bealoth 1",30.991,34.911,15,0],["Bealoth 2",30.991,34.911,15,0],["Beautiful Gate",31.777,35.234,47,0],["Beer 1",31.572,35.893,1,0],["Beer 2",32.608,35.504,36,0],["Beer-elim",31.572,35.893,1,0],["Beer-lahai-roi",30.688,34.333,86,1],["Beeroth",31.824,35.187,47,0],["Beeroth Bene-jaakan",30.792,34.472,19,0],["Beersheba 1",31.245,34.841,32,1],["Beersheba 2",31.245,34.841,32,1],["Beeshterah",32.804,36.016,36,0],["Belamon",33.258,35.581,3,0],["Bene-berak",32.037,34.828,87,0],["Bene-jaakan",30.792,34.472,19,0],["Benjamin Gate",31.777,35.234,47,0],["Beon",31.68,35.735,80,0],["Berea",40.518,22.2,88,1],["Bered",31.097,34.652,32,0],["Berothah",33.935,36.151,0,0],["Berothai",33.935,36.151,0,0],["Besor",31.464,34.376,89,0],["Beten",32.764,35.107,12,0],["Beth-anath",33.2,35.433,90,0],["Beth-anoth",31.562,35.126,34,0],["Bethany 1",31.772,35.256,91,1],["Bethany 2",31.837,35.55,91,1],["Beth-arabah",31.846,35.502,6,0],["Beth-arbel",32.559,35.848,92,0],["Beth-ashbea",31.456,34.91,43,0],["Beth-aven 1",31.869,35.268,18,0],["Beth-aven 2",31.923,35.241,18,0],["Beth-barah",32.1,35.52,5,0],["Beth-biri",31.007,34.492,19,0],["Beth-car",31.895,35.084,31,0],["Beth-dagon 1",31.984,34.809,87,0],["Beth-dagon 2",32.723,35.091,12,0],["Beth-diblathaim",31.639,35.827,1,0],["Beth-eden",36.701,38.087,41,0],["Beth-eked",32.47,35.356,93,0],["Bethel 1",31.923,35.241,94,1],["Bethel 2",31.345,35.124,95,0],["Bethel 3",31.923,35.241,94,1],["Beth-emek",32.966,35.152,12,0],["Bether 1",31.73,35.136,34,0],["Bether 2",31.73,35.136,34,0],["Bethesda",31.781,35.236,96,1],["Beth-ezel",31.468,34.938,43,0],["Beth-gader",31.704,35.208,34,0],["Beth-gamul",31.483,35.9,53,0],["Beth-gilgal",31.882,35.46,6,0],["Beth-haccherem",31.74,35.217,81,0],["Beth-haggan",32.461,35.299,63,0],["Beth-haram",31.819,35.672,7,0],["Beth-hoglah",31.82,35.501,6,0],["Beth-horon",31.895,35.084,97,1],["Beth-jeshimoth",31.783,35.621,7,0],["Beth-le-aphrah",31.557,35.033,23,0],["Beth-lebaoth",31.007,34.492,19,0],["Bethlehem 1",31.704,35.208,98,1],["Bethlehem 2",32.735,35.186,36,0],["Bethlehem 3",32.735,35.186,36,0],["Beth-marcaboth",31.35,34.929,43,0],["Beth-meon",31.68,35.735,80,0],["Beth-millo",32.214,35.282,99,0],["Beth-nimrah",31.909,35.639,72,0],["Beth-pazzez",32.68,35.486,8,0],["Beth-pelet",31.31,34.908,32,0],["Beth-peor",31.777,35.739,80,0],["Bethphage",31.778,35.251,44,0],["Beth-rehob",34.009,36.145,0,0],["Bethsaida 1",32.91,35.631,51,0],["Bethsaida 2",32.91,35.631,51,0],["Beth-shan",32.504,35.503,100,0],["Beth-shemesh 1",31.751,34.975,14,0],["Beth-shemesh 2",32.688,35.525,17,0],["Beth-shemesh 3",33.041,35.333,101,0],["Beth-shittah",32.539,35.407,93,0],["Beth-tappuah",31.539,35.046,23,0],["Beth-togarmah",40.383,44.95,102,0],["Bethuel",31.327,34.879,32,0],["Bethul",31.327,34.879,32,0],["Beth-zur",31.589,35.094,34,0],["Betonim",32.011,35.711,9,0],["Beyond the River",31.777,35.234,47,0],["Bezek 1",32.369,35.397,63,0],["Bezek 2",32.369,35.397,63,0],["Bezer",31.786,35.902,4,0],["Bileam",32.446,35.292,63,0],["Bilhah",31.142,34.912,15,0],["Bithynia",40.5,31.0,103,0],["Bochim",31.923,35.241,18,0],["Bor-ashan",31.281,34.797,32,0],["Bozez",31.857,35.287,34,0],["Bozkath",31.537,34.913,43,0],["Bozrah 1",30.746,35.604,104,1],["Bozrah 2",31.786,35.902,4,0],["Broad Wall",31.776,35.232,47,0],["Brook of Egypt",31.146,33.806,105,0],["Brook of the Arabah",31.844,35.414,34,0],["Brook of the Willows",31.027,35.485,30,0],["Buz",28.357,38.988,106,0],["Cabbon",31.564,34.928,73,0],["Cabul 1",32.868,35.211,12,0],["Cabul 2",32.868,35.211,12,0],["Caesarea",32.5,34.892,107,1],["Caesarea Philippi",33.246,35.693,3,0],["Calah",36.098,43.329,108,0],["Caleb Ephrathah",31.704,35.208,34,0],["Calneh 1",32.126,45.231,109,0],["Calneh 2",36.248,36.376,48,0],["Cana",32.822,35.303,110,1],["Canaan",32.767,35.333,37,0],["Canneh",36.293,37.206,41,0],["Capernaum",32.881,35.575,111,1],["Caphtor",35.31,24.893,112,0],["Cappadocia",38.671,34.839,113,0],["Carchemish",36.83,38.015,41,1],["Carmel 1",31.423,35.133,95,0],["Carthage",36.853,10.323,114,1],["Casiphia",32.543,44.422,20,0],["Cauda",34.833,24.083,115,0],["Cenchreae",37.884,22.997,116,0],["Chalcis",33.726,35.93,0,0],["Chaldea",30.962,46.104,117,0],["Charmande",33.644,42.823,118,0],["Chebar",32.127,45.231,109,0],["Chephar-ammoni",31.966,35.248,18,0],["Chephirah",31.831,35.107,31,0],["Cherith",32.395,35.591,119,1],["Cherub",32.543,44.422,20,0],["Chesalon",31.781,35.051,31,0],["Chesil",31.327,34.879,32,0],["Chesulloth",32.683,35.324,78,0],["Chezib",31.642,34.953,14,0],["Chilmad",36.386,36.689,48,0],["Chinnereth",32.869,35.538,120,0],["Chios",38.373,26.137,121,0],["Chisloth-tabor",32.683,35.324,78,0],["Chitlish",31.53,34.79,73,0],["Chorazin",32.911,35.564,122,1],["Cilicia",36.913,34.892,123,0],["City of David",31.774,35.236,124,1],["City of Destruction",30.129,31.308,125,0],["City of Palms 1",31.872,35.445,6,0],["City of Palms 2",31.872,35.445,6,0],["City of Salt",31.741,35.459,126,0],["Cnidus",36.686,27.375,127,0],["Colossae",37.787,29.26,128,0],["Corinth",37.906,22.879,129,1],["Corner Gate",31.777,35.234,47,0],["Cos",36.815,27.11,127,0],["Cozeba",31.642,34.953,14,0],["Crete",35.31,24.893,115,1],["Cun",34.26,36.424,130,0],["Cush 1",16.935,33.751,131,0],["Cush 2",32.543,44.422,20,0],["Cushan",28.495,35.012,132,0],["Cuth",32.76,44.613,20,0],["Cyprus",35.0,33.0,133,0],["Cyrene",32.821,21.851,134,1],["Dabbesheth",32.67,35.155,8,0],["Daberath",32.697,35.377,78,1],["Dalmanutha",32.827,35.514,16,0],["Dalmatia",43.813,16.219,135,0],["Damascus",33.511,36.306,0,1],["Dan",33.249,35.652,136,1],["Dannah",31.37,34.995,43,0],["Debir 1",31.432,35.015,43,0],["Debir 2",31.816,35.359,34,0],["Debir 3",32.566,35.612,100,0],["Decapolis",32.717,35.8,137,0],["Dedan",26.65,37.917,106,0],["Derbe",37.349,33.361,138,1],["Dibon 1",31.502,35.777,139,1],["Dibon 2",31.502,35.777,139,1],["Dibon 3",31.502,35.777,139,1],["Dilean",31.503,34.758,73,0],["Dimnah",32.788,35.311,17,0],["Dimonah",31.296,35.156,95,0],["Dinhabah",31.799,35.722,80,0],["Diviners’ Oak",32.214,35.282,99,0],["Dizahab",31.807,36.051,4,0],["Dophkah",29.037,33.459,140,0],["Dor",32.617,34.916,40,0],["Dothan",32.413,35.24,141,1],["Dragon Spring",31.767,35.236,33,0],["Dumah 1",31.431,34.986,43,0],["Dumah 2",30.746,35.604,142,0],["Dung Gate",31.777,35.234,47,0],["Dura",32.32,44.502,118,0],["East",31.955,35.934,72,1],["East Gate",31.777,35.234,47,0],["East Square",31.777,35.234,47,0],["Ebenezer 1",32.105,34.965,87,0],["Ebenezer 2",31.941,35.237,18,0],["Ebez",32.658,35.506,8,0],["Ebron",33.048,35.162,2,0],["Ecbatana",34.806,48.516,143,1],["Eden 1",40.383,44.95,144,1],["Eden 2",36.701,38.087,144,1],["Eder 1",31.707,35.23,34,0],["Eder 2",31.281,35.125,43,0],["Edom",30.746,35.604,55,1],["Edrei 1",32.625,36.106,92,0],["Edrei 2",33.076,35.528,145,0],["Eglaim",31.181,35.713,146,0],["Eglath-shelishiyah",31.037,35.488,30,0],["Eglon",31.492,34.928,43,0],["Egypt",30.129,31.308,125,1],["Ekron",31.777,34.852,147,1],["Elam",32.189,48.258,148,1],["Elath",29.531,35.0,149,0],["El-bethel",31.923,35.241,18,0],["Elealeh",31.819,35.828,80,0],["Elim",29.255,32.916,150,1],["Elishah",35.0,33.0,133,0],["Elkosh",33.121,35.338,29,0],["Ellasar",35.457,43.263,70,0],["Elon",31.746,34.997,14,0],["Elonbeth-hanan",31.746,34.997,14,0],["El-paran",29.531,35.0,149,0],["Eltekeh",31.892,34.768,21,0],["Eltekon",31.69,35.102,34,0],["Eltolad",31.245,34.841,32,0],["Emek-keziz",31.872,35.445,6,0],["Emmaus",31.793,35.164,151,1],["Enaim",31.688,35.012,14,0],["Enam",31.688,35.012,14,0],["En-dor",32.644,35.39,8,0],["Eneglaim",31.281,35.534,22,0],["En-gannim 1",31.748,34.964,14,0],["En-gannim 2",32.714,35.495,17,0],["Engedi",31.45,35.383,152,0],["En-haddah",32.68,35.486,8,0],["En-hakkore",31.749,35.001,14,0],["En-hazor",33.129,35.44,90,0],["En-rimmon",31.383,34.866,32,0],["En-rogel",31.767,35.236,33,0],["En-shemesh",31.774,35.27,44,0],["En-tappuah",32.104,35.23,60,0],["Ephah",28.495,35.012,132,0],["Ephes-dammim",31.684,35.052,23,0],["Ephesus",37.939,27.341,153,1],["Ephraim 1",31.954,35.3,154,1],["Ephraim 2",31.954,35.3,154,1],["Ephraim 3",32.381,35.765,92,0],["Ephraim Gate",31.777,35.234,47,0],["Ephrath",31.704,35.208,34,0],["Ephrathah",31.704,35.208,34,0],["Ephron 1",31.797,35.144,81,0],["Ephron 2",31.954,35.3,18,0],["Erech",31.322,45.636,155,0],["Eridu",30.816,45.996,156,0],["Esek",31.424,34.606,89,0],["Eshan",31.557,35.033,23,0],["Eshtaol",31.798,34.986,31,0],["Eshtemoa",31.401,35.067,23,0],["Etam 1",31.764,35.026,157,1],["Etam 2",31.685,35.179,157,1],["Etam 3",31.685,35.179,157,1],["Etham",30.861,32.352,82,0],["Ether 1",31.616,34.878,73,0],["Ether 2",31.616,34.878,73,0],["Ethiopia",16.935,33.751,131,0],["Eth-kazin",32.746,35.339,37,0],["Etruria",42.228,11.839,158,0],["Euphrates",31.004,47.442,159,0],["Ezel",31.858,35.261,34,0],["Ezem",31.281,34.797,32,0],["Ezion-geber",29.463,34.86,149,0],["Fair Havens",34.93,24.8,115,1],["Fish Gate",31.777,35.234,47,0],["Forum of Appius",41.466,12.998,160,0],["Fountain Gate",31.777,35.234,47,0],["Gaash",32.008,35.107,60,0],["Gabbatha",31.776,35.228,47,0],["Gadara",32.656,35.679,17,0],["Galatia",39.267,32.983,161,1],["Galilee 1",32.76,35.527,17,1],["Galilee 2",32.76,35.527,17,1],["Gallim",31.815,35.251,44,0],["Gamad",33.624,35.821,79,0],["Gareb",31.777,35.234,47,0],["Gate of the Foundation",31.777,35.234,47,0],["Gate of the Guard",31.777,35.234,47,0],["Gate of Yeshanah",31.777,35.234,47,0],["Gath 1",31.7,34.847,162,1],["Gath 2",32.398,35.04,8,0],["Gath 3",31.7,34.847,162,1],["Gath-hepher",32.738,35.32,37,0],["Gath-padalla",32.398,35.04,8,0],["Gath-rimmon 1",32.092,34.807,87,0],["Gath-rimmon 2",32.446,35.292,63,0],["Gaza",31.504,34.464,163,1],["Geba 1",31.858,35.261,164,1],["Geba 2",31.848,35.183,164,1],["Geba 3",31.858,35.261,164,1],["Geba 4",31.858,35.261,164,1],["Gebal 1",34.119,35.646,165,0],["Gebal 2",30.522,35.551,55,0],["Gebim",31.808,35.258,44,0],["Geder",31.633,35.092,23,0],["Gederah 1",31.689,34.996,14,0],["Gederah 2",31.858,35.197,18,0],["Gederah 3",31.689,34.996,14,0],["Gederoth",31.689,34.996,14,0],["Gederothaim",31.689,34.996,14,0],["Gedor 1",31.633,35.092,23,0],["Gedor 2",31.382,34.606,89,0],["Gedor 3",31.633,35.092,23,0],["Gedor 4",31.633,35.092,23,0],["Ge-harashim",31.95,34.9,21,0],["Geliloth",31.791,35.323,34,0],["Gennesaret",32.861,35.507,166,1],["Gerar",31.382,34.606,89,1],["Gerasa",32.272,35.891,92,0],["Gergesa",32.826,35.65,137,0],["Geruth Chimham",31.704,35.208,34,0],["Geshur",32.767,35.7,137,0],["Gethsemane",31.779,35.239,167,1],["Gezer",31.859,34.919,21,1],["Giah",31.841,35.279,34,0],["Gibbar",31.848,35.183,18,0],["Gibbethon",31.856,34.866,21,0],["Gibea",31.675,35.076,23,0],["Gibeah 1",31.823,35.231,168,1],["Gibeah 2",31.45,35.053,168,1],["Gibeah 3",31.985,35.244,168,1],["Gibeah 4",31.823,35.231,168,1],["Gibeath-elohim",31.823,35.231,47,0],["Gibeath-haaraloth",31.882,35.46,6,0],["Gibeon",31.848,35.183,169,1],["Gidom",31.848,35.305,34,0],["Gihon 1",31.465,30.367,170,0],["Gihon 2",31.773,35.236,171,1],["Gilead 1",32.187,35.692,92,1],["Gilead 2",32.187,35.692,92,1],["Gilgal 1",31.882,35.46,172,1],["Gilgal 2",32.031,35.225,172,1],["Gilgal 3",31.791,35.323,172,1],["Gilgal 4",31.882,35.46,172,1],["Giloh",31.432,35.015,43,0],["Gimzo",31.93,34.947,21,0],["Gittaim",31.903,34.89,21,0],["Goah",31.777,35.234,47,0],["Gob",31.859,34.919,21,0],["Gog",38.488,28.04,173,0],["Goiim 1",33.511,36.306,0,0],["Goiim 2",32.76,35.527,17,0],["Golan",32.781,35.935,174,1],["Golgotha",31.778,35.23,175,1],["Gomer",39.0,32.0,65,0],["Gomorrah",31.209,35.449,176,1],["Goshen 1",30.799,31.834,177,1],["Goshen 2",31.408,34.972,43,0],["Goshen 3",31.408,34.972,43,0],["Gozan",36.827,40.04,178,0],["Great Sea",31.805,34.17,67,0],["Greece",37.972,23.727,179,0],["Gulloth-mayim",31.432,35.015,43,0],["Gur",32.444,35.297,63,0],["Gurbaal",30.746,35.604,142,0],["Gutium",34.388,47.132,180,0],["Habor",35.13,40.427,181,0],["Hachilah",31.47,35.223,95,0],["Hadad-rimmon",32.524,35.204,46,0],["Hadashah",31.627,34.846,73,0],["Hadid",31.963,34.952,21,0],["Hadrach",35.905,36.799,182,0],["Haeleph",31.802,35.21,47,0],["Hakkephirim",32.027,34.868,87,0],["Halah",36.432,43.195,11,0],["Halahha",36.432,43.195,11,0],["Halhul",31.577,35.107,34,0],["Hali",32.772,35.156,36,0],["Hall of Judgment",31.777,35.234,47,0],["Hall of Pillars",31.777,35.234,47,0],["Hall of the Throne",31.777,35.234,47,0],["Ham 1",32.514,35.812,92,0],["Ham 2",30.129,31.308,125,0],["Hamath 1",35.136,36.75,183,0],["Hamath 2",35.136,36.75,183,0],["Hamath-zobah",35.136,36.75,183,0],["Hammath 1",32.766,35.551,17,0],["Hammath 2",32.766,35.551,17,0],["Hammon 1",33.128,35.152,29,0],["Hammon 2",32.766,35.551,17,0],["Hammoth-dor",32.766,35.551,17,0],["Hamonah",31.754,35.715,80,0],["Hanes",29.086,30.934,184,0],["Hannathon",32.786,35.257,185,0],["Hapharaim",32.604,35.447,36,0],["Hara",36.827,40.04,178,0],["Haradah",30.507,34.304,19,0],["Haran",36.864,39.033,57,0],["Harhar",35.31,46.999,180,0],["Harim",32.188,34.807,87,0],["Harmon",33.4,35.85,79,0],["Harod 1",32.549,35.356,93,0],["Harod 2",31.733,35.272,44,0],["Harosheth-hagoyim",32.759,35.09,12,0],["Hashmonah",30.669,34.367,19,0],["Hatti",40.02,34.615,186,0],["Hauran",32.73,36.368,36,0],["Havilah 1",32.543,44.422,20,0],["Havilah 2",23.0,46.0,54,0],["Havilah 3",23.0,46.0,54,0],["Havvoth-jair",32.588,35.726,100,0],["Hazar-addar",30.583,34.484,19,0],["Hazar-enan",34.229,37.241,130,0],["Hazar-gaddah",31.245,34.841,32,0],["Hazar-shual",31.245,34.841,32,0],["Hazar-susah",31.345,34.901,32,0],["Hazazon-tamar 1",30.809,35.246,55,0],["Hazazon-tamar 2",31.45,35.383,152,0],["Hazer-hatticon",34.229,37.241,130,0],["Hazeroth",28.897,34.422,187,0],["Hazor 1",33.018,35.569,101,1],["Hazor 2",30.723,34.645,19,0],["Hazor 3",31.345,35.124,188,1],["Hazor 4",31.832,35.196,188,1],["Hazor 5",29.811,39.868,189,0],["Hazor-hadattah",31.373,35.234,95,0],["Hebron",31.525,35.102,190,1],["Helam",32.75,36.241,36,0],["Helbah",33.318,35.243,29,0],["Helbon",33.667,36.25,0,0],["Helech",36.913,34.892,123,0],["Heleph",32.725,35.414,37,0],["Heliopolis",30.129,31.308,125,0],["Helkath",32.685,35.11,191,0],["Helkath-hazzurim",31.848,35.183,18,0],["Hena",34.369,41.982,4,0],["Hepher",32.443,35.218,63,0],["Heracleopolis Magna",29.086,30.934,184,0],["Heracleopolis Parva",30.978,32.176,82,0],["Heres",31.955,35.934,4,0],["Hereth",31.614,35.043,23,0],["Herod’s palace",31.776,35.228,47,0],["Heshbon",31.801,35.809,192,1],["Heshmon",31.31,34.908,32,0],["Hethlon",34.603,36.134,77,0],["Hezron",30.648,34.422,19,0],["Hierapolis",37.927,29.127,128,0],["Hilakku",36.913,34.892,123,0],["Hobah",34.25,37.067,130,0],["Holon 1",31.662,35.031,23,0],["Holon 2",31.181,35.701,146,0],["Holy Place 2",31.778,35.236,47,0],["Horem",33.175,35.377,90,0],["Horesh",31.45,35.127,34,0],["Hor-haggidgad",30.114,34.712,15,0],["Hormah",31.212,34.958,15,0],["Horonaim 1",31.09,35.642,30,0],["Horonaim 2",31.895,35.084,31,0],["Horse Gate",31.777,35.234,47,0],["Hosah",33.237,35.215,29,0],["House of the Forest of Lebanon",31.777,35.234,47,0],["Hukkok",32.864,35.263,17,0],["Hukok",32.759,35.09,12,0],["Humtah",31.525,35.102,34,0],["Hushah",31.712,35.132,34,0],["Ibleam",32.446,35.292,63,0],["Iconium",37.872,32.492,193,1],["Idalah",32.726,35.183,36,0],["Idumea",31.525,35.102,34,0],["Iim",31.365,34.921,43,0],["Ijon",33.345,35.59,3,0],["Illyricum",43.539,16.483,135,0],["Immer",32.543,44.422,20,0],["India",23.994,67.431,194,0],["Iphtah",31.575,35.012,23,0],["Ir-moab",31.281,35.76,53,0],["Ir-nahash",31.616,34.922,73,0],["Irpeel",31.871,35.192,18,0],["Ir-shemesh",31.751,34.975,14,0],["Italy",41.892,12.485,84,0],["Ithlah",31.841,35.024,31,0],["Ithnan",30.613,34.733,19,0],["Ituraea",33.4,35.85,79,0],["Ivvah",34.685,36.691,77,0],["Iye-abarim",30.956,35.779,146,0],["Jaar",31.809,35.104,31,0],["Jabbok",32.115,35.543,9,1],["Jabesh-gilead",32.402,35.682,195,1],["Jabez",31.704,35.208,34,0],["Jabneel 1",31.866,34.746,21,0],["Jabneel 2",32.713,35.513,17,0],["Jagur",31.233,34.987,15,0],["Jahaz",31.588,35.908,1,0],["Janim",31.516,35.164,34,0],["Janoah 1",32.158,35.361,64,0],["Janoah 2",33.26,35.303,29,0],["Janua",32.486,35.235,63,0],["Japhia",32.687,35.275,185,0],["Jarmuth 1",31.708,34.975,14,0],["Jarmuth 2",32.596,35.521,36,0],["Jattir",31.352,35.016,43,1],["Javan",38.2,27.5,196,0],["Jazer",31.945,35.83,9,0],["Jebus",31.777,35.234,47,0],["Jehud",32.031,34.89,87,0],["Jericho 1",31.872,35.445,197,1],["Jericho 2",31.852,35.436,198,1],["Jeruel",31.58,35.309,199,0],["Jerusalem",31.777,35.234,85,1],["Jeshanah",31.999,35.26,60,0],["Jeshimon",31.47,35.223,95,0],["Jeshua",31.276,34.99,43,0],["Jezreel 1",31.448,35.09,34,0],["Jezreel 2",32.558,35.328,36,1],["Jezreel 3",31.448,35.09,34,0],["Jogbehah",32.014,35.856,9,0],["Jokdeam",31.462,35.118,34,0],["Jokmeam 1",32.664,35.108,191,0],["Jokmeam 2",32.14,35.485,16,0],["Jokneam",32.664,35.108,191,0],["Joktheel 1",31.565,34.849,73,0],["Joppa",32.054,34.753,200,1],["Jordan",31.761,35.558,6,1],["Jordan Valley",32.317,35.57,201,1],["Jorkeam",31.462,35.118,34,0],["Jotbah",32.832,35.278,17,0],["Jotbathah",29.492,34.897,149,0],["Judea 1",31.777,35.234,34,1],["Judea 2",31.777,35.234,34,1],["Juttah",31.448,35.09,34,0],["Kabzeel",31.286,34.932,32,0],["Kadesh 2",34.558,36.52,77,1],["Kadesh-barnea",30.648,34.422,19,0],["Kain",31.496,35.151,34,0],["Kamon",32.588,35.726,100,0],["Kanah 1",32.127,34.895,87,0],["Kanah 2",33.209,35.299,29,0],["Karka",30.667,34.367,19,0],["Karkor",31.363,37.543,4,0],["Karnaim",32.836,36.035,36,0],["Kartah",33.112,35.462,145,0],["Kartan",33.112,35.462,145,0],["Kattath",32.626,35.032,191,0],["Kedar",29.811,39.868,189,0],["Kedemoth",31.532,35.88,53,0],["Kedesh 1",33.112,35.529,202,1],["Kedesh 2",30.648,34.422,19,0],["Kedesh 3",32.559,35.216,46,0],["Kedesh 4",32.735,35.556,202,1],["Kedesh 5",33.112,35.529,202,1],["Kedesh-naphtali",32.735,35.556,17,0],["Kehelathah",30.193,34.421,203,0],["Keilah",31.614,35.004,23,0],["Kenath",32.756,36.619,36,0],["Kerioth",31.541,35.686,72,0],["Kerioth-hezron",31.345,35.124,95,0],["Kibroth-hattaavah",28.789,34.275,204,0],["Kibzaim",32.14,35.485,16,0],["Kidron",31.78,35.24,33,1],["Kinah",31.209,35.166,15,0],["King’s Highway",31.955,35.934,4,0],["King’s Valley",31.767,35.236,33,0],["Kir 1",33.124,45.931,205,0],["Kir 2",31.181,35.701,146,0],["Kir-hareseth",31.181,35.701,146,0],["Kiriathaim 1",31.749,35.744,80,0],["Kiriathaim 2",33.112,35.462,145,0],["Kiriath-huzoth",31.502,35.777,53,0],["Kiriath-jearim",31.809,35.104,206,1],["Kishion",32.661,35.393,8,0],["Kishon",32.817,35.033,8,1],["Kitron",32.626,35.032,191,0],["Kittim",35.0,33.0,133,0],["Koa",34.388,47.132,180,0],["Kue",37.0,35.325,123,0],["Kumidi",33.624,35.821,79,0],["Laash",35.136,36.75,183,0],["Laban",31.232,34.107,207,0],["Lachish",31.565,34.849,208,1],["Lahmam",31.572,34.896,73,0],["Laishah",31.799,35.248,44,0],["Lakkum",32.698,35.552,17,0],["Laodicea",37.836,29.108,128,1],["Lasea",34.941,24.811,115,0],["Lasha",31.597,35.559,72,0],["Lasharon",32.4,34.883,107,0],["Lebanon",33.54,35.584,90,1],["Lebaoth",31.007,34.492,19,0],["Leb-kamai",30.962,46.104,117,0],["Lebo-hamath",34.195,36.35,130,0],["Lebonah",32.059,35.25,60,0],["Lehem",31.704,35.208,34,0],["Lehi",31.749,35.001,209,1],["Libnah 1",31.63,34.873,73,1],["Libnah 2",29.993,34.704,15,0],["Libya",32.821,21.851,134,0],["Lod",31.95,34.9,21,0],["Lo-debar",32.684,35.63,17,0],["Lower Beth-horon",31.895,35.084,31,0],["Lower Gulloth",31.432,35.015,43,0],["Lower Pool",31.777,35.234,47,0],["Lud 1",38.488,28.04,173,0],["Lud 2",38.488,28.04,173,0],["Luhith",31.138,35.622,30,0],["Luz 1",31.923,35.241,18,0],["Luz 2",33.46,35.536,29,0],["Lycaonia",38.0,33.0,193,0],["Lycia",36.733,29.9,210,0],["Lydia",38.488,28.04,173,0],["Lystra",37.602,32.338,211,1],["Maacah",33.258,35.581,3,0],["Maarath",31.621,35.114,23,0],["Maareh-geba",31.823,35.231,47,0],["Macedonia",41.6,22.54,181,0],["Machbenah",31.554,34.897,73,0],["Machpelah",31.525,35.111,212,1],["Madiama",28.495,35.012,132,0],["Madmannah",31.35,34.929,43,0],["Madmen",31.292,35.705,53,0],["Madmenah",31.82,35.223,47,0],["Madon",33.077,35.432,145,0],["Magadan",32.827,35.514,16,0],["Magbish",31.638,34.953,14,0],["Magdala",32.827,35.514,213,1],["Magdalsenna",31.966,35.472,6,0],["Magdolum",30.965,32.493,82,0],["Magog",38.488,28.04,173,0],["Mahalab",33.318,35.243,29,0],["Mahanaim",32.186,35.687,214,1],["Mahaneh-dan 1",31.778,34.999,31,0],["Mahaneh-dan 2",31.778,34.999,31,0],["Makaz",31.827,34.932,21,0],["Makheloth",30.193,34.421,203,0],["Makkedah",31.535,34.967,23,0],["Malta",35.934,14.412,215,1],["Mamre",31.556,35.105,34,0],["Manahath",31.754,35.189,81,0],["Maon",31.409,35.134,95,1],["Marah",29.346,32.943,216,1],["Mareal",32.654,35.169,8,0],["Mareshah",31.593,34.898,73,0],["Maroth",31.621,35.114,23,0],["Masrekah",29.947,35.464,55,0],["Massah",28.623,33.88,217,0],["Mattanah",31.588,35.908,1,0],["Mearah",33.54,35.584,29,0],["Meconah",31.35,34.929,43,0],["Medeba",31.716,35.795,80,0],["Media",34.806,48.516,143,0],["Megiddo",32.585,35.184,61,1],["Me-jarkon",32.104,34.776,87,0],["Memphis",29.849,31.253,218,1],["Mephaath",31.5,35.92,219,1],["Merathaim",32.543,44.422,20,0],["Meribah 1",30.648,34.422,19,0],["Meribah 2",28.623,33.88,217,0],["Merom",33.077,35.432,145,0],["Meronoth",31.885,35.216,18,0],["Meroz",33.032,35.53,101,0],["Mesha",29.611,41.552,189,0],["Meshech",39.655,31.994,220,0],["Mesopotamia",36.864,39.033,57,1],["Metheg-ammah",31.7,34.847,162,0],["Mezahab",31.807,36.051,4,0],["Michmash",31.873,35.277,221,1],["Michmethath",32.177,35.267,64,0],["Middin",31.741,35.406,222,0],["Middle Gate",31.777,35.234,47,0],["Midian",28.495,35.012,132,0],["Migdal-el",33.222,35.464,90,0],["Migdal-gad",31.537,34.902,73,0],["Migdol 1",30.965,32.493,82,0],["Migdol 2",30.965,32.493,82,0],["Migdol 3",30.965,32.493,82,0],["Migron 1",31.869,35.268,18,0],["Migron 2",31.89,35.271,18,0],["Miletus",37.531,27.276,223,1],["Millo",31.777,35.234,47,0],["Minni",36.57,46.275,224,0],["Minnith",31.82,35.875,4,0],["Misgab",31.181,35.701,146,0],["Mishal",32.873,35.151,12,0],["Misrephoth-maim",33.338,35.245,29,0],["Mithkah",30.641,34.411,19,0],["Mitylene",39.111,26.547,24,0],["Mizpah 1",32.118,35.777,201,0],["Mizpah 2",33.4,35.85,79,0],["Mizpah 3",31.885,35.216,18,1],["Mizpah 4",32.118,35.777,201,0],["Mizpeh 1",31.885,35.216,18,0],["Mizpeh 2",31.503,34.758,73,0],["Mizpeh 3",31.181,35.701,146,0],["Moab 1",31.181,35.701,146,0],["Moab 2",31.84,35.674,225,1],["Moladah",31.257,34.921,32,0],["Moreh 1",32.214,35.282,226,1],["Moreh 2",32.618,35.349,226,1],["Moresheth-gath",31.633,34.917,73,0],["Moriah",31.778,35.236,47,1],["Mortar",31.777,35.234,47,0],["Moseroth",30.832,35.057,15,0],["Most Holy Place 2",31.778,35.236,47,0],["Mount Baalah",31.841,34.786,21,0],["Mount Baal-hermon",33.4,35.85,79,0],["Mount Bashan",32.667,36.733,36,0],["Mount Carmel",32.672,35.023,40,1],["Mount Ebal",32.234,35.273,60,1],["Mount Ephraim",31.923,35.241,18,0],["Mount Ephron",31.797,35.144,81,0],["Mount Esau",30.184,35.317,55,0],["Mount Gerizim",32.199,35.273,64,1],["Mount Gilboa",32.434,35.414,93,1],["Mount Gilead",32.434,35.414,93,0],["Mount Halak",30.914,34.829,15,0],["Mount Heres",31.751,34.975,14,0],["Mount Hermon",33.4,35.85,227,1],["Mount Hor 1",30.832,35.057,15,0],["Mount Hor 2",33.4,35.85,79,0],["Mount Horeb",28.54,33.973,228,0],["Mount Jearim",31.781,35.051,31,0],["Mount Lebanon",34.3,36.116,130,0],["Mount Mizar",33.4,35.85,79,0],["Mount Moriah",31.778,35.236,47,1],["Mount Nebo",31.767,35.75,229,1],["Mount of Olives",31.778,35.246,85,1],["Mount Paran",28.54,33.973,228,0],["Mount Perazim",31.785,35.205,47,0],["Mount Seir 1",30.184,35.317,55,0],["Mount Seir 2",31.797,35.065,31,0],["Mount Shepher",30.507,34.304,19,0],["Mount Sinai",28.54,33.973,230,1],["Mount Tabor",32.686,35.393,37,1],["Mount Zalmon",32.234,35.273,60,0],["Mount Zemaraim",31.909,35.212,231,1],["Mount Zion",31.772,35.229,47,0],["Mozah",31.793,35.164,81,0],["Muster Gate",31.777,35.234,47,0],["Myra",36.259,29.985,210,1],["Mysia",40.0,28.5,232,0],["Naamah 1",31.565,34.849,73,0],["Naamah 2",15.348,44.206,233,0],["Naarah",31.893,35.425,6,0],["Naaran",31.893,35.425,6,0],["Nahalal",32.679,35.197,36,0],["Nahaliel",31.618,35.567,72,0],["Nahor",36.864,39.033,57,0],["Nahuru",36.864,39.033,57,0],["Nain",32.631,35.35,234,1],["Naioth",31.854,35.232,18,0],["Naphoth-dor",32.617,34.916,40,0],["Nazareth",32.702,35.298,235,1],["Neah",32.804,35.423,16,0],["Neapolis",40.935,24.415,42,0],["Neballat",31.986,34.959,21,0],["Nebo 1",31.749,35.744,229,1],["Nebo 2",31.607,35.037,23,0],["Nebo 3",31.607,35.037,23,0],["Negeb",31.245,34.841,32,0],["Nehelam",32.75,36.241,36,0],["Neiel",32.893,35.222,12,0],["Nephtoah",31.794,35.197,47,0],["Netaim",31.679,34.934,14,0],["Netophah",31.668,35.221,188,0],["New Gate",31.777,35.234,47,0],["Nezib",31.586,35.01,23,0],["Nibshan",31.699,35.381,199,0],["Nicopolis",39.023,20.737,25,0],["Nile",31.465,30.367,170,0],["Nimrah",31.909,35.639,72,0],["Nimrim",31.134,35.527,30,0],["Nimrod",36.359,43.153,11,0],["Nineveh",36.359,43.153,236,1],["Nob",31.793,35.244,237,1],["Nobah 1",32.756,36.619,36,0],["Nobah 2",32.756,36.619,36,0],["Nophah",31.181,35.701,146,0],["North",36.227,36.172,48,0],["North Gate",31.777,35.234,47,0],["Nuhashe",35.741,37.047,108,0],["Oboth",30.617,35.19,55,0],["Old Pool",31.777,35.234,47,0],["Ono",32.027,34.868,87,0],["Ophel",31.775,35.236,238,1],["Ophir",18.217,42.5,233,0],["Ophni",31.962,35.216,18,0],["Ophrah 1",31.954,35.3,18,0],["Ophrah 2",32.606,35.29,8,0],["Paddan-aram",36.864,39.033,57,0],["Pamphylia",37.0,31.0,239,1],["Paphos",34.756,32.404,240,1],["Parah",31.835,35.31,34,0],["Paran",30.303,34.777,241,1],["Parbar",31.777,35.234,47,0],["Parvaim",16.872,43.711,233,0],["Patara",36.26,29.314,210,0],["Pathros",24.1,32.7,242,0],["Patmos",37.325,26.542,127,1],["Pau",31.121,35.19,22,0],["Pekod",31.361,47.45,159,0],["Pelusium",31.043,32.546,105,0],["Penuel",32.187,35.692,201,0],["People’s Gate",31.777,35.234,47,0],["Peor",31.777,35.739,80,0],["Perez-uzzah",31.777,35.234,47,0],["Perga",36.96,30.854,243,1],["Pergamum",39.132,27.184,24,1],["Persia",34.806,48.516,143,0],["Pethor",36.701,38.087,41,0],["Pharpar",33.314,36.056,0,0],["Philadelphia",38.35,28.517,244,1],["Philippi",41.012,24.285,42,1],["Philistia",31.664,34.546,67,0],["Phoenicia",33.271,35.196,29,0],["Phoenix",35.2,24.072,115,0],["Phrygia",39.0,31.0,65,0],["Pi-beseth",30.573,31.51,245,0],["Pi-hahiroth",30.225,32.469,62,0],["Pirathon",32.191,35.166,64,0],["Pisgah",31.768,35.726,80,0],["Pishon",17.12,42.416,233,0],["Pisidia",38.306,31.189,49,0],["Pithom",30.547,31.964,177,0],["Pitru",36.701,38.087,41,0],["Pontus",40.68,37.83,246,0],["Potsherd Gate",31.777,35.234,47,0],["Ptolemais",32.921,35.069,12,0],["Punon",30.628,35.494,55,0],["Punt",11.595,43.148,233,0],["Put",32.821,21.851,134,0],["Puteoli",40.826,14.121,247,1],["Raamah",17.477,44.179,233,0],["Rabbah 1",31.955,35.934,248,1],["Rabbah 2",31.827,34.988,31,0],["Rabbith",32.697,35.377,78,0],["Racal",31.423,35.133,95,0],["Ragmat",17.477,44.179,233,0],["Rakkath",32.806,35.526,16,0],["Rakkon",32.131,34.787,87,0],["Ramah 1",31.854,35.232,18,0],["Ramah 2",33.111,35.311,29,0],["Ramah 3",32.926,35.401,166,0],["Ramah 4",31.854,35.232,18,0],["Ramah 5",32.5,36.015,92,0],["Ramah 6",31.233,34.987,15,0],["Ramah 7",31.854,35.232,18,0],["Ramah 8",31.823,35.231,47,0],["Ramah 9",31.854,35.232,18,0],["Ramathaim-zophim",31.854,35.232,18,0],["Ramath-lehi",31.749,35.001,14,0],["Ramath-mizpeh",32.118,35.777,201,0],["Rameses",30.799,31.834,249,0],["Ramoth 1",32.596,35.521,36,0],["Ramoth 2",31.209,35.166,15,0],["Ramoth 3",32.5,36.015,250,1],["Ramoth-gilead",32.5,36.015,250,1],["Recah",31.704,35.208,34,0],["Red Sea 1",28.75,33.0,251,1],["Red Sea 2",28.75,34.75,251,1],["Red Sea 3",28.75,33.0,251,1],["Rehob 1",34.009,36.145,0,0],["Rehob 2",33.114,35.291,29,0],["Rehob 3",32.901,35.169,12,0],["Rehoboth 1",31.031,34.566,32,0],["Rehoboth 2",30.933,35.611,142,0],["Rehoboth-Ir",36.359,43.153,11,0],["Rekem",31.811,35.174,47,0],["Remeth",32.596,35.521,36,0],["Rephidim",28.623,33.88,252,1],["Resen",36.144,43.315,253,0],["Rezeph",35.628,38.756,41,0],["Rhegium",38.109,15.644,254,0],["Rhodes 1",36.44,28.211,223,0],["Rhodes 2",36.44,28.211,223,0],["Riblah 1",34.459,36.573,130,0],["Riblah 2",33.537,36.366,0,0],["Rimmon 1",31.848,35.305,34,0],["Rimmon 2",31.383,34.866,32,0],["Rimmon 3",32.788,35.311,17,0],["Rimmono",32.788,35.311,17,0],["Rimmon-perez",29.54,34.654,241,0],["Rissah",28.026,35.248,132,0],["Rithmah",29.034,34.126,204,0],["River 2",31.004,47.442,159,0],["River 3",31.027,35.485,30,0],["Rock of Escape",31.451,35.233,95,0],["Rogelim",32.528,35.781,92,0],["Rome",41.892,12.485,255,1],["Rumah",32.789,35.293,17,0],["Sahar",33.551,36.14,0,0],["Salamis",35.185,33.902,256,1],["Salecah",32.494,36.711,92,0],["Salem",31.777,35.234,257,1],["Salim",32.399,35.526,5,0],["Salmone",35.316,26.312,112,0],["Salona",43.539,16.483,135,0],["Salt Sea",31.5,35.5,22,1],["Samaria 1",32.276,35.195,258,1],["Samaria 2",32.276,35.195,258,1],["Samos",37.75,26.833,121,0],["Samothrace",40.45,25.583,71,0],["Sansannah",31.345,34.901,32,0],["Saparda",39.0,32.0,65,0],["Saparre",32.126,45.231,109,0],["Sardis",38.488,28.04,173,1],["Sarid",32.66,35.234,36,0],["Scythia",44.943,34.121,68,0],["Sea of Egypt",30.338,32.378,62,0],["Sea of Galilee",32.819,35.59,51,1],["Sea of Jazer",32.006,35.735,9,0],["Secacah",31.717,35.392,259,0],["Second Quarter",31.777,35.234,47,0],["Secu",31.937,35.145,18,0],["Seirah",31.988,35.333,18,0],["Sela 1",30.781,35.575,142,0],["Sela 2",30.781,35.575,142,0],["Sela 3",30.781,35.575,142,0],["Seleucia",36.124,35.922,260,1],["Senaah",31.947,35.4,34,0],["Seneh",31.853,35.286,34,0],["Senir",33.4,35.85,79,0],["Sephar",14.214,44.403,233,0],["Sepharad",38.488,28.04,173,0],["Sepharvaim",34.401,36.636,130,0],["Serpent’s Stone",31.767,35.236,33,0],["Shaalbim",31.87,34.987,31,0],["Shaalbon",31.87,34.987,31,0],["Shaalim",31.87,34.987,31,0],["Shaaraim 1",31.735,35.028,14,0],["Shaaraim 2",31.467,34.404,89,0],["Shahazumah",32.542,35.367,93,0],["Shalishah",32.153,35.044,60,0],["Shallecheth",31.777,35.234,47,0],["Shamir 1",31.418,34.932,43,0],["Shamir 2",32.276,35.195,60,0],["Shaphir",31.713,34.704,162,0],["Sharon 1",32.4,34.883,107,0],["Sharon 2",31.955,35.934,4,0],["Sharuhen",31.467,34.404,89,0],["Shaveh-kiriathaim",31.541,35.686,72,0],["Sheba 1",15.348,44.206,233,0],["Sheba 2",31.245,34.841,32,0],["Shebarim",31.907,35.311,34,0],["Shechem",32.214,35.282,99,1],["Sheep Gate",31.777,35.234,47,0],["Shema",31.245,34.841,32,0],["Shen",31.999,35.26,60,0],["Shepham",34.397,36.387,130,0],["Shephelah",31.692,34.875,261,1],["Sheshach",32.543,44.422,20,0],["Shihor 1",31.043,32.546,105,0],["Shihor 2",31.043,32.546,105,0],["Shihor-libnath",32.817,35.033,40,0],["Shikkeron",31.822,34.812,21,0],["Shilhim",31.467,34.404,89,0],["Shiloah",31.771,35.235,33,0],["Shiloh",32.056,35.289,262,1],["Shimron",32.704,35.213,36,0],["Shimron-meron",32.704,35.213,36,0],["Shinar",32.543,44.422,20,1],["Shion",32.654,35.507,8,0],["Shittim",31.84,35.674,7,0],["Shoa",31.004,47.442,159,0],["Shual",31.954,35.3,18,0],["Shunem",32.606,35.334,8,0],["Shur",30.493,32.957,263,1],["Sibmah",31.782,35.761,80,0],["Sibraim",34.401,36.636,130,0],["Sidon",33.561,35.372,46,1],["Silla",31.777,35.234,264,1],["Siloam",31.771,35.235,265,1],["Sin",29.148,33.537,140,1],["Siphmoth",31.401,35.067,23,0],["Sirah",31.542,35.099,34,0],["Sitnah",31.031,34.572,32,0],["Smyrna",38.419,27.138,266,1],["Socoh 1",31.682,34.975,14,0],["Socoh 2",31.401,35.006,43,0],["Socoh 3",32.342,35.032,60,0],["Sodom",31.209,35.449,176,1],["Solomon’s Portico",31.777,35.234,47,0],["South 1",31.245,34.841,32,0],["South 2",15.348,44.206,233,0],["South 3",31.183,29.896,35,0],["South Gate",31.777,35.234,47,0],["Spain",40.21,-4.35,267,0],["Sparta",37.082,22.424,116,0],["Straight Street",33.509,36.311,0,0],["Succoth 1",32.197,35.621,201,1],["Succoth 2",30.553,32.099,268,0],["Suph",28.75,34.75,269,0],["Suphah",31.666,35.818,1,0],["Sur",31.777,35.234,47,0],["Susa",32.189,48.258,270,1],["Sutu",31.004,47.442,159,0],["Sychar",32.218,35.289,99,0],["Syene",24.089,32.9,242,0],["Syracuse",37.064,15.293,254,1],["Syria 1",33.511,36.306,0,0],["Syria 2",33.511,36.306,0,0],["Syrtis",31.5,18.0,134,0],["Taanach",32.522,35.219,271,1],["Taanath-shiloh",32.176,35.371,99,0],["Tabbath",32.287,35.619,5,0],["Tabbur-erez",32.199,35.273,64,0],["Taberah",28.789,34.275,204,0],["Tabor 2",32.683,35.324,37,1],["Tabor 3",31.923,35.241,18,0],["Tadmor",34.547,38.274,130,0],["Tahath",30.641,34.411,19,0],["Tahpanhes",30.861,32.171,82,1],["Tamar 1",30.809,35.246,272,1],["Tamar 2",30.809,35.246,272,1],["Tappuah 1",32.104,35.23,60,0],["Tappuah 2",31.695,34.996,14,0],["Taralah",31.848,35.236,18,0],["Tarshish 1",37.272,-6.944,273,0],["Tarshish 2",37.272,-6.944,273,0],["Tarsus",36.913,34.892,123,1],["Tartessos",37.272,-6.944,273,0],["Tegarama",38.722,37.278,113,0],["Tekoa",31.633,35.211,274,1],["Tel-abib",32.126,45.231,109,0],["Telassar",36.701,38.087,41,0],["Telem",31.142,34.912,15,0],["Tel-harsha",32.126,45.231,109,0],["Tel-melah",32.126,45.231,109,0],["Tema",27.63,38.552,106,0],["Teman",30.331,35.485,76,0],["Terah",30.641,34.411,19,0],["Thapsacus",35.95,38.167,41,0],["Thebes",25.721,32.61,275,1],["Thebez",32.322,35.369,60,0],["Thelme",31.317,45.283,155,0],["The Lord Is There",31.777,35.234,47,0],["The Lord Will Provide",31.778,35.236,47,0],["Thessalonica",40.638,22.946,276,1],["Thisbe",33.029,35.54,101,0],["Three Taverns",41.562,12.874,160,0],["Thyatira",38.92,27.837,277,1],["Tiberias",32.774,35.544,17,0],["Tibhath",34.364,36.416,130,0],["Tigris",31.004,47.442,159,0],["Timnah 1",31.785,34.91,21,0],["Timnah 2",31.409,35.134,95,0],["Timnah 3",31.785,34.91,21,0],["Timnath-heres",32.008,35.107,60,0],["Tiphsah 1",35.95,38.167,41,0],["Tiphsah 2",32.104,35.23,60,0],["Tirzah",32.287,35.338,60,0],["Tishbe",33.029,35.54,101,0],["Tjaru",30.935,32.367,82,0],["Tob",32.563,36.244,92,0],["Tochen",31.616,34.878,73,0],["Tophel",30.837,35.604,142,0],["Topheth",31.769,35.228,33,0],["Tower of Hananel",31.78,35.234,47,0],["Tower of Shechem",32.214,35.282,99,0],["Tower of the Hundred",31.78,35.234,47,0],["Tower of the Ovens",31.777,35.234,47,0],["Trachonitis",32.969,36.455,36,0],["Troas",39.752,26.159,71,1],["Trogyllium",37.659,27.003,223,0],["Tubal",37.296,36.254,278,0],["Tyre",33.271,35.196,29,1],["Ulai",32.41,48.148,39,0],["Ummah",32.921,35.088,12,0],["Umman Manda",34.806,48.516,143,0],["Uphaz",18.217,42.5,233,0],["Upper Beth-horon",31.886,35.114,18,0],["Upper Gulloth",31.432,35.015,43,0],["Upper Pool",31.777,35.234,47,0],["Upu",33.511,36.306,0,0],["Uqnu",31.782,47.869,39,0],["Ur 1",30.962,46.104,117,0],["Ur 2",30.962,46.104,117,0],["Ura",40.255,40.226,159,0],["Uz",30.746,35.604,142,0],["Uzal",15.355,44.215,233,0],["Uzza",31.777,35.234,47,0],["Uzzen-sheerah",31.895,35.084,31,0],["Valley Gate",31.777,35.234,47,0],["Valley of Achor",31.717,35.383,259,0],["Valley of Aijalon",31.867,34.959,31,1],["Valley of Aven",34.008,36.204,0,0],["Valley of Baca",31.777,35.234,47,0],["Valley of Beracah",31.609,35.172,34,0],["Valley of Decision",31.78,35.24,85,0],["Valley of Elah",31.675,34.998,14,1],["Valley of Eshcol",31.525,35.102,34,0],["Valley of Gerar",31.382,34.606,89,0],["Valley of Gibeon",31.848,35.183,18,0],["Valley of Hamon-gog",31.754,35.715,80,0],["Valley of Hebron",31.525,35.102,34,0],["Valley of Hinnom",31.769,35.228,33,0],["Valley of Iphtahel",32.771,35.143,36,0],["Valley of Jehoshaphat",31.78,35.24,85,0],["Valley of Jericho",31.872,35.445,6,0],["Valley of Jezreel",32.596,35.242,8,0],["Valley of Lebanon",34.009,36.145,0,0],["Valley of Mizpeh",33.4,35.85,79,0],["Valley of Rephaim",31.763,35.219,81,1],["Valley of Salt",31.05,35.406,22,0],["Valley of Shaveh",31.767,35.236,33,0],["Valley of Shittim",31.667,35.449,222,0],["Valley of Siddim",31.209,35.449,22,0],["Valley of Sorek",31.756,35.05,31,0],["Valley of Succoth",32.197,35.621,201,0],["Valley of the Arnon",31.466,35.573,72,0],["Valley of Zeboim",31.835,35.379,34,0],["Valley of Zephathah",31.611,34.953,23,0],["Valley of Zered",31.027,35.485,146,1],["Waheb",31.666,35.818,1,0],["Washer’s Field",31.767,35.236,33,0],["Water Gate",31.777,35.234,279,1],["Waters of Jericho",31.87,35.445,6,0],["Waters of Merom",32.979,35.438,101,0],["Way of Holiness",31.777,35.234,47,0],["Way of the Red Sea",29.727,34.998,10,0],["West Gate",31.777,35.234,47,0],["Wilderness of Maon",31.409,35.134,95,0],["Wilderness of Sinai",28.54,33.973,228,0],["Wilderness of Ziph",31.475,35.135,34,0],["Wildgoats’ Rocks",31.45,35.383,152,0],["Yiron",33.083,35.417,145,0],["Zaanan",31.565,34.849,73,0],["Zaanannim",32.721,35.411,37,0],["Zair",31.037,35.488,30,0],["Zalmon",32.667,36.733,36,0],["Zalmonah",30.812,35.373,55,0],["Zanoah 1",31.719,35.001,14,0],["Zanoah 2",31.45,35.053,34,0],["Zaphon 1",32.268,35.577,201,0],["Zaphon 2",35.953,35.969,182,0],["Zarephath",33.464,35.295,280,1],["Zarethan",32.268,35.577,201,0],["Zeboiim",31.209,35.449,22,0],["Zeboim",32.003,34.895,87,0],["Zedad",34.313,36.924,130,0],["Zela",31.802,35.21,47,0],["Zelzah",31.717,35.183,34,0],["Zemaraim",31.909,35.212,18,0],["Zenan",31.565,34.849,73,0],["Zephath",31.212,34.958,15,0],["Zer",33.271,35.196,29,0],["Zered",31.027,35.485,146,1],["Zeredah 1",32.046,35.097,60,0],["Zeredah 2",32.268,35.577,201,0],["Zererah",32.268,35.577,201,0],["Zereth-shahar",31.597,35.559,72,0],["Ziddim",32.808,35.454,16,0],["Ziklag",31.391,34.682,281,1],["Zimri",32.189,48.258,282,0],["Zin 1",30.971,35.325,22,0],["Zin 2",30.971,35.325,22,0],["Zion",31.777,35.234,47,0],["Zior",31.525,35.102,34,0],["Ziph 1",31.475,35.135,34,0],["Ziph 2",30.997,34.982,15,0],["Ziphron",34.267,37.067,130,0],["Ziz",31.561,35.384,199,0],["Zoan",30.977,31.88,283,0],["Zoar",31.037,35.488,284,1],["Zobah",33.935,36.151,0,0],["Zophim",31.771,35.734,80,0],["Zorah",31.774,34.985,31,0],["Zuph",31.854,35.232,18,0]],"people":[285,286,287,288,194,288,289,288,132,290,141,251,291,117,292,291,288,291,293,292,288,356,294,39,251,288,120,291,286,288,23,295,296,286,297,289,293,291,288,289,292,286,291,286,288,356,288,293,288,291,298,293,197,299,141,120,291,197,288,290,141,288,23,288,294,194,357,296,354,39,159,117,300,288,23,194,295,124,300,194,296,295,293,294,296,194,286,141,291,98,295,301,286,287,288,293,194,141,288,286,294,288,23,288,296,293,288,292,295,292,288,302,286,351,288,341,141,293,286,291,293,286,292,288,291,293,288,286,291,293,291,288,132,292,251,288,293,291,293,288,296,288,295,288,132,288,296,299,293,299,288,341,194,288,23,303,304,288,297,120,299,94,288,299,288,356,295,294,194,296,354,305,293,294,288,296,294,141,288,341,141,292,293,295,292,342,292,293,288,251,295,292,295,293,288,296,141,297,300,141,251,194,288,296,299,296,354,292,297,296,288,296,304,302,289,288,296,120,117,288,300,288,23,291,288,304,288,341,288,194,296,297,117,288,299,197,120,306,288,306,39,282,194,39,297,293,288,306,297,20,286,288,293,294,124,194,288,356,288,141,288,356,288,306,295,306,299,288,297,288,23,194,39,292,288,297,117,251,288,341,194,319,296,141,288,194,279,288,295,294,141,296,295,124,194,296,286,294,346,294,286,294,124,296,287,286,141,288,132,288,23,294,286,294,288,295,293,294,296,288,194,295,194,288,295,194,120,288,295,287,288,341,288,286,288,292,296,287,109,299,288,356,286,301,296,293,291,194,288,356,286,288,194,296,307,141,292,293,288,341,194,279,296,279,296,354,308,289,288,194,303,296,279,296,287,293,299,286,288,293,296,194,295,194,306,292,291,299,288,194,288,341,299,258,299,306,288,309,286,117,286,351,141,288,295,293,194,109,293,288,295,294,346,194,357,194,288,296,299,288,194,295,299,292,295,288,23,288,132,294,296,310,288,306,288,341,295,141,194,296,288,117,288,194,251,194,288,293,194,295,296,319,299,306,288,194,288,356,194,357,194,296,288,341,311,288,197,292,288,295,288,296,319,117,288,109,120,290,288,292,58,297,306,197,297,194,288,341,194,286,288,296,295,299,117,293,311,292,300,312,296,294,300,292,297,302,287,305,39,299,194,288,309,292,14,8,297,117,288,295,296,287,292,285,297,299,337,299,306,297,294,289,295,117,299,289,194,297,288,341,288,296,288,294,288,295,293,306,289,288,23,286,299,286,141,288,132,297,288,295,194,357,194,287,117,288,23,288,132,251,291,293,295,338,194,319,120,293,291,300,292,342,288,295,124,293,286,294,293,141,353,296,120,300,293,291,292,341,288,295,194,279,194,357,296,354,295,292,295,194,288,341,288,295,124,294,288,251,288,295,124,294,194,319,300,286,291,295,293,295,308,288,194,357,311,288,132,288,194,357,296,299,295,293,124,288,23,194,357,141,297,20,292,293,141,288,294,286,251,293,120,300,292,341,251,291,288,341,288,356,295,300,295,141,194,357,194,299,306,289,288,295,293,295,251,292,290,313,290,117,288,341,117,288,23,288,292,306,288,117,306,288,300,292,306,141,314,299,117,288,23,288,132,288,286,288,132,286,288,341,160,144,295,306,288,109,299,288,132,295,296,279,288,295,117,289,296,299,292,190,141,117,194,288,292,295,299,288,132,194,286,141,295,194,287,305,288,356,288,292,287,347,286,306,289,293,288,251,289,194,306,288,297,292,194,288,295,194,289,292,296,292,289,288,286,296,297,296,288,14,297,258,306,288,23,287,296,295,117,299,286,293,299,39,294,297,194,357,86,194,296,306,288,293,295,194,295,296,194,296,313,315,297,39,288,356,299,306,141,287,288,341,295,194,296,319,296,287,286,295,194,296,288,287,346,288,295,194,296,279,262,292,288,117,306,293,296,295,20,288,295,288,296,141,194,295,194,357,296,354,288,341,194,288,296,141,288,356,295,338,194,296,279,296,354,296,319,296,288,194,288,296,288,296,194,288,194,357,288,296,279,297,355,286,296,297,295,117,288,306,289,288,132,251,288,341,295,293,292,288,296,292,299,288,132,299,296,279,292,288,141,288,120,17,120,300,297,316,194,305,286,295,296,306,337,286,141,353,288,356,295,296,289,286,297,288,132,292,288,341,288,356,194,288,132,296,279,296,292,291,299,292,295,258,287,288,141,295,296,288,295,338,297,141,295,306,251,296,288,356,286,299,306,288,23,293,288,356,295,288,291,288,286,288,295,194,279,292,341,293,288,287,293,286,317,288,295,296,288,306,294,288,23,296,306,288,293,291,290,299,288,287,288,47,317,20,293,288,117,293,288,356,288,341,288,117,141,288,294,124,194,295,288,356,288,306,177,291,294,299,295,288,295,293,295,194,251,296,295,293,299,288,293,124,251,288,132,288,194,288,293,288,295,194,141,287,109,336,295,338,290,141,288,356,306,288,295,296,318,120,288,194,296,354,289,288,23,288,295,124,294,295,124,294,194,288,132,288,306,288,306,194,288,292,39,303,301,288,295,299,288,120,304,120,300,306,288,296,288,341,300,313,293,288,313,288,194,288,293,295,194,288,295,297,288,317,297,141,288,341,295,296,319,295,338,295,141,288,132,294,295,293,295,338,295,294,286,194,319,194,279,294,288,141,353,141,194,319,296,319,141,293,141,287,288,295,141,294,296,286,141,294,293,286,301,141,352,141,295,288,319,286,350,288,23,295,288,287,345,288,132,295,293,294,286,194,295,288,132,288,308,306,289,292,288,297,288,295,287,288,194,141,288,295,124,295,287,296,287,288,23,295,293,194,357,194,295,338,288,341,295,293,294,286,288,286,141,291,288,356,295,124,294,296,293,141,288,295,194,279,296,295,288,341,288,295,294,194,279,194,296,319,296,288,311,302,289,288,23,299,117,288,194,299,288,356,295,294,288,286,306,295,296,288,258,117,293,288,194,141,288,295,294,286,300,340,289,286,141,352,288,341,295,308,297,299,288,356,251,300,296,291,296,320,288,356,288,341,295,124,294,194,295,338,292,288,295,141,194,288,132,295,338,295,294,286,321,120,312,304,34,296,319,296,279,296,194,296,319,288,117,297,293,322,300,289,296,319,296,287,291,293,338,293,288,295,194,319,194,288,293,295,300,288,300,323,300,304,292,295,194,296,120,17,300,288,295,293,295,338,293,288,324,319,300,294,310,194,289,141,288,295,293,295,294,194,319,194,296,141,194,290,287,299,337,194,296,319,300,120,304,299,288,194,296,279,141,117,298,288,194,296,117,292,295,313,299,197,288,308,194,117,308,292,309,291,288,295,39,288,297,306,296,287,299,306,325,288,132,294,288,341,117,288,292,288,295,290,313,289,312,299,194,288,297,117,298,299,300,327,251,302,288,258,34,160,326,299,297,302,117,293,286,288,132,288,295,338,194,296,288,295,296,279,296,354,287,294,124,194,279,194,296,300,288,295,296,295,288,292,306,293,194,297,288,194,299,297,296,313,296,299,294,293,288,294,295,292,288,251,288,295,311,287,288,291,306,288,287,288,295,194,279,194,296,319,288,295,288,194,357,296,117,299,306,289,141,194,319,289,291,288,23,288,300,327,300,312,304,297,117,299,287,141,296,288,295,294,194,319,194,279,296,300,339,300,194,279,194,296,120,300,327,288,295,338,194,296,117,299,296,194,288,290,300,339,300,288,141,300,288,293,124,291,296,288,132,296,306,288,194,319,288,341,297,296,319,288,294,288,23,141,194,296,279,296,354,296,319,288,132,288,23,288,294,194,141,313,290,194,299,117,288,299,293,288,132,295,286,141,296,279,287,292,288,356,288,341,295,294,194,291,288,117,295,194,296,288,295,296,20,292,294,296,354,328,288,341,251,296,288,117,288,295,194,297,299,117,296,288,194,39,329,288,132,306,251,288,290,286,306,288,132,291,251,302,288,356,300,291,293,299,294,292,20,336,251,300,311,117,299,297,293,338,286,351,288,194,319,288,132,296,117,286,194,141,288,194,296,141,194,292,251,293,194,291,300,287,194,292,288,295,124,295,296,141,295,294,287,194,297,286,194,102,292,288,132,251,296,319,288,356,288,341,295,293,294,194,297,295,311,288,295,294,295,292,294,306,288,251,299,94,286,288,132,295,292,299,288,306,297,288,132,311,295,197,288,356,293,194,292,194,296,306,292,291,292,39,292,194,296,39,286,288,23,194,296,288,287,346,287,297,292,342,141,288,295,296,319,296,141,63,288,296,319,288,132,296,109,297,288,295,292,288,291,288,23,288,306,295,194,296,319,320,295,300,286,288,120,330,291,117,296,279,299,288,23,39,302,304,289,297,306,304,297,331,288,356,288,311,288,308,194,293,288,292,288,341,194,332,293,141,296,194,288,295,293,296,286,194,296,354,288,141,295,288,23,288,132,296,288,20,299,94,251,288,117,194,286,300,293,291,288,297,288,293,288,295,306,303,311,297,20,295,288,296,319,288,296,319,288,311,292,299,333,292,291,288,293,304,334,288,93,335,297,286,288,299,288,295,300,194,141,295,294,306,287,141,352,288,23,194,296,354,287,306,20,290,292,288,132,194,296,288,141,194,296,319,287,141,288,341,288,356,288,294,194,319,295,289,295,288,299,288,293,288,23,288,292,293,296,288,132,141,287,109,292,286,288,341,295,194,293,141,194,288,299,306,288,194,288,194,300,317,288,297,355,117,293,288,295,296,354,296,288,295,338,288,295,294,194,319,296,319,296,299,292,288,292,288,132,297,306,194,357,296,354,287,346,287,345,297,288,292,285,288,295,294,194,295,293,292,313,288,132,288,296,295,294,346,294,194,279,194,357,296,354,296,288,287,345,288,23,288,132,295,338,295,124,294,194,319,288,356,292,295,294,288,293,288,295,338,194,296,287,299,194,296,288,292,288,194,288,286,306,288,132,288,23,141,251,295,294,346,194,357,194,39,293,288,23,288,132,288,295,194,288,356,288,295,338,294,306,288,292,286,295,293,288,194,299,288,296,293,295,141,288,356,117,288,132,306,295,292,288,194,293,297,292,299,300,137,120,17,312,297,194,288,251,288,292,301,304,288,292,194,286,292,117,288,23,288,286,303,292,293,288,306,293,124,141,286,288,341,297,288,117,295,288,356,288,194,117,194,299,288,20,120,286,141,194,288,303,299,306,304,297,288,132,292,294,296,294,297,291,293,306,289,290,297,194,288,23,295,296,251,286,194,293,194,296,287,288,356,194,297,117,299,296,297,194,293,288,341,288,356,288,341,296,279,288,194,296,251,288,341,295,294,296,39,194,39,292,117,298,299,288,341,295,194,357,194,319,296,194,197,288,295,296,286,194,292,288,295,124,296,319,300,293,141,288,296,319,296,120,294,296,288,194,288,132,288,295,338,295,294,286,194,319,120,141,194,299,141,294,286,294,124,294,346,194,357,194,296,141,296,354,296,317,288,23,295,124,295,293,288,286,288,296,287,346,293,292,288,297,288,141,287,305,310,299,306,299,306,288,341,288,194,288,295,291,286,288,194,300,291,295,288,132,299,337,288,141,251,294,296,319,288,23,288,132,295,293,294,286,194,290,288,295,299,288,341,117,292,288,295,288,356,288,306,292,251,288,294,288,117,306,288,132,292,291,292,288,292,341,309],"personAlternatives":{"job-restored-land-of-uz.jpg":["adam-to-jesus-generations-scroll.jpg","where-bible-books-were-written-scrolls.jpg","life-jesus-judean-hills.jpg"],"balaam-angel-vineyard-path.jpg":["adam-to-jesus-generations-scroll.jpg","where-bible-books-were-written-scrolls.jpg","life-jesus-judean-hills.jpg"],"tower-of-babel-shinar-plain.jpg":["adam-to-jesus-generations-scroll.jpg","where-bible-books-were-written-scrolls.jpg","life-jesus-judean-hills.jpg"],"day-of-pentecost-upper-room.jpg":["adam-to-jesus-generations-scroll.jpg","where-bible-books-were-written-scrolls.jpg","life-jesus-judean-hills.jpg"],"abraham-isaac-moriah.jpg":["adam-to-jesus-generations-scroll.jpg","where-bible-books-were-written-scrolls.jpg","life-jesus-judean-hills.jpg"],"exodus-judges-finding-moses.jpg":["adam-to-jesus-generations-scroll.jpg","where-bible-books-were-written-scrolls.jpg","life-jesus-judean-hills.jpg"],"isaiah-temple-vision.jpg":["adam-to-jesus-generations-scroll.jpg","where-bible-books-were-written-scrolls.jpg","life-jesus-judean-hills.jpg"],"road-to-damascus-paul.jpg":["adam-to-jesus-generations-scroll.jpg","where-bible-books-were-written-scrolls.jpg","life-jesus-judean-hills.jpg"],"noahs-ark-ararat.jpg":["adam-to-jesus-generations-scroll.jpg","where-bible-books-were-written-scrolls.jpg","life-jesus-judean-hills.jpg"],"kingdoms-joel.jpg":["adam-to-jesus-generations-scroll.jpg","where-bible-books-were-written-scrolls.jpg","life-jesus-judean-hills.jpg"],"jacobs-ladder-bethel.jpg":["creation-patriarchs-jacob-egypt.jpg","creation-patriarchs-jacob-dies.jpg","creation-patriarchs-bethel-return.jpg"],"kingdoms-hebron-david.jpg":["kingdoms-david-tomb.jpg","ark-entering-jerusalem-david.jpg","life-jesus-city-of-david.jpg"],"solomon-wisdom-judgment-court.jpg":["adam-to-jesus-generations-scroll.jpg","where-bible-books-were-written-scrolls.jpg","life-jesus-judean-hills.jpg"],"joseph-coat-of-many-colors.jpg":["adam-to-jesus-generations-scroll.jpg","where-bible-books-were-written-scrolls.jpg","life-jesus-judean-hills.jpg"],"nativity-bethlehem-shepherds.jpg":["events-tools-annunciation.jpg","wise-men-magi-star-bethlehem.jpg","life-jesus-census-of-bethlehem.jpg"],"adam-to-jesus-generations-scroll.jpg":["adam-to-jesus-generations-scroll.jpg","where-bible-books-were-written-scrolls.jpg","life-jesus-judean-hills.jpg"],"zechariah-golden-lampstand-vision.jpg":["adam-to-jesus-generations-scroll.jpg","where-bible-books-were-written-scrolls.jpg","life-jesus-judean-hills.jpg"],"events-tools-haman.jpg":["adam-to-jesus-generations-scroll.jpg","where-bible-books-were-written-scrolls.jpg","life-jesus-judean-hills.jpg"],"creation-patriarchs-lot-flight.jpg":["adam-to-jesus-generations-scroll.jpg","where-bible-books-were-written-scrolls.jpg","life-jesus-judean-hills.jpg"],"events-tools-annunciation.jpg":["adam-to-jesus-generations-scroll.jpg","where-bible-books-were-written-scrolls.jpg","life-jesus-judean-hills.jpg"],"kingdoms-gilboa.jpg":["adam-to-jesus-generations-scroll.jpg","where-bible-books-were-written-scrolls.jpg","life-jesus-judean-hills.jpg"],"ezekiel-valley-dry-bones.jpg":["adam-to-jesus-generations-scroll.jpg","where-bible-books-were-written-scrolls.jpg","life-jesus-judean-hills.jpg"],"hosea-prophesying-samaria-market.jpg":["adam-to-jesus-generations-scroll.jpg","where-bible-books-were-written-scrolls.jpg","life-jesus-judean-hills.jpg"],"abraham-leaving-ur-caravan.jpg":["abraham-covenant-stars.jpg","creation-patriarchs-harran.jpg","creation-patriarchs-beersheba.jpg"],"cain-abel-altars.jpg":["adam-to-jesus-generations-scroll.jpg","where-bible-books-were-written-scrolls.jpg","life-jesus-judean-hills.jpg"],"twelve-spies-eschol-grapes.jpg":["crossing-jordan-ark-gilgal.jpg","exodus-judges-hebron.jpg","walls-of-jericho-joshua-trumpets.jpg"],"hezekiah-sennacherib-jerusalem.jpg":["adam-to-jesus-generations-scroll.jpg","where-bible-books-were-written-scrolls.jpg","life-jesus-judean-hills.jpg"],"events-tools-abimelech-dream.jpg":["adam-to-jesus-generations-scroll.jpg","where-bible-books-were-written-scrolls.jpg","life-jesus-judean-hills.jpg"],"creation-patriarchs-rebekah.jpg":["adam-to-jesus-generations-scroll.jpg","where-bible-books-were-written-scrolls.jpg","life-jesus-judean-hills.jpg"],"life-jesus-john-lamb-of-god.jpg":["adam-to-jesus-generations-scroll.jpg","where-bible-books-were-written-scrolls.jpg","life-jesus-judean-hills.jpg"],"sermon-on-the-mount-galilee.jpg":["life-jesus-galilee-landscape.jpg","day-of-pentecost-upper-room.jpg","jesus-baptism-jordan.jpg"],"creation-patriarchs-jacob-egypt.jpg":["creation-patriarchs-goshen.jpg","joseph-pharaoh-egypt.jpg","creation-patriarchs-jacob-dies.jpg"],"events-tools-expulsion-eden.jpg":["adam-to-jesus-generations-scroll.jpg","where-bible-books-were-written-scrolls.jpg","life-jesus-judean-hills.jpg"],"samuel-anointing-david-bethlehem.jpg":["hannah-praying-shiloh-tabernacle.jpg","kingdoms-hebron-david.jpg","micah-bethlehem-prophecy-hills.jpg"],"deborah-barak-kishon-river.jpg":["adam-to-jesus-generations-scroll.jpg","where-bible-books-were-written-scrolls.jpg","life-jesus-judean-hills.jpg"],"events-tools-korah.jpg":["adam-to-jesus-generations-scroll.jpg","where-bible-books-were-written-scrolls.jpg","life-jesus-judean-hills.jpg"],"jeremiah-weeping-jerusalem-586bc.jpg":["kingdoms-babylon-exile.jpg","covenant-jeremiah.jpg","atlas-babylon.jpg"],"gideon-300-midian.jpg":["exodus-judges-gideon.jpg","deborah-palm-tree-ephraim.jpg","exodus-judges-jezreel.jpg"],"solomons-temple-jerusalem.jpg":["solomons-temple-dedication-jerusalem.jpg","solomon-wisdom-judgment-court.jpg","queen-of-sheba-solomon-jerusalem.jpg"],"elisha-chariots-of-fire-dothan.jpg":["hosea-samaria-northern-kingdom.jpg","exodus-judges-samaria.jpg","atlas-samaria-ruins.jpg"],"ark-entering-jerusalem-david.jpg":["kingdoms-david-tomb.jpg","samuel-anointing-david-bethlehem.jpg","life-jesus-city-of-david.jpg"],"jericho-walls-falling.jpg":["adam-to-jesus-generations-scroll.jpg","where-bible-books-were-written-scrolls.jpg","life-jesus-judean-hills.jpg"],"jesus-walking-on-water-galilee.jpg":["adam-to-jesus-generations-scroll.jpg","where-bible-books-were-written-scrolls.jpg","life-jesus-judean-hills.jpg"],"jesus-calming-storm-galilee.jpg":["adam-to-jesus-generations-scroll.jpg","where-bible-books-were-written-scrolls.jpg","life-jesus-judean-hills.jpg"],"nehemiah-rebuilding-walls.jpg":["ezra-reading-law-water-gate.jpg","intertest-zerubbabel-temple.jpg","daniel-70-weeks-jerusalem-decree.jpg"],"daniel-lions-den-babylon.jpg":["adam-to-jesus-generations-scroll.jpg","where-bible-books-were-written-scrolls.jpg","life-jesus-judean-hills.jpg"],"events-tools-phinehas.jpg":["adam-to-jesus-generations-scroll.jpg","where-bible-books-were-written-scrolls.jpg","life-jesus-judean-hills.jpg"],"parting-of-the-red-sea-exodus.jpg":["exodus-judges-leaving-egypt.jpg","mount-sinai-ten-commandments.jpg","wilderness-tabernacle-camp-sinai.jpg"],"david-and-goliath-elah-valley.jpg":["adam-to-jesus-generations-scroll.jpg","where-bible-books-were-written-scrolls.jpg","life-jesus-judean-hills.jpg"],"moses-burning-bush-horeb.jpg":["adam-to-jesus-generations-scroll.jpg","where-bible-books-were-written-scrolls.jpg","life-jesus-judean-hills.jpg"],"creation-patriarchs-jacob-harran.jpg":["adam-to-jesus-generations-scroll.jpg","where-bible-books-were-written-scrolls.jpg","life-jesus-judean-hills.jpg"],"creation-patriarchs-esau.jpg":["adam-to-jesus-generations-scroll.jpg","where-bible-books-were-written-scrolls.jpg","life-jesus-judean-hills.jpg"],"intertest-zerubbabel-temple.jpg":["adam-to-jesus-generations-scroll.jpg","where-bible-books-were-written-scrolls.jpg","life-jesus-judean-hills.jpg"],"church-history-arch-table-of-nations.jpg":["tower-of-babel-shinar-plain.jpg","adam-to-jesus-generations-scroll.jpg","creation-patriarchs-semites.jpg"],"noahs-ark-mount-ararat-rainbow.jpg":["adam-to-jesus-generations-scroll.jpg","where-bible-books-were-written-scrolls.jpg","life-jesus-judean-hills.jpg"],"creation-patriarchs-preflood.jpg":["adam-to-jesus-generations-scroll.jpg","where-bible-books-were-written-scrolls.jpg","life-jesus-judean-hills.jpg"],"garden-of-eden-creation.jpg":["adam-to-jesus-generations-scroll.jpg","where-bible-books-were-written-scrolls.jpg","life-jesus-judean-hills.jpg"],"twelve-tribes-camp-banners-wilderness.jpg":["wilderness-tabernacle-camp-sinai.jpg","cities-of-refuge-levitical-gates.jpg","exodus-judges-judea.jpg","crossing-jordan-ark-gilgal.jpg"],"abraham-covenant-stars.jpg":["adam-to-jesus-generations-scroll.jpg","where-bible-books-were-written-scrolls.jpg","life-jesus-judean-hills.jpg"],"ezra-reading-law-water-gate.jpg":["adam-to-jesus-generations-scroll.jpg","where-bible-books-were-written-scrolls.jpg","life-jesus-judean-hills.jpg"],"jacob-wrestling-angel-peniel.jpg":["adam-to-jesus-generations-scroll.jpg","where-bible-books-were-written-scrolls.jpg","life-jesus-judean-hills.jpg"],"events-tools-joshua-commander.jpg":["adam-to-jesus-generations-scroll.jpg","where-bible-books-were-written-scrolls.jpg","life-jesus-judean-hills.jpg"],"paul-rome-house-arrest-letters.jpg":["adam-to-jesus-generations-scroll.jpg","where-bible-books-were-written-scrolls.jpg","life-jesus-judean-hills.jpg"],"creation-patriarchs-hagar.jpg":["adam-to-jesus-generations-scroll.jpg","where-bible-books-were-written-scrolls.jpg","life-jesus-judean-hills.jpg"],"hannah-praying-at-shiloh.jpg":["adam-to-jesus-generations-scroll.jpg","where-bible-books-were-written-scrolls.jpg","life-jesus-judean-hills.jpg"],"ruth-boaz-bethlehem.jpg":["adam-to-jesus-generations-scroll.jpg","where-bible-books-were-written-scrolls.jpg","life-jesus-judean-hills.jpg"],"cyrus-decree-return-babylon.jpg":["cyrus-decree-babylon-539bc.jpg","ezra-reading-law-water-gate.jpg","intertest-zerubbabel-temple.jpg"],"events-tools-aaron-priest.jpg":["adam-to-jesus-generations-scroll.jpg","where-bible-books-were-written-scrolls.jpg","life-jesus-judean-hills.jpg"],"raising-of-lazarus-bethany.jpg":["adam-to-jesus-generations-scroll.jpg","where-bible-books-were-written-scrolls.jpg","life-jesus-judean-hills.jpg"],"josiah-rediscovering-book-of-law.jpg":["solomons-temple-jerusalem.jpg","covenant-jeremiah.jpg","life-jesus-city-of-david.jpg"],"kingdoms-zephaniah.jpg":["adam-to-jesus-generations-scroll.jpg","where-bible-books-were-written-scrolls.jpg","life-jesus-judean-hills.jpg"],"exodus-judges-samson-lion.jpg":["adam-to-jesus-generations-scroll.jpg","where-bible-books-were-written-scrolls.jpg","life-jesus-judean-hills.jpg"],"queen-esther-before-king-susa.jpg":["esther-before-king-susa.jpg","empire-susa-palace-darius-ruins.jpg","atlas-susa.jpg"],"jonah-nineveh-gates.jpg":["adam-to-jesus-generations-scroll.jpg","where-bible-books-were-written-scrolls.jpg","life-jesus-judean-hills.jpg"]}};
  var studyPlaces = null;
  function studyFile(key) {
    var v = STUDY_KEYS[key];
    return v ? v[0] : "";
  }
  function studyPlace(name, lat, lon) {
    if (!studyPlaces) {
      studyPlaces = Object.create(null);
      STUDY_GEO.places.forEach(function (p) {
        var n = p[0].toLowerCase();
        (studyPlaces[n] = studyPlaces[n] || []).push(p);
        var b = n.replace(/ \d+$/, "");
        if (b !== n) (studyPlaces[b] = studyPlaces[b] || []).push(p);
      });
    }
    var n = String(name || "").toLowerCase().trim();
    var list = studyPlaces[n];
    var has = typeof lat === "number" && typeof lon === "number" && isFinite(lat) && isFinite(lon);
    function d(p) {
      var x = (p[2] - lon) * Math.cos(lat * Math.PI / 180), y = p[1] - lat;
      return x * x + y * y;
    }
    var best = null, bd = Infinity;
    if (list) {
      for (var i = 0; i < list.length; i++) {
        var dd = has ? d(list[i]) : i;
        if (dd < bd) { bd = dd; best = list[i]; }
      }
    }
    if (!best && has) {
      STUDY_GEO.places.forEach(function (p) {
        var dd = d(p);
        if (dd < bd) { bd = dd; best = p; }
      });
    }
    if (!best) return null;
    var f = STUDY_GEO.files[best[3]], c = SCENE_CATALOG[f];
    if (!c) return null;
    var exact = !!list && best[4] === 1;
    return { file: f, src: BASE + f, title: c[0], ref: c[1],
      caption: exact ? c[2] : "Nearby region: " + c[2] };
  }
  function studyItem(key) {
    var f = studyFile(key);
    if (!f) return null;
    var c = SCENE_CATALOG[f];
    return c ? { file: f, src: BASE + f, title: c[0], ref: c[1], caption: c[2] } : null;
  }
  function studyHtml(item, compact) {
    if (!item) return "";
    if (!compact) return picHtml(item);
    return '<span class="bsp-study-thumb" title="' + esc(item.title) + '">' +
      '<img src="' + esc(srcOf(item.src)) + '" alt="' + esc(item.title) + '" loading="lazy" decoding="async" />' +
      '<span class="bsp-study-caption">' + esc(item.title) + '</span></span>';
  }
  root.GsaBibleStudyPic = {
    get: studyItem,
    html: function (key, compact) { return studyHtml(studyItem(key), compact); },
    place: studyPlace,
    placeHtml: function (name, lat, lon, compact) { return studyHtml(studyPlace(name, lat, lon), compact !== false); },
    personHtml: function (i) {
      var f = STUDY_GEO.files[STUDY_GEO.people[i]], c = SCENE_CATALOG[f];
      return c ? studyHtml({ src: BASE + f, title: c[0], ref: c[1], caption: c[2] }, true) : "";
    },
    eventHtml: function (layer, name, compact) {
      var item = studyItem(layer + "|" + name);
      if (item) return studyHtml(item, compact);
      var fs = SCENE_KEYS[layer + "|" + name] || [];
      return fs.length && SCENE_CATALOG[fs[0]] ? studyHtml(sceneItem(fs[0]), compact) : "";
    }
  };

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
    // Unified prophecy popups keep their chapter and view controls first.
    if (container.classList.contains("br5-body") && container.closest(".bru-panel")) {
      var controls = container.querySelector(":scope > .bru-controls");
      if (controls) {
        topBlocks(container).forEach(function (blk) {
          if (container.lastElementChild !== blk) container.appendChild(blk);
        });
        return;
      }
    }
    if (container.id === "selected-body") { placeInSelectedBody(container); return; }
    var blocks = topBlocks(container);
    // Keep the title and historical gallery first on the illustrated prophecy cards.
    var history = null;
    for (var i = 0; i < container.children.length; i += 1) {
      var child = container.children[i];
      if (child.classList.contains("brp-history") || child.classList.contains("fj-history-gallery")) { history = child; break; }
    }
    if (history) {
      var anchor = history;
      blocks.forEach(function (blk) {
        if (anchor.nextElementSibling !== blk) container.insertBefore(blk, anchor.nextElementSibling);
        anchor = blk;
      });
      return;
    }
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
    setTimeout(function () { placeQueued = false; injectAll(); try { placeAll(document); } catch (e) { /* never break popups */ } }, 0);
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

  // GS-317: pictures for layers whose popups and panels do not call the scene lookup
  // (Bible Atlas, Archaeology & Languages, prophecy and study-tool panels, Jesus footsteps,
  // the Play Timeline player, Adam to Jesus lifespans, tribe migration timeline).
  var AUTO_SELECTED = {"Ancient OT/NT & Roman Roads||Via Maris (Way of the Sea)": ["ancient-roman-road-via-maris.jpg"], "The King's Highway & Biblical Mountains / Rivers||Megiddo (Via Maris Pass)": ["ancient-roman-road-via-maris.jpg"], "Biblical Rivers, Seas & Waters||Jordan": ["jordan-river-sea-of-galilee-waters.jpg"], "Biblical Rivers, Seas & Waters||Sea of Galilee": ["jordan-river-sea-of-galilee-waters.jpg"], "Parables of Jesus||The Sower & the Four Soils": ["parable-of-the-sower-galilee.jpg"], "Parables of Jesus||Wheat and Tares (Weeds)": ["parable-wheat-and-tares.jpg"], "Parables of Jesus||Mustard Seed & Leaven": ["parable-mustard-seed.jpg", "parable-leaven.jpg"], "Parables of Jesus||Hidden Treasure & Pearl of Great Price": ["parable-hidden-treasure.jpg", "parable-pearl-of-great-price.jpg"], "Parables of Jesus||The Dragnet": ["parable-dragnet.jpg"], "Parables of Jesus||Two Debtors": ["parable-two-debtors.jpg"], "Parables of Jesus||The Unforgiving Servant": ["parable-unforgiving-servant.jpg"], "Parables of Jesus||The Good Samaritan": ["good-samaritan-jericho-road.jpg"], "Parables of Jesus||Friend at Midnight": ["parable-friend-at-midnight.jpg"], "Parables of Jesus||The Rich Fool": ["parable-rich-fool.jpg"], "Parables of Jesus||The Barren Fig Tree": ["parable-barren-fig-tree.jpg"], "Parables of Jesus||The Great Banquet": ["parable-great-banquet.jpg"], "Parables of Jesus||Lost Sheep, Lost Coin & Prodigal Son": ["parable-of-the-lost-sheep-shepherd.jpg", "parable-lost-coin.jpg", "prodigal-son-father-embrace.jpg"], "Parables of Jesus||The Shrewd Manager": ["parable-shrewd-manager.jpg"], "Parables of Jesus||Rich Man and Lazarus": ["parable-rich-man-and-lazarus.jpg"], "Parables of Jesus||Persistent Widow & Unjust Judge": ["parable-persistent-widow.jpg"], "Parables of Jesus||Pharisee and Tax Collector": ["parable-pharisee-and-tax-collector.jpg"], "Parables of Jesus||Workers in the Vineyard": ["parable-workers-in-the-vineyard.jpg"], "Parables of Jesus||The Ten Minas": ["parable-ten-minas.jpg"], "Parables of Jesus||Two Sons & Wicked Tenants": ["parable-two-sons.jpg", "parable-wicked-tenants.jpg"], "Parables of Jesus||The Wedding Feast": ["parable-wedding-feast.jpg"], "Parables of Jesus||Ten Virgins & The Talents": ["parable-ten-virgins.jpg", "parable-talents.jpg"], "Parables of Jesus||Sheep and the Goats": ["parable-sheep-and-goats.jpg"], "Biblical Covenants||Noahic Covenant (The Rainbow)": ["covenant-rainbow-altar-stones.jpg"], "Major Prophecies||Daniel: Seventy Weeks (Messiah the Prince)": ["daniel-70-weeks-jerusalem-decree.jpg"], "Visions & Dreams||Daniel's Vision of the Four Beasts & Son of Man": ["four-beasts-daniel-7-vision.jpg"], "Divine Judgments||Fall of Jerusalem to Rome (Prophesied Judgment)": ["fall-of-jerusalem-ad70-temple.jpg"], "Divine Judgments||The Great Flood": ["noahs-ark-mount-ararat-rainbow.jpg"], "Divine Judgments||Confusion of Languages at Babel": ["tower-of-babel-shinar-plain.jpg"], "OT Miracles & Expanded Biblical Battles||Parting of the Red Sea": ["parting-of-the-red-sea-exodus.jpg"], "OT Miracles & Expanded Biblical Battles||Naaman Healed of Leprosy in the Jordan": ["naaman-healed-jordan-river.jpg"], "OT Miracles & Expanded Biblical Battles||Daniel Delivered from the Lions' Den": ["daniel-in-the-lions-den.jpg"], "OT Miracles & Expanded Biblical Battles||Deborah & Barak at Mount Tabor / Kishon": ["deborah-palm-tree-ephraim.jpg"], "Archaeological Discoveries & Inscriptions (30)||Dead Sea Scrolls (Qumran Caves)": ["dead-sea-scrolls-qumran-jar-caves.jpg"], "Bible Manuscript Discoveries||Qumran Great Isaiah Scroll (1QIsa-a)": ["dead-sea-scrolls-qumran-jar-caves.jpg"], "Jesus||East (Journey of the Magi)": ["wise-men-magi-star-bethlehem.jpg"], "Jesus||Cana": ["wedding-at-cana-water-to-wine.jpg"], "Jesus||Sychar": ["jesus-woman-at-jacobs-well.jpg"], "Jesus||Sea of Galilee": ["jesus-calling-fishermen-galilee.jpg", "jesus-walking-on-water-galilee.jpg"], "Jesus||Bethany": ["raising-of-lazarus-bethany.jpg"], "Jesus||Emmaus": ["road-to-emmaus-sunset.jpg"], "Jesus||Nazareth": ["boy-jesus-in-the-temple.jpg"], "Gospel Harmony: 12 Phases of Jesus' Life||Phase 4: Early Judean Ministry & Cana": ["wedding-at-cana-water-to-wine.jpg"], "Gospel Harmony: 12 Phases of Jesus' Life||Phase 9: Later Perean Ministry & Raising Lazarus": ["raising-of-lazarus-bethany.jpg"], "Gospel Harmony: 12 Phases of Jesus' Life||Phase 11: Crucifixion & Resurrection": ["empty-tomb-resurrection-morning.jpg"], "David Fleeing Saul (c. 1020\u20131010 BC)||5. Cave of Adullam": ["david-cave-of-adullam-judea.jpg"], "All Bible Places (1,335 \u00b7 Confidence)||Jericho": ["walls-of-jericho-joshua-trumpets.jpg"], "Where Books of the Bible Were Written||Jerusalem (Psalms, Proverbs, Isaiah & James)": ["where-bible-books-were-written-scrolls.jpg"]};
  // GS-342: Website View pictures for the same stops.
  Object.assign(AUTO_SELECTED, {
    "Alexander, Septuagint & Intertestamental Judea (336–63 BC)||Pella & the Rise of Alexander the Great": [
      "empire-alexander-the-great-bust.jpg"
    ],
    "Alexander, Septuagint & Intertestamental Judea (336–63 BC)||Battle of Issus & the Siege of Tyre": [
      "empire-battle-of-issus-alexander-mosaic.jpg",
      "empire-tyre-causeway-ruins.jpg"
    ],
    "Alexander, Septuagint & Intertestamental Judea (336–63 BC)||Fourfold Division of Alexander's Empire — the Diadochi": [
      "intertest-battle-of-ipsus.jpg"
    ],
    "Alexander, Septuagint & Intertestamental Judea (336–63 BC)||Ptolemaic vs. Seleucid Wars — King of the South vs. King of the North": [
      "intertest-banias-temple-of-pan.jpg"
    ],
    "Alexander, Septuagint & Intertestamental Judea (336–63 BC)||Antiochus IV Epiphanes & the Desecration of the Temple": [
      "intertest-antiochus-iv.jpg"
    ],
    "Alexander, Septuagint & Intertestamental Judea (336–63 BC)||Rededication of the Temple — Hanukkah": [
      "maccabees-temple-hanukkah.jpg"
    ],
    "Alexander, Septuagint & Intertestamental Judea (336–63 BC)||Hasmonean Independence & Expansion": [
      "intertest-hasmonean-coin.jpg"
    ],
    "Alexander, Septuagint & Intertestamental Judea (336–63 BC)||Qumran & the Dead Sea Scrolls — the Great Isaiah Scroll": [
      "intertest-great-isaiah-scroll.jpg"
    ],
    "Alexander, Septuagint & Intertestamental Judea (336–63 BC)||Pompey Captures Jerusalem & Ends Hasmonean Independence": [
      "intertest-pompey-jerusalem.jpg"
    ],
    "Alexander, Septuagint & Intertestamental Judea (336–63 BC)||Antioch on the Orontes — Seleucid Capital & King of the North": [
      "intertest-antioch-tyche.jpg"
    ],
    "Alexander, Septuagint & Intertestamental Judea (336–63 BC)||Hellenistic Judea under the Ptolemies & Seleucids (332–167 BC)": [
      "intertest-maresha.jpg"
    ],
    "Alexander, Septuagint & Intertestamental Judea (336–63 BC)||Hasmonean kingdom at its height under Alexander Jannaeus (142–63 BC)": [
      "intertest-alexander-jannaeus-coin.jpg"
    ],
    "400 Silent Years / Intertestamental Period (c. 430–5 BC)||Jerusalem — Malachi and the Close of the Old Testament Canon": [
      "intertest-malachi.jpg"
    ],
    "400 Silent Years / Intertestamental Period (c. 430–5 BC)||Shechem / Mount Gerizim — The Samaritan Temple and the Jewish–Samaritan Rift": [
      "intertest-mount-gerizim.jpg"
    ],
    "400 Silent Years / Intertestamental Period (c. 430–5 BC)||Issus, Tyre, Gaza & Jerusalem — Alexander the Great Conquers the Persian Empire": [
      "empire-tyre-causeway-ruins.jpg",
      "empire-battle-of-issus-alexander-mosaic.jpg"
    ],
    "400 Silent Years / Intertestamental Period (c. 430–5 BC)||Babylon & Ipsus — Alexander's Empire Divided among Four Generals": [
      "intertest-battle-of-ipsus.jpg"
    ],
    "400 Silent Years / Intertestamental Period (c. 430–5 BC)||Galilee & the Diaspora — The Rise of the Synagogue and the Scribal Tradition": [
      "intertest-gamla.jpg"
    ],
    "400 Silent Years / Intertestamental Period (c. 430–5 BC)||Banias (Caesarea Philippi) — Battle of Panium: The Seleucids Take Judea": [
      "intertest-banias-temple-of-pan.jpg"
    ],
    "400 Silent Years / Intertestamental Period (c. 430–5 BC)||Jerusalem — Antiochus IV Epiphanes and the Abomination of Desolation": [
      "intertest-antiochus-iv.jpg"
    ],
    "400 Silent Years / Intertestamental Period (c. 430–5 BC)||Jerusalem — Rededication of the Temple, the First Hanukkah": [
      "maccabees-temple-hanukkah.jpg"
    ],
    "400 Silent Years / Intertestamental Period (c. 430–5 BC)||Jerusalem & Judea — The Hasmonean Kingdom and the Rise of the Pharisees, Sadducees and Essenes": [
      "intertest-hasmonean-coin.jpg",
      "intertest-essene-qumran-quarters.jpg"
    ],
    "400 Silent Years / Intertestamental Period (c. 430–5 BC)||Jerusalem — Pompey Captures Jerusalem and Rome Enters Judea": [
      "intertest-pompey-jerusalem.jpg"
    ],
    "400 Silent Years / Intertestamental Period (c. 430–5 BC)||Rome & the Mediterranean — The Pax Romana, Roman Roads and the “Fullness of Time”": [
      "empire-augustus-prima-porta-rome.jpg"
    ],
    "Return from Exile (Ezra, Nehemiah & Esther)||Ahava Canal": [
      "intertest-euphrates-babylonia.jpg"
    ],
    "Return from Exile (Ezra, Nehemiah & Esther)||Ecbatana (Achmetha)": [
      "intertest-ecbatana-gold.jpg"
    ],
    "Return from Exile (Ezra, Nehemiah & Esther)||Carchemish (Euphrates Crossing)": [
      "intertest-carchemish-euphrates.jpg"
    ],
    "Return from Exile (Ezra, Nehemiah & Esther)||Damascus (Province Beyond the River)": [
      "intertest-damascus.jpg"
    ],
    "Return from Exile (Ezra, Nehemiah & Esther)||Samaria (Opposition to Rebuilding)": [
      "intertest-samaria-ostraca.jpg"
    ],
    "Persian Empire, Cyrus & Return from Exile (c. 539–330 BC)||First Return under Zerubbabel & the Foundation of the Second Temple": [
      "intertest-zerubbabel-temple.jpg"
    ],
    "Persian Empire, Cyrus & Return from Exile (c. 539–330 BC)||Persepolis — Ceremonial Capital of Persia": [
      "empire-persepolis-gate-of-all-nations.jpg"
    ],
    "Persian Empire, Cyrus & Return from Exile (c. 539–330 BC)||Elephantine Jewish Garrison & Papyri in Egypt": [
      "intertest-elephantine-papyrus.jpg"
    ],
    "Persian Empire, Cyrus & Return from Exile (c. 539–330 BC)||Persian Royal Road — Susa to Sardis": [
      "intertest-persian-daric.jpg"
    ],
    "Persian Empire, Cyrus & Return from Exile (c. 539–330 BC)||Battle of Gaugamela & the End of Persian Rule": [
      "intertest-battle-of-gaugamela.jpg"
    ],
    "Persian Empire, Cyrus & Return from Exile (c. 539–330 BC)||Ecbatana (Achmetha) — Where Cyrus's Decree Was Found": [
      "intertest-ecbatana-gold.jpg"
    ],
    "Persian Empire, Cyrus & Return from Exile (c. 539–330 BC)||Achaemenid Persian Empire (c. 539–330 BC)": [
      "empire-persepolis-gate-of-all-nations.jpg",
      "empire-susa-palace-darius-ruins.jpg"
    ],
    "Maccabees & Israel under Herod the Great||Masada (Herod's Desert Fortress)": [
      "intertest-masada-northern-palace.jpg"
    ],
    "Maccabees & Israel under Herod the Great||Sebaste (Herod's Rebuilt Samaria)": [
      "intertest-sebaste-columns.jpg"
    ],
    "Maccabees & Israel under Herod the Great||Herodium (Herod's Fortress & Tomb)": [
      "intertest-herodium.jpg"
    ],
    "Maccabees & Israel under Herod the Great||Caesarea Maritima (Herod's Harbor City)": [
      "empire-caesarea-maritima-ruins.jpg"
    ],
    "Maccabees & Israel under Herod the Great||Jericho (Herod's Winter Palace)": [
      "intertest-jericho-herodian.jpg"
    ],
    "Maccabees & Israel under Herod the Great||Caesarea Philippi (Tetrarchy of Philip)": [
      "intertest-banias-temple-of-pan.jpg"
    ],
    "Daniel's Kingdoms: Greece & 4 Diadochi (331–168 BC)||Macedonian Empire — Alexander's Swift Conquest": [
      "empire-alexander-the-great-bust.jpg"
    ],
    "Daniel's Kingdoms: Greece & 4 Diadochi (331–168 BC)||Pella (Macedon — Origin of the He-Goat)": [
      "intertest-pella-lion-hunt.jpg"
    ],
    "Daniel's Kingdoms: Greece & 4 Diadochi (331–168 BC)||Gaugamela / Arbela (Decisive Victory)": [
      "intertest-battle-of-gaugamela.jpg"
    ],
    "Daniel's Kingdoms: Greece & 4 Diadochi (331–168 BC)||Alexandria (Founded by Alexander)": [
      "intertest-alexandria-pharos.jpg"
    ],
    "Daniel's Kingdoms: Greece & 4 Diadochi (331–168 BC)||Babylon (Death of Alexander)": [
      "empire-babylon-ishtar-gate.jpg",
      "intertest-alexander-babylon.jpg"
    ],
    "Daniel's Kingdoms: Greece & 4 Diadochi (331–168 BC)||The 4 Greek Diadochi Kingdoms (4 Heads / 4 Horns)": [
      "intertest-battle-of-ipsus.jpg"
    ],
    "Daniel's Kingdoms: Greece & 4 Diadochi (331–168 BC)||Thessalonica (Cassander)": [
      "intertest-cassander-coin.jpg"
    ],
    "Daniel's Kingdoms: Greece & 4 Diadochi (331–168 BC)||Pergamum / Thrace (Lysimachus)": [
      "intertest-lysimachus-coin.jpg"
    ],
    "Daniel's Kingdoms: Greece & 4 Diadochi (331–168 BC)||Alexandria (Ptolemy — King of the South)": [
      "empire-alexandria-ptolemy-bust-ruins.jpg"
    ],
    "Daniel's Kingdoms: Greece & 4 Diadochi (331–168 BC)||Antioch (Seleucus — King of the North)": [
      "empire-seleucus-i-nicator-bust.jpg",
      "intertest-antioch-tyche.jpg"
    ],
    "Territories: Persian, Greek & Hasmonean Lands||Achaemenid Persian Empire": [
      "empire-persepolis-gate-of-all-nations.jpg"
    ],
    "Territories: Persian, Greek & Hasmonean Lands||Macedonian / Greek Empire (Alexander)": [
      "empire-alexander-the-great-bust.jpg"
    ],
    "Territories: Persian, Greek & Hasmonean Lands||Seleucid Empire (Syria & Mesopotamia)": [
      "empire-seleucus-i-nicator-bust.jpg"
    ],
    "Territories: Persian, Greek & Hasmonean Lands||Ptolemaic Kingdom (Egypt & Judea)": [
      "empire-alexandria-ptolemy-bust-ruins.jpg"
    ],
    "Territories: Persian, Greek & Hasmonean Lands||Hasmonean (Maccabean) Kingdom": [
      "intertest-hasmonean-coin.jpg"
    ],
    "Territories: Persian, Greek & Hasmonean Lands||Kingdom of Herod the Great": [
      "herod-rebuilding-second-temple.jpg"
    ],
    "Territories: Persian, Greek & Hasmonean Lands||Yehud Medinata (Persian Province of Judah)": [
      "intertest-yehud-coins.jpg"
    ],
    "World Kingdoms: 586–5 BC||Adena Culture": [
      "intertest-adena-mound.jpg"
    ],
    "World Kingdoms: 586–5 BC||Ainu": [
      "intertest-ainu-ceremony.jpg"
    ],
    "World Kingdoms: 586–5 BC||Arabs": [
      "intertest-tayma-stele.jpg"
    ],
    "World Kingdoms: 586–5 BC||Arakan": [
      "intertest-arakan-coins.jpg"
    ],
    "World Kingdoms: 586–5 BC||Bactria": [
      "intertest-bactria-ai-khanoum.jpg"
    ],
    "World Kingdoms: 586–5 BC||Blemmyes": [
      "intertest-beja-shield.jpg"
    ],
    "World Kingdoms: 586–5 BC||Bosporan Kingdom": [
      "intertest-bosporan-panticapaeum.jpg"
    ],
    "World Kingdoms: 586–5 BC||Carthaginian Empire": [
      "intertest-carthage-tophet.jpg"
    ],
    "World Kingdoms: 586–5 BC||Celts": [
      "intertest-celtic-gundestrup.jpg"
    ],
    "World Kingdoms: 586–5 BC||Chavin Culture": [
      "intertest-chavin-vessel.jpg"
    ],
    "World Kingdoms: 586–5 BC||Chorrera": [
      "intertest-chorrera-figurine.jpg"
    ],
    "World Kingdoms: 586–5 BC||Curonians": [
      "intertest-curonian-apuole.jpg"
    ],
    "World Kingdoms: 586–5 BC||Dardania": [
      "intertest-dardanian-coin.jpg"
    ],
    "World Kingdoms: 586–5 BC||Glades Culture": [
      "intertest-glades-southern-florida-mask.jpg"
    ],
    "World Kingdoms: 586–5 BC||Guanches": [
      "intertest-guanches.jpg"
    ],
    "World Kingdoms: 586–5 BC||Hadramaut": [
      "intertest-hadramaut-shabwa.jpg"
    ],
    "World Kingdoms: 586–5 BC||Han Dynasty China": [
      "intertest-han-pottery-manor.jpg"
    ],
    "World Kingdoms: 586–5 BC||Iron Age chieftainships": [
      "intertest-adichanallur.jpg"
    ],
    "World Kingdoms: 586–5 BC||Khoisan": [
      "intertest-san-rock-paintings.jpg"
    ],
    "World Kingdoms: 586–5 BC||Kingdom of Gala": [
      "intertest-masinissa.jpg"
    ],
    "World Kingdoms: 586–5 BC||Kingdom of Kush (Meroe)": [
      "intertest-kush-meroe.jpg"
    ],
    "World Kingdoms: 586–5 BC||Kingdom of Syphax": [
      "intertest-syphax.jpg"
    ],
    "World Kingdoms: 586–5 BC||Maan": [
      "intertest-minaean-stele.jpg"
    ],
    "World Kingdoms: 586–5 BC||Macedon & Greece": [
      "intertest-pella-lion-hunt.jpg"
    ],
    "World Kingdoms: 586–5 BC||Malays": [
      "intertest-malay-people.jpg"
    ],
    "World Kingdoms: 586–5 BC||Mauretania": [
      "intertest-mauretania-mausoleum.jpg"
    ],
    "World Kingdoms: 586–5 BC||Mauryan Empire": [
      "intertest-maurya-lion-capital.jpg"
    ],
    "World Kingdoms: 586–5 BC||Maya Civilization": [
      "intertest-maya-el-mirador.jpg"
    ],
    "World Kingdoms: 586–5 BC||Milograd culture": [
      "intertest-milograd-vessel.jpg"
    ],
    "World Kingdoms: 586–5 BC||Min-Yue": [
      "intertest-minyue-palace.jpg"
    ],
    "World Kingdoms: 586–5 BC||Mon-Khmer": [
      "intertest-sa-huynh.jpg"
    ],
    "World Kingdoms: 586–5 BC||Monte Albán": [
      "intertest-monte-alban.jpg"
    ],
    "World Kingdoms: 586–5 BC||Nabataean Kingdom": [
      "intertest-nabataean-petra.jpg"
    ],
    "World Kingdoms: 586–5 BC||Nan-Yue": [
      "intertest-nanyue-jade.jpg"
    ],
    "World Kingdoms: 586–5 BC||Norsemen": [
      "intertest-scandinavian-iron-age.jpg"
    ],
    "World Kingdoms: 586–5 BC||Pampas cultures": [
      "intertest-pampas-querandi.jpg"
    ],
    "World Kingdoms: 586–5 BC||Papuan": [
      "intertest-papuan-kuk.jpg"
    ],
    "World Kingdoms: 586–5 BC||Paracas": [
      "intertest-paracas-textile.jpg"
    ],
    "World Kingdoms: 586–5 BC||Parthian Empire": [
      "intertest-parthian-cataphract.jpg"
    ],
    "World Kingdoms: 586–5 BC||Pergamon": [
      "intertest-pergamon-acropolis.jpg"
    ],
    "World Kingdoms: 586–5 BC||Pomeranian culture": [
      "intertest-pomeranian-face-urn.jpg"
    ],
    "World Kingdoms: 586–5 BC||Ptolemaic Kingdom": [
      "empire-alexandria-ptolemy-bust-ruins.jpg"
    ],
    "World Kingdoms: 586–5 BC||Qataban": [
      "intertest-qataban-inscription.jpg"
    ],
    "World Kingdoms: 586–5 BC||Roman Republic": [
      "intertest-roman-forum.jpg"
    ],
    "World Kingdoms: 586–5 BC||Saami": [
      "intertest-saami-lavvu.jpg"
    ],
    "World Kingdoms: 586–5 BC||Saba": [
      "intertest-saba-inscription.jpg"
    ],
    "World Kingdoms: 586–5 BC||Scythians": [
      "intertest-scythian-pectoral.jpg"
    ],
    "World Kingdoms: 586–5 BC||Seleucid Kingdom": [
      "empire-seleucus-i-nicator-bust.jpg"
    ],
    "World Kingdoms: 586–5 BC||Simhala": [
      "intertest-simhala-anuradhapura.jpg"
    ],
    "World Kingdoms: 586–5 BC||Teotihuacan": [
      "intertest-teotihuacan-moon.jpg"
    ],
    "World Kingdoms: 586–5 BC||Thai": [
      "intertest-tai-dai.jpg"
    ],
    "World Kingdoms: 586–5 BC||Tungus": [
      "intertest-tungus-evenk.jpg"
    ],
    "World Kingdoms: 586–5 BC||Turkic Tribes": [
      "intertest-pazyryk-carpet.jpg"
    ],
    "World Kingdoms: 586–5 BC||Wankarani": [
      "intertest-wankarani-llama.jpg"
    ],
    "World Kingdoms: 586–5 BC||Xiongnu": [
      "intertest-xiongnu-buckle.jpg"
    ],
    "World Kingdoms: 586–5 BC||Yuezhi": [
      "intertest-yuezhi-coin.jpg"
    ],
    "World Kingdoms: 586–5 BC||Zhangzhung Kingdom": [
      "intertest-zhangzhung-kailash.jpg"
    ]
  });
  // GS-343: Life of Jesus pictures for Website View and the Jesus layer on the globe.
  Object.assign(AUTO_SELECTED, {
    "Jesus||Ein Karem (Hill Country of Judea)": ["life-jesus-visitation-mary-elizabeth.jpg"],
    "Jesus||Bethlehem": ["nativity-bethlehem-shepherds.jpg"],
    "Jesus||Egypt": ["life-jesus-flight-into-egypt.jpg"],
    "Jesus||Jerusalem": ["ancient-jerusalem-second-temple-model.jpg"],
    "Jesus||Jordan River": ["jesus-baptism-jordan.jpg"],
    "Jesus||Bethany Beyond the Jordan": ["life-jesus-john-lamb-of-god.jpg"],
    "Jesus||Judean Desert": ["life-jesus-temptation-in-wilderness.jpg"],
    "Jesus||Capernaum": ["life-jesus-capernaum-synagogue.jpg"],
    "Jesus||Chorazin": ["life-jesus-chorazin.jpg"],
    "Jesus||Bethsaida": ["feeding-five-thousand-galilee.jpg"],
    "Jesus||Gennesaret": ["life-jesus-gennesaret-healing.jpg"],
    "Jesus||Gadarenes (also called Gerasenes or Gergesenes)": ["life-jesus-gadarene-demoniac.jpg"],
    "Jesus||Magadan": ["life-jesus-feeding-four-thousand.jpg"],
    "Jesus||Dalmanutha": ["life-jesus-magdala.jpg"],
    "Jesus||Decapolis": ["life-jesus-decapolis-gerasa.jpg"],
    "Jesus||Region of Tyre and Sidon": ["life-jesus-canaanite-woman.jpg"],
    "Jesus||Caesarea Philippi": ["life-jesus-peters-confession.jpg"],
    "Jesus||Mount Hermon": ["transfiguration-mount-hermon.jpg"],
    "Jesus||Mount Tabor": ["life-jesus-mount-tabor.jpg"],
    "Jesus||Ephraim": ["life-jesus-ephraim-taybeh.jpg"],
    "Jesus||Jericho": ["life-jesus-zacchaeus.jpg"],
    "Jesus||Bethphage": ["triumphal-entry-palm-sunday.jpg"],
    "Jesus||Mount of Olives": ["life-jesus-olivet-discourse.jpg"],
    "Jesus||Temple Mount": ["herod-rebuilding-second-temple.jpg"],
    "Jesus||Pool of Bethesda": ["life-jesus-pool-of-bethesda.jpg"],
    "Jesus||Gethsemane": ["gethsemane-olive-trees.jpg"],
    "Jesus||Gabbatha": ["life-jesus-trial-before-pilate.jpg"],
    "Jesus||Golgotha (Calvary)": ["calvary-three-crosses-golgotha.jpg"],
    "Jesus||Galilee (region)": ["life-jesus-galilee-landscape.jpg"],
    "Jesus||Judea (region)": ["life-jesus-judean-hills.jpg"],
    "Jesus||Perea (region)": ["life-jesus-machaerus.jpg"],
    "Jesus||Samaria (region)": ["intertest-sebaste-columns.jpg"],
    "Miracles & Parables of Jesus (AD 27–31)||Mount of Beatitudes — Sermon on the Mount & Two Builders": ["sermon-on-the-mount-galilee.jpg"],
    "Miracles & Parables of Jesus (AD 27–31)||Nain — Raising of the Widow's Only Son": ["life-jesus-raising-son-of-nain.jpg"],
    "Miracles & Parables of Jesus (AD 27–31)||Kursi / Gadara (Decapolis) — Deliverance of the Demoniac (Legion)": ["life-jesus-gadarene-demoniac.jpg"],
    "Miracles & Parables of Jesus (AD 27–31)||Pool of Bethesda (Jerusalem) — Healing the 38-Year Paralytic": ["life-jesus-pool-of-bethesda.jpg"],
    "Miracles & Parables of Jesus (AD 27–31)||Caesarea Philippi — Peter's Confession & Keys of the Kingdom": ["life-jesus-peters-confession.jpg"],
    "Miracles & Parables of Jesus (AD 27–31)||Pool of Siloam (Jerusalem) — Healing the Man Born Blind": ["life-jesus-healing-man-born-blind.jpg"],
    "Miracles & Parables of Jesus (AD 27–31)||Jericho — Blind Bartimaeus & Zacchaeus the Tax Collector": ["life-jesus-healing-blind-bartimaeus.jpg", "life-jesus-zacchaeus.jpg"],
    "Miracles & Parables of Jesus (AD 27–31)||Mount of Olives — Ten Virgins, Talents & Sheep and Goats": ["parable-ten-virgins.jpg", "parable-talents.jpg"],
    "Passion Week — Day by Day in Jerusalem (AD 31)||Bethany — Anointing by Mary (6 Days Before Passover)": ["life-jesus-anointing-at-bethany.jpg"],
    "Passion Week — Day by Day in Jerusalem (AD 31)||Temple Courts & Mount of Olives — Authority Debates & Olivet Discourse (Tuesday)": ["life-jesus-tribute-penny.jpg", "life-jesus-olivet-discourse.jpg"],
    "Passion Week — Day by Day in Jerusalem (AD 31)||House of Caiaphas — Sanhedrin Trial & Peter's Denial": ["life-jesus-caiaphas-trial.jpg"],
    "Passion Week — Day by Day in Jerusalem (AD 31)||Antonia Fortress / Herod's Praetorium — Trial Before Pilate & Herod Antipas": ["life-jesus-trial-before-pilate.jpg"],
    "Miracles of Jesus||Capernaum (Paralytic & Centurion's Servant)": ["life-jesus-paralytic-capernaum.jpg", "life-jesus-centurion.jpg"],
    "Miracles of Jesus||Nain (Raising the Widow's Son)": ["life-jesus-raising-son-of-nain.jpg"],
    "Miracles of Jesus||Gadara / Gerasa (Casting Out Legion)": ["life-jesus-gadarene-demoniac.jpg"],
    "Miracles of Jesus||Region of Tyre & Sidon (Canaanite Woman's Daughter)": ["life-jesus-canaanite-woman.jpg"],
    "Miracles of Jesus||Pool of Siloam, Jerusalem (Man Born Blind)": ["life-jesus-healing-man-born-blind.jpg"],
    "Miracles of Jesus||Jericho (Healing Blind Bartimaeus)": ["life-jesus-healing-blind-bartimaeus.jpg"],
    "Ancient Jerusalem 3D City Layout||City of David": ["life-jesus-city-of-david.jpg"],
    "Ancient Jerusalem 3D City Layout||Antonia Fortress": ["antonia-retaining-wall.jpg"],
    "Ancient Jerusalem 3D City Layout||Pool of Siloam": ["life-jesus-pool-of-siloam.jpg"],
    "Ancient Jerusalem 3D City Layout||Pool of Bethesda": ["life-jesus-pool-of-bethesda.jpg"],
    "Ancient Jerusalem 3D City Layout||Kidron Valley": ["life-jesus-kidron-valley.jpg"],
    "Territories: Israel in the Time of Jesus||Roman Province of Judea (Judea, Samaria & Idumea)": ["empire-caesarea-maritima-ruins.jpg"],
    "Territories: Israel in the Time of Jesus||Galilee (Herod Antipas)": ["life-jesus-galilee-landscape.jpg"],
    "Territories: Israel in the Time of Jesus||Perea (Herod Antipas)": ["life-jesus-machaerus.jpg"],
    "Territories: Israel in the Time of Jesus||Iturea, Trachonitis & Gaulanitis (Philip)": ["intertest-gamla.jpg"],
    "Territories: Israel in the Time of Jesus||The Decapolis": ["life-jesus-decapolis-gerasa.jpg"],
    "Territories: Israel in the Time of Jesus||Phoenicia (Tyre & Sidon)": ["empire-tyre-causeway-ruins.jpg"],
    "Territories: Israel in the Time of Jesus||Nabataean Kingdom": ["intertest-nabataean-petra.jpg"],
    "Gospel Harmony: 12 Phases of Jesus' Life||Phase 1: Birth in Bethlehem": ["nativity-bethlehem-shepherds.jpg"],
    "Gospel Harmony: 12 Phases of Jesus' Life||Phase 2: Flight to Egypt & Childhood in Nazareth": ["life-jesus-flight-into-egypt.jpg"],
    "Gospel Harmony: 12 Phases of Jesus' Life||Phase 3: Baptism & Temptation": ["jesus-baptism-jordan.jpg", "life-jesus-temptation-in-wilderness.jpg"],
    "Gospel Harmony: 12 Phases of Jesus' Life||Phase 5: Great Galilean Ministry I (Capernaum)": ["life-jesus-capernaum-synagogue.jpg"],
    "Gospel Harmony: 12 Phases of Jesus' Life||Phase 6: Great Galilean Ministry II (Parables & 5,000)": ["feeding-five-thousand-galilee.jpg"],
    "Gospel Harmony: 12 Phases of Jesus' Life||Phase 7: Northern Retirement (Tyre, Caesarea Philippi & Transfiguration)": ["transfiguration-mount-hermon.jpg"],
    "Gospel Harmony: 12 Phases of Jesus' Life||Phase 8: Later Judean Ministry (Feast of Tabernacles)": ["life-jesus-healing-man-born-blind.jpg"],
    "Gospel Harmony: 12 Phases of Jesus' Life||Phase 10: Passion Week in Jerusalem": ["triumphal-entry-palm-sunday.jpg"],
    "Gospel Harmony: 12 Phases of Jesus' Life||Phase 12: 40 Days & Ascension (Mount of Olives)": ["ascension-mount-of-olives.jpg"],
    "Herod the Great & Roman Judea (63 BC – AD 33)||Rome — Julius Caesar, Augustus & the Pax Romana": ["empire-augustus-prima-porta-rome.jpg"],
    "Herod the Great & Roman Judea (63 BC – AD 33)||Census of Caesar Augustus & Quirinius, Governor of Syria": ["life-jesus-census-of-bethlehem.jpg"],
    "Herod the Great & Roman Judea (63 BC – AD 33)||Caesarea Maritima — Herod's Harbor & Roman Capital": ["empire-caesarea-maritima-ruins.jpg"],
    "Herod the Great & Roman Judea (63 BC – AD 33)||Masada — Herod's Desert Fortress": ["intertest-masada-northern-palace.jpg"],
    "Herod the Great & Roman Judea (63 BC – AD 33)||Herodium — Herod's Palace-Fortress & Tomb": ["intertest-herodium.jpg"],
    "Herod the Great & Roman Judea (63 BC – AD 33)||Sepphoris & Tiberias — Galilee under Herod Antipas": ["life-jesus-sepphoris.jpg"],
    "Herod the Great & Roman Judea (63 BC – AD 33)||Machaerus — Imprisonment & Execution of John the Baptist": ["life-jesus-machaerus.jpg"],
    "Herod the Great & Roman Judea (63 BC – AD 33)||Pontius Pilate Stone at Caesarea": ["life-jesus-pilate-stone.jpg"],
    "Herod the Great & Roman Judea (63 BC – AD 33)||Caiaphas Family Ossuary in Jerusalem": ["life-jesus-caiaphas-ossuary.jpg"],
    "Herod the Great & Roman Judea (63 BC – AD 33)||Capernaum — the Roman Centurion & the Synagogue": ["life-jesus-centurion.jpg", "life-jesus-capernaum-synagogue.jpg"],
    "Herod the Great & Roman Judea (63 BC – AD 33)||Antonia Fortress & the Praetorium in Jerusalem": ["antonia-retaining-wall.jpg"],
    "Herod the Great & Roman Judea (63 BC – AD 33)||Roman Road Network & Sea Lanes Across the Mediterranean": ["ancient-roman-road-via-maris.jpg"],
    "Herod the Great & Roman Judea (63 BC – AD 33)||Herod the Great's kingdom (37–4 BC), later Roman Judea": ["life-jesus-herod-the-great.jpg"],
    "World Kingdoms: 5 BC – AD 33||Ainu": ["intertest-ainu-ceremony.jpg"],
    "World Kingdoms: 5 BC – AD 33||Arakan": ["intertest-arakan-coins.jpg"],
    "World Kingdoms: 5 BC – AD 33||Armenia": ["life-jesus-armenia.jpg"],
    "World Kingdoms: 5 BC – AD 33||Blemmyes": ["intertest-beja-shield.jpg"],
    "World Kingdoms: 5 BC – AD 33||Boihaenum": ["life-jesus-boihaenum.jpg"],
    "World Kingdoms: 5 BC – AD 33||Bosporan Kingdom": ["intertest-bosporan-panticapaeum.jpg"],
    "World Kingdoms: 5 BC – AD 33||Copena": ["life-jesus-copena.jpg"],
    "World Kingdoms: 5 BC – AD 33||Couture Complex": ["life-jesus-couture-complex.jpg"],
    "World Kingdoms: 5 BC – AD 33||Curonians": ["intertest-curonian-apuole.jpg"],
    "World Kingdoms: 5 BC – AD 33||Dacia": ["life-jesus-dacia.jpg"],
    "World Kingdoms: 5 BC – AD 33||Dumnonii": ["life-jesus-dumnonii.jpg"],
    "World Kingdoms: 5 BC – AD 33||Fourche Maline Culture": ["life-jesus-fourche-maline.jpg"],
    "World Kingdoms: 5 BC – AD 33||Glades Culture": ["intertest-glades-southern-florida-mask.jpg"],
    "World Kingdoms: 5 BC – AD 33||Goodall Focus": ["life-jesus-goodall-focus.jpg"],
    "World Kingdoms: 5 BC – AD 33||Guanches": ["intertest-guanches.jpg"],
    "World Kingdoms: 5 BC – AD 33||Hadramaut": ["intertest-hadramaut-shabwa.jpg"],
    "World Kingdoms: 5 BC – AD 33||Hainan": ["life-jesus-hainan.jpg"],
    "World Kingdoms: 5 BC – AD 33||Han Dynasty China": ["intertest-han-pottery-manor.jpg"],
    "World Kingdoms: 5 BC – AD 33||Himyarite Kingdom": ["life-jesus-himyar.jpg"],
    "World Kingdoms: 5 BC – AD 33||Hopewell Culture": ["life-jesus-hopewell.jpg"],
    "World Kingdoms: 5 BC – AD 33||Indian Kingdoms": ["life-jesus-indian-kingdoms.jpg"],
    "World Kingdoms: 5 BC – AD 33||Judea (Herodian / Roman)": ["ancient-jerusalem-second-temple-model.jpg"],
    "World Kingdoms: 5 BC – AD 33||Kalinga": ["life-jesus-kalinga.jpg"],
    "World Kingdoms: 5 BC – AD 33||Khoisan": ["intertest-san-rock-paintings.jpg"],
    "World Kingdoms: 5 BC – AD 33||Kingdom of Aksum": ["life-jesus-aksum.jpg"],
    "World Kingdoms: 5 BC – AD 33||Kingdom of Kush (Meroe)": ["intertest-kush-meroe.jpg"],
    "World Kingdoms: 5 BC – AD 33||Koguryo": ["life-jesus-koguryo.jpg"],
    "World Kingdoms: 5 BC – AD 33||Laurel complex": ["life-jesus-laurel-complex.jpg"],
    "World Kingdoms: 5 BC – AD 33||Marksville Culture": ["life-jesus-marksville.jpg"],
    "World Kingdoms: 5 BC – AD 33||Mascat": ["life-jesus-mascat.jpg"],
    "World Kingdoms: 5 BC – AD 33||Maya Civilization": ["intertest-maya-el-mirador.jpg"],
    "World Kingdoms: 5 BC – AD 33||Mill Creek Culture": ["life-jesus-mill-creek.jpg"],
    "World Kingdoms: 5 BC – AD 33||Miller": ["life-jesus-miller.jpg"],
    "World Kingdoms: 5 BC – AD 33||Milograd culture": ["intertest-milograd-vessel.jpg"],
    "World Kingdoms: 5 BC – AD 33||Moche Civilization": ["life-jesus-moche.jpg"],
    "World Kingdoms: 5 BC – AD 33||Monte Albán": ["intertest-monte-alban.jpg"],
    "World Kingdoms: 5 BC – AD 33||Nabataean Kingdom": ["intertest-nabataean-petra.jpg"],
    "World Kingdoms: 5 BC – AD 33||Nazca Culture": ["life-jesus-nazca.jpg"],
    "World Kingdoms: 5 BC – AD 33||Odrysian Kingdom": ["life-jesus-odrysian.jpg"],
    "World Kingdoms: 5 BC – AD 33||Paleo-Inuit": ["life-jesus-paleo-inuit.jpg"],
    "World Kingdoms: 5 BC – AD 33||Pampas cultures": ["intertest-pampas-querandi.jpg"],
    "World Kingdoms: 5 BC – AD 33||Parthian Empire": ["intertest-parthian-cataphract.jpg"],
    "World Kingdoms: 5 BC – AD 33||Point Peninsula": ["life-jesus-point-peninsula.jpg"],
    "World Kingdoms: 5 BC – AD 33||Pomeranian culture": ["intertest-pomeranian-face-urn.jpg"],
    "World Kingdoms: 5 BC – AD 33||Porter": ["life-jesus-porter.jpg"],
    "World Kingdoms: 5 BC – AD 33||Roman Empire": ["intertest-roman-forum.jpg"],
    "World Kingdoms: 5 BC – AD 33||Saami": ["intertest-saami-lavvu.jpg"],
    "World Kingdoms: 5 BC – AD 33||Saka Kingdom": ["life-jesus-saka.jpg"],
    "World Kingdoms: 5 BC – AD 33||Satavahana Empire": ["life-jesus-satavahana.jpg"],
    "World Kingdoms: 5 BC – AD 33||Saugeen Complex": ["life-jesus-saugeen.jpg"],
    "World Kingdoms: 5 BC – AD 33||Silla": ["life-jesus-silla.jpg"],
    "World Kingdoms: 5 BC – AD 33||Simhala": ["intertest-simhala-anuradhapura.jpg"],
    "World Kingdoms: 5 BC – AD 33||Suren Kingdom": ["life-jesus-suren.jpg"],
    "World Kingdoms: 5 BC – AD 33||Swift Creek Culture": ["life-jesus-swift-creek.jpg"],
    "World Kingdoms: 5 BC – AD 33||Teotihuacan": ["intertest-teotihuacan-moon.jpg"],
    "World Kingdoms: 5 BC – AD 33||Xiongnu": ["intertest-xiongnu-buckle.jpg"],
  });
  // GS-344: Early Church & Revelation pictures for Website View and the globe.
  Object.assign(AUTO_SELECTED, {
    "Peter & Early Apostles||Damascus": ["road-to-damascus-paul.jpg"],
    "Peter & Early Apostles||Samaria": ["early-church-philip-samaria.jpg"],
    "Peter & Early Apostles||Azotus (Ashdod)": ["early-church-ashdod.jpg"],
    "Peter & Early Apostles||Lydda": ["early-church-aeneas-lydda.jpg"],
    "Peter & Early Apostles||Joppa": ["early-church-tabitha-joppa.jpg"],
    "Peter & Early Apostles||Antioch (Syria)": ["early-church-antioch-church.jpg"],
    "Paul's Missionary Journeys||Jerusalem": ["stephen-first-martyr-jerusalem.jpg"],
    "Paul's Missionary Journeys||Arabia (Nabataea)": ["intertest-nabataean-petra.jpg"],
    "Paul's Missionary Journeys||Tarsus": ["early-church-tarsus-roman-road.jpg"],
    "Paul's Missionary Journeys||Antioch (Syria)": ["early-church-antioch-church.jpg"],
    "Paul's Missionary Journeys||Seleucia": ["early-church-seleucia-pieria.jpg"],
    "Paul's Missionary Journeys||Salamis (Cyprus)": ["early-church-salamis-cyprus.jpg"],
    "Paul's Missionary Journeys||Paphos (Cyprus)": ["early-church-paphos-elymas.jpg"],
    "Paul's Missionary Journeys||Perga": ["early-church-perga.jpg"],
    "Paul's Missionary Journeys||Pisidian Antioch": ["early-church-pisidian-antioch.jpg"],
    "Paul's Missionary Journeys||Iconium": ["early-church-iconium.jpg"],
    "Paul's Missionary Journeys||Lystra": ["early-church-lystra.jpg"],
    "Paul's Missionary Journeys||Derbe": ["early-church-derbe.jpg"],
    "Paul's Missionary Journeys||Attalia": ["early-church-attalia.jpg"],
    "Paul's Missionary Journeys||Troas": ["early-church-troas.jpg"],
    "Paul's Missionary Journeys||Thessalonica": ["early-church-thessalonica-inscription.jpg"],
    "Paul's Missionary Journeys||Berea": ["early-church-berea.jpg"],
    "Paul's Missionary Journeys||Ephesus": ["early-church-ephesus-paul-preaching.jpg"],
    "Paul's Missionary Journeys||Miletus": ["early-church-miletus.jpg"],
    "Paul's Missionary Journeys||Tyre": ["empire-tyre-causeway-ruins.jpg"],
    "Paul's Missionary Journeys||Caesarea": ["empire-caesarea-maritima-ruins.jpg"],
    "Paul's Missionary Journeys||Sidon": ["early-church-sidon.jpg"],
    "Paul's Missionary Journeys||Myra": ["early-church-myra.jpg"],
    "Paul's Missionary Journeys||Fair Havens (Crete)": ["early-church-fair-havens.jpg"],
    "Paul's Missionary Journeys||Syracuse": ["early-church-syracuse.jpg"],
    "Paul's Missionary Journeys||Puteoli": ["early-church-puteoli.jpg"],
    "Peoples Present at Pentecost (Acts 2)||Parthia": ["intertest-parthian-cataphract.jpg"],
    "Peoples Present at Pentecost (Acts 2)||Media": ["early-church-media.jpg"],
    "Peoples Present at Pentecost (Acts 2)||Elam": ["empire-susa-palace-darius-ruins.jpg"],
    "Peoples Present at Pentecost (Acts 2)||Mesopotamia": ["intertest-euphrates-babylonia.jpg"],
    "Peoples Present at Pentecost (Acts 2)||Judea": ["life-jesus-judean-hills.jpg"],
    "Peoples Present at Pentecost (Acts 2)||Cappadocia": ["early-church-cappadocia.jpg"],
    "Peoples Present at Pentecost (Acts 2)||Pontus": ["early-church-pontus.jpg"],
    "Peoples Present at Pentecost (Acts 2)||Asia": ["early-church-ephesus-paul-preaching.jpg"],
    "Peoples Present at Pentecost (Acts 2)||Phrygia": ["early-church-phrygia.jpg"],
    "Peoples Present at Pentecost (Acts 2)||Pamphylia": ["early-church-pamphylia.jpg"],
    "Peoples Present at Pentecost (Acts 2)||Egypt": ["intertest-alexandria-pharos.jpg"],
    "Peoples Present at Pentecost (Acts 2)||Libya near Cyrene": ["early-church-cyrene.jpg"],
    "Peoples Present at Pentecost (Acts 2)||Rome": ["intertest-roman-forum.jpg"],
    "Peoples Present at Pentecost (Acts 2)||Crete": ["early-church-crete-gortyn.jpg"],
    "Peoples Present at Pentecost (Acts 2)||Arabia": ["intertest-nabataean-petra.jpg"],
    "Where Books of the Bible Were Written||Mount Sinai & Plains of Moab (Pentateuch)": ["ten-commandments-mount-sinai.jpg"],
    "Where Books of the Bible Were Written||Anathoth & Egypt (Jeremiah & Lamentations)": ["jeremiah-weeping-jerusalem-586bc.jpg"],
    "Where Books of the Bible Were Written||Antioch of Syria (Galatians & Gospel of Matthew)": ["early-church-antioch-church.jpg"],
    "Where Books of the Bible Were Written||Corinth (1 & 2 Thessalonians, Romans)": ["early-church-corinth.jpg"],
    "Where Books of the Bible Were Written||Ephesus (1 Corinthians, Gospel & Letters of John)": ["early-church-john-writing.jpg"],
    "Where Books of the Bible Were Written||Caesarea Maritima (Luke's Research)": ["early-church-luke-writing.jpg"],
    "Territories: Roman Provinces in Acts & Revelation||Roman Province of Judea": ["ancient-jerusalem-second-temple-model.jpg"],
    "Territories: Roman Provinces in Acts & Revelation||Roman Province of Syria": ["intertest-antioch-tyche.jpg"],
    "Territories: Roman Provinces in Acts & Revelation||Cilicia (Tarsus)": ["early-church-tarsus-roman-road.jpg"],
    "Territories: Roman Provinces in Acts & Revelation||Cyprus": ["early-church-paphos.jpg"],
    "Territories: Roman Provinces in Acts & Revelation||Roman Province of Galatia": ["early-church-galatia.jpg"],
    "Territories: Roman Provinces in Acts & Revelation||Roman Province of Asia (Seven Churches)": ["early-church-seven-churches.jpg"],
    "Territories: Roman Provinces in Acts & Revelation||Roman Province of Macedonia": ["intertest-pella-lion-hunt.jpg"],
    "Territories: Roman Provinces in Acts & Revelation||Roman Province of Achaia (Greece)": ["early-church-corinth.jpg"],
    "Territories: Roman Provinces in Acts & Revelation||Crete": ["early-church-crete-gortyn.jpg"],
    "Territories: Roman Provinces in Acts & Revelation||Italia (Rome)": ["intertest-roman-forum.jpg"],
    "Territories: Roman Provinces in Acts & Revelation||Roman Province of Egypt (Alexandria)": ["intertest-alexandria-pharos.jpg"],
    "World Kingdoms: AD 30 – AD 100||Ainu": ["intertest-ainu-ceremony.jpg"],
    "World Kingdoms: AD 30 – AD 100||Alans": ["early-church-alans.jpg"],
    "World Kingdoms: AD 30 – AD 100||Arakan": ["intertest-arakan-coins.jpg"],
    "World Kingdoms: AD 30 – AD 100||Armenia": ["life-jesus-armenia.jpg"],
    "World Kingdoms: AD 30 – AD 100||Blemmyes": ["intertest-beja-shield.jpg"],
    "World Kingdoms: AD 30 – AD 100||Boihaenum": ["life-jesus-boihaenum.jpg"],
    "World Kingdoms: AD 30 – AD 100||Bosporan Kingdom": ["intertest-bosporan-panticapaeum.jpg"],
    "World Kingdoms: AD 30 – AD 100||Copena": ["life-jesus-copena.jpg"],
    "World Kingdoms: AD 30 – AD 100||Couture Complex": ["life-jesus-couture-complex.jpg"],
    "World Kingdoms: AD 30 – AD 100||Curonians": ["intertest-curonian-apuole.jpg"],
    "World Kingdoms: AD 30 – AD 100||Dacia": ["life-jesus-dacia.jpg"],
    "World Kingdoms: AD 30 – AD 100||Dumnonii": ["life-jesus-dumnonii.jpg"],
    "World Kingdoms: AD 30 – AD 100||Fourche Maline Culture": ["life-jesus-fourche-maline.jpg"],
    "World Kingdoms: AD 30 – AD 100||Gaya": ["early-church-gaya.jpg"],
    "World Kingdoms: AD 30 – AD 100||Glades Culture": ["intertest-glades-southern-florida-mask.jpg"],
    "World Kingdoms: AD 30 – AD 100||Goodall Focus": ["life-jesus-goodall-focus.jpg"],
    "World Kingdoms: AD 30 – AD 100||Guanches": ["intertest-guanches.jpg"],
    "World Kingdoms: AD 30 – AD 100||Hadramaut": ["intertest-hadramaut-shabwa.jpg"],
    "World Kingdoms: AD 30 – AD 100||Hainan": ["life-jesus-hainan.jpg"],
    "World Kingdoms: AD 30 – AD 100||Han Dynasty China": ["intertest-han-pottery-manor.jpg"],
    "World Kingdoms: AD 30 – AD 100||Himyarite Kingdom": ["life-jesus-himyar.jpg"],
    "World Kingdoms: AD 30 – AD 100||Hopewell Culture": ["life-jesus-hopewell.jpg"],
    "World Kingdoms: AD 30 – AD 100||Indian Kingdoms": ["life-jesus-indian-kingdoms.jpg"],
    "World Kingdoms: AD 30 – AD 100||Kalinga": ["life-jesus-kalinga.jpg"],
    "World Kingdoms: AD 30 – AD 100||Khoisan": ["intertest-san-rock-paintings.jpg"],
    "World Kingdoms: AD 30 – AD 100||Kingdom of Aksum": ["life-jesus-aksum.jpg"],
    "World Kingdoms: AD 30 – AD 100||Kingdom of Kush (Meroe)": ["intertest-kush-meroe.jpg"],
    "World Kingdoms: AD 30 – AD 100||Koguryo": ["life-jesus-koguryo.jpg"],
    "World Kingdoms: AD 30 – AD 100||Kushan Empire": ["early-church-kushan.jpg"],
    "World Kingdoms: AD 30 – AD 100||Laurel complex": ["life-jesus-laurel-complex.jpg"],
    "World Kingdoms: AD 30 – AD 100||Marksville Culture": ["life-jesus-marksville.jpg"],
    "World Kingdoms: AD 30 – AD 100||Maya Civilization": ["intertest-maya-el-mirador.jpg"],
    "World Kingdoms: AD 30 – AD 100||Mill Creek Culture": ["life-jesus-mill-creek.jpg"],
    "World Kingdoms: AD 30 – AD 100||Miller": ["life-jesus-miller.jpg"],
    "World Kingdoms: AD 30 – AD 100||Milograd culture": ["intertest-milograd-vessel.jpg"],
    "World Kingdoms: AD 30 – AD 100||Moche Civilization": ["life-jesus-moche.jpg"],
    "World Kingdoms: AD 30 – AD 100||Monte Albán": ["intertest-monte-alban.jpg"],
    "World Kingdoms: AD 30 – AD 100||Nabataean Kingdom": ["intertest-nabataean-petra.jpg"],
    "World Kingdoms: AD 30 – AD 100||Nazca Culture": ["life-jesus-nazca.jpg"],
    "World Kingdoms: AD 30 – AD 100||Paekche": ["early-church-baekje.jpg"],
    "World Kingdoms: AD 30 – AD 100||Paleo-Inuit": ["life-jesus-paleo-inuit.jpg"],
    "World Kingdoms: AD 30 – AD 100||Pampas cultures": ["intertest-pampas-querandi.jpg"],
    "World Kingdoms: AD 30 – AD 100||Parthian Empire": ["intertest-parthian-cataphract.jpg"],
    "World Kingdoms: AD 30 – AD 100||Point Peninsula": ["life-jesus-point-peninsula.jpg"],
    "World Kingdoms: AD 30 – AD 100||Pomeranian culture": ["intertest-pomeranian-face-urn.jpg"],
    "World Kingdoms: AD 30 – AD 100||Porter": ["life-jesus-porter.jpg"],
    "World Kingdoms: AD 30 – AD 100||Roman Empire": ["intertest-roman-forum.jpg"],
    "World Kingdoms: AD 30 – AD 100||Saami": ["intertest-saami-lavvu.jpg"],
    "World Kingdoms: AD 30 – AD 100||Saka Kingdom": ["life-jesus-saka.jpg"],
    "World Kingdoms: AD 30 – AD 100||Satavahana Empire": ["life-jesus-satavahana.jpg"],
    "World Kingdoms: AD 30 – AD 100||Saugeen Complex": ["life-jesus-saugeen.jpg"],
    "World Kingdoms: AD 30 – AD 100||Scythians": ["intertest-scythian-pectoral.jpg"],
    "World Kingdoms: AD 30 – AD 100||Silla": ["life-jesus-silla.jpg"],
    "World Kingdoms: AD 30 – AD 100||Simhala": ["intertest-simhala-anuradhapura.jpg"],
    "World Kingdoms: AD 30 – AD 100||Southern Xiongnu": ["early-church-southern-xiongnu.jpg"],
    "World Kingdoms: AD 30 – AD 100||Suren Kingdom": ["life-jesus-suren.jpg"],
    "World Kingdoms: AD 30 – AD 100||Swift Creek Culture": ["life-jesus-swift-creek.jpg"],
    "World Kingdoms: AD 30 – AD 100||Teotihuacan": ["intertest-teotihuacan-moon.jpg"],
    "World Kingdoms: AD 30 – AD 100||Yayoi": ["early-church-yayoi.jpg"],
    "World Kingdoms: AD 30 – AD 100||Yueban": ["early-church-yueban.jpg"],
    "Peter's Ministry Journeys (c. AD 30–64)||1. Jerusalem (Pentecost & Early Church)": ["pentecost-upper-room.jpg"],
    "Peter's Ministry Journeys (c. AD 30–64)||2. Samaria (Confirming Philip's Mission)": ["early-church-philip-samaria.jpg"],
    "Peter's Ministry Journeys (c. AD 30–64)||3. Lydda (Aeneas Healed)": ["early-church-aeneas-lydda.jpg"],
    "Peter's Ministry Journeys (c. AD 30–64)||4. Joppa (Tabitha Raised & Sheet Vision)": ["early-church-peter-vision-joppa.jpg"],
    "Peter's Ministry Journeys (c. AD 30–64)||5. Caesarea Maritima (Cornelius's Household)": ["peter-cornelius-caesarea-maritima.jpg"],
    "Peter's Ministry Journeys (c. AD 30–64)||6. Jerusalem (Prison Escape & Council)": ["early-church-peter-prison.jpg"],
    "Peter's Ministry Journeys (c. AD 30–64)||7. Antioch of Syria": ["early-church-antioch-church.jpg"],
    "Peter's Ministry Journeys (c. AD 30–64)||8. Pontus & Galatia (1 Peter Audience)": ["early-church-pontus.jpg"],
    "Peter's Ministry Journeys (c. AD 30–64)||9. Bithynia & Asia (1 Peter Audience)": ["early-church-bithynia.jpg"],
    "Peter's Ministry Journeys (c. AD 30–64)||10. Corinth (Cephas Party Mentioned)": ["early-church-corinth.jpg"],
    "Peter's Ministry Journeys (c. AD 30–64)||11. Rome ('Babylon' — 1 & 2 Peter, Martyrdom)": ["early-church-peter-martyrdom.jpg"],
    "Daniel's Kingdoms: Rome, 10 Divisions & Medieval Christendom (168 BC–AD 1500)||Roman Republic to Peak Imperial Rome": ["rome-cole-consummation-of-empire.jpg"],
    "Daniel's Kingdoms: Rome, 10 Divisions & Medieval Christendom (168 BC–AD 1500)||Rome (Capital of the Iron Monarchy)": ["empire-augustus-prima-porta-rome.jpg"],
    "Daniel's Kingdoms: Rome, 10 Divisions & Medieval Christendom (168 BC–AD 1500)||Pydna (Rome Defeats Greece)": ["early-church-pydna.jpg"],
    "Daniel's Kingdoms: Rome, 10 Divisions & Medieval Christendom (168 BC–AD 1500)||Jerusalem (Under Roman Rule)": ["intertest-pompey-jerusalem.jpg"],
    "Daniel's Kingdoms: Rome, 10 Divisions & Medieval Christendom (168 BC–AD 1500)||Constantinople (Eastern Capital)": ["early-church-constantinople.jpg"],
    "Daniel's Kingdoms: Rome, 10 Divisions & Medieval Christendom (168 BC–AD 1500)||10 Kingdoms of Western Rome & 3 Plucked-Up Arian Kingdoms": ["early-church-western-rome-fall.jpg"],
    "Daniel's Kingdoms: Rome, 10 Divisions & Medieval Christendom (168 BC–AD 1500)||Ravenna — Heruli Plucked Up (#1)": ["early-church-ravenna.jpg"],
    "Daniel's Kingdoms: Rome, 10 Divisions & Medieval Christendom (168 BC–AD 1500)||Carthage — Vandals Plucked Up (#2)": ["early-church-vandals-carthage.jpg"],
    "Daniel's Kingdoms: Rome, 10 Divisions & Medieval Christendom (168 BC–AD 1500)||Rome — Ostrogoths Driven Out (#3)": ["early-church-ostrogoths-rome.jpg"],
    "Daniel's Kingdoms: Rome, 10 Divisions & Medieval Christendom (168 BC–AD 1500)||Medieval Christendom after the Western Roman Empire": ["early-church-medieval-christendom.jpg"],
    "Daniel's Kingdoms: Rome, 10 Divisions & Medieval Christendom (168 BC–AD 1500)||Rome — Medieval Church Center": ["early-church-gregory-rome.jpg"],
    "Daniel's Kingdoms: Rome, 10 Divisions & Medieval Christendom (168 BC–AD 1500)||Aachen — Court of Charlemagne": ["early-church-aachen.jpg"],
    "Daniel's Kingdoms: Rome, 10 Divisions & Medieval Christendom (168 BC–AD 1500)||Constantinople — East–West Church Split": ["early-church-hagia-sophia.jpg"],
    "Roman Legions & Imperial Garrisons (AD 6–70)||Legio X Fretensis": ["early-church-legio-x-fretensis.jpg"],
    "Roman Legions & Imperial Garrisons (AD 6–70)||Legio XII Fulminata": ["early-church-legio-xii-fulminata.jpg"],
    "Roman Legions & Imperial Garrisons (AD 6–70)||Legio III Gallica": ["early-church-legio-iii-gallica.jpg"],
    "Roman Legions & Imperial Garrisons (AD 6–70)||Legio VI Ferrata": ["early-church-legio-vi-ferrata.jpg"],
    "Roman Legions & Imperial Garrisons (AD 6–70)||Legio XV Apollinaris": ["early-church-legio-xv-apollinaris.jpg"],
    "Roman Legions & Imperial Garrisons (AD 6–70)||Legio V Macedonica": ["early-church-legio-v-macedonica.jpg"],
    "Roman Legions & Imperial Garrisons (AD 6–70)||Legio III Cyrenaica": ["early-church-legio-iii-cyrenaica.jpg"],
    "Roman Legions & Imperial Garrisons (AD 6–70)||Legio XXII Deiotariana": ["early-church-legio-xxii-deiotariana.jpg"],
    "Rome, Paul & Nero's Persecution (AD 33–68)||Antioch of Syria — First Called “Christians”": ["early-church-antioch-church.jpg"],
    "Rome, Paul & Nero's Persecution (AD 33–68)||Caligula's Statue Crisis in Judea": ["early-church-caligula.jpg"],
    "Rome, Paul & Nero's Persecution (AD 33–68)||Claudius Expels the Jews from Rome — Aquila & Priscilla": ["early-church-claudius.jpg"],
    "Rome, Paul & Nero's Persecution (AD 33–68)||Gallio Inscription at Delphi — Anchoring Paul's Chronology": ["early-church-gallio-delphi.jpg"],
    "Rome, Paul & Nero's Persecution (AD 33–68)||Erastus Inscription at Corinth": ["early-church-erastus-corinth.jpg"],
    "Rome, Paul & Nero's Persecution (AD 33–68)||Ephesus — Temple of Artemis & the Silversmith Riot": ["early-church-temple-artemis.jpg"],
    "Rome, Paul & Nero's Persecution (AD 33–68)||Caesarea — Paul Before Governors Felix, Festus & Agrippa II": ["early-church-paul-agrippa.jpg"],
    "Rome, Paul & Nero's Persecution (AD 33–68)||Puteoli — Paul Lands in Italy & Meets the Brethren": ["early-church-puteoli.jpg"],
    "Rome, Paul & Nero's Persecution (AD 33–68)||Great Fire of Rome & Nero's Persecution of Christians": ["early-church-great-fire-rome.jpg"],
    "Rome, Paul & Nero's Persecution (AD 33–68)||Mamertine Prison & the Martyrdom of Paul and Peter in Rome": ["early-church-mamertine-prison.jpg"],
    "Rome, Paul & Nero's Persecution (AD 33–68)||Death of Nero & the Year of the Four Emperors": ["early-church-nero-death.jpg"],
    "Rome, Paul & Nero's Persecution (AD 33–68)||Roman Empire around the Mediterranean (AD 33–68)": ["intertest-roman-forum.jpg"],
    "Revelation & First-Century Context (AD 65–96)||Rome — Great Fire, Nero's Persecution & 666/616 Gematria": ["early-church-great-fire-rome.jpg"],
    "Revelation & First-Century Context (AD 65–96)||Jerusalem — Second Temple Standing vs. AD 70 Destruction": ["temple-burning-ad70.jpg"],
    "Revelation & First-Century Context (AD 65–96)||Pella (Decapolis) — Christian Flight Before the Roman Siege": ["cestius-gallus-retreat-pella.jpg"],
    "Revelation & First-Century Context (AD 65–96)||Masada — Final Zealot Holdout & End of the First Jewish War": ["masada-roman-ramp.jpg"],
    "Revelation & First-Century Context (AD 65–96)||Rome (Arch of Titus & Colosseum) — Spoils of Jerusalem & Flavian Triumph": ["early-church-arch-titus.jpg"],
    "Revelation & First-Century Context (AD 65–96)||Ephesus (Temple of the Sebastoi / Domitian) — Flavian Imperial Cult & Late-Date Context": ["early-church-sebastoi-ephesus.jpg"],
    "Revelation & First-Century Context (AD 65–96)||Roman Province of Asia & Seven Churches Mail Circuit (c. AD 65–96)": ["early-church-seven-churches.jpg"],
    "Revelation & First-Century Context (AD 65–96)||First-Century Roman Mediterranean / Imperial Cult Sphere (AD 64–96)": ["early-church-imperial-cult.jpg"],
  });
  // GS-345: Church History & Archaeology pictures for Website View and the globe.
  Object.assign(AUTO_SELECTED, {
  "Early Church, Fathers & Councils (AD 100–600)||Antioch — Ignatius & the Apostolic Fathers": [
    "church-history-arch-ignatius.jpg"
  ],
  "Early Church, Fathers & Councils (AD 100–600)||Smyrna — Martyrdom of Polycarp": [
    "smyrna-polycarp-roman-arena.jpg"
  ],
  "Early Church, Fathers & Councils (AD 100–600)||Rome — Justin Martyr & Early Apologetics": [
    "church-history-arch-justin-martyr.jpg"
  ],
  "Early Church, Fathers & Councils (AD 100–600)||Lyon — Irenaeus & the Defense of the Four Gospels": [
    "church-history-arch-irenaeus.jpg"
  ],
  "Early Church, Fathers & Councils (AD 100–600)||Carthage — Tertullian & Cyprian": [
    "church-history-arch-tertullian.jpg"
  ],
  "Early Church, Fathers & Councils (AD 100–600)||Alexandria — Origen, Athanasius & the New Testament Canon": [
    "church-history-arch-athanasius.jpg"
  ],
  "Early Church, Fathers & Councils (AD 100–600)||Egyptian Desert (Mt. Colzim / Wadi El Natrun) — Antony of Egypt & the Birth of Desert Monasticism": [
    "church-history-arch-antony.jpg"
  ],
  "Early Church, Fathers & Councils (AD 100–600)||Milan — Edict of Milan Legalizing Christianity": [
    "church-history-arch-edict-of-milan.jpg"
  ],
  "Early Church, Fathers & Councils (AD 100–600)||Constantinople — First Council of Constantinople": [
    "church-history-arch-council-constantinople.jpg"
  ],
  "Early Church, Fathers & Councils (AD 100–600)||Bethlehem — Jerome Translates the Latin Vulgate": [
    "church-history-arch-jerome.jpg"
  ],
  "Early Church, Fathers & Councils (AD 100–600)||Hippo Regius — Augustine of Hippo (Confessions & City of God)": [
    "church-history-arch-augustine.jpg"
  ],
  "Early Church, Fathers & Councils (AD 100–600)||Carthage — Pelagian Controversy & Council of Carthage": [
    "church-history-arch-carthage-basilica.jpg"
  ],
  "Early Church, Fathers & Councils (AD 100–600)||Chalcedon — Council of Chalcedon": [
    "church-history-arch-chalcedon.jpg"
  ],
  "Early Church, Fathers & Councils (AD 100–600)||Armagh, Ireland — Patrick & the Celtic Missions": [
    "church-history-arch-patrick.jpg"
  ],
  "Early Church, Fathers & Councils (AD 100–600)||Rome / Canterbury — Pope Gregory the Great & the Mission to Anglo-Saxon England": [
    "early-church-gregory-rome.jpg"
  ],
  "Early Church, Fathers & Councils (AD 100–600)||Early Christian World across the Roman Empire (AD 100–600)": [
    "church-history-arch-early-christian-catacombs.jpg"
  ],
  "Early Church, Fathers & Councils (AD 100–600)||Celtic mission lands: Ireland & Britain (c. AD 432–600)": [
    "church-history-arch-glendalough.jpg"
  ],
  "Medieval Church, Monasteries & Pre-Reformers (AD 600–1500)||Fulda / Geismar — Boniface & Gospel Missions to Germany": [
    "church-history-arch-boniface.jpg"
  ],
  "Medieval Church, Monasteries & Pre-Reformers (AD 600–1500)||Aachen — Charlemagne & Carolingian Biblical Literacy": [
    "early-church-aachen.jpg"
  ],
  "Medieval Church, Monasteries & Pre-Reformers (AD 600–1500)||Winchester, Wessex — Alfred the Great & Christian Learning": [
    "church-history-arch-alfred.jpg"
  ],
  "Medieval Church, Monasteries & Pre-Reformers (AD 600–1500)||Constantinople & Rome — Great Schism Between East and West": [
    "early-church-hagia-sophia.jpg"
  ],
  "Medieval Church, Monasteries & Pre-Reformers (AD 600–1500)||Canterbury / Clairvaux / Assisi — Anselm, Bernard of Clairvaux & Francis of Assisi": [
    "church-history-arch-francis.jpg"
  ],
  "Medieval Church, Monasteries & Pre-Reformers (AD 600–1500)||Paris — Thomas Aquinas & Medieval Scholasticism": [
    "church-history-arch-aquinas.jpg"
  ],
  "Medieval Church, Monasteries & Pre-Reformers (AD 600–1500)||Avignon, France / Constance — Avignon Papacy & the Great Western Schism": [
    "church-history-arch-avignon.jpg"
  ],
  "Medieval Church, Monasteries & Pre-Reformers (AD 600–1500)||Prague — Jan Hus Preaching Scripture in the Vernacular": [
    "church-history-arch-hus-preaching.jpg"
  ],
  "Medieval Church, Monasteries & Pre-Reformers (AD 600–1500)||Constance — Trial & Martyrdom of Jan Hus": [
    "church-history-arch-hus-constance.jpg"
  ],
  "Medieval Church, Monasteries & Pre-Reformers (AD 600–1500)||Florence — Girolamo Savonarola & Calls for Church Renewal": [
    "church-history-arch-savonarola.jpg"
  ],
  "Medieval Church, Monasteries & Pre-Reformers (AD 600–1500)||Rotterdam / Basel — Erasmus Publishes the Greek New Testament": [
    "church-history-arch-erasmus.jpg"
  ],
  "Medieval Church, Monasteries & Pre-Reformers (AD 600–1500)||Medieval Christendom & Pre-Reformer Centers (AD 600–1500)": [
    "early-church-medieval-christendom.jpg"
  ],
  "Medieval Church, Monasteries & Pre-Reformers (AD 600–1500)||Britain & Ireland in Medieval Christendom (AD 600–1500)": [
    "church-history-arch-book-of-kells.jpg"
  ],
  "Crusades & Christian–Islamic Conflicts (AD 636–1683)||Lands of the Crusades & Christian–Islamic Conflicts (AD 636–1683)": [
    "church-history-arch-crusader-kingdoms.jpg"
  ],
  "Reformation, Awakenings & Global Missions (AD 1500–1900)||Worms — Diet of Worms (“Here I Stand”)": [
    "church-history-arch-diet-of-worms.jpg"
  ],
  "Reformation, Awakenings & Global Missions (AD 1500–1900)||Zurich — Ulrich Zwingli & the Swiss Reformation": [
    "church-history-arch-zwingli.jpg"
  ],
  "Reformation, Awakenings & Global Missions (AD 1500–1900)||Vilvoorde, Belgium — William Tyndale's English New Testament & Martyrdom": [
    "wycliffe-tyndale-bible-translation.jpg"
  ],
  "Reformation, Awakenings & Global Missions (AD 1500–1900)||Geneva — John Calvin, Institutes & the Geneva Bible": [
    "church-history-arch-calvin.jpg"
  ],
  "Reformation, Awakenings & Global Missions (AD 1500–1900)||Oxford, England — English Reformation Martyrs: Cranmer, Latimer & Ridley": [
    "church-history-arch-oxford-martyrs.jpg"
  ],
  "Reformation, Awakenings & Global Missions (AD 1500–1900)||Edinburgh — John Knox & the Scottish Reformation": [
    "church-history-arch-john-knox.jpg"
  ],
  "Reformation, Awakenings & Global Missions (AD 1500–1900)||Paris / Nantes, France — French Huguenots, St. Bartholomew's Day & the Edict of Nantes": [
    "church-history-arch-huguenots.jpg"
  ],
  "Reformation, Awakenings & Global Missions (AD 1500–1900)||Prague / Münster — Thirty Years War & the Peace of Westphalia": [
    "church-history-arch-peace-of-westphalia.jpg"
  ],
  "Reformation, Awakenings & Global Missions (AD 1500–1900)||Bedford, England — John Bunyan & the English Puritans": [
    "church-history-arch-john-bunyan.jpg"
  ],
  "Reformation, Awakenings & Global Missions (AD 1500–1900)||London / Olney / New Jersey — John Wesley, John Newton & David Brainerd": [
    "church-history-arch-john-wesley.jpg"
  ],
  "Reformation, Awakenings & Global Missions (AD 1500–1900)||Serampore, India — William Carey & Modern Protestant Missions": [
    "church-history-arch-william-carey.jpg"
  ],
  "Reformation, Awakenings & Global Missions (AD 1500–1900)||Rangoon / Ava, Burma — Adoniram Judson & Burmese Bible Translation": [
    "church-history-arch-adoniram-judson.jpg"
  ],
  "Reformation, Awakenings & Global Missions (AD 1500–1900)||Victoria Falls / Chitambo, Africa — David Livingstone & Interior African Missions": [
    "church-history-arch-david-livingstone.jpg"
  ],
  "Reformation, Awakenings & Global Missions (AD 1500–1900)||Shanghai / Inland China — Hudson Taylor & the China Inland Mission": [
    "church-history-arch-hudson-taylor.jpg"
  ],
  "Reformation, Awakenings & Global Missions (AD 1500–1900)||London — Charles Spurgeon & the Metropolitan Tabernacle": [
    "church-history-arch-charles-spurgeon.jpg"
  ],
  "Reformation, Awakenings & Global Missions (AD 1500–1900)||Reformation Europe (AD 1517–1800)": [
    "church-history-arch-reformation-wall.jpg"
  ],
  "Reformation, Awakenings & Global Missions (AD 1500–1900)||Atlantic Awakening: Puritan New England & the First Great Awakening (AD 1620–1800)": [
    "great-awakening-open-air-preaching.jpg"
  ],
  "American & Frontier Missions (1607–1900)||Jamestown Church & First Anglican Worship": [
    "church-history-arch-jamestown.jpg"
  ],
  "American & Frontier Missions (1607–1900)||Massachusetts Bay Colony & “A City Upon a Hill”": [
    "church-history-arch-massachusetts-bay.jpg"
  ],
  "American & Frontier Missions (1607–1900)||Providence & Religious Liberty — Roger Williams": [
    "church-history-arch-roger-williams.jpg"
  ],
  "American & Frontier Missions (1607–1900)||First Great Awakening — Jonathan Edwards at Northampton": [
    "church-history-arch-jonathan-edwards.jpg"
  ],
  "American & Frontier Missions (1607–1900)||Black Robe Regiment & Roots of the American Republic": [
    "colonial-pastors-preaching-liberty.jpg"
  ],
  "American & Frontier Missions (1607–1900)||Cane Ridge Revival & the Second Great Awakening": [
    "church-history-arch-cane-ridge.jpg"
  ],
  "American & Frontier Missions (1607–1900)||Haystack Prayer Meeting & the Birth of American Foreign Missions": [
    "church-history-arch-haystack.jpg"
  ],
  "American & Frontier Missions (1607–1900)||Nez Perce & Flathead Delegation to St. Louis — Seeking the “Book of Heaven”": [
    "church-history-arch-nez-perce-delegation.jpg"
  ],
  "American & Frontier Missions (1607–1900)||Jason Lee's Willamette Valley Mission": [
    "church-history-arch-jason-lee.jpg"
  ],
  "American & Frontier Missions (1607–1900)||Marcus & Narcissa Whitman — Waiilatpu Mission": [
    "church-history-arch-whitman-mission.jpg"
  ],
  "American & Frontier Missions (1607–1900)||Henry & Eliza Spalding — Lapwai Mission & the First Printing Press in the Pacific Northwest": [
    "church-history-arch-lapwai-printing.jpg"
  ],
  "American & Frontier Missions (1607–1900)||D. L. Moody & Urban Revival / the Bible Institute": [
    "church-history-arch-moody.jpg"
  ],
  "Law & Legal Theory in America (c. 1446 BC–Present)||Jerusalem — Biblical Jurisprudence, Courts at the Gate & the King under God's Law": [
    "solomon-wisdom-judgment-court.jpg"
  ],
  "Law & Legal Theory in America (c. 1446 BC–Present)||Constantinople — Justinian's Corpus Juris Civilis & Christian Roman Law": [
    "church-history-arch-justinian.jpg"
  ],
  "Law & Legal Theory in America (c. 1446 BC–Present)||Winchester — Alfred the Great's Doom Book": [
    "church-history-arch-alfred-law.jpg"
  ],
  "Law & Legal Theory in America (c. 1446 BC–Present)||Runnymede — Magna Carta & the Higher Law above the King": [
    "magna-carta-runnymede.jpg"
  ],
  "Law & Legal Theory in America (c. 1446 BC–Present)||Geneva — John Calvin, Limited Jurisdiction & the Separation of Powers": [
    "church-history-arch-calvin.jpg"
  ],
  "Law & Legal Theory in America (c. 1446 BC–Present)||St. Andrews, Scotland — Samuel Rutherford's Lex, Rex (1644)": [
    "lex-rex-law-is-king-1644.jpg"
  ],
  "Law & Legal Theory in America (c. 1446 BC–Present)||Leiden — The Pilgrims' Covenant Community before the Mayflower": [
    "church-history-arch-leiden-pilgrims.jpg"
  ],
  "Law & Legal Theory in America (c. 1446 BC–Present)||Oxford — Sir William Blackstone's Commentaries on the Laws of England": [
    "church-history-arch-blackstone.jpg"
  ],
  "Law & Legal Theory in America (c. 1446 BC–Present)||Hartford — Fundamental Orders of Connecticut": [
    "church-history-arch-fundamental-orders.jpg"
  ],
  "Law & Legal Theory in America (c. 1446 BC–Present)||Boston — Massachusetts Body of Liberties": [
    "church-history-arch-body-of-liberties.jpg"
  ],
  "Law & Legal Theory in America (c. 1446 BC–Present)||Harvard Law School, Cambridge — Christopher Columbus Langdell & the Case Method": [
    "church-history-arch-harvard-law.jpg"
  ],
  "Law & Legal Theory in America (c. 1446 BC–Present)||Washington, D.C. — Oliver Wendell Holmes Jr., Legal Positivism & Realism": [
    "church-history-arch-holmes.jpg"
  ],
  "Modern Church, Bible Translation & Israel (AD 1900–Present)||Los Angeles — Azusa Street Revival & Global Pentecostal Movement": [
    "church-history-arch-azusa.jpg"
  ],
  "Modern Church, Bible Translation & Israel (AD 1900–Present)||Edinburgh — World Missionary Conference": [
    "church-history-arch-edinburgh-1910.jpg"
  ],
  "Modern Church, Bible Translation & Israel (AD 1900–Present)||Barmen / Flossenbürg, Germany — Confessing Church & Dietrich Bonhoeffer": [
    "church-history-arch-bonhoeffer.jpg"
  ],
  "Modern Church, Bible Translation & Israel (AD 1900–Present)||Tel Aviv / Jerusalem — Establishment of the Modern State of Israel": [
    "church-history-arch-israel-1948.jpg"
  ],
  "Modern Church, Bible Translation & Israel (AD 1900–Present)||Los Angeles / London / Worldwide — Billy Graham Crusades": [
    "church-history-arch-billy-graham.jpg"
  ],
  "Modern Church, Bible Translation & Israel (AD 1900–Present)||Guatemala / Dallas / Worldwide — Wycliffe Bible Translators & 3,700+ Language Translations": [
    "church-history-arch-wycliffe-translators.jpg"
  ],
  "Modern Church, Bible Translation & Israel (AD 1900–Present)||Beijing / Henan, China — Growth of the Chinese House Church Movement": [
    "church-history-arch-chinese-church.jpg"
  ],
  "Modern Church, Bible Translation & Israel (AD 1900–Present)||Seoul, South Korea — Korean Church Revival & Global Mission Sending": [
    "church-history-arch-korean-church.jpg"
  ],
  "Modern Church, Bible Translation & Israel (AD 1900–Present)||Lagos / Nairobi, Africa — Rapid Growth of Sub-Saharan African Christianity": [
    "church-history-arch-african-church.jpg"
  ],
  "Modern Church, Bible Translation & Israel (AD 1900–Present)||São Paulo / Latin America — Evangelical Growth Across Latin America": [
    "church-history-arch-latin-american-church.jpg"
  ],
  "Modern Church, Bible Translation & Israel (AD 1900–Present)||Sub-Saharan African Christianity (AD 1960–Present)": [
    "church-history-arch-african-church-nairobi.jpg"
  ],
  "Modern Church, Bible Translation & Israel (AD 1900–Present)||Evangelical Growth Across Latin America (AD 1970–Present)": [
    "church-history-arch-latin-american-congregation.jpg"
  ],
  "Archaeological Discoveries & Inscriptions (30)||Tel Dan Stele ('House of David')": [
    "church-history-arch-tel-dan.jpg"
  ],
  "Archaeological Discoveries & Inscriptions (30)||Mesha Stele (Moabite Stone)": [
    "church-history-arch-mesha.jpg"
  ],
  "Archaeological Discoveries & Inscriptions (30)||Cyrus Cylinder": [
    "church-history-arch-cyrus-cylinder.jpg"
  ],
  "Archaeological Discoveries & Inscriptions (30)||Hezekiah's Tunnel & Siloam Inscription": [
    "church-history-arch-siloam-inscription.jpg"
  ],
  "Archaeological Discoveries & Inscriptions (30)||Pilate Stone": [
    "life-jesus-pilate-stone.jpg"
  ],
  "Archaeological Discoveries & Inscriptions (30)||Caiaphas Ossuary": [
    "life-jesus-caiaphas-ossuary.jpg"
  ],
  "Archaeological Discoveries & Inscriptions (30)||Merneptah Stele ('Israel Stele')": [
    "church-history-arch-merneptah.jpg"
  ],
  "Archaeological Discoveries & Inscriptions (30)||Lachish Letters (Ostraca)": [
    "church-history-arch-lachish-letters.jpg"
  ],
  "Archaeological Discoveries & Inscriptions (30)||Ketef Hinnom Silver Scrolls": [
    "church-history-arch-ketef-hinnom.jpg"
  ],
  "Archaeological Discoveries & Inscriptions (30)||Black Obelisk of Shalmaneser III": [
    "church-history-arch-black-obelisk.jpg"
  ],
  "Archaeological Discoveries & Inscriptions (30)||Taylor Prism of Sennacherib": [
    "church-history-arch-taylor-prism.jpg"
  ],
  "Archaeological Discoveries & Inscriptions (30)||Lachish Reliefs of Sennacherib": [
    "church-history-arch-lachish-reliefs.jpg"
  ],
  "Archaeological Discoveries & Inscriptions (30)||Nabonidus Cylinder (Belshazzar)": [
    "church-history-arch-nabonidus.jpg"
  ],
  "Archaeological Discoveries & Inscriptions (30)||King Hezekiah Royal Bulla": [
    "church-history-arch-hezekiah-bulla.jpg"
  ],
  "Archaeological Discoveries & Inscriptions (30)||Isaiah the Prophet Bulla": [
    "church-history-arch-isaiah-bulla.jpg"
  ],
  "Archaeological Discoveries & Inscriptions (30)||Pool of Siloam (Second Temple)": [
    "life-jesus-pool-of-siloam.jpg"
  ],
  "Archaeological Discoveries & Inscriptions (30)||Pool of Bethesda (Five Porticoes)": [
    "life-jesus-pool-of-bethesda.jpg"
  ],
  "Archaeological Discoveries & Inscriptions (30)||Capernaum Synagogue & Peter's House": [
    "life-jesus-capernaum-synagogue.jpg"
  ],
  "Archaeological Discoveries & Inscriptions (30)||Sea of Galilee 1st-Century Boat": [
    "church-history-arch-galilee-boat.jpg"
  ],
  "Archaeological Discoveries & Inscriptions (30)||Erastus Inscription": [
    "early-church-erastus-corinth.jpg"
  ],
  "Archaeological Discoveries & Inscriptions (30)||Gallio Inscription (Delphi)": [
    "early-church-gallio-delphi.jpg"
  ],
  "Archaeological Discoveries & Inscriptions (30)||Politarch Inscription (Thessalonica)": [
    "early-church-thessalonica-inscription.jpg"
  ],
  "Archaeological Discoveries & Inscriptions (30)||Sergius Paulus Inscriptions": [
    "church-history-arch-sergius-paulus.jpg"
  ],
  "Archaeological Discoveries & Inscriptions (30)||Temple Warning Inscription (Soreg)": [
    "church-history-arch-temple-warning.jpg"
  ],
  "Archaeological Discoveries & Inscriptions (30)||Megiddo Six-Chambered Solomonic Gate": [
    "church-history-arch-megiddo-gate.jpg"
  ],
  "Archaeological Discoveries & Inscriptions (30)||Gezer Calendar": [
    "church-history-arch-gezer-calendar.jpg"
  ],
  "Archaeological Discoveries & Inscriptions (30)||Khirbet Qeiyafa Ostracon": [
    "church-history-arch-qeiyafa.jpg"
  ],
  "Archaeological Discoveries & Inscriptions (30)||Deir Alla Balaam Inscription": [
    "church-history-arch-deir-alla.jpg"
  ],
  "Archaeological Discoveries & Inscriptions (30)||Jehoiachin Ration Tablets": [
    "church-history-arch-jehoiachin.jpg"
  ],
  "Table of Nations (Genesis 10)||Lineage of Shem (Semitic Peoples)": [
    "church-history-arch-table-of-nations.jpg"
  ],
  "Table of Nations (Genesis 10)||Lineage of Ham (Canaan, Egypt, Cush, Put)": [
    "church-history-arch-egyptian-pyramids.jpg"
  ],
  "Table of Nations (Genesis 10)||Lineage of Japheth (Mediterranean, Anatolia & North)": [
    "church-history-arch-mycenae.jpg"
  ],
  "Table of Nations (Genesis 10)||Arphaxad / Ur (Shem)": [
    "abraham-leaving-ur-caravan.jpg"
  ],
  "Table of Nations (Genesis 10)||Asshur / Assyria (Shem)": [
    "empire-assur-ziggurat-ruins.jpg"
  ],
  "Table of Nations (Genesis 10)||Elam / Susa (Shem)": [
    "church-history-arch-elam.jpg"
  ],
  "Table of Nations (Genesis 10)||Aram / Syria (Shem)": [
    "intertest-damascus.jpg"
  ],
  "Table of Nations (Genesis 10)||Mizraim / Egypt (Ham)": [
    "church-history-arch-egyptian-pyramids.jpg"
  ],
  "Table of Nations (Genesis 10)||Cush / Nubia (Ham)": [
    "intertest-kush-meroe.jpg"
  ],
  "Table of Nations (Genesis 10)||Canaan / Sidon to Gaza (Ham)": [
    "early-church-sidon.jpg"
  ],
  "Table of Nations (Genesis 10)||Put / Libya (Ham)": [
    "early-church-cyrene.jpg"
  ],
  "Table of Nations (Genesis 10)||Javan / Ionia & Greece (Japheth)": [
    "church-history-arch-mycenae.jpg"
  ],
  "Table of Nations (Genesis 10)||Kittim / Cyprus (Japheth)": [
    "church-history-arch-kition.jpg"
  ],
  "Table of Nations (Genesis 10)||Madai / Media (Japheth)": [
    "early-church-media.jpg"
  ],
  "Table of Nations (Genesis 10)||Gomer, Tubal & Meshech (Japheth)": [
    "scythian-cimmerian-steppe-riders.jpg"
  ],
  "Earthquakes, Eclipses, Plagues & Famines||Destruction of Sodom & Gomorrah": [
    "sodom-gomorrah-judgment.jpg"
  ],
  "Earthquakes, Eclipses, Plagues & Famines||Famine in Canaan (Abram goes to Egypt)": [
    "church-history-arch-abram-egypt.jpg"
  ],
  "Earthquakes, Eclipses, Plagues & Famines||Famine in Gerar (Isaac)": [
    "church-history-arch-isaac-gerber.jpg"
  ],
  "Earthquakes, Eclipses, Plagues & Famines||Seven-Year Nile Famine (Joseph in Egypt)": [
    "church-history-arch-joseph-granaries.jpg"
  ],
  "Earthquakes, Eclipses, Plagues & Famines||Plague 1–3: Nile Blood, Frogs & Gnats": [
    "plague-01-nile-blood.jpg"
  ],
  "Earthquakes, Eclipses, Plagues & Famines||Plague 4–6: Flies, Livestock Pestilence & Boils": [
    "plague-05-livestock-egypt.jpg"
  ],
  "Earthquakes, Eclipses, Plagues & Famines||Plague 7–8: Fiery Hailstorm & Locust Swarm": [
    "plague-08-locusts-egypt.jpg"
  ],
  "Earthquakes, Eclipses, Plagues & Famines||Plague 9–10: Three Days of Darkness & Passover": [
    "plague-09-three-days-darkness.jpg"
  ],
  "Earthquakes, Eclipses, Plagues & Famines||Mount Sinai Quake & Theophany": [
    "mount-sinai-ten-commandments.jpg"
  ],
  "Earthquakes, Eclipses, Plagues & Famines||Jordan River Dammed at Adam (Landslide)": [
    "crossing-jordan-ark-gilgal.jpg"
  ],
  "Earthquakes, Eclipses, Plagues & Famines||Walls of Jericho Collapse": [
    "jericho-walls-falling.jpg"
  ],
  "Earthquakes, Eclipses, Plagues & Famines||Beth-Horon Hailstorm & Joshua's Long Day": [
    "joshua-sun-stand-still-gibeon.jpg"
  ],
  "Earthquakes, Eclipses, Plagues & Famines||Famine in Bethlehem (Book of Ruth)": [
    "ruth-and-naomi-bethlehem-fields.jpg"
  ],
  "Earthquakes, Eclipses, Plagues & Famines||Plague of the Philistine Cities (Ark Captivity)": [
    "church-history-arch-philistine-ark.jpg"
  ],
  "Earthquakes, Eclipses, Plagues & Famines||Michmash Earthquake (Jonathan's Raid)": [
    "church-history-arch-michmash.jpg"
  ],
  "Earthquakes, Eclipses, Plagues & Famines||Three-Year Famine in David's Reign": [
    "church-history-arch-david-famine.jpg"
  ],
  "Earthquakes, Eclipses, Plagues & Famines||Three-and-a-Half-Year Drought of Elijah": [
    "elijah-brook-cherith-ravens.jpg"
  ],
  "Earthquakes, Eclipses, Plagues & Famines||Samaria Siege Famine": [
    "church-history-arch-samaria-famine.jpg"
  ],
  "Earthquakes, Eclipses, Plagues & Famines||Assyrian Bur-Sagale Total Solar Eclipse": [
    "church-history-arch-solar-eclipse.jpg"
  ],
  "Earthquakes, Eclipses, Plagues & Famines||Amos's Great Earthquake (Uzziah's Reign)": [
    "church-history-arch-amos-earthquake.jpg"
  ],
  "Earthquakes, Eclipses, Plagues & Famines||Hezekiah's Sundial Shadow Reversal": [
    "church-history-arch-hezekiah-sundial.jpg"
  ],
  "Earthquakes, Eclipses, Plagues & Famines||Pestilence in Sennacherib's Camp": [
    "hezekiah-sennacherib-jerusalem.jpg"
  ],
  "Earthquakes, Eclipses, Plagues & Famines||Babylonian Siege Famine of Jerusalem": [
    "jeremiah-weeping-jerusalem-586bc.jpg"
  ],
  "Earthquakes, Eclipses, Plagues & Famines||Judean Earthquake of 31 BC (Herod's Reign)": [
    "church-history-arch-qumran-earthquake.jpg"
  ],
  "Earthquakes, Eclipses, Plagues & Famines||Crucifixion Darkness & Jerusalem Earthquake (AD 31 / AD 33)": [
    "calvary-three-crosses-golgotha.jpg"
  ],
  "Earthquakes, Eclipses, Plagues & Famines||Famine Under Emperor Claudius (Agabus)": [
    "church-history-arch-claudius-famine.jpg"
  ],
  "Earthquakes, Eclipses, Plagues & Famines||Philippi Prison Earthquake": [
    "paul-silas-philippi-prison-earthquake.jpg"
  ],
  "Earthquakes, Eclipses, Plagues & Famines||Laodicea & Colossae Earthquake (AD 60)": [
    "laodicea-lukewarm-aqueduct-ruins.jpg"
  ],
  "Early Church, Councils & Fathers (AD 100–500)||First Council of Nicaea": [
    "council-of-nicaea-ad325.jpg"
  ],
  "Early Church, Councils & Fathers (AD 100–500)||First Council of Constantinople": [
    "church-history-arch-council-constantinople.jpg"
  ],
  "Early Church, Councils & Fathers (AD 100–500)||Council of Ephesus": [
    "church-history-arch-council-ephesus.jpg"
  ],
  "Early Church, Councils & Fathers (AD 100–500)||Council of Chalcedon": [
    "church-history-arch-chalcedon.jpg"
  ],
  "Early Church, Councils & Fathers (AD 100–500)||Council of Carthage (NT Canon)": [
    "church-history-arch-carthage-basilica.jpg"
  ],
  "Early Church, Councils & Fathers (AD 100–500)||Rome (Clement & Early Martyrs)": [
    "church-history-arch-clement-rome.jpg"
  ],
  "Early Church, Councils & Fathers (AD 100–500)||Antioch (Ignatius & John Chrysostom)": [
    "church-history-arch-ignatius.jpg"
  ],
  "Early Church, Councils & Fathers (AD 100–500)||Alexandria (Athanasius, Clement & Origen)": [
    "church-history-arch-athanasius.jpg"
  ],
  "Early Church, Councils & Fathers (AD 100–500)||Smyrna (Martyrdom of Polycarp)": [
    "smyrna-polycarp-roman-arena.jpg"
  ],
  "Early Church, Councils & Fathers (AD 100–500)||Lyon, Gaul (Irenaeus)": [
    "church-history-arch-irenaeus.jpg"
  ],
  "Early Church, Councils & Fathers (AD 100–500)||Carthage (Tertullian & Cyprian)": [
    "church-history-arch-tertullian.jpg"
  ],
  "Early Church, Councils & Fathers (AD 100–500)||Hippo Regius (Augustine)": [
    "church-history-arch-augustine.jpg"
  ],
  "Early Church, Councils & Fathers (AD 100–500)||Bethlehem (Jerome & the Latin Vulgate)": [
    "church-history-arch-jerome.jpg"
  ],
  "Early Church, Councils & Fathers (AD 100–500)||Caesarea Maritima (Origen & Eusebius)": [
    "empire-caesarea-maritima-ruins.jpg"
  ],
  "Early Church, Councils & Fathers (AD 100–500)||Milan (Edict of Milan & Ambrose)": [
    "church-history-arch-edict-of-milan.jpg"
  ],
  "Early Church, Councils & Fathers (AD 100–500)||Edessa (Syriac Church & Peshitta)": [
    "church-history-arch-edessa-peshitta.jpg"
  ],
  "Early Church, Councils & Fathers (AD 100–500)||Vagharshapat, Armenia (First Christian Nation)": [
    "church-history-arch-etchmiadzin.jpg"
  ],
  "Early Church, Councils & Fathers (AD 100–500)||Aksum, Ethiopia (Ezana & Frumentius)": [
    "church-history-arch-aksum-christian.jpg"
  ],
  "Early Church, Councils & Fathers (AD 100–500)||Muziris / Malabar Coast, India (St. Thomas)": [
    "church-history-arch-malabar-church.jpg"
  ],
  "Early Church, Councils & Fathers (AD 100–500)||Cappadocia (Basil, Gregory of Nazianzus & Nyssa)": [
    "church-history-arch-cappadocian-fathers.jpg"
  ],
  "Bible Manuscript Discoveries||Rylands Library Papyrus P52": [
    "church-history-arch-p52.jpg"
  ],
  "Bible Manuscript Discoveries||Oxyrhynchus Papyri (P1, P13, P15, P115+)": [
    "church-history-arch-oxyrynchus.jpg"
  ],
  "Bible Manuscript Discoveries||Chester Beatty Papyri (P45, P46, P47)": [
    "church-history-arch-chester-beatty.jpg"
  ],
  "Bible Manuscript Discoveries||Bodmer Papyri (P66 & P75)": [
    "church-history-arch-bodmer.jpg"
  ],
  "Bible Manuscript Discoveries||Codex Sinaiticus (Aleph / 01)": [
    "church-history-arch-sinaiticus.jpg"
  ],
  "Bible Manuscript Discoveries||Codex Vaticanus (B / 03)": [
    "church-history-arch-vaticanus.jpg"
  ],
  "Bible Manuscript Discoveries||Codex Alexandrinus (A / 02)": [
    "church-history-arch-alexandrinus.jpg"
  ],
  "Bible Manuscript Discoveries||En-Gedi Leviticus Scroll": [
    "church-history-arch-en-gedi.jpg"
  ],
  "Bible Manuscript Discoveries||Nash Papyrus": [
    "church-history-arch-nash.jpg"
  ],
  "Bible Manuscript Discoveries||Aleppo Codex (Keter Aram Tzova)": [
    "church-history-arch-aleppo.jpg"
  ],
  "Bible Manuscript Discoveries||Leningrad Codex (B19A)": [
    "church-history-arch-leningrad.jpg"
  ],
  "Bible Manuscript Discoveries||Cairo Geniza Biblical Fragments": [
    "church-history-arch-cairo-geniza.jpg"
  ],
  "Bible Manuscript Discoveries||Codex Bezae Cantabrigiensis (D / 05)": [
    "church-history-arch-bezae.jpg"
  ]
});
  // GS-346: Website View pictures.
  Object.assign(AUTO_SELECTED, {
    "Creation, Eden & Early Rivers||Tigris River (Hiddekel)": ["creation-patriarchs-tigris.jpg"],
    "Creation, Eden & Early Rivers||Euphrates River": ["intertest-euphrates-babylonia.jpg"],
    "Creation, Eden & Early Rivers||Havilah & Pishon Region (traditional)": ["creation-patriarchs-havilah.jpg"],
    "Creation, Eden & Early Rivers||Cush & Gihon Region (traditional)": ["creation-patriarchs-blue-nile.jpg"],
    "Creation, Eden & Early Rivers||City of Enoch & Early Generations": ["creation-patriarchs-cain-city.jpg"],
    "Noah's Flood, Babel & Table of Nations||Asshur (Assyria — Shem)": ["empire-assur-ziggurat-ruins.jpg"],
    "Noah's Flood, Babel & Table of Nations||Elam (Shem)": ["church-history-arch-elam.jpg"],
    "Noah's Flood, Babel & Table of Nations||Aram (Syria — Shem)": ["intertest-damascus.jpg"],
    "Noah's Flood, Babel & Table of Nations||Canaan (Ham)": ["creation-patriarchs-canaan.jpg"],
    "Noah's Flood, Babel & Table of Nations||Mizraim (Egypt — Ham)": ["church-history-arch-egyptian-pyramids.jpg"],
    "Noah's Flood, Babel & Table of Nations||Cush (Upper Nile — Ham)": ["intertest-kush-meroe.jpg"],
    "Noah's Flood, Babel & Table of Nations||Gomer & Tubal (Anatolia — Japheth)": ["scythian-cimmerian-steppe-riders.jpg"],
    "Noah's Flood, Babel & Table of Nations||Madai (Media — Japheth)": ["early-church-media.jpg"],
    "Noah's Flood, Babel & Table of Nations||Javan (Greece — Japheth)": ["church-history-arch-mycenae.jpg"],
    "Noah's Flood, Babel & Table of Nations||Tarshish (Western Mediterranean — Japheth)": ["creation-patriarchs-tarshish.jpg"],
    "World Kingdoms: c. 4000–2100 BC||Aboriginal Tasmanians": ["creation-patriarchs-tasmanians.jpg"],
    "World Kingdoms: c. 4000–2100 BC||Afanasevo": ["creation-patriarchs-afanasevo.jpg"],
    "World Kingdoms: c. 4000–2100 BC||Ainu": ["intertest-ainu-ceremony.jpg"],
    "World Kingdoms: c. 4000–2100 BC||Austronesians": ["creation-patriarchs-austronesians.jpg"],
    "World Kingdoms: c. 4000–2100 BC||Bantu": ["creation-patriarchs-bantu.jpg"],
    "World Kingdoms: c. 4000–2100 BC||Dapenkeng Culture": ["creation-patriarchs-dapenkeng.jpg"],
    "World Kingdoms: c. 4000–2100 BC||Dravidians": ["intertest-adichanallur.jpg"],
    "World Kingdoms: c. 4000–2100 BC||Elam": ["church-history-arch-elam.jpg"],
    "World Kingdoms: c. 4000–2100 BC||Hurrian Kingdoms": ["creation-patriarchs-hurrians.jpg"],
    "World Kingdoms: c. 4000–2100 BC||Indus Valley Civilization": ["creation-patriarchs-indus.jpg"],
    "World Kingdoms: c. 4000–2100 BC||Jomon Japan": ["creation-patriarchs-jomon.jpg"],
    "World Kingdoms: c. 4000–2100 BC||Kerma": ["creation-patriarchs-kerma.jpg"],
    "World Kingdoms: c. 4000–2100 BC||Khoisan": ["intertest-san-rock-paintings.jpg"],
    "World Kingdoms: c. 4000–2100 BC||Minoan Crete": ["creation-patriarchs-minoan.jpg"],
    "World Kingdoms: c. 4000–2100 BC||Namazga": ["creation-patriarchs-namazga.jpg"],
    "World Kingdoms: c. 4000–2100 BC||Norte Chico (Caral)": ["creation-patriarchs-caral.jpg"],
    "World Kingdoms: c. 4000–2100 BC||Old Kingdom Egypt": ["church-history-arch-egyptian-pyramids.jpg"],
    "World Kingdoms: c. 4000–2100 BC||Semites": ["creation-patriarchs-semites.jpg"],
    "World Kingdoms: c. 4000–2100 BC||Sumer & Ur": ["creation-patriarchs-standard-ur.jpg"],
    "World Kingdoms: c. 4000–2100 BC||Valdivia": ["creation-patriarchs-valdivia.jpg"],
    "World Kingdoms: c. 4000–2100 BC||Yamnaya culture": ["creation-patriarchs-yamnaya.jpg"],
    "Ancient Near East & Genesis Context (c. 4000–1750 BC)||Nineveh — Ashurbanipal's Library: Enuma Elish & Gilgamesh Discovered": ["creation-patriarchs-gilgamesh.jpg"],
    "Ancient Near East & Genesis Context (c. 4000–1750 BC)||Babylon — Enuma Elish, the Babylonian Creation Epic": ["creation-patriarchs-enuma-elish.jpg"],
    "Ancient Near East & Genesis Context (c. 4000–1750 BC)||Nippur — Sumerian Religious Center & the Sumerian Flood Story": ["creation-patriarchs-nippur.jpg"],
    "Ancient Near East & Genesis Context (c. 4000–1750 BC)||Shuruppak — City of Utnapishtim & Atrahasis": ["creation-patriarchs-shuruppak.jpg"],
    "Ancient Near East & Genesis Context (c. 4000–1750 BC)||Uruk (Erech) — Gilgamesh, King of Uruk": ["creation-patriarchs-uruk.jpg"],
    "Ancient Near East & Genesis Context (c. 4000–1750 BC)||Eridu — Sumerian King List & the Kings before the Flood": ["creation-patriarchs-sumerian-king-list.jpg"],
    "Ancient Near East & Genesis Context (c. 4000–1750 BC)||Ziggurat of Ur — Temple Tower & the Tower of Babel": ["creation-patriarchs-ziggurat-ur.jpg"],
    "Ancient Near East & Genesis Context (c. 4000–1750 BC)||Mount Nisir — Where Utnapishtim's Boat Grounded": ["creation-patriarchs-nisir.jpg"],
    "Ancient Near East & Genesis Context (c. 4000–1750 BC)||Mountains of Ararat — The Ark Rests": ["noahs-ark-ararat.jpg"],
    "Ancient Near East & Genesis Context (c. 4000–1750 BC)||Haran — Terah's Family & the Call of Abram": ["creation-patriarchs-harran.jpg"],
    "Ancient Near East & Genesis Context (c. 4000–1750 BC)||Mari — Amorite Kingdom & Palace Archives": ["creation-patriarchs-mari.jpg"],
    "Ancient Near East & Genesis Context (c. 4000–1750 BC)||Nuzi — Family Customs Paralleling the Patriarchs": ["creation-patriarchs-nuzi.jpg"],
    "Ancient Near East & Genesis Context (c. 4000–1750 BC)||Shechem — Abram's First Altar in Canaan": ["creation-patriarchs-shechem.jpg"],
    "Ancient Near East & Genesis Context (c. 4000–1750 BC)||Beersheba — Abraham's Well of the Oath": ["creation-patriarchs-beersheba.jpg"],
    "Ancient Near East & Genesis Context (c. 4000–1750 BC)||Babylon — Hammurabi's Code Published": ["creation-patriarchs-hammurabi.jpg"],
    "Ancient Near East & Genesis Context (c. 4000–1750 BC)||Susa — Hammurabi's Stele Discovered (1901)": ["creation-patriarchs-hammurabi.jpg"],
    "Ancient Near East & Genesis Context (c. 4000–1750 BC)||Sumer · Shinar (c. 3000–2000 BC)": ["creation-patriarchs-standard-ur.jpg"],
    "Ancient Near East & Genesis Context (c. 4000–1750 BC)||Akkad · Sargon of Akkad (c. 2334–2154 BC)": ["creation-patriarchs-akkad.jpg"],
    "Ancient Near East & Genesis Context (c. 4000–1750 BC)||Mari & Upper Mesopotamia (c. 1900–1760 BC)": ["creation-patriarchs-mari.jpg"],
    "Ancient Near East & Genesis Context (c. 4000–1750 BC)||Old Babylonian Empire · Hammurabi (c. 1792–1750 BC)": ["creation-patriarchs-hammurabi.jpg"],
    "Ancient Near East & Genesis Context (c. 4000–1750 BC)||Canaan · Land of Promise (c. 1875–1750 BC)": ["creation-patriarchs-canaan.jpg"],
    "Creation & Global Flood Evidence (c. 4004–2348 BC)||Pre-Flood Canopy & 900-Year Lifespans": ["creation-patriarchs-preflood.jpg"],
    "Creation & Global Flood Evidence (c. 4004–2348 BC)||Fountains of the Great Deep — Mid-Atlantic Ridge": ["creation-patriarchs-mid-atlantic.jpg"],
    "Creation & Global Flood Evidence (c. 4004–2348 BC)||Grand Canyon — Rapid Post-Flood Water Erosion": ["creation-patriarchs-grand-canyon.jpg"],
    "Creation & Global Flood Evidence (c. 4004–2348 BC)||Mount St. Helens — Rapid Canyon & Polystrate Analog": ["creation-patriarchs-st-helens.jpg"],
    "Creation & Global Flood Evidence (c. 4004–2348 BC)||Joggins Polystrate Fossil Trees": ["creation-patriarchs-joggins.jpg"],
    "Creation & Global Flood Evidence (c. 4004–2348 BC)||Mount Everest & Himalayan Marine Fossils": ["creation-patriarchs-everest.jpg"],
    "Creation & Global Flood Evidence (c. 4004–2348 BC)||Siberian Frozen Mammoths & Sudden Ice Age": ["creation-patriarchs-mammoth.jpg"],
    "Creation & Global Flood Evidence (c. 4004–2348 BC)||Global Flood Legends — Sumer, China, Americas & Pacific": ["creation-patriarchs-flood-legends.jpg"],
    "Creation & Global Flood Evidence (c. 4004–2348 BC)||Morrison & Green River Fossil Graveyards": ["creation-patriarchs-green-river.jpg"],
    "Patriarchs (Abraham, Isaac, Jacob & Joseph)||Haran (Padan-Aram)": ["creation-patriarchs-harran.jpg"],
    "Patriarchs (Abraham, Isaac, Jacob & Joseph)||Shechem": ["creation-patriarchs-shechem.jpg"],
    "Patriarchs (Abraham, Isaac, Jacob & Joseph)||Dan": ["creation-patriarchs-dan.jpg"],
    "Patriarchs (Abraham, Isaac, Jacob & Joseph)||Beersheba": ["creation-patriarchs-beersheba.jpg"],
    "Patriarchs (Abraham, Isaac, Jacob & Joseph)||Gerar": ["creation-patriarchs-gerar.jpg"],
    "Patriarchs (Abraham, Isaac, Jacob & Joseph)||Goshen": ["creation-patriarchs-goshen.jpg"],
    "Sodom, Gomorrah & Cities of the Plain||Tall el-Hammam (northern proposal)": ["creation-patriarchs-tall-hammam.jpg"],
    "Sodom, Gomorrah & Cities of the Plain||Numeira (southern proposal)": ["creation-patriarchs-numeira.jpg"],
    "Sodom, Gomorrah & Cities of the Plain||Zoar": ["creation-patriarchs-zoar.jpg"],
    "Sodom, Gomorrah & Cities of the Plain||Hebron (Abraham intercedes)": ["creation-patriarchs-abraham-intercedes.jpg"],
    "Sodom, Gomorrah & Cities of the Plain||Valley of Siddim (battle of the kings)": ["creation-patriarchs-siddim.jpg"],
    "Sodom, Gomorrah & Cities of the Plain||Lot's flight from Sodom": ["creation-patriarchs-lot-flight.jpg"],
    "Shur & Havilah||Beer-lahai-roi (Hagar and the angel)": ["creation-patriarchs-hagar.jpg"],
    "Shur & Havilah||Gerar": ["creation-patriarchs-gerar.jpg"],
    "Shur & Havilah||Wilderness of Shur": ["creation-patriarchs-shur.jpg"],
    "Shur & Havilah||Marah": ["creation-patriarchs-marah.jpg"],
    "Shur & Havilah||Havilah": ["creation-patriarchs-havilah.jpg"],
    "Shur & Havilah||Amalekite territory (Saul's campaign)": ["creation-patriarchs-amalek.jpg"],
    "Shur & Havilah||Telaim": ["creation-patriarchs-telaim.jpg"],
    "Territories: Canaanite Nations & Patriarchal Lands||Old / Middle Kingdom Egypt & Goshen": ["creation-patriarchs-middle-kingdom.jpg"],
    "Territories: Canaanite Nations & Patriarchal Lands||Land of Canaan (Canaanite City-States)": ["creation-patriarchs-canaan.jpg"],
    "Territories: Canaanite Nations & Patriarchal Lands||Amorite Kingdoms": ["creation-patriarchs-amorites.jpg"],
    "Territories: Canaanite Nations & Patriarchal Lands||Hittite Anatolia": ["creation-patriarchs-hittites.jpg"],
    "Territories: Canaanite Nations & Patriarchal Lands||Aram-Naharaim (Haran / Paddan-aram)": ["creation-patriarchs-rebekah.jpg"],
    "Territories: Canaanite Nations & Patriarchal Lands||Mesopotamia (Ur & Babylon)": ["creation-patriarchs-ziggurat-ur.jpg"],
    "World Kingdoms: 2100–1500 BC||Afanasevo": ["creation-patriarchs-afanasevo.jpg"],
    "World Kingdoms: 2100–1500 BC||Ainu": ["intertest-ainu-ceremony.jpg"],
    "World Kingdoms: 2100–1500 BC||Anatolian tribes": ["creation-patriarchs-anatolia.jpg"],
    "World Kingdoms: 2100–1500 BC||Andronovo": ["creation-patriarchs-andronovo.jpg"],
    "World Kingdoms: 2100–1500 BC||Austronesians": ["creation-patriarchs-austronesians.jpg"],
    "World Kingdoms: 2100–1500 BC||Bantu": ["creation-patriarchs-bantu.jpg"],
    "World Kingdoms: 2100–1500 BC||Beaker": ["creation-patriarchs-beaker.jpg"],
    "World Kingdoms: 2100–1500 BC||Canaan": ["creation-patriarchs-canaan.jpg"],
    "World Kingdoms: 2100–1500 BC||Catacomb culture": ["creation-patriarchs-catacomb.jpg"],
    "World Kingdoms: 2100–1500 BC||Chinchorro culture": ["creation-patriarchs-chinchorro.jpg"],
    "World Kingdoms: 2100–1500 BC||Dapenkeng Culture": ["creation-patriarchs-dapenkeng.jpg"],
    "World Kingdoms: 2100–1500 BC||Dravidians": ["intertest-adichanallur.jpg"],
    "World Kingdoms: 2100–1500 BC||Elam": ["church-history-arch-elam.jpg"],
    "World Kingdoms: 2100–1500 BC||Hittites": ["creation-patriarchs-hittites.jpg"],
    "World Kingdoms: 2100–1500 BC||Hurrian Kingdoms": ["creation-patriarchs-hurrians.jpg"],
    "World Kingdoms: 2100–1500 BC||Indus Valley Civilization": ["creation-patriarchs-indus.jpg"],
    "World Kingdoms: 2100–1500 BC||Jomon Japan": ["creation-patriarchs-jomon.jpg"],
    "World Kingdoms: 2100–1500 BC||Kerma": ["creation-patriarchs-kerma.jpg"],
    "World Kingdoms: 2100–1500 BC||Khoisan": ["intertest-san-rock-paintings.jpg"],
    "World Kingdoms: 2100–1500 BC||Koreans": ["creation-patriarchs-korea.jpg"],
    "World Kingdoms: 2100–1500 BC||Middle Kingdom Egypt": ["creation-patriarchs-middle-kingdom.jpg"],
    "World Kingdoms: 2100–1500 BC||Minoan Crete": ["creation-patriarchs-minoan.jpg"],
    "World Kingdoms: 2100–1500 BC||Namazga": ["creation-patriarchs-namazga.jpg"],
    "World Kingdoms: 2100–1500 BC||Norte Chico (Caral)": ["creation-patriarchs-caral.jpg"],
    "World Kingdoms: 2100–1500 BC||Oxus": ["creation-patriarchs-oxus.jpg"],
    "World Kingdoms: 2100–1500 BC||Semites": ["creation-patriarchs-semites.jpg"],
    "World Kingdoms: 2100–1500 BC||Sintashta": ["creation-patriarchs-sintashta.jpg"],
    "World Kingdoms: 2100–1500 BC||Sumer & Ur III": ["creation-patriarchs-ur-iii.jpg"],
    "World Kingdoms: 2100–1500 BC||Thai": ["intertest-tai-dai.jpg"],
    "World Kingdoms: 2100–1500 BC||Tibeto-Burmanese": ["intertest-zhangzhung-kailash.jpg"],
    "World Kingdoms: 2100–1500 BC||Valdivia": ["creation-patriarchs-valdivia.jpg"],
    "World Kingdoms: 2100–1500 BC||Xia Dynasty China": ["creation-patriarchs-xia.jpg"],
    "World Kingdoms: 2100–1500 BC||Únětice": ["creation-patriarchs-unetice.jpg"],
    "Joseph & the Hyksos Pharaohs (c. 1720–1570 BC)||Abraham in Egypt during the Famine": ["church-history-arch-abram-egypt.jpg"],
    "Joseph & the Hyksos Pharaohs (c. 1720–1570 BC)||Hyksos \"Shepherd Kings\" Rise in Northern Egypt": ["creation-patriarchs-hyksos.jpg"],
    "Joseph & the Hyksos Pharaohs (c. 1720–1570 BC)||Haran — Jacob Flees from Esau & Joseph Is Born": ["creation-patriarchs-jacob-harran.jpg"],
    "Joseph & the Hyksos Pharaohs (c. 1720–1570 BC)||Thebes — The Native 17th Dynasty Begins to Rise": ["creation-patriarchs-thebes.jpg"],
    "Joseph & the Hyksos Pharaohs (c. 1720–1570 BC)||The Seven-Year Famine Begins": ["church-history-arch-joseph-granaries.jpg"],
    "Joseph & the Hyksos Pharaohs (c. 1720–1570 BC)||Goshen — Jacob's Family Settles in Egypt": ["creation-patriarchs-jacob-egypt.jpg"],
    "Joseph & the Hyksos Pharaohs (c. 1720–1570 BC)||Nile Delta — Horseshoe-Shaped Houses": ["creation-patriarchs-delta-houses.jpg"],
    "Joseph & the Hyksos Pharaohs (c. 1720–1570 BC)||Goshen — Jacob Dies at 130": ["creation-patriarchs-jacob-dies.jpg"],
    "Joseph & the Hyksos Pharaohs (c. 1720–1570 BC)||Egypt — Joseph Dies at 110": ["creation-patriarchs-joseph-dies.jpg"],
    "Joseph & the Hyksos Pharaohs (c. 1720–1570 BC)||Avaris — Hyksos Expelled & the 18th Dynasty Begins": ["creation-patriarchs-ahmos.jpg"],
    "Joseph & the Hyksos Pharaohs (c. 1720–1570 BC)||Hyksos · 15th Dynasty · North (c. 1720–1570 BC)": ["creation-patriarchs-hyksos.jpg"],
    "Joseph & the Hyksos Pharaohs (c. 1720–1570 BC)||17th Dynasty · Native Egyptian rulers · Thebes, South (c. 1663–1570 BC)": ["creation-patriarchs-thebes.jpg"],
    "Joseph & the Hyksos Pharaohs (c. 1720–1570 BC)||Goshen · Jacob's family settles (1660 BC)": ["creation-patriarchs-jacob-egypt.jpg"],
    "Joseph & the Hyksos Pharaohs (c. 1720–1570 BC)||Delta horseshoe-shaped houses (Hyksos era)": ["creation-patriarchs-delta-houses.jpg"],
    "Book of Job & Land of Uz (c. 2100–1900 BC)||Sabean Raid from Southern Arabia (Sheba → Uz)": ["creation-patriarchs-job-messengers.jpg"],
    "Book of Job & Land of Uz (c. 2100–1900 BC)||Chaldean Raid from Lower Euphrates (Chaldea → Uz)": ["creation-patriarchs-job-messengers.jpg"],
    "Book of Job & Land of Uz (c. 2100–1900 BC)||Teman — Eliphaz the Temanite (Edom)": ["creation-patriarchs-edom.jpg"],
    "Book of Job & Land of Uz (c. 2100–1900 BC)||Shuah — Bildad the Shuhite (Middle Euphrates / Syrian Desert)": ["creation-patriarchs-syrian-desert.jpg"],
    "Book of Job & Land of Uz (c. 2100–1900 BC)||Naamah — Zophar the Naamathite (Northwest Arabia / Negev)": ["creation-patriarchs-negev.jpg"],
    "Book of Job & Land of Uz (c. 2100–1900 BC)||Buz — Elihu the Buzite (Northern Arabia / Hauran)": ["creation-patriarchs-hauran.jpg"],
    "Book of Job & Land of Uz (c. 2100–1900 BC)||Behemoth & Leviathan — Great Creatures of Creation (Job 40–41)": ["creation-patriarchs-behemoth.jpg"],
    "Jacob's Flight & Return (c. 1929–1909 BC)||1. Beersheba (Departure)": ["creation-patriarchs-beersheba.jpg"],
    "Jacob's Flight & Return (c. 1929–1909 BC)||2. Bethel (Jacob's Ladder)": ["jacobs-ladder-bethel.jpg"],
    "Jacob's Flight & Return (c. 1929–1909 BC)||3. Haran / Paddan-aram (20 Years)": ["creation-patriarchs-jacob-harran.jpg"],
    "Jacob's Flight & Return (c. 1929–1909 BC)||4. Crossing the Euphrates": ["intertest-carchemish-euphrates.jpg"],
    "Jacob's Flight & Return (c. 1929–1909 BC)||5. Mizpah / Galeed (Gilead)": ["creation-patriarchs-galeed.jpg"],
    "Jacob's Flight & Return (c. 1929–1909 BC)||6. Mahanaim (Two Camps)": ["creation-patriarchs-mahanaim.jpg"],
    "Jacob's Flight & Return (c. 1929–1909 BC)||7. Peniel at the Jabbok Ford": ["jacob-wrestling-angel-peniel.jpg"],
    "Jacob's Flight & Return (c. 1929–1909 BC)||8. Reconciliation with Esau": ["creation-patriarchs-esau.jpg"],
    "Jacob's Flight & Return (c. 1929–1909 BC)||9. Succoth": ["creation-patriarchs-succoth.jpg"],
    "Jacob's Flight & Return (c. 1929–1909 BC)||10. Shechem (Parcel of Land)": ["creation-patriarchs-shechem.jpg"],
    "Jacob's Flight & Return (c. 1929–1909 BC)||11. Return to Bethel": ["creation-patriarchs-bethel-return.jpg"],
    "Jacob's Flight & Return (c. 1929–1909 BC)||12. Bethlehem (Rachel's Tomb) & Hebron": ["creation-patriarchs-rachel-tomb.jpg"],
  });

  // GS-347: Website View pictures for Exodus, Conquest & Judges.
  Object.assign(AUTO_SELECTED, {
    "Exodus Route: Traditional Sites||Pithom / Succoth": ["exodus-judges-israel-in-egypt.jpg"],
    "Exodus Route: Traditional Sites||Marah (Springs of Moses)": ["creation-patriarchs-marah.jpg"],
    "Exodus Route: Traditional Sites||Elim": ["exodus-judges-elim.jpg"],
    "Exodus Route: Traditional Sites||Rephidim": ["exodus-judges-water-rock.jpg"],
    "Exodus Route: Traditional Sites||Kadesh-barnea": ["exodus-judges-zin.jpg"],
    "Exodus Route: Traditional Sites||Jordan River Crossing": ["crossing-jordan-ark-gilgal.jpg"],
    "Joshua's Campaigns & 12 Spies||Kadesh-barnea": ["twelve-spies-eschol-grapes.jpg"],
    "Joshua's Campaigns & 12 Spies||Rehob (toward Lebo-hamath)": ["exodus-judges-lebanon.jpg"],
    "Joshua's Campaigns & 12 Spies||Shittim": ["exodus-judges-rahab.jpg"],
    "Joshua's Campaigns & 12 Spies||Ai": ["exodus-judges-ai.jpg"],
    "Joshua's Campaigns & 12 Spies||Mount Ebal": ["exodus-judges-ebal.jpg"],
    "Joshua's Campaigns & 12 Spies||Beth-horon": ["judas-maccabeus-beth-horon-166bc.jpg"],
    "Joshua's Campaigns & 12 Spies||Makkedah": ["exodus-judges-shephelah-cave.jpg"],
    "Joshua's Campaigns & 12 Spies||Lachish": ["church-history-arch-lachish-reliefs.jpg"],
    "Joshua's Campaigns & 12 Spies||Debir": ["exodus-judges-yattir.jpg"],
    "Joshua's Campaigns & 12 Spies||Waters of Merom": ["exodus-judges-hula.jpg"],
    "Joshua's Campaigns & 12 Spies||Hazor": ["creation-patriarchs-canaan.jpg"],
    "Judges (Gideon, Deborah, Ehud, Jephthah, Samson)||Jericho (City of Palms)": ["exodus-judges-ehud.jpg"],
    "Judges (Gideon, Deborah, Ehud, Jephthah, Samson)||Moab": ["exodus-judges-moab.jpg"],
    "Judges (Gideon, Deborah, Ehud, Jephthah, Samson)||Harosheth-hagoyim": ["exodus-judges-harosheth.jpg"],
    "Judges (Gideon, Deborah, Ehud, Jephthah, Samson)||Ophrah": ["exodus-judges-gideon.jpg"],
    "Judges (Gideon, Deborah, Ehud, Jephthah, Samson)||Hill of Moreh (Midianite camp)": ["exodus-judges-moreh.jpg"],
    "Judges (Gideon, Deborah, Ehud, Jephthah, Samson)||Beth-shittah": ["exodus-judges-beth-shan.jpg"],
    "Judges (Gideon, Deborah, Ehud, Jephthah, Samson)||Succoth (east of the Jordan)": ["creation-patriarchs-succoth.jpg"],
    "Judges (Gideon, Deborah, Ehud, Jephthah, Samson)||Karkor": ["creation-patriarchs-syrian-desert.jpg"],
    "Judges (Gideon, Deborah, Ehud, Jephthah, Samson)||Mizpah of Gilead": ["exodus-judges-jephthah.jpg"],
    "Judges (Gideon, Deborah, Ehud, Jephthah, Samson)||Aroer": ["exodus-judges-arnon.jpg"],
    "Judges (Gideon, Deborah, Ehud, Jephthah, Samson)||Rabbah (Ammon)": ["exodus-judges-amman.jpg"],
    "Judges (Gideon, Deborah, Ehud, Jephthah, Samson)||Zorah": ["exodus-judges-samson-birth.jpg"],
    "Judges (Gideon, Deborah, Ehud, Jephthah, Samson)||Timnah": ["exodus-judges-samson-lion.jpg"],
    "Judges (Gideon, Deborah, Ehud, Jephthah, Samson)||Ashkelon": ["exodus-judges-samson-ashkelon.jpg"],
    "Judges (Gideon, Deborah, Ehud, Jephthah, Samson)||Lehi": ["exodus-judges-samson-jawbone.jpg"],
    "Judges (Gideon, Deborah, Ehud, Jephthah, Samson)||Sorek Valley": ["exodus-judges-delilah.jpg"],
    "Judges (Gideon, Deborah, Ehud, Jephthah, Samson)||Gibeah": ["exodus-judges-gibeah.jpg"],
    "Ruth & Samuel||Ramah (Ramathaim)": ["exodus-judges-samuel-birth.jpg"],
    "Ruth & Samuel||Ebenezer": ["exodus-judges-ebenezer.jpg"],
    "Ruth & Samuel||Ashdod": ["exodus-judges-dagon.jpg"],
    "Ruth & Samuel||Gath": ["exodus-judges-gath.jpg"],
    "Ruth & Samuel||Ekron": ["exodus-judges-ekron.jpg"],
    "Ruth & Samuel||Beth-shemesh": ["exodus-judges-ark-return.jpg"],
    "Ruth & Samuel||Kiriath-jearim": ["exodus-judges-kiriath.jpg"],
    "Ruth & Samuel||Mizpah": ["exodus-judges-mizpah.jpg"],
    "Ruth & Samuel||Gilgal": ["crossing-jordan-ark-gilgal.jpg"],
    "The King's Highway & Biblical Mountains / Rivers||Mount Ararat": ["noahs-ark-ararat.jpg"],
    "The King's Highway & Biblical Mountains / Rivers||Euphrates River": ["intertest-carchemish-euphrates.jpg"],
    "The King's Highway & Biblical Mountains / Rivers||Tigris River": ["creation-patriarchs-tigris.jpg"],
    "The King's Highway & Biblical Mountains / Rivers||Nile River": ["exodus-judges-nile.jpg"],
    "The King's Highway & Biblical Mountains / Rivers||Mount Sinai (Horeb)": ["moses-burning-bush-horeb.jpg"],
    "The King's Highway & Biblical Mountains / Rivers||Ezion-geber / Gulf of Aqaba (King's Highway South)": ["exodus-judges-aqaba.jpg"],
    "The King's Highway & Biblical Mountains / Rivers||Bozrah & Edom (King's Highway)": ["exodus-judges-bozrah.jpg"],
    "The King's Highway & Biblical Mountains / Rivers||Dibon & Moab (King's Highway)": ["exodus-judges-dibon.jpg"],
    "The King's Highway & Biblical Mountains / Rivers||Rabbah of Ammon (King's Highway)": ["exodus-judges-amman.jpg"],
    "The King's Highway & Biblical Mountains / Rivers||Damascus (King's Highway & Via Maris Junction)": ["intertest-damascus.jpg"],
    "The King's Highway & Biblical Mountains / Rivers||Hazor (Via Maris North)": ["creation-patriarchs-canaan.jpg"],
    "The King's Highway & Biblical Mountains / Rivers||Mount Hermon": ["transfiguration-mount-hermon.jpg"],
    "The King's Highway & Biblical Mountains / Rivers||Mount Tabor": ["life-jesus-mount-tabor.jpg"],
    "The King's Highway & Biblical Mountains / Rivers||Mount of Olives": ["ascension-mount-of-olives.jpg"],
    "The King's Highway & Biblical Mountains / Rivers||Mount Carmel": ["elijah-mount-carmel-fire.jpg"],
    "Territories: 12 Tribes of Israel & Neighbors||Tribe of Asher": ["/bible-migrations/img/tribe-asher.png"],
    "Territories: 12 Tribes of Israel & Neighbors||Tribe of Naphtali": ["/bible-migrations/img/tribe-naphtali.png"],
    "Territories: 12 Tribes of Israel & Neighbors||Tribe of Dan (Northern / Laish)": ["/bible-migrations/img/tribe-dan.png"],
    "Territories: 12 Tribes of Israel & Neighbors||Tribe of Zebulun": ["/bible-migrations/img/tribe-zebulun.png"],
    "Territories: 12 Tribes of Israel & Neighbors||Tribe of Issachar": ["/bible-migrations/img/tribe-issachar.png"],
    "Territories: 12 Tribes of Israel & Neighbors||East Manasseh (Bashan & Gilead)": ["/bible-migrations/img/tribe-manasseh.png"],
    "Territories: 12 Tribes of Israel & Neighbors||West Manasseh": ["/bible-migrations/img/tribe-manasseh.png"],
    "Territories: 12 Tribes of Israel & Neighbors||Tribe of Ephraim": ["/bible-migrations/img/tribe-ephraim.png"],
    "Territories: 12 Tribes of Israel & Neighbors||Tribe of Dan (Original Coastal Allotment)": ["/bible-migrations/img/tribe-dan.png"],
    "Territories: 12 Tribes of Israel & Neighbors||Tribe of Benjamin": ["/bible-migrations/img/tribe-benjamin.png"],
    "Territories: 12 Tribes of Israel & Neighbors||Tribe of Gad": ["/bible-migrations/img/tribe-gad.png"],
    "Territories: 12 Tribes of Israel & Neighbors||Tribe of Reuben": ["/bible-migrations/img/tribe-reuben.png"],
    "Territories: 12 Tribes of Israel & Neighbors||Tribe of Judah": ["/bible-migrations/img/tribe-judah.png"],
    "Territories: 12 Tribes of Israel & Neighbors||Tribe of Simeon": ["/bible-migrations/img/tribe-simeon.png"],
    "Territories: 12 Tribes of Israel & Neighbors||Philistia (Five Philistine Cities)": ["church-history-arch-philistine-ark.jpg"],
    "Territories: 12 Tribes of Israel & Neighbors||Phoenicia (Tyre & Sidon)": ["danite-phoenician-mediterranean-ships.jpg"],
    "Territories: 12 Tribes of Israel & Neighbors||Aram (Damascus)": ["intertest-damascus.jpg"],
    "Territories: 12 Tribes of Israel & Neighbors||Kingdom of Ammon": ["exodus-judges-ammon.jpg"],
    "Territories: 12 Tribes of Israel & Neighbors||Kingdom of Moab": ["church-history-arch-mesha.jpg"],
    "Territories: 12 Tribes of Israel & Neighbors||Kingdom of Edom": ["creation-patriarchs-edom.jpg"],
    "Territories: 12 Tribes of Israel & Neighbors||Amalek & Midian (Negev / Sinai Border)": ["creation-patriarchs-amalek.jpg"],
    "World Kingdoms: 1500–1050 BC||Ainu": ["intertest-ainu-ceremony.jpg"],
    "World Kingdoms: 1500–1050 BC||Aramean Kingdoms": ["intertest-damascus.jpg"],
    "World Kingdoms: 1500–1050 BC||Arameans": ["exodus-judges-arameans.jpg"],
    "World Kingdoms: 1500–1050 BC||Assyria": ["empire-assur-ziggurat-ruins.jpg"],
    "World Kingdoms: 1500–1050 BC||Austronesians": ["creation-patriarchs-austronesians.jpg"],
    "World Kingdoms: 1500–1050 BC||Babylonia": ["exodus-judges-kassite.jpg"],
    "World Kingdoms: 1500–1050 BC||Berbers": ["exodus-judges-berbers.jpg"],
    "World Kingdoms: 1500–1050 BC||Burmese": ["exodus-judges-burma.jpg"],
    "World Kingdoms: 1500–1050 BC||Canaan & Early Israel": ["creation-patriarchs-canaan.jpg"],
    "World Kingdoms: 1500–1050 BC||Celtiberians": ["exodus-judges-celtiberians.jpg"],
    "World Kingdoms: 1500–1050 BC||Chinchoros": ["creation-patriarchs-chinchorro.jpg"],
    "World Kingdoms: 1500–1050 BC||Chorrera": ["intertest-chorrera-figurine.jpg"],
    "World Kingdoms: 1500–1050 BC||Cimmerians": ["exodus-judges-cimmerians.jpg"],
    "World Kingdoms: 1500–1050 BC||Dravidians": ["intertest-adichanallur.jpg"],
    "World Kingdoms: 1500–1050 BC||El Paraiso": ["exodus-judges-el-paraiso.jpg"],
    "World Kingdoms: 1500–1050 BC||Elam": ["church-history-arch-elam.jpg"],
    "World Kingdoms: 1500–1050 BC||Greek City-States": ["church-history-arch-mycenae.jpg"],
    "World Kingdoms: 1500–1050 BC||Guanches": ["intertest-guanches.jpg"],
    "World Kingdoms: 1500–1050 BC||Hittites": ["creation-patriarchs-hittites.jpg"],
    "World Kingdoms: 1500–1050 BC||Illyrians": ["exodus-judges-illyrians.jpg"],
    "World Kingdoms: 1500–1050 BC||Jomon Japan": ["creation-patriarchs-jomon.jpg"],
    "World Kingdoms: 1500–1050 BC||Karasuk culture": ["exodus-judges-karasuk.jpg"],
    "World Kingdoms: 1500–1050 BC||Khoisan": ["intertest-san-rock-paintings.jpg"],
    "World Kingdoms: 1500–1050 BC||Kush": ["intertest-kush-meroe.jpg"],
    "World Kingdoms: 1500–1050 BC||New Kingdom Egypt": ["exodus-judges-new-kingdom.jpg"],
    "World Kingdoms: 1500–1050 BC||Northern European Bronze Age": ["exodus-judges-nordic.jpg"],
    "World Kingdoms: 1500–1050 BC||Olmec Civilization": ["exodus-judges-olmec.jpg"],
    "World Kingdoms: 1500–1050 BC||Paleo-Koreans": ["creation-patriarchs-korea.jpg"],
    "World Kingdoms: 1500–1050 BC||Pampas cultures": ["intertest-pampas-querandi.jpg"],
    "World Kingdoms: 1500–1050 BC||Phrygians": ["exodus-judges-phrygia.jpg"],
    "World Kingdoms: 1500–1050 BC||Poverty point culture": ["exodus-judges-poverty-point.jpg"],
    "World Kingdoms: 1500–1050 BC||Saami": ["intertest-saami-lavvu.jpg"],
    "World Kingdoms: 1500–1050 BC||Saba": ["intertest-saba-inscription.jpg"],
    "World Kingdoms: 1500–1050 BC||Shang Dynasty China": ["exodus-judges-shang.jpg"],
    "World Kingdoms: 1500–1050 BC||Thrace": ["life-jesus-odrysian.jpg"],
    "World Kingdoms: 1500–1050 BC||Tibetans": ["intertest-zhangzhung-kailash.jpg"],
    "World Kingdoms: 1500–1050 BC||Urartu": ["exodus-judges-urartu.jpg"],
    "World Kingdoms: 1500–1050 BC||Urnfield cultures": ["exodus-judges-urnfield.jpg"],
    "World Kingdoms: 1500–1050 BC||Vedic Aryans": ["exodus-judges-vedic.jpg"],
    "World Kingdoms: 1500–1050 BC||Wu": ["exodus-judges-wu.jpg"],
    "World Kingdoms: 1500–1050 BC||Zhou Dynasty": ["exodus-judges-zhou.jpg"],
    "Israel's Slavery & the 18th Dynasty Exodus (c. 1570–1446 BC)||Thebes — Ahmose & the Rise of the 18th Dynasty": ["creation-patriarchs-ahmos.jpg"],
    "Israel's Slavery & the 18th Dynasty Exodus (c. 1570–1446 BC)||Pithom — Store City Built by Israelite Slave Labor": ["exodus-judges-israel-in-egypt.jpg"],
    "Israel's Slavery & the 18th Dynasty Exodus (c. 1570–1446 BC)||Goshen — Israel Multiplies and Is Enslaved": ["creation-patriarchs-goshen.jpg"],
    "Israel's Slavery & the 18th Dynasty Exodus (c. 1570–1446 BC)||Hatshepsut — Pharaoh's Daughter & Moses' Upbringing": ["exodus-judges-finding-moses.jpg"],
    "Israel's Slavery & the 18th Dynasty Exodus (c. 1570–1446 BC)||Amenhotep II — The Pharaoh of the Exodus": ["exodus-judges-amenhotep.jpg"],
    "Israel's Slavery & the 18th Dynasty Exodus (c. 1570–1446 BC)||Giza Sphinx — Thutmose IV's Dream Stele": ["exodus-judges-dream-stele.jpg"],
    "Israel's Slavery & the 18th Dynasty Exodus (c. 1570–1446 BC)||18th Dynasty · New Kingdom Egypt (from 1570 BC)": ["exodus-judges-new-kingdom.jpg"],
    "Israel's Slavery & the 18th Dynasty Exodus (c. 1570–1446 BC)||Goshen · Israel enslaved (c. 1570–1446 BC)": ["exodus-judges-israel-in-egypt.jpg"],
    "Egypt, Hittites & the Judges World (c. 1400–1200 BC)||Egypt — A World Power about 1400 BC": ["exodus-judges-tutankhamun.jpg"],
    "Egypt, Hittites & the Judges World (c. 1400–1200 BC)||Mitanni — Egypt's Ally against the Hittites": ["exodus-judges-mitanni.jpg"],
    "Egypt, Hittites & the Judges World (c. 1400–1200 BC)||Babylon — The Kassite Dynasty": ["exodus-judges-kassite.jpg"],
    "Egypt, Hittites & the Judges World (c. 1400–1200 BC)||Hattusa — Capital of the Hittite Empire": ["creation-patriarchs-hittites.jpg"],
    "Egypt, Hittites & the Judges World (c. 1400–1200 BC)||Timnath-serah — Death of Joshua": ["exodus-judges-ebal.jpg"],
    "Egypt, Hittites & the Judges World (c. 1400–1200 BC)||Akhetaten (Amarna) — Akhenaten & the Amarna Letters": ["exodus-judges-amarna.jpg"],
    "Egypt, Hittites & the Judges World (c. 1400–1200 BC)||Byblos — Phoenician Pleas in the Amarna Letters": ["exodus-judges-byblos.jpg"],
    "Egypt, Hittites & the Judges World (c. 1400–1200 BC)||Beirut (Beruta) — Phoenician City of the Amarna Letters": ["exodus-judges-beirut.jpg"],
    "Egypt, Hittites & the Judges World (c. 1400–1200 BC)||Sidon — Phoenician City of the Amarna Letters": ["early-church-sidon.jpg"],
    "Egypt, Hittites & the Judges World (c. 1400–1200 BC)||Tyre — Phoenician City of the Amarna Letters": ["empire-tyre-causeway-ruins.jpg"],
    "Egypt, Hittites & the Judges World (c. 1400–1200 BC)||Canaan — The \"Apiru\" of the Amarna Letters": ["exodus-judges-apiru.jpg"],
    "Egypt, Hittites & the Judges World (c. 1400–1200 BC)||Kadesh — Ramesses II vs. the Hittites": ["exodus-judges-kadesh-battle.jpg"],
    "Egypt, Hittites & the Judges World (c. 1400–1200 BC)||Thebes — Merneptah's Israel Stele & the Sea Peoples": ["church-history-arch-merneptah.jpg"],
    "Egypt, Hittites & the Judges World (c. 1400–1200 BC)||Ashdod — Mycenaean Pottery & the Philistines": ["exodus-judges-philistine-pottery.jpg"],
    "Egypt, Hittites & the Judges World (c. 1400–1200 BC)||Gaza — Mycenaean Pottery & the Philistines": ["exodus-judges-gaza.jpg"],
    "Egypt, Hittites & the Judges World (c. 1400–1200 BC)||Egypt · New Kingdom (c. 1400 BC)": ["exodus-judges-new-kingdom.jpg"],
    "Egypt, Hittites & the Judges World (c. 1400–1200 BC)||Egyptian control in Canaan & Syria (c. 1400 BC)": ["exodus-judges-new-kingdom.jpg"],
    "Egypt, Hittites & the Judges World (c. 1400–1200 BC)||Mitanni (c. 1400 BC)": ["exodus-judges-mitanni.jpg"],
    "Egypt, Hittites & the Judges World (c. 1400–1200 BC)||Hittites · Anatolia (c. 1400 BC)": ["creation-patriarchs-hittites.jpg"],
    "Egypt, Hittites & the Judges World (c. 1400–1200 BC)||Hittite push south toward Kadesh (c. 1350 BC)": ["exodus-judges-kadesh-battle.jpg"],
    "Egypt, Hittites & the Judges World (c. 1400–1200 BC)||Kassite Babylon (c. 1595–1155 BC)": ["exodus-judges-kassite.jpg"],
    "42 Wilderness Stations (Numbers 33)||1. Rameses": ["exodus-judges-leaving-egypt.jpg"],
    "42 Wilderness Stations (Numbers 33)||2. Succoth": ["creation-patriarchs-goshen.jpg"],
    "42 Wilderness Stations (Numbers 33)||3. Etham": ["creation-patriarchs-shur.jpg"],
    "42 Wilderness Stations (Numbers 33)||4. Pi-hahiroth (before Baal-zephon)": ["parting-of-the-red-sea-exodus.jpg"],
    "42 Wilderness Stations (Numbers 33)||5. Marah": ["creation-patriarchs-marah.jpg"],
    "42 Wilderness Stations (Numbers 33)||6. Elim": ["exodus-judges-elim.jpg"],
    "42 Wilderness Stations (Numbers 33)||7. Encampment by the Red Sea": ["exodus-judges-suez.jpg"],
    "42 Wilderness Stations (Numbers 33)||8. Wilderness of Sin": ["manna-quail-wilderness-sin.jpg"],
    "42 Wilderness Stations (Numbers 33)||9. Dophkah": ["exodus-judges-serabit.jpg"],
    "42 Wilderness Stations (Numbers 33)||10. Alush": ["exodus-judges-wadi-feiran.jpg"],
    "42 Wilderness Stations (Numbers 33)||11. Rephidim": ["exodus-judges-water-rock.jpg"],
    "42 Wilderness Stations (Numbers 33)||12. Wilderness of Sinai": ["wilderness-tabernacle-camp-sinai.jpg"],
    "42 Wilderness Stations (Numbers 33)||13. Kibroth-hattaavah": ["exodus-judges-sinai-south.jpg"],
    "42 Wilderness Stations (Numbers 33)||14. Hazeroth": ["exodus-judges-sinai-camp.jpg"],
    "42 Wilderness Stations (Numbers 33)||15. Rithmah": ["exodus-judges-paran.jpg"],
    "42 Wilderness Stations (Numbers 33)||16. Rimmon-perez": ["exodus-judges-negev-wadi.jpg"],
    "42 Wilderness Stations (Numbers 33)||17. Libnah": ["exodus-judges-ramon.jpg"],
    "42 Wilderness Stations (Numbers 33)||18. Rissah": ["exodus-judges-paran.jpg"],
    "42 Wilderness Stations (Numbers 33)||19. Kehelathah": ["exodus-judges-negev-acacia.jpg"],
    "42 Wilderness Stations (Numbers 33)||20. Mount Shepher": ["exodus-judges-ramon.jpg"],
    "42 Wilderness Stations (Numbers 33)||21. Haradah": ["creation-patriarchs-negev.jpg"],
    "42 Wilderness Stations (Numbers 33)||22. Makheloth": ["exodus-judges-paran.jpg"],
    "42 Wilderness Stations (Numbers 33)||23. Tahath": ["exodus-judges-negev-wadi.jpg"],
    "42 Wilderness Stations (Numbers 33)||24. Terah": ["exodus-judges-negev-acacia.jpg"],
    "42 Wilderness Stations (Numbers 33)||25. Mithkah": ["creation-patriarchs-negev.jpg"],
    "42 Wilderness Stations (Numbers 33)||26. Hashmonah": ["exodus-judges-zin.jpg"],
    "42 Wilderness Stations (Numbers 33)||27. Moseroth": ["exodus-judges-arabah.jpg"],
    "42 Wilderness Stations (Numbers 33)||28. Bene-jaakan": ["exodus-judges-timna.jpg"],
    "42 Wilderness Stations (Numbers 33)||29. Hor-haggidgad": ["exodus-judges-timna.jpg"],
    "42 Wilderness Stations (Numbers 33)||30. Jotbathah": ["exodus-judges-yotvata.jpg"],
    "42 Wilderness Stations (Numbers 33)||31. Abronah": ["exodus-judges-arabah.jpg"],
    "42 Wilderness Stations (Numbers 33)||32. Ezion-geber": ["exodus-judges-aqaba.jpg"],
    "42 Wilderness Stations (Numbers 33)||33. Kadesh (Wilderness of Zin)": ["exodus-judges-zin.jpg"],
    "42 Wilderness Stations (Numbers 33)||34. Mount Hor": ["exodus-judges-mount-hor.jpg"],
    "42 Wilderness Stations (Numbers 33)||35. Zalmonah": ["exodus-judges-dana.jpg"],
    "42 Wilderness Stations (Numbers 33)||36. Punon": ["exodus-judges-dana.jpg"],
    "42 Wilderness Stations (Numbers 33)||37. Oboth": ["exodus-judges-tafila.jpg"],
    "42 Wilderness Stations (Numbers 33)||38. Iye-abarim": ["exodus-judges-zered.jpg"],
    "42 Wilderness Stations (Numbers 33)||39. Dibon-gad": ["exodus-judges-dibon.jpg"],
    "42 Wilderness Stations (Numbers 33)||40. Almon-diblathaim": ["exodus-judges-madaba.jpg"],
    "42 Wilderness Stations (Numbers 33)||41. Mountains of Abarim (before Nebo)": ["exodus-judges-nebo.jpg"],
    "42 Wilderness Stations (Numbers 33)||42. Plains of Moab (Beth-jeshimoth to Abel-shittim)": ["exodus-judges-jordan-valley.jpg"],
    "Samson & the Philistines (c. 1075–1055 BC)||1. Zorah (Birth & Nazirite Vow)": ["exodus-judges-samson-birth.jpg"],
    "Samson & the Philistines (c. 1075–1055 BC)||2. Timnah (The Lion & Wedding Riddle)": ["exodus-judges-samson-lion.jpg"],
    "Samson & the Philistines (c. 1075–1055 BC)||3. Ashkelon (30 Philistines)": ["exodus-judges-samson-ashkelon.jpg"],
    "Samson & the Philistines (c. 1075–1055 BC)||4. Fields of Timnah (300 Foxes)": ["exodus-judges-foxes.jpg"],
    "Samson & the Philistines (c. 1075–1055 BC)||5. Cleft of the Rock of Etam": ["exodus-judges-samson-etam.jpg"],
    "Samson & the Philistines (c. 1075–1055 BC)||6. Lehi / Ramath-lehi (Jawbone Victory)": ["exodus-judges-samson-jawbone.jpg"],
    "Samson & the Philistines (c. 1075–1055 BC)||7. Gaza (City Gates Carried Off)": ["exodus-judges-samson-gates2.jpg"],
    "Samson & the Philistines (c. 1075–1055 BC)||8. Hill Facing Hebron": ["exodus-judges-samson-gates.jpg"],
    "Samson & the Philistines (c. 1075–1055 BC)||9. Valley of Sorek (Delilah)": ["exodus-judges-delilah.jpg"],
    "Samson & the Philistines (c. 1075–1055 BC)||10. Gaza Prison & Temple of Dagon": ["samson-temple-dagon.jpg"],
    "Samson & the Philistines (c. 1075–1055 BC)||11. Burial Between Zorah and Eshtaol": ["exodus-judges-samson-death.jpg"],
    "Proposed Exodus Routes & Mount Sinai Locations (c. 1446 BC)||Traditional Southern Route (Jabal Musa)": ["exodus-judges-sinai-mountain.jpg"],
    "Proposed Exodus Routes & Mount Sinai Locations (c. 1446 BC)||BibleMapper / 11-Day Route (Deut 1:2 → Gebel Khashm et-Tarif)": ["exodus-judges-sinai-camp.jpg"],
    "Proposed Exodus Routes & Mount Sinai Locations (c. 1446 BC)||Northern Route (Lake Sirbonis / Bardawil)": ["exodus-judges-bardawil.jpg"],
    "Proposed Exodus Routes & Mount Sinai Locations (c. 1446 BC)||Central Sinai Route (Bitter Lakes → Central Plateau)": ["exodus-judges-paran.jpg"],
    "Proposed Exodus Routes & Mount Sinai Locations (c. 1446 BC)||Midian / Saudi Route (Gulf of Aqaba → Jabal al-Lawz)": ["exodus-judges-lawz.jpg"],
    "Proposed Exodus Routes & Mount Sinai Locations (c. 1446 BC)||Post-Sinai Wilderness Phase (Mount Sinai → Kadesh-barnea → Abel-shittim)": ["exodus-judges-zin.jpg"],
    "Proposed Exodus Routes & Mount Sinai Locations (c. 1446 BC)||Jabal Musa (Traditional Sinai)": ["exodus-judges-sinai-mountain.jpg"],
    "Proposed Exodus Routes & Mount Sinai Locations (c. 1446 BC)||Gebel Khashm et-Tarif (11-Day Candidate)": ["exodus-judges-paran.jpg"],
    "Proposed Exodus Routes & Mount Sinai Locations (c. 1446 BC)||Jabal al-Lawz (Midian / Arabia)": ["exodus-judges-lawz.jpg"],
    "Proposed Exodus Routes & Mount Sinai Locations (c. 1446 BC)||Har Karkom (Negev)": ["exodus-judges-karkom.jpg"],
    "Proposed Exodus Routes & Mount Sinai Locations (c. 1446 BC)||Jebel Sin Bishar (Western Sinai)": ["exodus-judges-serabit.jpg"],
    "Proposed Exodus Routes & Mount Sinai Locations (c. 1446 BC)||Jebel Serbal (Wadi Feiran)": ["exodus-judges-serbal.jpg"],
    "Proposed Exodus Routes & Mount Sinai Locations (c. 1446 BC)||Ras es Safsafeh (Plain of er-Raha)": ["mount-sinai-ten-commandments.jpg"],
    "Proposed Exodus Routes & Mount Sinai Locations (c. 1446 BC)||Lake Sirbonis / Bardawil": ["exodus-judges-bardawil.jpg"],
    "Proposed Exodus Routes & Mount Sinai Locations (c. 1446 BC)||Bitter Lakes / Lake Timsah": ["exodus-judges-bitter-lakes.jpg"],
    "Proposed Exodus Routes & Mount Sinai Locations (c. 1446 BC)||Gulf of Suez (Northern Arm)": ["exodus-judges-suez.jpg"],
    "Proposed Exodus Routes & Mount Sinai Locations (c. 1446 BC)||Gulf of Aqaba (Nuweiba)": ["exodus-judges-nuweiba.jpg"],
    "Proposed Exodus Routes & Mount Sinai Locations (c. 1446 BC)||Day Day 1 (Abib 14) — Passover Lamb Slain in Goshen": ["passover-egypt-night.jpg"],
    "Proposed Exodus Routes & Mount Sinai Locations (c. 1446 BC)||Day Day 2 (Abib 15) — Departure from Rameses with a High Hand": ["exodus-judges-leaving-egypt.jpg"],
    "Proposed Exodus Routes & Mount Sinai Locations (c. 1446 BC)||Day Days 3–7 — Succoth → Etham → Pi-hahiroth & Red Sea Crossing": ["red-sea-crossing.jpg"],
    "Proposed Exodus Routes & Mount Sinai Locations (c. 1446 BC)||Day Day 31 (Month 2, Day 15) — Wilderness of Sin — Quail & Manna Begin": ["manna-quail-wilderness-sin.jpg"],
    "Proposed Exodus Routes & Mount Sinai Locations (c. 1446 BC)||Day Days 35–44 — Rephidim — Water from Rock & Battle with Amalek": ["exodus-judges-water-rock.jpg"],
    "Proposed Exodus Routes & Mount Sinai Locations (c. 1446 BC)||Day Day 45–60 (Month 3) — Arrival at Mount Sinai & Giving of the Law": ["ten-commandments-mount-sinai.jpg"],
    "Proposed Exodus Routes & Mount Sinai Locations (c. 1446 BC)||Day Year 2 (11 Days from Horeb) — Way of Mount Seir to Kadesh-barnea": ["creation-patriarchs-edom.jpg"],
    "48 Levitical Cities & 6 Cities of Refuge (c. 1400 BC)||Hebron": ["exodus-judges-hebron.jpg"],
    "48 Levitical Cities & 6 Cities of Refuge (c. 1400 BC)||Libnah": ["exodus-judges-libnah.jpg"],
    "48 Levitical Cities & 6 Cities of Refuge (c. 1400 BC)||Jattir": ["exodus-judges-yattir.jpg"],
    "48 Levitical Cities & 6 Cities of Refuge (c. 1400 BC)||Eshtemoa": ["exodus-judges-judea.jpg"],
    "48 Levitical Cities & 6 Cities of Refuge (c. 1400 BC)||Holon": ["exodus-judges-judea.jpg"],
    "48 Levitical Cities & 6 Cities of Refuge (c. 1400 BC)||Debir": ["exodus-judges-yattir.jpg"],
    "48 Levitical Cities & 6 Cities of Refuge (c. 1400 BC)||Ain (Ashan)": ["creation-patriarchs-beersheba.jpg"],
    "48 Levitical Cities & 6 Cities of Refuge (c. 1400 BC)||Juttah": ["life-jesus-judean-hills.jpg"],
    "48 Levitical Cities & 6 Cities of Refuge (c. 1400 BC)||Beth-shemesh": ["exodus-judges-ark-return.jpg"],
    "48 Levitical Cities & 6 Cities of Refuge (c. 1400 BC)||Gibeon": ["exodus-judges-gibeon.jpg"],
    "48 Levitical Cities & 6 Cities of Refuge (c. 1400 BC)||Geba": ["exodus-judges-geba.jpg"],
    "48 Levitical Cities & 6 Cities of Refuge (c. 1400 BC)||Anathoth": ["exodus-judges-anathoth.jpg"],
    "48 Levitical Cities & 6 Cities of Refuge (c. 1400 BC)||Almon": ["life-jesus-judean-hills.jpg"],
    "48 Levitical Cities & 6 Cities of Refuge (c. 1400 BC)||Shechem": ["creation-patriarchs-shechem.jpg"],
    "48 Levitical Cities & 6 Cities of Refuge (c. 1400 BC)||Gezer": ["exodus-judges-gezer.jpg"],
    "48 Levitical Cities & 6 Cities of Refuge (c. 1400 BC)||Kibzaim": ["deborah-palm-tree-ephraim.jpg"],
    "48 Levitical Cities & 6 Cities of Refuge (c. 1400 BC)||Beth-horon": ["judas-maccabeus-beth-horon-166bc.jpg"],
    "48 Levitical Cities & 6 Cities of Refuge (c. 1400 BC)||Eltekeh": ["exodus-judges-ekron.jpg"],
    "48 Levitical Cities & 6 Cities of Refuge (c. 1400 BC)||Gibbethon": ["exodus-judges-shephelah.jpg"],
    "48 Levitical Cities & 6 Cities of Refuge (c. 1400 BC)||Aijalon": ["exodus-judges-aijalon.jpg"],
    "48 Levitical Cities & 6 Cities of Refuge (c. 1400 BC)||Gath-rimmon (Dan)": ["exodus-judges-sharon.jpg"],
    "48 Levitical Cities & 6 Cities of Refuge (c. 1400 BC)||Taanach": ["exodus-judges-taanach.jpg"],
    "48 Levitical Cities & 6 Cities of Refuge (c. 1400 BC)||Gath-rimmon / Ibleam": ["exodus-judges-samaria.jpg"],
    "48 Levitical Cities & 6 Cities of Refuge (c. 1400 BC)||Golan": ["exodus-judges-golan.jpg"],
    "48 Levitical Cities & 6 Cities of Refuge (c. 1400 BC)||Beeshterah (Ashtaroth)": ["exodus-judges-jezreel.jpg"],
    "48 Levitical Cities & 6 Cities of Refuge (c. 1400 BC)||Kishon": ["deborah-barak-kishon-river.jpg"],
    "48 Levitical Cities & 6 Cities of Refuge (c. 1400 BC)||Dabareh (Daberath)": ["exodus-judges-daberath.jpg"],
    "48 Levitical Cities & 6 Cities of Refuge (c. 1400 BC)||Jarmuth (Issachar)": ["exodus-judges-jezreel.jpg"],
    "48 Levitical Cities & 6 Cities of Refuge (c. 1400 BC)||En-gannim": ["exodus-judges-moreh.jpg"],
    "48 Levitical Cities & 6 Cities of Refuge (c. 1400 BC)||Mishal": ["exodus-judges-achziv.jpg"],
    "48 Levitical Cities & 6 Cities of Refuge (c. 1400 BC)||Abdon": ["exodus-judges-upper-galilee.jpg"],
    "48 Levitical Cities & 6 Cities of Refuge (c. 1400 BC)||Helkath": ["exodus-judges-achziv.jpg"],
    "48 Levitical Cities & 6 Cities of Refuge (c. 1400 BC)||Rehob": ["danite-phoenician-mediterranean-ships.jpg"],
    "48 Levitical Cities & 6 Cities of Refuge (c. 1400 BC)||Kedesh in Galilee": ["exodus-judges-kedesh.jpg"],
    "48 Levitical Cities & 6 Cities of Refuge (c. 1400 BC)||Hammoth-dor": ["life-jesus-galilee-landscape.jpg"],
    "48 Levitical Cities & 6 Cities of Refuge (c. 1400 BC)||Kartan": ["exodus-judges-upper-galilee.jpg"],
    "48 Levitical Cities & 6 Cities of Refuge (c. 1400 BC)||Jokneam": ["exodus-judges-jokneam.jpg"],
    "48 Levitical Cities & 6 Cities of Refuge (c. 1400 BC)||Kartah": ["exodus-judges-jezreel.jpg"],
    "48 Levitical Cities & 6 Cities of Refuge (c. 1400 BC)||Dimnah": ["life-jesus-mount-tabor.jpg"],
    "48 Levitical Cities & 6 Cities of Refuge (c. 1400 BC)||Nahalal": ["exodus-judges-jezreel.jpg"],
    "48 Levitical Cities & 6 Cities of Refuge (c. 1400 BC)||Bezer": ["exodus-judges-madaba.jpg"],
    "48 Levitical Cities & 6 Cities of Refuge (c. 1400 BC)||Jahazah": ["exodus-judges-dibon.jpg"],
    "48 Levitical Cities & 6 Cities of Refuge (c. 1400 BC)||Kedemoth": ["exodus-judges-dibon.jpg"],
    "48 Levitical Cities & 6 Cities of Refuge (c. 1400 BC)||Mephaath": ["exodus-judges-mephaath.jpg"],
    "48 Levitical Cities & 6 Cities of Refuge (c. 1400 BC)||Ramoth-gilead": ["exodus-judges-gilead.jpg"],
    "48 Levitical Cities & 6 Cities of Refuge (c. 1400 BC)||Mahanaim": ["creation-patriarchs-mahanaim.jpg"],
    "48 Levitical Cities & 6 Cities of Refuge (c. 1400 BC)||Heshbon": ["exodus-judges-heshbon.jpg"],
    "48 Levitical Cities & 6 Cities of Refuge (c. 1400 BC)||Jazer": ["exodus-judges-jabbok.jpg"],
  });

  // GS-348: Website View pictures for the United Kingdom and Divided Kingdom & Exile.
  Object.assign(AUTO_SELECTED, {
    "Kings Saul, David & Solomon||Gibeah of Saul": ["exodus-judges-gibeah.jpg"],
    "Kings Saul, David & Solomon||Jabesh-gilead": ["kingdoms-jabesh.jpg"],
    "Kings Saul, David & Solomon||Michmash": ["church-history-arch-michmash.jpg"],
    "Kings Saul, David & Solomon||Nob": ["kingdoms-nob.jpg"],
    "Kings Saul, David & Solomon||Gath": ["exodus-judges-gath.jpg"],
    "Kings Saul, David & Solomon||Keilah": ["exodus-judges-shephelah.jpg"],
    "Kings Saul, David & Solomon||Ziklag": ["kingdoms-ziklag.jpg"],
    "Kings Saul, David & Solomon||Mount Gilboa": ["kingdoms-gilboa.jpg"],
    "Kings Saul, David & Solomon||Hebron": ["kingdoms-hebron-david.jpg"],
    "Kings Saul, David & Solomon||Kiriath-jearim": ["exodus-judges-kiriath.jpg"],
    "Kings Saul, David & Solomon||Rabbah (Ammon)": ["exodus-judges-amman.jpg"],
    "Kings Saul, David & Solomon||Damascus": ["exodus-judges-arameans.jpg"],
    "Kings Saul, David & Solomon||Hazor": ["kingdoms-hazor.jpg"],
    "Kings Saul, David & Solomon||Megiddo": ["church-history-arch-megiddo-gate.jpg"],
    "Kings Saul, David & Solomon||Gezer": ["exodus-judges-gezer.jpg"],
    "Kings Saul, David & Solomon||Beth-shemesh (Solomon's district)": ["exodus-judges-ark-return.jpg"],
    "Kings Saul, David & Solomon||Taanach": ["exodus-judges-taanach.jpg"],
    "Kings Saul, David & Solomon||Ezion-geber": ["exodus-judges-aqaba.jpg"],
    "Biblical Battles & Philistine Wars||Vale of Siddim (Battle of the Nine Kings)": ["creation-patriarchs-siddim.jpg"],
    "Biblical Battles & Philistine Wars||Jericho & Ai (Conquest Battles)": ["jericho-walls-falling.jpg"],
    "Biblical Battles & Philistine Wars||Gibeon & Valley of Aijalon": ["joshua-sun-stand-still-gibeon.jpg"],
    "Biblical Battles & Philistine Wars||Megiddo & Kishon River": ["deborah-barak-kishon-river.jpg"],
    "Biblical Battles & Philistine Wars||Aphek & Ebenezer (Capture of the Ark)": ["church-history-arch-philistine-ark.jpg"],
    "Biblical Battles & Philistine Wars||Michmash (Jonathan's Raid)": ["church-history-arch-michmash.jpg"],
    "Biblical Battles & Philistine Wars||Mount Gilboa (Death of Saul & Jonathan)": ["kingdoms-gilboa.jpg"],
    "Biblical Battles & Philistine Wars||Valley of Rephaim (David Defeats Philistines)": ["kingdoms-rephaim.jpg"],
    "Biblical Battles & Philistine Wars||Ekron (Philistine City)": ["exodus-judges-ekron.jpg"],
    "Biblical Battles & Philistine Wars||Gath (Philistine Royal City)": ["exodus-judges-gath.jpg"],
    "Biblical Battles & Philistine Wars||Ashdod (Philistine City)": ["exodus-judges-dagon.jpg"],
    "Biblical Battles & Philistine Wars||Ashkelon (Philistine Coastal City)": ["exodus-judges-samson-ashkelon.jpg"],
    "Biblical Battles & Philistine Wars||Gaza (Philistine Stronghold)": ["exodus-judges-gaza.jpg"],
    "Biblical Battles & Philistine Wars||Zobah & Damascus (David's Aramean Victories)": ["exodus-judges-arameans.jpg"],
    "Biblical Burial Sites & Tombs||Cave of Machpelah (Hebron)": ["kingdoms-machpelah.jpg"],
    "Biblical Burial Sites & Tombs||Rachel's Tomb (near Bethlehem)": ["creation-patriarchs-rachel-tomb.jpg"],
    "Biblical Burial Sites & Tombs||Mount Hor (Aaron's Burial)": ["exodus-judges-mount-hor.jpg"],
    "Biblical Burial Sites & Tombs||Mount Nebo (Moses's Burial)": ["exodus-judges-nebo.jpg"],
    "Biblical Burial Sites & Tombs||Joseph's Tomb (Shechem)": ["creation-patriarchs-joseph-dies.jpg"],
    "Biblical Burial Sites & Tombs||Timnath-serah (Joshua's Tomb)": ["kingdoms-joshua-tomb.jpg"],
    "Biblical Burial Sites & Tombs||Ramah (Samuel's Burial)": ["kingdoms-samuel-tomb.jpg"],
    "Biblical Burial Sites & Tombs||Jabesh-gilead & Zela (Saul & Jonathan)": ["kingdoms-jabesh.jpg"],
    "Biblical Burial Sites & Tombs||City of David (Tomb of David & Kings of Judah)": ["kingdoms-david-tomb.jpg"],
    "Biblical Burial Sites & Tombs||Samaria (Tombs of the Kings of Israel)": ["intertest-samaria-ostraca.jpg"],
    "Biblical Burial Sites & Tombs||Jerusalem (Joseph of Arimathea's Tomb)": ["empty-tomb-resurrection-morning.jpg"],
    "Territories: United Kingdom & Neighbors||Solomon's Sphere of Influence / Tributary Zone": ["queen-of-sheba-solomon-jerusalem.jpg"],
    "Territories: United Kingdom & Neighbors||United Kingdom of Israel (Saul, David & Solomon)": ["solomons-temple-dedication-jerusalem.jpg"],
    "Territories: United Kingdom & Neighbors||Philistia": ["exodus-judges-philistine-pottery.jpg"],
    "Territories: United Kingdom & Neighbors||Phoenicia (King Hiram of Tyre)": ["danite-phoenician-mediterranean-ships.jpg"],
    "Territories: United Kingdom & Neighbors||Aram-Damascus": ["exodus-judges-arameans.jpg"],
    "Territories: United Kingdom & Neighbors||Ammon": ["exodus-judges-ammon.jpg"],
    "Territories: United Kingdom & Neighbors||Moab": ["exodus-judges-moab.jpg"],
    "Territories: United Kingdom & Neighbors||Edom": ["creation-patriarchs-edom.jpg"],
    "World Kingdoms: 1050–930 BC||Ainu": ["intertest-ainu-ceremony.jpg"],
    "World Kingdoms: 1050–930 BC||Aramean Kingdoms": ["exodus-judges-arameans.jpg"],
    "World Kingdoms: 1050–930 BC||Arameans": ["exodus-judges-arameans.jpg"],
    "World Kingdoms: 1050–930 BC||Assyria": ["empire-assur-ziggurat-ruins.jpg"],
    "World Kingdoms: 1050–930 BC||Austronesians": ["creation-patriarchs-austronesians.jpg"],
    "World Kingdoms: 1050–930 BC||Babylonia": ["intertest-euphrates-babylonia.jpg"],
    "World Kingdoms: 1050–930 BC||Berbers": ["exodus-judges-berbers.jpg"],
    "World Kingdoms: 1050–930 BC||Burmese": ["exodus-judges-burma.jpg"],
    "World Kingdoms: 1050–930 BC||Celtiberians": ["exodus-judges-celtiberians.jpg"],
    "World Kingdoms: 1050–930 BC||Chavin Culture": ["intertest-chavin-vessel.jpg"],
    "World Kingdoms: 1050–930 BC||Chinchoros": ["creation-patriarchs-chinchorro.jpg"],
    "World Kingdoms: 1050–930 BC||Chorrera": ["intertest-chorrera-figurine.jpg"],
    "World Kingdoms: 1050–930 BC||Cimmerians": ["exodus-judges-cimmerians.jpg"],
    "World Kingdoms: 1050–930 BC||Dravidians": ["intertest-adichanallur.jpg"],
    "World Kingdoms: 1050–930 BC||Egypt (Third Intermediate)": ["kingdoms-egypt3.jpg"],
    "World Kingdoms: 1050–930 BC||El Paraiso": ["exodus-judges-el-paraiso.jpg"],
    "World Kingdoms: 1050–930 BC||Elam": ["church-history-arch-elam.jpg"],
    "World Kingdoms: 1050–930 BC||Gandhara grave culture": ["kingdoms-gandhara.jpg"],
    "World Kingdoms: 1050–930 BC||Greek City-States": ["kingdoms-greece.jpg"],
    "World Kingdoms: 1050–930 BC||Guanches": ["intertest-guanches.jpg"],
    "World Kingdoms: 1050–930 BC||Hittites": ["creation-patriarchs-hittites.jpg"],
    "World Kingdoms: 1050–930 BC||Illyrians": ["exodus-judges-illyrians.jpg"],
    "World Kingdoms: 1050–930 BC||Jomon Japan": ["creation-patriarchs-jomon.jpg"],
    "World Kingdoms: 1050–930 BC||Karasuk culture": ["exodus-judges-karasuk.jpg"],
    "World Kingdoms: 1050–930 BC||Khoisan": ["intertest-san-rock-paintings.jpg"],
    "World Kingdoms: 1050–930 BC||Kingdom of David and Solomon": ["solomon-wisdom-judgment-court.jpg"],
    "World Kingdoms: 1050–930 BC||Kush": ["intertest-kush-meroe.jpg"],
    "World Kingdoms: 1050–930 BC||Northern European Bronze Age": ["exodus-judges-nordic.jpg"],
    "World Kingdoms: 1050–930 BC||Olmec Civilization": ["exodus-judges-olmec.jpg"],
    "World Kingdoms: 1050–930 BC||Paleo-Koreans": ["creation-patriarchs-korea.jpg"],
    "World Kingdoms: 1050–930 BC||Pampas cultures": ["intertest-pampas-querandi.jpg"],
    "World Kingdoms: 1050–930 BC||Phrygians": ["exodus-judges-phrygia.jpg"],
    "World Kingdoms: 1050–930 BC||Saami": ["intertest-saami-lavvu.jpg"],
    "World Kingdoms: 1050–930 BC||Saba": ["intertest-saba-inscription.jpg"],
    "World Kingdoms: 1050–930 BC||Thrace": ["life-jesus-odrysian.jpg"],
    "World Kingdoms: 1050–930 BC||Tibetans": ["intertest-zhangzhung-kailash.jpg"],
    "World Kingdoms: 1050–930 BC||Urartu": ["exodus-judges-urartu.jpg"],
    "World Kingdoms: 1050–930 BC||Urnfield cultures": ["exodus-judges-urnfield.jpg"],
    "World Kingdoms: 1050–930 BC||Vedic Aryans": ["exodus-judges-vedic.jpg"],
    "World Kingdoms: 1050–930 BC||Wu": ["exodus-judges-wu.jpg"],
    "World Kingdoms: 1050–930 BC||Zhou Dynasty": ["exodus-judges-zhou.jpg"],
    "World Kingdoms: 1050–930 BC||Zhou Dynasty China": ["exodus-judges-zhou.jpg"],
    "David Fleeing Saul (c. 1020–1010 BC)||1. Gibeah of Saul (Escape by Window)": ["kingdoms-michal.jpg"],
    "David Fleeing Saul (c. 1020–1010 BC)||2. Naioth in Ramah (Samuel)": ["kingdoms-naioth.jpg"],
    "David Fleeing Saul (c. 1020–1010 BC)||3. Nob (Showbread & Goliath's Sword)": ["kingdoms-nob.jpg"],
    "David Fleeing Saul (c. 1020–1010 BC)||4. Gath (King Achish)": ["exodus-judges-gath.jpg"],
    "David Fleeing Saul (c. 1020–1010 BC)||6. Mizpeh of Moab": ["exodus-judges-moab.jpg"],
    "David Fleeing Saul (c. 1020–1010 BC)||7. Forest of Hereth": ["exodus-judges-judea.jpg"],
    "David Fleeing Saul (c. 1020–1010 BC)||8. Keilah (Rescued from Philistines)": ["exodus-judges-shephelah.jpg"],
    "David Fleeing Saul (c. 1020–1010 BC)||9. Wilderness of Ziph (Horesh)": ["kingdoms-ziph.jpg"],
    "David Fleeing Saul (c. 1020–1010 BC)||10. Wilderness of Maon (Rock of Escape)": ["kingdoms-maon.jpg"],
    "David Fleeing Saul (c. 1020–1010 BC)||11. En-gedi (Saul Spared in Cave)": ["david-hiding-en-gedi-caves.jpg"],
    "David Fleeing Saul (c. 1020–1010 BC)||12. Carmel & Maon (Nabal & Abigail)": ["kingdoms-abigail.jpg"],
    "David Fleeing Saul (c. 1020–1010 BC)||13. Hill of Hachilah (Spear & Water Jar)": ["kingdoms-hachilah.jpg"],
    "David Fleeing Saul (c. 1020–1010 BC)||14. Ziklag (16 Months in Philistia)": ["kingdoms-ziklag.jpg"],
    "David Fleeing Saul (c. 1020–1010 BC)||15. Aphek (Dismissed Before Gilboa)": ["kingdoms-aphek.jpg"],
    "David Fleeing Saul (c. 1020–1010 BC)||16. Hebron (Anointed King of Judah)": ["kingdoms-hebron-david.jpg"],
    "Solomon's 12 Districts & Fortified Cities (c. 970–930 BC)||District 1: Mount Ephraim (Ben-hur)": ["deborah-palm-tree-ephraim.jpg"],
    "Solomon's 12 Districts & Fortified Cities (c. 970–930 BC)||District 2: Makaz, Shaalbim & Beth-shemesh (Ben-dekar)": ["exodus-judges-ark-return.jpg"],
    "Solomon's 12 Districts & Fortified Cities (c. 970–930 BC)||District 3: Aruboth, Sochoh & Hepher (Ben-hesed)": ["kingdoms-sochoh.jpg"],
    "Solomon's 12 Districts & Fortified Cities (c. 970–930 BC)||District 4: Region of Dor (Ben-abinadab)": ["kingdoms-dor.jpg"],
    "Solomon's 12 Districts & Fortified Cities (c. 970–930 BC)||District 5: Taanach, Megiddo & Beth-shean (Baana)": ["exodus-judges-taanach.jpg"],
    "Solomon's 12 Districts & Fortified Cities (c. 970–930 BC)||District 6: Ramoth-gilead & Bashan (Ben-geber)": ["exodus-judges-golan.jpg"],
    "Solomon's 12 Districts & Fortified Cities (c. 970–930 BC)||District 7: Mahanaim (Ahinadab)": ["creation-patriarchs-mahanaim.jpg"],
    "Solomon's 12 Districts & Fortified Cities (c. 970–930 BC)||District 8: Naphtali (Ahimaaz)": ["exodus-judges-upper-galilee.jpg"],
    "Solomon's 12 Districts & Fortified Cities (c. 970–930 BC)||District 9: Asher & Aloth (Baanah)": ["exodus-judges-achziv.jpg"],
    "Solomon's 12 Districts & Fortified Cities (c. 970–930 BC)||District 10: Issachar (Jehoshaphat)": ["exodus-judges-daberath.jpg"],
    "Solomon's 12 Districts & Fortified Cities (c. 970–930 BC)||District 11: Benjamin (Shimei)": ["exodus-judges-geba.jpg"],
    "Solomon's 12 Districts & Fortified Cities (c. 970–930 BC)||District 12: Gilead / Sihon & Og (Geber)": ["exodus-judges-gilead.jpg"],
    "Solomon's 12 Districts & Fortified Cities (c. 970–930 BC)||Hazor (Fortified Chariot City)": ["kingdoms-hazor.jpg"],
    "Solomon's 12 Districts & Fortified Cities (c. 970–930 BC)||Megiddo (Fortified Chariot City)": ["church-history-arch-megiddo-gate.jpg"],
    "Solomon's 12 Districts & Fortified Cities (c. 970–930 BC)||Gezer (Fortified Chariot City)": ["exodus-judges-gezer.jpg"],
    "Solomon's 12 Districts & Fortified Cities (c. 970–930 BC)||Lower Beth-horon": ["judas-maccabeus-beth-horon-166bc.jpg"],
    "Solomon's 12 Districts & Fortified Cities (c. 970–930 BC)||Baalath": ["exodus-judges-shephelah.jpg"],
    "Solomon's 12 Districts & Fortified Cities (c. 970–930 BC)||Tamar (Negev Wilderness)": ["kingdoms-tamar.jpg"],
    "The Life of David & United Kingdom (c. 1040–930 BC)||Gibeah & Nob — Saul's Court, Jonathan's Covenant & the Showbread": ["kingdoms-nob.jpg"],
    "The Life of David & United Kingdom (c. 1040–930 BC)||Ziklag (Philistine Territory) — Exile Among the Philistines & the Amalekite Raid": ["kingdoms-ziklag.jpg"],
    "The Life of David & United Kingdom (c. 1040–930 BC)||Mount Gilboa — Death of Saul and Jonathan": ["kingdoms-gilboa.jpg"],
    "The Life of David & United Kingdom (c. 1040–930 BC)||Hebron — David Crowned King of Judah for Seven and a Half Years": ["kingdoms-hebron-david.jpg"],
    "The Life of David & United Kingdom (c. 1040–930 BC)||Rabbah (Ammon) & Jerusalem — Bathsheba, Nathan's Rebuke & Psalm 51": ["kingdoms-nathan.jpg"],
    "The Life of David & United Kingdom (c. 1040–930 BC)||Mahanaim & the Wood of Ephraim — Absalom's Rebellion": ["kingdoms-absalom.jpg"],
    "The Life of David & United Kingdom (c. 1040–930 BC)||Threshing Floor of Araunah (Mount Moriah) — David Purchases the Future Temple Site": ["kingdoms-araunah.jpg"],
    "The Life of David & United Kingdom (c. 1040–930 BC)||Gihon Spring — Solomon Anointed King & David's Final Charge": ["kingdoms-gihon.jpg"],
    "The Life of David & United Kingdom (c. 1040–930 BC)||Tyre & Lebanon (Hiram's Cedar Route) — Phoenician Alliance & Timber Supply": ["exodus-judges-lebanon.jpg"],
    "The Life of David & United Kingdom (c. 1040–930 BC)||Tel Dan (Northern Israel) — Tel Dan Stele, “House of David” Inscription": ["church-history-arch-tel-dan.jpg"],
    "Elijah, Elisha & Prophets||Tishbe in Gilead": ["exodus-judges-gilead.jpg"],
    "Elijah, Elisha & Prophets||Zarephath": ["kingdoms-zarephath.jpg"],
    "Elijah, Elisha & Prophets||Jezreel": ["kingdoms-naboth.jpg"],
    "Elijah, Elisha & Prophets||Beersheba": ["kingdoms-elijah-wilderness.jpg"],
    "Elijah, Elisha & Prophets||Mount Horeb (Sinai)": ["kingdoms-elijah-horeb.jpg"],
    "Elijah, Elisha & Prophets||Abel-meholah": ["kingdoms-elisha-call.jpg"],
    "Elijah, Elisha & Prophets||Bethel": ["creation-patriarchs-bethel-return.jpg"],
    "Elijah, Elisha & Prophets||Shunem": ["kingdoms-shunem.jpg"],
    "Elijah, Elisha & Prophets||Gilgal (Elisha)": ["kingdoms-elisha-gilgal.jpg"],
    "Elijah, Elisha & Prophets||Samaria": ["church-history-arch-samaria-famine.jpg"],
    "Elijah, Elisha & Prophets||Damascus": ["kingdoms-hazael.jpg"],
    "Divided Kingdom & Exiles||Shechem (kingdom divided)": ["kingdoms-rehoboam.jpg"],
    "Divided Kingdom & Exiles||Jezreel (revolt of Jehu)": ["kingdoms-jehu.jpg"],
    "Divided Kingdom & Exiles||Ramoth-gilead": ["kingdoms-ramoth.jpg"],
    "Divided Kingdom & Exiles||Damascus": ["intertest-damascus.jpg"],
    "Divided Kingdom & Exiles||Galilee and Naphtali": ["exodus-judges-upper-galilee.jpg"],
    "Divided Kingdom & Exiles||Nineveh": ["empire-nineveh-lamassu-sennacherib.jpg"],
    "Divided Kingdom & Exiles||Lachish": ["church-history-arch-lachish-reliefs.jpg"],
    "Divided Kingdom & Exiles||Carchemish": ["intertest-carchemish-euphrates.jpg"],
    "Divided Kingdom & Exiles||Riblah": ["kingdoms-riblah.jpg"],
    "Tribe Migrations & Heraldry (740–722 BC Exile)||Dan Trail: Don River (Tanais)": ["kingdoms-don.jpg"],
    "Tribe Migrations & Heraldry (740–722 BC Exile)||Dan Trail: Dnieper River (Danapris)": ["kingdoms-dnieper.jpg"],
    "Tribe Migrations & Heraldry (740–722 BC Exile)||Dan Trail: Dniester River (Danastris)": ["kingdoms-dniester.jpg"],
    "Tribe Migrations & Heraldry (740–722 BC Exile)||Dan Trail: Danube River (Danubius)": ["kingdoms-danube.jpg"],
    "Tribe Migrations & Heraldry (740–722 BC Exile)||Dan Trail: Danzig / Gdańsk (Baltic Coast)": ["kingdoms-danzig.jpg"],
    "Tribe Migrations & Heraldry (740–722 BC Exile)||Dan Trail: Donegal & Tuatha Dé Danann (Ireland)": ["kingdoms-donegal.jpg"],
    "Tribe Migrations & Heraldry (740–722 BC Exile)||Ancient DNA & Levantine Continuity (c. 1800 BC – Present)": ["creation-patriarchs-semites.jpg"],
    "Tribe Migrations & Heraldry (740–722 BC Exile)||Assyrian Cuneiform Archives — Nimrud & Assur (722–612 BC)": ["kingdoms-nimrud-archive.jpg"],
    "Tribe Migrations & Heraldry (740–722 BC Exile)||Josephus, Antiquities 11.5.2 — Beyond the Euphrates (AD 93–94)": ["kingdoms-josephus.jpg"],
    "Tribe Migrations & Heraldry (740–722 BC Exile)||Smithsonian Vol. 8 (1856) — \"Lost Tribes in America\" Hypothesis": ["kingdoms-america-mounds.jpg"],
    "Territories: Divided Kingdom & Empires||Neo-Assyrian Empire": ["empire-nineveh-lamassu-sennacherib.jpg"],
    "Territories: Divided Kingdom & Empires||Neo-Babylonian Empire": ["empire-babylon-ishtar-gate.jpg"],
    "Territories: Divided Kingdom & Empires||Philistia": ["exodus-judges-philistine-pottery.jpg"],
    "Territories: Divided Kingdom & Empires||Phoenicia": ["exodus-judges-byblos.jpg"],
    "Territories: Divided Kingdom & Empires||Aram-Damascus": ["exodus-judges-arameans.jpg"],
    "Territories: Divided Kingdom & Empires||Ammon": ["exodus-judges-ammon.jpg"],
    "Territories: Divided Kingdom & Empires||Moab": ["church-history-arch-mesha.jpg"],
    "Territories: Divided Kingdom & Empires||Edom": ["exodus-judges-bozrah.jpg"],
    "Territories: Divided Kingdom & Empires||Northern Kingdom of Israel (Samaria)": ["hosea-samaria-northern-kingdom.jpg"],
    "Territories: Divided Kingdom & Empires||Southern Kingdom of Judah (Jerusalem)": ["life-jesus-city-of-david.jpg"],
    "World Kingdoms: 930–586 BC||Ainu": ["intertest-ainu-ceremony.jpg"],
    "World Kingdoms: 930–586 BC||Aramean Kingdoms": ["exodus-judges-arameans.jpg"],
    "World Kingdoms: 930–586 BC||Arameans": ["exodus-judges-arameans.jpg"],
    "World Kingdoms: 930–586 BC||Assyria": ["empire-nineveh-lamassu-sennacherib.jpg"],
    "World Kingdoms: 930–586 BC||Austronesians": ["creation-patriarchs-austronesians.jpg"],
    "World Kingdoms: 930–586 BC||Babylonia": ["empire-babylon-ishtar-gate.jpg"],
    "World Kingdoms: 930–586 BC||Berbers": ["exodus-judges-berbers.jpg"],
    "World Kingdoms: 930–586 BC||Burmese": ["exodus-judges-burma.jpg"],
    "World Kingdoms: 930–586 BC||Celtiberians": ["exodus-judges-celtiberians.jpg"],
    "World Kingdoms: 930–586 BC||Chavin Culture": ["intertest-chavin-vessel.jpg"],
    "World Kingdoms: 930–586 BC||Chernoles culture": ["kingdoms-chernoles.jpg"],
    "World Kingdoms: 930–586 BC||Chinchoros": ["creation-patriarchs-chinchorro.jpg"],
    "World Kingdoms: 930–586 BC||Chorrera": ["intertest-chorrera-figurine.jpg"],
    "World Kingdoms: 930–586 BC||Cimmerians": ["exodus-judges-cimmerians.jpg"],
    "World Kingdoms: 930–586 BC||Divided Kingdoms (Israel & Judah)": ["kingdoms-rehoboam.jpg"],
    "World Kingdoms: 930–586 BC||Dravidians": ["intertest-adichanallur.jpg"],
    "World Kingdoms: 930–586 BC||Egypt (Kushite & Saite)": ["kingdoms-egypt4.jpg"],
    "World Kingdoms: 930–586 BC||El Paraiso": ["exodus-judges-el-paraiso.jpg"],
    "World Kingdoms: 930–586 BC||Elam": ["church-history-arch-elam.jpg"],
    "World Kingdoms: 930–586 BC||Greek City-States": ["kingdoms-greece.jpg"],
    "World Kingdoms: 930–586 BC||Guanches": ["intertest-guanches.jpg"],
    "World Kingdoms: 930–586 BC||Hittites": ["creation-patriarchs-hittites.jpg"],
    "World Kingdoms: 930–586 BC||Illyrians": ["exodus-judges-illyrians.jpg"],
    "World Kingdoms: 930–586 BC||Jomon Japan": ["creation-patriarchs-jomon.jpg"],
    "World Kingdoms: 930–586 BC||Karasuk culture": ["exodus-judges-karasuk.jpg"],
    "World Kingdoms: 930–586 BC||Khoisan": ["intertest-san-rock-paintings.jpg"],
    "World Kingdoms: 930–586 BC||Kush": ["intertest-kush-meroe.jpg"],
    "World Kingdoms: 930–586 BC||La Tène culture": ["kingdoms-latene.jpg"],
    "World Kingdoms: 930–586 BC||Lusatian culture": ["kingdoms-lusatian.jpg"],
    "World Kingdoms: 930–586 BC||Milograd culture": ["intertest-milograd-vessel.jpg"],
    "World Kingdoms: 930–586 BC||Northern European Bronze Age": ["exodus-judges-nordic.jpg"],
    "World Kingdoms: 930–586 BC||Olmec Civilization": ["exodus-judges-olmec.jpg"],
    "World Kingdoms: 930–586 BC||Paleo-Koreans": ["creation-patriarchs-korea.jpg"],
    "World Kingdoms: 930–586 BC||Pampas cultures": ["intertest-pampas-querandi.jpg"],
    "World Kingdoms: 930–586 BC||Phrygians": ["exodus-judges-phrygia.jpg"],
    "World Kingdoms: 930–586 BC||Proto-Scythian culture": ["scythian-cimmerian-steppe-riders.jpg"],
    "World Kingdoms: 930–586 BC||Saami": ["intertest-saami-lavvu.jpg"],
    "World Kingdoms: 930–586 BC||Saba": ["intertest-saba-inscription.jpg"],
    "World Kingdoms: 930–586 BC||Thrace": ["life-jesus-odrysian.jpg"],
    "World Kingdoms: 930–586 BC||Tibetans": ["intertest-zhangzhung-kailash.jpg"],
    "World Kingdoms: 930–586 BC||Urartu": ["exodus-judges-urartu.jpg"],
    "World Kingdoms: 930–586 BC||Urnfield cultures": ["exodus-judges-urnfield.jpg"],
    "World Kingdoms: 930–586 BC||Vedic Aryans": ["exodus-judges-vedic.jpg"],
    "World Kingdoms: 930–586 BC||Wu": ["exodus-judges-wu.jpg"],
    "World Kingdoms: 930–586 BC||Zhou Dynasty": ["exodus-judges-zhou.jpg"],
    "World Kingdoms: 930–586 BC||Zhou Dynasty China": ["exodus-judges-zhou.jpg"],
    "Daniel's Kingdoms: Babylon & Medo-Persia (605–331 BC)||Neo-Babylonian Core Kingdom": ["empire-babylon-ishtar-gate.jpg"],
    "Daniel's Kingdoms: Babylon & Medo-Persia (605–331 BC)||Babylon (Capital — Head of Gold)": ["babylon-basoli-city-of-babylon.jpg"],
    "Daniel's Kingdoms: Babylon & Medo-Persia (605–331 BC)||Carchemish (Babylonian Victory)": ["intertest-carchemish-euphrates.jpg"],
    "Daniel's Kingdoms: Babylon & Medo-Persia (605–331 BC)||Babylon Peak Expansion (Levant & Judah)": ["kingdoms-babylon-exile.jpg"],
    "Daniel's Kingdoms: Babylon & Medo-Persia (605–331 BC)||Babylon (Peak Empire)": ["fiery-furnace-babylon.jpg"],
    "Daniel's Kingdoms: Babylon & Medo-Persia (605–331 BC)||Jerusalem (Fall & Exile)": ["jeremiah-weeping-jerusalem-586bc.jpg"],
    "Daniel's Kingdoms: Babylon & Medo-Persia (605–331 BC)||Tyre (13-Year Siege)": ["empire-tyre-causeway-ruins.jpg"],
    "Daniel's Kingdoms: Babylon & Medo-Persia (605–331 BC)||Medo-Persian Coalition (Bear Raised on One Side)": ["four-beasts-daniel-7-vision.jpg"],
    "Daniel's Kingdoms: Babylon & Medo-Persia (605–331 BC)||Susa / Shushan (Persian Capital)": ["empire-susa-palace-darius-ruins.jpg"],
    "Daniel's Kingdoms: Babylon & Medo-Persia (605–331 BC)||Ecbatana (Median Capital)": ["intertest-ecbatana-gold.jpg"],
    "Daniel's Kingdoms: Babylon & Medo-Persia (605–331 BC)||Persepolis (Ceremonial Capital)": ["empire-persepolis-gate-of-all-nations.jpg"],
    "Daniel's Kingdoms: Babylon & Medo-Persia (605–331 BC)||Medo-Persia Peak + The 3 Ribs (Babylon, Lydia, Egypt)": ["intertest-persian-daric.jpg"],
    "Daniel's Kingdoms: Babylon & Medo-Persia (605–331 BC)||Sardis — Rib #1 (Lydia Conquered)": ["sardis-acropolis-temple-artemis.jpg"],
    "Daniel's Kingdoms: Babylon & Medo-Persia (605–331 BC)||Babylon — Rib #2 (Fall of Babylon)": ["kingdoms-cyrus-babylon.jpg"],
    "Daniel's Kingdoms: Babylon & Medo-Persia (605–331 BC)||Memphis — Rib #3 (Egypt Conquered)": ["kingdoms-memphis.jpg"],
    "Assyrian vs. Babylonian Deportations (734–586 BC)||Assyrian Deportation of Northern Israel (734–722 BC → Halah & Gozan)": ["assyrian-exile-samaria-722bc.jpg"],
    "Assyrian vs. Babylonian Deportations (734–586 BC)||Assyrian Deportation to the Cities of the Medes (722 BC)": ["early-church-media.jpg"],
    "Assyrian vs. Babylonian Deportations (734–586 BC)||Babylonian Deportations of Judah (605, 597 & 586 BC → Babylon)": ["kingdoms-babylon-exile.jpg"],
    "Assyrian vs. Babylonian Deportations (734–586 BC)||Judean Exiles at Nippur & the Chebar Canal (Tel-abib)": ["creation-patriarchs-nippur.jpg"],
    "Assyrian Empire & Fall of Samaria (c. 911–612 BC)||Battle of Qarqar & the Black Obelisk of Shalmaneser III — Ahab & Jehu": ["church-history-arch-black-obelisk.jpg"],
    "Assyrian Empire & Fall of Samaria (c. 911–612 BC)||Tiglath-Pileser III (Pul) & the Exile of Galilee and Gilead": ["kingdoms-tiglath.jpg"],
    "Assyrian Empire & Fall of Samaria (c. 911–612 BC)||Shalmaneser V & Sargon II — Fall of Samaria & the Exile of the Ten Tribes": ["assyrian-exile-samaria-722bc.jpg"],
    "Assyrian Empire & Fall of Samaria (c. 911–612 BC)||Sennacherib's Invasion & the Siege of Lachish Reliefs": ["church-history-arch-lachish-reliefs.jpg"],
    "Assyrian Empire & Fall of Samaria (c. 911–612 BC)||Jonah's Nineveh & the Royal Library of Ashurbanipal": ["creation-patriarchs-gilgamesh.jpg"],
    "Assyrian Empire & Fall of Samaria (c. 911–612 BC)||Nahum's Prophecy & the Fall of Nineveh": ["kingdoms-nahum.jpg"],
    "Assyrian Empire & Fall of Samaria (c. 911–612 BC)||Assur — the First Capital of Assyria": ["empire-assur-ziggurat-ruins.jpg"],
    "Assyrian Empire & Fall of Samaria (c. 911–612 BC)||Calah (Nimrud) — Ashurnasirpal II's Capital": ["kingdoms-nimrud.jpg"],
    "Assyrian Empire & Fall of Samaria (c. 911–612 BC)||Dur-Sharrukin (Khorsabad) — Sargon II's New Capital": ["kingdoms-khorsabad.jpg"],
    "Assyrian Empire & Fall of Samaria (c. 911–612 BC)||Samaria — Capital of the Northern Kingdom & the Samaria Ostraca": ["intertest-samaria-ostraca.jpg"],
    "Assyrian Empire & Fall of Samaria (c. 911–612 BC)||Megiddo — Solomon's Fortress & the Assyrian Province": ["church-history-arch-megiddo-gate.jpg"],
    "Assyrian Empire & Fall of Samaria (c. 911–612 BC)||Hazor — Destroyed by Tiglath-Pileser III": ["kingdoms-hazor.jpg"],
    "Assyrian Empire & Fall of Samaria (c. 911–612 BC)||Lachish — Judah's Second City & Fortress": ["kingdoms-lachish.jpg"],
    "Assyrian Empire & Fall of Samaria (c. 911–612 BC)||Neo-Assyrian Empire at its height (c. 911–612 BC; greatest extent c. 671 BC)": ["empire-nineveh-lamassu-sennacherib.jpg"],
    "Babylonian Exile & Fall of Jerusalem (c. 612–539 BC)||Fall of Haran & the Battle of Carchemish": ["intertest-carchemish-euphrates.jpg"],
    "Babylonian Exile & Fall of Jerusalem (c. 612–539 BC)||First Deportation — Daniel & the Judean Nobles Taken to Babylon": ["kingdoms-babylon-exile.jpg"],
    "Babylonian Exile & Fall of Jerusalem (c. 612–539 BC)||Second Deportation — Jehoiachin's Ration Tablets in Babylon": ["church-history-arch-jehoiachin.jpg"],
    "Babylonian Exile & Fall of Jerusalem (c. 612–539 BC)||Lachish Ostraca / Letters — “watching for the fire signals of Lachish”": ["church-history-arch-lachish-letters.jpg"],
    "Babylonian Exile & Fall of Jerusalem (c. 612–539 BC)||Gedaliah at Mizpah": ["exodus-judges-mizpah.jpg"],
    "Babylonian Exile & Fall of Jerusalem (c. 612–539 BC)||Flight to Tahpanhes, Egypt": ["kingdoms-tahpanhes.jpg"],
    "Babylonian Exile & Fall of Jerusalem (c. 612–539 BC)||Cyrus Diverts the Euphrates & the Fall of Babylon": ["kingdoms-cyrus-babylon.jpg"],
    "Babylonian Exile & Fall of Jerusalem (c. 612–539 BC)||Jehoiachin Released from Prison by Evil-Merodach": ["kingdoms-jehoiachin.jpg"],
    "Babylonian Exile & Fall of Jerusalem (c. 612–539 BC)||Riblah — Nebuchadnezzar's Headquarters & the Judgment of Zedekiah": ["kingdoms-riblah.jpg"],
    "Babylonian Exile & Fall of Jerusalem (c. 612–539 BC)||Neo-Babylonian Empire (c. 612–539 BC)": ["empire-babylon-ishtar-gate.jpg"],
    "Divided Kingdom Writing Prophets (930–586 BC)||Edom / Petra — Obadiah, Oracle Against Edom": ["exodus-judges-bozrah.jpg"],
    "Divided Kingdom Writing Prophets (930–586 BC)||Jerusalem, Judah — Joel, the Locust Plague and the Outpouring of the Spirit": ["kingdoms-joel.jpg"],
    "Divided Kingdom Writing Prophets (930–586 BC)||Nineveh — Nahum of Elkosh, Oracle Against Nineveh": ["kingdoms-nahum.jpg"],
    "Divided Kingdom Writing Prophets (930–586 BC)||Jerusalem — Zephaniah, Prophet in the Days of Josiah": ["kingdoms-zephaniah.jpg"],
    "Divided Kingdom Writing Prophets (930–586 BC)||Tahpanhes, Egypt — Jeremiah Carried to Egypt by the Remnant of Judah": ["kingdoms-tahpanhes.jpg"],
  });










  // GS-351: distinct pictures for neighboring cards.
  Object.assign(SCENE_KEYS, {
  "bwg:helena": [
    "women-helena-holy-cross.jpg"
  ],
  "bwg:monica": [
    "women-monica-and-augustine.jpg"
  ],
  "bwg:clotilde": [
    "women-clotilde-queen-of-franks.jpg"
  ],
  "bwg:hildegard": [
    "women-hildegard-of-bingen.jpg"
  ],
  "bwg:elizabeth": [
    "women-elizabeth-of-hungary.jpg"
  ],
  "bwg:renee": [
    "women-renee-duchess-of-ferrara.jpg"
  ],
  "bwg:idelette": [
    "women-idelette-de-bure.jpg"
  ],
  "bwg:jeanne": [
    "women-jeanne-queen-of-navarre.jpg"
  ],
  "bwg:sarah-edwards": [
    "women-sarah-edwards-northampton.jpg"
  ],
  "bwg:sarah-osborn": [
    "women-sarah-osborn-newport.jpg"
  ],
  "bwg:abigail": [
    "women-abigail-adams.jpg"
  ],
  "bwg:gladys": [
    "women-gladys-aylward.jpg"
  ],
  "era:be-tribes|Judah": [
    "exodus-judges-judea.jpg"
  ],
  "era:be-tribes|Simeon": [
    "creation-patriarchs-beersheba.jpg"
  ],
  "era:be-tribes|Benjamin": [
    "exodus-judges-gibeon.jpg"
  ],
  "era:be-tribes|Dan": [
    "creation-patriarchs-dan.jpg"
  ],
  "era:be-tribes|Ephraim": [
    "hannah-praying-shiloh-tabernacle.jpg"
  ],
  "era:be-tribes|Manasseh (west)": [
    "exodus-judges-samaria.jpg"
  ],
  "era:be-tribes|Manasseh (east)": [
    "creation-patriarchs-hauran.jpg"
  ],
  "era:be-tribes|Issachar": [
    "exodus-judges-jezreel.jpg"
  ],
  "era:be-tribes|Zebulun": [
    "tribe-zebulun-lower-galilee.jpg"
  ],
  "era:be-tribes|Asher": [
    "exodus-judges-achziv.jpg"
  ],
  "era:be-tribes|Naphtali": [
    "atlas-lake-hula.jpg"
  ],
  "era:be-tribes|Reuben": [
    "exodus-judges-heshbon.jpg"
  ],
  "era:be-tribes|Gad": [
    "exodus-judges-gilead.jpg"
  ],
  "era:be-tribes|Kedesh (City of Refuge)": [
    "exodus-judges-kedesh.jpg"
  ],
  "era:be-tribes|Shechem (City of Refuge)": [
    "creation-patriarchs-shechem.jpg"
  ],
  "era:be-tribes|Hebron (City of Refuge)": [
    "exodus-judges-hebron.jpg"
  ],
  "era:be-tribes|Bezer (City of Refuge)": [
    "exodus-judges-arnon.jpg"
  ],
  "era:be-tribes|Ramoth-gilead (City of Refuge)": [
    "refuge-ramoth-gilead.jpg"
  ],
  "era:be-tribes|Golan (City of Refuge)": [
    "exodus-judges-golan.jpg"
  ],
  "bg:tl-bethlehem-birth": [
    "nativity-bethlehem-shepherds.jpg",
    "wise-men-magi-star-bethlehem.jpg"
  ],
  "bg:tl-egypt-flight": [
    "life-jesus-flight-into-egypt.jpg"
  ],
  "bgc:susa": [
    "atlas-susa.jpg"
  ],
  "bjb:sabeans": [
    "intertest-saba-inscription.jpg"
  ],
  "bjb:chaldeans": [
    "intertest-euphrates-babylonia.jpg"
  ],
  "era:be-joshua|Hebron (Valley of Eshcol)": [
    "kingdoms-machpelah.jpg"
  ],
  "era:be-judges|Mount Tabor": [
    "exodus-judges-daberath.jpg"
  ],
  "era:be-judges|Kishon River": [
    "deborah-barak-kishon-river.jpg",
    "atlas-kishon.jpg"
  ],
  "era:be-ruth-samuel|Moab": [
    "exodus-judges-moab.jpg"
  ],
  "era:be-ruth-samuel|Bethlehem": [
    "ruth-boaz-bethlehem.jpg",
    "ruth-and-naomi-bethlehem-fields.jpg"
  ],
  "era:be-highways-geo|Gaza (Via Maris Coastal Road)": [
    "exodus-judges-gaza.jpg"
  ],
  "era:be-highways-geo|Megiddo (Via Maris Pass)": [
    "church-history-arch-megiddo-gate.jpg"
  ],
  "bt-terr-tribes|East Manasseh (Bashan & Gilead)": [
    "creation-patriarchs-hauran.jpg",
    "/bible-migrations/img/tribe-manasseh.png"
  ],
  "bt-terr-tribes|West Manasseh": [
    "exodus-judges-samaria.jpg",
    "/bible-migrations/img/tribe-manasseh.png"
  ],
  "bt-wk-era-3|Arameans": [
    "intertest-damascus.jpg"
  ],
  "bt-wk-era-3|Zhou Dynasty China": [
    "kingdom-zhou-china.jpg"
  ],
  "bt-wk-era-4|Arameans": [
    "intertest-damascus.jpg"
  ],
  "bt-wk-era-4|Zhou Dynasty China": [
    "kingdom-zhou-china.jpg"
  ],
  "bm:reuben": [
    "migration-france-paris.jpg"
  ],
  "bm:levi": [
    "events-tools-aaron-priest.jpg"
  ],
  "bm:judah": [
    "kingdoms-hebron-david.jpg"
  ],
  "bm:ephraim": [
    "migration-britain.jpg"
  ],
  "bm:gw-canada": [
    "migration-canada-quebec.jpg"
  ],
  "bm:gw-australia": [
    "migration-australia.jpg"
  ],
  "bm:gw-newzealand": [
    "migration-new-zealand.jpg"
  ],
  "bm:doc-arbroath": [
    "declaration-of-arbroath-1320.jpg"
  ],
  "bec:cyrus-cylinder": [
    "church-history-arch-cyrus-cylinder.jpg",
    "cyrus-decree-babylon-539bc.jpg"
  ],
  "ba-jrn-stations42|29. Hor-haggidgad": [
    "exodus-judges-arabah.jpg"
  ],
  "ba-jrn-stations42|36. Punon": [
    "exodus-judges-bozrah.jpg"
  ],
  "bp-levitical-cities|Holon": [
    "exodus-judges-libnah.jpg"
  ],
  "bp-levitical-cities|Kedemoth": [
    "exodus-judges-arnon.jpg"
  ],
  "bch:crus-constantinople-717": [
    "crusade-constantinople-717.jpg"
  ],
  "bch:crus-clermont": [
    "crusade-council-clermont.jpg"
  ],
  "bch:crus-antioch": [
    "crusade-siege-antioch.jpg"
  ],
  "bch:crus-hattin": [
    "crusade-battle-hattin.jpg"
  ],
  "bch:crus-acre-arsuf": [
    "crusade-siege-acre.jpg"
  ],
  "bch:crus-constantinople-1204": [
    "crusade-fourth-constantinople.jpg"
  ],
  "bch:crus-acre-1291": [
    "crusade-old-city-acre.jpg"
  ],
  "bch:crus-reconquista": [
    "crusade-granada.jpg"
  ],
  "blr:lib-geneva": [
    "church-history-arch-reformation-wall.jpg"
  ],
  "blr:lib-hartford": [
    "church-history-arch-fundamental-orders.jpg"
  ],
  "blr:lib-bill-of-rights": [
    "liberty-bill-of-rights.jpg"
  ],
  "era:be-battles-philistines|Michmash (Jonathan's Raid)": [
    "exodus-judges-geba.jpg"
  ],
  "era:be-battles-philistines|Valley of Elah (David & Goliath)": [
    "david-goliath-elah.jpg"
  ],
  "era:be-kings|Damascus": [
    "intertest-damascus.jpg"
  ],
  "era:be-exile|Nineveh": [
    "atlas-habor.jpg"
  ],
  "era:be-world-empires|Nineveh (Neo-Assyrian Capital)": [
    "atlas-nineveh.jpg"
  ],
  "era:be-bible-books|Susa (Book of Esther)": [
    "events-tools-haman.jpg"
  ],
  "era:be-maccabees-herod|Caesarea Maritima (Herod's Harbor City)": [
    "life-jesus-herod-the-great.jpg"
  ],
  "era:be-paul|Antioch (Syria)": [
    "early-church-antioch-church.jpg"
  ],
  "era:be-apostles|Antioch (Syria)": [
    "church-history-arch-ignatius.jpg"
  ],
  "ba-languages|Biblical Hebrew (Canaan & Judah)": [
    "intertest-great-isaiah-scroll.jpg"
  ],
  "ba-languages|Imperial & Biblical Aramaic (Fertile Crescent & Persia)": [
    "language-aramaic-manuscript.jpg"
  ],
  "ba-languages|Koine Greek (Septuagint & New Testament World)": [
    "language-greek-manuscript.jpg"
  ]
});
  Object.assign(AUTO_SELECTED, {
  "Women of God Who Shaped History (AD 326–1940)||Helena — Mother of Constantine & the Power of Grace": [
    "women-helena-holy-cross.jpg"
  ],
  "Women of God Who Shaped History (AD 326–1940)||Monica — Mother of Augustine & Stubborn Prayer": [
    "women-monica-and-augustine.jpg"
  ],
  "Women of God Who Shaped History (AD 326–1940)||Clotilde — Queen of the Franks & the Baptism of Clovis": [
    "women-clotilde-queen-of-franks.jpg"
  ],
  "Women of God Who Shaped History (AD 326–1940)||Hildegard of Bingen — Visionary, Preacher & Reformer": [
    "women-hildegard-of-bingen.jpg"
  ],
  "Women of God Who Shaped History (AD 326–1940)||Elizabeth of Hungary — Servant to the Poor": [
    "women-elizabeth-of-hungary.jpg"
  ],
  "Women of God Who Shaped History (AD 326–1940)||Renée of France — Duchess of Ferrara, Protector of Reformers": [
    "women-renee-duchess-of-ferrara.jpg"
  ],
  "Women of God Who Shaped History (AD 326–1940)||Idelette de Bure — Wife of John Calvin & Quiet Encourager": [
    "women-idelette-de-bure.jpg"
  ],
  "Women of God Who Shaped History (AD 326–1940)||Jeanne d'Albret — Queen of Navarre & Defender of the Reformed Faith": [
    "women-jeanne-queen-of-navarre.jpg"
  ],
  "Women of God Who Shaped History (AD 326–1940)||Sarah Pierrepont Edwards — Mother Extraordinaire of the Great Awakening": [
    "women-sarah-edwards-northampton.jpg"
  ],
  "Women of God Who Shaped History (AD 326–1940)||Sarah Osborn — Newport Schoolmistress, Prayer Meetings & Revival": [
    "women-sarah-osborn-newport.jpg"
  ],
  "Women of God Who Shaped History (AD 326–1940)||Abigail Adams — Quiet Counselor of the American Founding": [
    "women-abigail-adams.jpg"
  ],
  "Women of God Who Shaped History (AD 326–1940)||Gladys Aylward — Missionary to China & Unrelenting Love": [
    "women-gladys-aylward.jpg"
  ],
  "Twelve Tribes & Cities of Refuge||Judah": [
    "exodus-judges-judea.jpg"
  ],
  "Twelve Tribes & Cities of Refuge||Simeon": [
    "creation-patriarchs-beersheba.jpg"
  ],
  "Twelve Tribes & Cities of Refuge||Benjamin": [
    "exodus-judges-gibeon.jpg"
  ],
  "Twelve Tribes & Cities of Refuge||Dan": [
    "creation-patriarchs-dan.jpg"
  ],
  "Twelve Tribes & Cities of Refuge||Ephraim": [
    "hannah-praying-shiloh-tabernacle.jpg"
  ],
  "Twelve Tribes & Cities of Refuge||Manasseh (west)": [
    "exodus-judges-samaria.jpg"
  ],
  "Twelve Tribes & Cities of Refuge||Manasseh (east)": [
    "creation-patriarchs-hauran.jpg"
  ],
  "Twelve Tribes & Cities of Refuge||Issachar": [
    "exodus-judges-jezreel.jpg"
  ],
  "Twelve Tribes & Cities of Refuge||Zebulun": [
    "tribe-zebulun-lower-galilee.jpg"
  ],
  "Twelve Tribes & Cities of Refuge||Asher": [
    "exodus-judges-achziv.jpg"
  ],
  "Twelve Tribes & Cities of Refuge||Naphtali": [
    "atlas-lake-hula.jpg"
  ],
  "Twelve Tribes & Cities of Refuge||Reuben": [
    "exodus-judges-heshbon.jpg"
  ],
  "Twelve Tribes & Cities of Refuge||Gad": [
    "exodus-judges-gilead.jpg"
  ],
  "Twelve Tribes & Cities of Refuge||Kedesh (City of Refuge)": [
    "exodus-judges-kedesh.jpg"
  ],
  "Twelve Tribes & Cities of Refuge||Shechem (City of Refuge)": [
    "creation-patriarchs-shechem.jpg"
  ],
  "Twelve Tribes & Cities of Refuge||Hebron (City of Refuge)": [
    "exodus-judges-hebron.jpg"
  ],
  "Twelve Tribes & Cities of Refuge||Bezer (City of Refuge)": [
    "exodus-judges-arnon.jpg"
  ],
  "Twelve Tribes & Cities of Refuge||Ramoth-gilead (City of Refuge)": [
    "refuge-ramoth-gilead.jpg"
  ],
  "Twelve Tribes & Cities of Refuge||Golan (City of Refuge)": [
    "exodus-judges-golan.jpg"
  ],
  "Biblical Languages (Hebrew, Aramaic, Greek)||Biblical Hebrew (Canaan & Judah)": [
    "intertest-great-isaiah-scroll.jpg"
  ],
  "Biblical Languages (Hebrew, Aramaic, Greek)||Imperial & Biblical Aramaic (Fertile Crescent & Persia)": [
    "language-aramaic-manuscript.jpg"
  ],
  "Biblical Languages (Hebrew, Aramaic, Greek)||Koine Greek (Septuagint & New Testament World)": [
    "language-greek-manuscript.jpg"
  ],
  "Promised Land Covenant Boundaries||Abrahamic Land Grant (Nile to Euphrates)": [
    "intertest-carchemish-euphrates.jpg"
  ],
  "Promised Land Covenant Boundaries||Mosaic Boundary of Canaan (Numbers 34)": [
    "exodus-judges-nebo.jpg"
  ],
  "Promised Land Covenant Boundaries||David & Solomon's Maximum Kingdom": [
    "exodus-judges-judea.jpg"
  ],
  "Promised Land Covenant Boundaries||Ezekiel's Restored Land (Ezekiel 47–48)": [
    "exodus-judges-jordan-valley.jpg"
  ],
  "Play Timeline: Tribe Migrations & Heraldry||Battle of Arausio": [
    "migration-battle-arausio.jpg"
  ],
  "Play Timeline: Tribe Migrations & Heraldry||Battle of Aquae Sextiae": [
    "migration-battle-aquae-sextiae.jpg"
  ],
  "Play Tribe Migrations Timeline||Battle of Arausio": [
    "migration-battle-arausio.jpg"
  ],
  "Play Tribe Migrations Timeline||Battle of Aquae Sextiae": [
    "migration-battle-aquae-sextiae.jpg"
  ],
  "Play Timeline: Life of Jesus (3 BC – AD 31)||Bethlehem — Birth of Jesus (Feast of Trumpets / Tishri 1)": [
    "nativity-bethlehem-shepherds.jpg",
    "wise-men-magi-star-bethlehem.jpg"
  ],
  "Play Timeline: Life of Jesus (3 BC – AD 31)||Egypt (Heliopolis / Memphis) — Flight from Herod & Return to Nazareth": [
    "life-jesus-flight-into-egypt.jpg"
  ],
  "Ancient Near East & Genesis Context (c. 4000–1750 BC)||Susa — Hammurabi's Stele Discovered (1901)": [
    "atlas-susa.jpg"
  ],
  "Ancient Near East & Genesis Context (c. 4000–1750 BC)||Old Babylonian Empire · Hammurabi (c. 1792–1750 BC)": [
    "atlas-babylon.jpg"
  ],
  "Book of Job & Land of Uz (c. 2100–1900 BC)||Sabean Raid from Southern Arabia (Sheba → Uz)": [
    "intertest-saba-inscription.jpg"
  ],
  "Book of Job & Land of Uz (c. 2100–1900 BC)||Chaldean Raid from Lower Euphrates (Chaldea → Uz)": [
    "intertest-euphrates-babylonia.jpg"
  ],
  "Joshua's Campaigns & 12 Spies||Hebron (Valley of Eshcol)": [
    "kingdoms-machpelah.jpg"
  ],
  "Judges (Gideon, Deborah, Ehud, Jephthah, Samson)||Mount Tabor": [
    "exodus-judges-daberath.jpg"
  ],
  "Judges (Gideon, Deborah, Ehud, Jephthah, Samson)||Kishon River": [
    "deborah-barak-kishon-river.jpg",
    "atlas-kishon.jpg"
  ],
  "Ruth & Samuel||Moab": [
    "exodus-judges-moab.jpg"
  ],
  "Ruth & Samuel||Bethlehem": [
    "ruth-boaz-bethlehem.jpg",
    "ruth-and-naomi-bethlehem-fields.jpg"
  ],
  "The King's Highway & Biblical Mountains / Rivers||Gaza (Via Maris Coastal Road)": [
    "exodus-judges-gaza.jpg"
  ],
  "The King's Highway & Biblical Mountains / Rivers||Megiddo (Via Maris Pass)": [
    "church-history-arch-megiddo-gate.jpg"
  ],
  "Territories: 12 Tribes of Israel & Neighbors||East Manasseh (Bashan & Gilead)": [
    "creation-patriarchs-hauran.jpg",
    "/bible-migrations/img/tribe-manasseh.png"
  ],
  "Territories: 12 Tribes of Israel & Neighbors||West Manasseh": [
    "exodus-judges-samaria.jpg",
    "/bible-migrations/img/tribe-manasseh.png"
  ],
  "Egypt, Hittites & the Judges World (c. 1400–1200 BC)||Egyptian control in Canaan & Syria (c. 1400 BC)": [
    "exodus-judges-amarna.jpg"
  ],
  "World Kingdoms: 1050–930 BC||Arameans": [
    "intertest-damascus.jpg"
  ],
  "World Kingdoms: 1050–930 BC||Zhou Dynasty China": [
    "kingdom-zhou-china.jpg"
  ],
  "World Kingdoms: 930–586 BC||Arameans": [
    "intertest-damascus.jpg"
  ],
  "World Kingdoms: 930–586 BC||Zhou Dynasty China": [
    "kingdom-zhou-china.jpg"
  ],
  "Persian Empire, Cyrus & Return from Exile (c. 539–330 BC)||Cyrus Cylinder & the Decree of Return": [
    "church-history-arch-cyrus-cylinder.jpg",
    "cyrus-decree-babylon-539bc.jpg"
  ],
  "Biblical Covenants||New Covenant Prophesied": [
    "covenant-jeremiah.jpg"
  ],
  "42 Wilderness Stations (Numbers 33)||29. Hor-haggidgad": [
    "exodus-judges-arabah.jpg"
  ],
  "42 Wilderness Stations (Numbers 33)||36. Punon": [
    "exodus-judges-bozrah.jpg"
  ],
  "48 Levitical Cities & 6 Cities of Refuge (c. 1400 BC)||Holon": [
    "exodus-judges-libnah.jpg"
  ],
  "48 Levitical Cities & 6 Cities of Refuge (c. 1400 BC)||Kedemoth": [
    "exodus-judges-arnon.jpg"
  ],
  "Crusades & Christian–Islamic Conflicts (AD 636–1683)||Constantinople — Siege of Constantinople": [
    "crusade-constantinople-717.jpg"
  ],
  "Crusades & Christian–Islamic Conflicts (AD 636–1683)||Clermont-Ferrand, France — Council of Clermont & the Call of the First Crusade": [
    "crusade-council-clermont.jpg"
  ],
  "Crusades & Christian–Islamic Conflicts (AD 636–1683)||Antioch on the Orontes — Siege of Antioch": [
    "crusade-siege-antioch.jpg"
  ],
  "Crusades & Christian–Islamic Conflicts (AD 636–1683)||Horns of Hattin (near Tiberias) — Battle of Hattin & Saladin Retakes Jerusalem": [
    "crusade-battle-hattin.jpg"
  ],
  "Crusades & Christian–Islamic Conflicts (AD 636–1683)||Acre & Arsuf — Third Crusade, Siege of Acre & Battle of Arsuf": [
    "crusade-siege-acre.jpg"
  ],
  "Crusades & Christian–Islamic Conflicts (AD 636–1683)||Constantinople — Fourth Crusade Sacks Constantinople": [
    "crusade-fourth-constantinople.jpg"
  ],
  "Crusades & Christian–Islamic Conflicts (AD 636–1683)||Acre — Fall of Acre & End of the Mainland Crusader States": [
    "crusade-old-city-acre.jpg"
  ],
  "Crusades & Christian–Islamic Conflicts (AD 636–1683)||Granada, Spain — The Reconquista from Covadonga to Granada": [
    "crusade-granada.jpg"
  ],
  "Biblical Roots of American Liberty & the Constitution (1540s–1791)||Geneva — Biblical Covenant Government & Limited Civil Authority": [
    "church-history-arch-reformation-wall.jpg"
  ],
  "Biblical Roots of American Liberty & the Constitution (1540s–1791)||Hartford — The Fundamental Orders of Connecticut": [
    "church-history-arch-fundamental-orders.jpg"
  ],
  "Biblical Roots of American Liberty & the Constitution (1540s–1791)||New York — The Bill of Rights & Freedom of Conscience": [
    "liberty-bill-of-rights.jpg"
  ],
  "Biblical Battles & Philistine Wars||Michmash (Jonathan's Raid)": [
    "exodus-judges-geba.jpg"
  ],
  "Biblical Battles & Philistine Wars||Valley of Elah (David & Goliath)": [
    "david-goliath-elah.jpg"
  ],
  "Kings Saul, David & Solomon||Damascus": [
    "intertest-damascus.jpg"
  ],
  "Divided Kingdom & Exiles||Nineveh": [
    "atlas-habor.jpg"
  ],
  "Biblical World Empires||Nineveh (Neo-Assyrian Capital)": [
    "atlas-nineveh.jpg"
  ],
  "Where Books of the Bible Were Written||Susa (Book of Esther)": [
    "events-tools-haman.jpg"
  ],
  "Maccabees & Israel under Herod the Great||Caesarea Maritima (Herod's Harbor City)": [
    "life-jesus-herod-the-great.jpg"
  ],
  "Paul's Missionary Journeys||Antioch (Syria)": [
    "early-church-antioch-church.jpg"
  ],
  "Peter & Early Apostles||Antioch (Syria)": [
    "church-history-arch-ignatius.jpg"
  ]
});
  Object.assign(STUDY_KEYS, {
  "be-tribes|Simeon": [
    "creation-patriarchs-beersheba.jpg"
  ],
  "be-tribes|Benjamin": [
    "exodus-judges-gibeon.jpg"
  ],
  "be-tribes|Dan": [
    "creation-patriarchs-dan.jpg"
  ],
  "be-tribes|Ephraim": [
    "hannah-praying-shiloh-tabernacle.jpg"
  ],
  "be-tribes|Manasseh (west)": [
    "exodus-judges-samaria.jpg"
  ],
  "be-tribes|Manasseh (east)": [
    "creation-patriarchs-hauran.jpg"
  ],
  "be-tribes|Issachar": [
    "exodus-judges-jezreel.jpg"
  ],
  "be-tribes|Zebulun": [
    "tribe-zebulun-lower-galilee.jpg"
  ],
  "be-tribes|Asher": [
    "exodus-judges-achziv.jpg"
  ],
  "be-tribes|Naphtali": [
    "atlas-lake-hula.jpg"
  ],
  "be-tribes|Reuben": [
    "exodus-judges-heshbon.jpg"
  ],
  "be-tribes|Gad": [
    "exodus-judges-gilead.jpg"
  ],
  "bt-play-tribe-migrations|Battle of Arausio": [
    "migration-battle-arausio.jpg"
  ],
  "bt-play-tribe-migrations|Battle of Aquae Sextiae": [
    "migration-battle-aquae-sextiae.jpg"
  ],
  "bm-play-tribe-migrations|Battle of Arausio": [
    "migration-battle-arausio.jpg"
  ],
  "bm-play-tribe-migrations|Battle of Aquae Sextiae": [
    "migration-battle-aquae-sextiae.jpg"
  ],
  "bcf-adam-to-jesus|Methuselah": [
    "patriarch-methuselah.jpg"
  ],
  "bcf-adam-to-jesus|Shem": [
    "covenant-rainbow-altar-stones.jpg"
  ],
  "bcf-adam-to-jesus|Salah": [
    "creation-patriarchs-uruk.jpg"
  ],
  "bcf-adam-to-jesus|Eber": [
    "creation-patriarchs-semites.jpg"
  ],
  "bcf-adam-to-jesus|Terah": [
    "patriarch-terah.jpg"
  ],
  "ba-ev-covenants|New Covenant Prophesied": [
    "covenant-jeremiah.jpg"
  ],
  "ba-jrn-stations42|29. Hor-haggidgad": [
    "exodus-judges-arabah.jpg"
  ],
  "ba-jrn-stations42|36. Punon": [
    "exodus-judges-bozrah.jpg"
  ],
  "btl-kings-prophets|Zimri": [
    "hosea-samaria-northern-kingdom.jpg"
  ],
  "btl-kings-prophets|Jehu": [
    "church-history-arch-black-obelisk.jpg"
  ],
  "btl-kings-prophets|Shallum": [
    "atlas-samaria-ruins.jpg"
  ],
  "btl-kings-prophets|Joash (Jehoash)": [
    "solomons-temple-jerusalem.jpg"
  ],
  "btl-kings-prophets|Amon": [
    "life-jesus-city-of-david.jpg"
  ],
  "btl-messianic-prophecies|Anointed to preach good news": [
    "intertest-great-isaiah-scroll.jpg"
  ],
  "btl-messianic-prophecies|Sold for thirty pieces of silver": [
    "ancient-biblical-coins-weights-shekel.jpg"
  ],
  "btl-messianic-prophecies|Mocked by onlookers": [
    "life-jesus-trial-before-pilate.jpg"
  ],
  "btl-messianic-prophecies|Given gall and vinegar": [
    "temple-veil-torn.jpg"
  ],
  "btl-revelation-ot-roots|Twenty-four elders": [
    "isaiah-temple-vision.jpg"
  ],
  "btl-revelation-ot-roots|The sealed book": [
    "john-patmos-revelation.jpg"
  ],
  "btl-revelation-ot-roots|Woman clothed with the sun, moon and stars": [
    "events-tools-joseph-dreams.jpg"
  ],
  "btl-revelation-ot-roots|New Jerusalem coming down from God": [
    "john-writing-revelation-patmos.jpg"
  ],
  "btl-weights-feasts|unit|Royal / Long Cubit": [
    "solomons-temple-jerusalem.jpg"
  ],
  "btl-weights-feasts|unit|Span (Zeret)": [
    "events-tools-ark-mercy-seat.jpg"
  ],
  "btl-weights-feasts|unit|Handbreadth (Tepach)": [
    "events-tools-bronze-laver.jpg"
  ],
  "btl-weights-feasts|unit|Measuring Reed (Qaneh)": [
    "new-jerusalem-revelation-vision.jpg"
  ],
  "btl-weights-feasts|unit|Bekah (Half-Shekel)": [
    "intertest-yehud-coins.jpg"
  ],
  "btl-weights-feasts|unit|Assarion (Farthing)": [
    "intertest-hasmonean-coin.jpg"
  ],
  "btl-weights-feasts|unit|Stater / Tyrian Shekel": [
    "parable-lost-coin.jpg"
  ],
  "btl-weights-feasts|unit|Silver Talent (6,000 Denarii)": [
    "intertest-persian-daric.jpg"
  ],
  "btl-elevation|Mount Hermon Slope": [
    "atlas-lake-hula.jpg"
  ],
  "btl-elevation|Mount of Olives": [
    "ascension-mount-of-olives.jpg"
  ],
  "btl-tabernacle-priesthood|gate": [
    "tabernacle-wilderness-sinai.jpg"
  ],
  "btl-tabernacle-priesthood|mercy": [
    "events-tools-ark-mercy-seat.jpg"
  ],
  "btl-jesus-genealogy|Cainan|Genesis 11:10–26": [
    "creation-patriarchs-nippur.jpg"
  ],
  "btl-jesus-genealogy|Esrom (Hezron)|Ruth 4:18–19": [
    "creation-patriarchs-goshen.jpg"
  ],
  "btl-jesus-genealogy|Aram (Ram)|Ruth 4:19": [
    "exodus-judges-israel-in-egypt.jpg"
  ],
  "btl-jesus-genealogy|Aminadab|Ruth 4:19–20": [
    "parting-of-the-red-sea-exodus.jpg"
  ],
  "btl-jesus-genealogy|Naasson (Nahshon)|Ruth 4:20": [
    "crossing-jordan-ark-gilgal.jpg"
  ],
  "btl-jesus-genealogy|Salmon|Ruth 4:20–21": [
    "exodus-judges-rahab.jpg"
  ],
  "btl-jesus-genealogy|Amon|Matthew 1:10": [
    "life-jesus-city-of-david.jpg"
  ],
  "btl-genealogy-lifespans|Methuselah": [
    "patriarch-methuselah.jpg"
  ],
  "btl-genealogy-lifespans|Shem": [
    "covenant-rainbow-altar-stones.jpg"
  ],
  "btl-genealogy-lifespans|Shelah": [
    "creation-patriarchs-uruk.jpg"
  ],
  "btl-genealogy-lifespans|Eber": [
    "creation-patriarchs-semites.jpg"
  ],
  "btl-genealogy-lifespans|Terah": [
    "patriarch-terah.jpg"
  ],
  "btl-jesus-genealogy|Mathusala (Methuselah)|Genesis 5": [
    "patriarch-methuselah.jpg"
  ],
  "btl-jesus-genealogy|Sem (Shem)|Genesis 5:32; 11:10": [
    "covenant-rainbow-altar-stones.jpg"
  ],
  "btl-jesus-genealogy|Sala (Salah)|Genesis 11:10–26": [
    "creation-patriarchs-uruk.jpg"
  ],
  "btl-jesus-genealogy|Heber (Eber)|Genesis 11:10–26": [
    "creation-patriarchs-semites.jpg"
  ],
  "btl-jesus-genealogy|Thara (Terah)|Genesis 11:10–26": [
    "patriarch-terah.jpg"
  ],
  "btl-jesus-genealogy|Obed|Ruth 4:17, 21–22": [
    "ruth-and-naomi-bethlehem-fields.jpg"
  ],
  "btl-jesus-genealogy|Eliakim|Matthew 1:13": [
    "adam-to-jesus-generations-scroll.jpg"
  ],
  "btl-jesus-genealogy|Sadoc (Zadok)|Matthew 1:14": [
    "nehemiah-rebuilding-walls.jpg"
  ],
  "btl-jesus-genealogy|Eliud|Matthew 1:14": [
    "micah-bethlehem-prophecy-hills.jpg"
  ],
  "btl-jesus-genealogy|Matthan|Matthew 1:15": [
    "life-jesus-judean-hills.jpg"
  ],
  "btl-jesus-genealogy|Mattatha|Luke 3:31": [
    "life-jesus-city-of-david.jpg"
  ],
  "btl-jesus-genealogy|Melea|Luke 3:31": [
    "exodus-judges-judea.jpg"
  ],
  "btl-jesus-genealogy|Jonan|Luke 3:30": [
    "nehemiah-rebuilding-walls.jpg"
  ],
  "btl-jesus-genealogy|Juda (Judah)|Luke 3:30": [
    "micah-bethlehem-prophecy-hills.jpg"
  ],
  "btl-jesus-genealogy|Levi|Luke 3:29": [
    "life-jesus-judean-hills.jpg"
  ],
  "btl-jesus-genealogy|Jorim|Luke 3:29": [
    "where-bible-books-were-written-scrolls.jpg"
  ],
  "btl-jesus-genealogy|Jose|Luke 3:29": [
    "kingdoms-david-tomb.jpg"
  ],
  "btl-jesus-genealogy|Elmodam|Luke 3:28": [
    "events-tools-nazareth.jpg"
  ],
  "btl-jesus-genealogy|Addi|Luke 3:28": [
    "ancient-jerusalem-second-temple-model.jpg"
  ],
  "btl-jesus-genealogy|Neri|Luke 3:27": [
    "church-history-arch-aleppo.jpg"
  ],
  "btl-jesus-genealogy|Joanna|Luke 3:27": [
    "life-jesus-city-of-david.jpg"
  ],
  "btl-jesus-genealogy|Joseph|Luke 3:26": [
    "exodus-judges-judea.jpg"
  ],
  "btl-jesus-genealogy|Nagge|Luke 3:25": [
    "nehemiah-rebuilding-walls.jpg"
  ],
  "btl-jesus-genealogy|Naum|Luke 3:25": [
    "dead-sea-scrolls-qumran-caves.jpg"
  ],
  "btl-jesus-genealogy|Mattathias|Luke 3:25": [
    "dead-sea-scrolls-qumran-caves.jpg"
  ],
  "btl-jesus-genealogy|Janna|Luke 3:24": [
    "micah-bethlehem-prophecy-hills.jpg"
  ],
  "btl-jesus-genealogy|Levi|Luke 3:24": [
    "life-jesus-judean-hills.jpg"
  ],
  "btl-jesus-genealogy|Heli|Luke 3:23": [
    "where-bible-books-were-written-scrolls.jpg"
  ]
});
  Object.assign(SCENE_CATALOG, {
  "women-helena-holy-cross.jpg": [
    "Helena, Mother of Constantine",
    "c. AD 326–328 · 1 Timothy 2:1–4",
    "Helena traveled to the Holy Land and supported the building of churches at Bethlehem and Jerusalem."
  ],
  "women-monica-and-augustine.jpg": [
    "Monica and Augustine",
    "AD 386–387 · Luke 18:1; James 5:16",
    "Monica prayed faithfully for her son Augustine and rejoiced at his conversion to Christ."
  ],
  "women-clotilde-queen-of-franks.jpg": [
    "Clotilde, Queen of the Franks",
    "c. AD 496–508 · 1 Peter 3:1–4",
    "Clotilde's Christian faith influenced her husband Clovis, who was baptized at Reims."
  ],
  "women-hildegard-of-bingen.jpg": [
    "Hildegard of Bingen Recording Her Visions",
    "AD 1150–1179 · Joel 2:28",
    "Hildegard, abbess at Rupertsberg near Bingen, wrote of her visions and composed hymns of worship."
  ],
  "women-elizabeth-of-hungary.jpg": [
    "Elizabeth of Hungary",
    "AD 1228–1231 · Matthew 25:35–40",
    "Elizabeth gave her possessions to care for the poor and sick and founded a hospital at Marburg."
  ],
  "women-renee-duchess-of-ferrara.jpg": [
    "Renée of France, Duchess of Ferrara",
    "AD 1535–1536 · Hebrews 13:2–3",
    "Renée sheltered reformers and others seeking refuge at her court in Ferrara."
  ],
  "women-idelette-de-bure.jpg": [
    "Idelette de Bure",
    "AD 1540–1549 · Proverbs 31:10–12",
    "Idelette supported her husband John Calvin and welcomed refugees and the sick into their home in Geneva."
  ],
  "women-jeanne-queen-of-navarre.jpg": [
    "Jeanne d'Albret, Queen of Navarre",
    "AD 1560–1572 · Joshua 24:15",
    "Jeanne established Reformed worship in her kingdom and supported the translation of the New Testament into Basque."
  ],
  "women-sarah-edwards-northampton.jpg": [
    "Northampton, Home of Sarah Edwards",
    "AD 1742 · Proverbs 31:26–28",
    "Northampton, Massachusetts, where Sarah Edwards raised her family and encouraged her husband during the Great Awakening."
  ],
  "women-sarah-osborn-newport.jpg": [
    "Washington Square in Newport",
    "AD 1766–1767 · Acts 12:12",
    "Newport, Rhode Island, where Sarah Osborn taught school and led large gatherings for prayer during a revival."
  ],
  "women-abigail-adams.jpg": [
    "Abigail Adams",
    "AD 1776 · Proverbs 31:26; Micah 6:8",
    "Abigail Adams counseled her husband John Adams through letters during the American Revolution and urged justice and mercy."
  ],
  "women-gladys-aylward.jpg": [
    "Gladys Aylward, Missionary in China",
    "AD 1932–1940 · Isaiah 6:8; Mark 10:14",
    "Gladys Aylward served in Yangcheng, Shanxi, sharing the Gospel and caring for children, whom she led to safety during the war."
  ],
  "language-aramaic-manuscript.jpg": [
    "An Aramaic Targum Manuscript",
    "Daniel 2:4; Ezra 4:8; Genesis 31:47",
    "Aramaic was widely used across the ancient Near East. Parts of Daniel and Ezra are written in Aramaic, and the Targums rendered Scripture into Aramaic."
  ],
  "language-greek-manuscript.jpg": [
    "A Greek Papyrus of Paul's Letters",
    "John 19:20; Acts 21:37",
    "The New Testament was written in Koine Greek, the common language through which the Gospel spread across the Roman world."
  ],
  "tribe-zebulun-lower-galilee.jpg": [
    "The Hills of Lower Galilee",
    "Joshua 19:10–16",
    "Zebulun received land in the hills of Lower Galilee, north of Issachar."
  ],
  "refuge-ramoth-gilead.jpg": [
    "The Highlands of Gilead near Ajlun",
    "Deuteronomy 4:43; Joshua 20:8",
    "Ramoth-gilead, in the hills of Gilead east of the Jordan, was the central City of Refuge for the tribes east of the river."
  ],
  "patriarch-methuselah.jpg": [
    "Methuselah",
    "Genesis 5:25–27",
    "Methuselah, the son of Enoch and father of Lamech, lived 969 years, the longest life recorded in Scripture."
  ],
  "patriarch-terah.jpg": [
    "Terah and the Departure of Abram",
    "Genesis 11:26–32",
    "Terah took his son Abram from Ur of the Chaldees toward Canaan, and the family settled in Haran, where Terah died."
  ],
  "crusade-council-clermont.jpg": [
    "The Council of Clermont",
    "AD 1095",
    "At the Council of Clermont in November 1095, Urban II called for the expedition that became the First Crusade."
  ],
  "crusade-siege-antioch.jpg": [
    "The Siege of Antioch",
    "AD 1097–1098",
    "The armies of the First Crusade besieged Antioch for many months before capturing the city in June 1098."
  ],
  "crusade-battle-hattin.jpg": [
    "Saladin and Guy of Lusignan after Hattin",
    "AD 1187",
    "Saladin defeated the army of the Kingdom of Jerusalem at the Horns of Hattin and captured King Guy of Lusignan."
  ],
  "crusade-siege-acre.jpg": [
    "The Siege of Acre during the Third Crusade",
    "AD 1189–1191",
    "Richard I of England and Philip II of France joined the siege of Acre, which ended with the city's surrender in 1191."
  ],
  "crusade-fourth-constantinople.jpg": [
    "The Fourth Crusade Captures Constantinople",
    "AD 1204",
    "The Fourth Crusade turned against Constantinople and sacked the Christian city in April 1204."
  ],
  "crusade-granada.jpg": [
    "The Surrender of Granada",
    "AD 1492",
    "The surrender of Granada to Ferdinand and Isabella in January 1492 ended the last Muslim kingdom in Spain."
  ],
  "crusade-constantinople-717.jpg": [
    "The Siege of Constantinople, AD 717–718",
    "AD 717–718",
    "Constantinople withstood a year-long siege by the armies of the Umayyad Caliphate."
  ],
  "crusade-old-city-acre.jpg": [
    "The Old City of Acre",
    "AD 1291",
    "Acre was the last major stronghold of the Crusader Kingdom of Jerusalem on the mainland until the Mamluks captured it in 1291."
  ],
  "liberty-bill-of-rights.jpg": [
    "The United States Bill of Rights",
    "AD 1791 · Romans 14:5",
    "The first ten amendments to the Constitution, ratified in 1791, protect freedom of religion, speech, and other liberties."
  ],
  "migration-battle-aquae-sextiae.jpg": [
    "The Battle of Aquae Sextiae",
    "102 BC",
    "The Roman army of Marius defeated the Teutones and Ambrones near Aquae Sextiae in southern Gaul."
  ],
  "migration-battle-arausio.jpg": [
    "A Roman Coin Commemorating Marius",
    "105–101 BC",
    "After the Roman defeat by the Cimbri at Arausio in 105 BC, Marius led Rome to victory over the Cimbri and Teutones."
  ],
  "migration-australia.jpg": [
    "Botany Bay, Australia",
    "AD 1788",
    "The First Fleet from Britain arrived at Botany Bay in January 1788 and established a settlement at Sydney."
  ],
  "migration-new-zealand.jpg": [
    "The Treaty of Waitangi",
    "AD 1840",
    "The Treaty of Waitangi was signed in 1840 between representatives of the British Crown and many Māori chiefs."
  ],
  "migration-britain.jpg": [
    "The White Cliffs of Dover",
    "Great Britain",
    "The white cliffs of Dover stand on the southeastern coast of England, facing the European continent."
  ],
  "migration-canada-quebec.jpg": [
    "The Habitation at Quebec",
    "AD 1608",
    "Samuel de Champlain founded Quebec in 1608, establishing a lasting center of French settlement in Canada."
  ],
  "migration-france-paris.jpg": [
    "Notre-Dame Cathedral in Paris",
    "France · Medieval period",
    "Notre-Dame in Paris, begun in the twelfth century, became one of the great churches of medieval France."
  ],
  "jerusalem-jotapata.jpg": [
    "The Ruins of Ancient Jotapata",
    "AD 67",
    "Vespasian's army besieged the fortified town of Jotapata in Galilee for forty-seven days before taking it."
  ],
  "covenant-jeremiah.jpg": [
    "Jeremiah and the Promise of a New Covenant",
    "Jeremiah 31:31–34",
    "Jeremiah prophesied that the LORD would make a new covenant and write His law in the hearts of His people."
  ],
  "kingdom-zhou-china.jpg": [
    "Bronze Bells of the Zhou Period",
    "c. 1046–256 BC · China",
    "Tuned bronze bells were used in ceremonial music during the Zhou dynasty in ancient China."
  ]
});
  // End GS-351.

  Object.assign(SCENE_CATALOG, {
  "card-bible-study-presentation-mode.jpg": [
    "Bible Study Presentation Mode",
    "2 Timothy 3:16",
    "A presenter uses a laser pointer to teach about historical sites, lands, and the context of Scripture."
  ],
  "card-sermon-map-builder.jpg": [
    "Sermon Map Builder",
    "John 6:1–11",
    "A Bible passage is mapped to places in the Holy Land."
  ],
  "card-biblical-weights-measures-daily-life.jpg": [
    "Biblical Weights, Measures, Coins & Daily Life",
    "Leviticus 19:36",
    "A menorah, balance scale, measuring rod, shofar, coins, scrolls, grain, and carpenter’s tools illustrate daily life in biblical times."
  ],
  "card-jesus-mary-joseph-genealogy.jpg": [
    "The Two Branches of the Family Tree",
    "Matthew 1; Luke 3",
    "A golden tree represents the family lines recorded in Matthew 1 and Luke 3."
  ],
  "card-seven-churches-side-by-side.jpg": [
    "John on Patmos and the Seven Churches",
    "Revelation 1:9–11",
    "John writes on Patmos, overlooking Ephesus, Smyrna, Pergamum, Thyatira, Sardis, Philadelphia, and Laodicea."
  ]
});

  var AUTO_PANELS = [["#br3-panel-btl-map-builder .btl-body", ["card-sermon-map-builder.jpg"]], ["#btl-panel-btl-jesus-genealogy .btl-body", ["card-jesus-mary-joseph-genealogy.jpg"]], ["#btl-panel-btl-seven-churches-compare .btl-body", ["card-seven-churches-side-by-side.jpg"]], ["#br5-panel-bp-daniel-70-weeks .br5-body", ["daniel-70-weeks-jerusalem-decree.jpg"]], ["#br5-panel-bp-nebuchadnezzar-kingdoms .br5-body", ["four-beasts-daniel-7-vision.jpg"]], ["#br5-panel-bp-age-babylon-persia .br5-body", ["four-beasts-daniel-7-vision.jpg"]], ["#br5-panel-bp-levitical-cities .br5-body", ["cities-of-refuge-levitical-gates.jpg"]], ["#br3-panel-btl-weights-feasts .btl-body", ["card-biblical-weights-measures-daily-life.jpg", "ancient-biblical-coins-weights-shekel.jpg"]], ["#btl-panel-btl-parallel-timeline .btl-body", ["bible-timeline-eras-panorama.jpg"]], ["#btl-panel-btl-genealogy .btl-body", ["adam-to-jesus-generations-scroll.jpg"]], ["#btl-panel-btl-kings-prophets .btl-body", ["bible-timeline-eras-panorama.jpg"]], ["#btl-popup .btl-body", ["bible-timeline-eras-panorama.jpg"]], ["#bmt-panel .bmt-body", ["twelve-tribes-camp-banners-wilderness.jpg", "scythian-cimmerian-steppe-riders.jpg"]], ["#bcf-longevity-panel", ["adam-to-jesus-generations-scroll.jpg"]], ["#btl-panel-btl-tabernacle-priesthood .btl-body", ["wilderness-tabernacle-camp-sinai.jpg"]], ["#btl-panel-btl-revelation-ot-roots .btl-body", ["john-writing-revelation-patmos.jpg"]]];

  function normText(t) {
    return String(t || "").replace(/\s+/g, " ").trim();
  }

  function autoHtml(files, tag) {
    var items = files.map(sceneItem).filter(Boolean);
    if (!items.length) return "";
    var html = items.length === 1 ? picHtml(items[0]) : galleryHtml(items);
    return html.replace(/^<(figure|div) /, "<$1 data-bsp-auto=\"" + esc(tag) + "\" ");
  }

  function hasSrc(container, file) {
    var imgs = container.querySelectorAll("img.bsp-img");
    for (var i = 0; i < imgs.length; i += 1) {
      var src = imgs[i].getAttribute("src") || "";
      if (src.slice(-(file.length + 1)) === "/" + file || src === file) return true;
    }
    return false;
  }

  function selectedTitle(body) {
    var b = null;
    for (var i = 0; i < body.childNodes.length; i += 1) {
      var n = body.childNodes[i];
      if (n.nodeType === 1 && n.nodeName === "B") { b = n; break; }
      if (n.nodeType === 1 && (n.classList.contains("bsp-card") || n.classList.contains("bsp-gallery"))) continue;
      if (n.nodeType === 3 && !normText(n.nodeValue)) continue;
      break;
    }
    if (!b) return null;
    var name = "";
    var x = b.nextSibling;
    while (x && x.nodeName !== "BR") {
      if (x.nodeType === 3) name += x.nodeValue;
      else if (x.nodeType === 1 && !(x.classList.contains("bsp-card") || x.classList.contains("bsp-gallery"))) name += x.textContent;
      x = x.nextSibling;
    }
    return { layer: normText(b.textContent), name: normText(name) };
  }

  function injectSelected() {
    var body = document.getElementById("selected-body");
    var box = document.getElementById("selected");
    if (!body || !box || box.hidden) return;
    var t = selectedTitle(body);
    if (!t) return;
    if (body.querySelector('[data-ba-atlas-picture]')) return;
    var files = AUTO_SELECTED[t.layer + "||" + t.name] || AUTO_SELECTED[t.layer + "||*"];
    if (!files) return;
    var missing = files.filter(function (f) { return !hasSrc(body, f); });
    if (!missing.length) return;
    var tag = t.layer + "||" + t.name;
    if (body.querySelector('[data-bsp-auto="' + tag.replace(/"/g, "") + '"]')) return;
    var holder = document.createElement("div");
    holder.innerHTML = autoHtml(missing, tag);
    var br = null;
    for (var i = 0; i < body.childNodes.length; i += 1) {
      if (body.childNodes[i].nodeName === "BR") { br = body.childNodes[i]; break; }
    }
    var ref = br ? br.nextSibling : body.firstChild;
    while (holder.firstChild) body.insertBefore(holder.firstChild, ref);
  }

  function injectFallTimeline() {
    var title = document.querySelector(".fjt-stage-title");
    var ro = document.getElementById("fjt-readout");
    if (!title || !ro) return;
    var txt = normText(title.textContent);
    if (txt.indexOf("Herod's Temple") !== 0 && txt.indexOf("Temple Burned") < 0) return;
    if (hasSrc(ro, "fall-of-jerusalem-ad70-temple.jpg")) return;
    var holder = document.createElement("div");
    holder.innerHTML = autoHtml(["fall-of-jerusalem-ad70-temple.jpg"], "fj-temple");
    var card = ro.querySelector(".fj-card") || ro;
    card.insertBefore(holder.firstChild, card.firstChild);
  }

  function injectPanels() {
    AUTO_PANELS.forEach(function (pair) {
      var host = document.querySelector(pair[0]);
      if (!host) return;
      var panel = host.closest("[hidden]");
      if (panel) return;
      var missing = pair[1].filter(function (f) { return !hasSrc(host, f); });
      if (!missing.length) return;
      var holder = document.createElement("div");
      holder.innerHTML = autoHtml(missing, pair[0]);
      var ref;
      if (host.id === "bcf-longevity-panel") {
        var tb = host.querySelector(".bcfl-toolbar");
        ref = tb ? tb.nextSibling : host.firstChild;
      } else if (host.closest("#btl-panel-btl-jesus-genealogy") || host.closest("#br5-panel-bp-nebuchadnezzar-kingdoms")) {
        // Keep the chapter filters and view switcher at the top.
        ref = null;
      } else {
        ref = host.firstChild;
      }
      var kids = [];
      while (holder.firstChild) kids.push(holder.removeChild(holder.firstChild));
      kids.forEach(function (k) { host.insertBefore(k, ref); });
    });
  }

  function injectAll() {
    try { injectSelected(); } catch (e) { /* never break popups */ }
    try { injectFallTimeline(); } catch (e) { /* never break popups */ }
    try { injectPanels(); } catch (e) { /* never break popups */ }
  }

  // GS-328: read-only catalog for the Bible Image Gallery. Returns fresh frozen copies.
  var GALLERY_FALLBACK_KEYS = {
    "bcf:mount-ararat": ["noahs-ark-ararat.jpg"],
    "bld:solomons-temple": ["solomons-temple-dedication-jerusalem.jpg"],
    "era:be-ruth-samuel|Bethlehem": ["nativity-bethlehem-shepherds.jpg", "wise-men-magi-star-bethlehem.jpg"],
    "era:be-highways-geo|Jordan River": ["jesus-baptism-jordan.jpg"]
  };
  var LEGACY_PICTURE_KEYS = {
  "era:be-flood-babel|Plain of Shinar & Tower of Babel": [
    "babel-tower-scattering.jpg"
  ],
  "era:cp-exodus-route-traditional-sites|Red Sea Crossing": [
    "red-sea-crossing.jpg"
  ],
  "era:cp-exodus-route-traditional-sites|Mount Sinai (Jabal Musa)": [
    "mount-sinai-ten-commandments.jpg"
  ],
  "era:be-joshua|Jericho": [
    "jericho-walls-falling.jpg"
  ],
  "era:be-exile|Babylon": [
    "daniel-lions-den-babylon.jpg"
  ],
  "era:be-apostles|Jerusalem (Pentecost)": [
    "pentecost-upper-room.jpg"
  ],
  "era:be-paul|Athens": [
    "paul-mars-hill-athens.jpg"
  ],
  "bcf:mount-ararat": [
    "noahs-ark-ararat.jpg"
  ],
  "bcf:peleg-babel": [
    "babel-tower-scattering.jpg"
  ]
};
  function getCatalog() {
    return Object.freeze(Object.keys(SCENE_CATALOG).map(function (file) {
      var c = SCENE_CATALOG[file];
      return Object.freeze({ file: file, src: srcOf(file), title: c[0], ref: c[1], caption: c[2] });
    }));
  }
  function copyMap(src) {
    var out = {};
    Object.keys(src).forEach(function (k) { out[k] = src[k].slice(); });
    return out;
  }
  Object.defineProperty(root, "BIBLE_PICTURES", {
    value: Object.freeze({
      getCatalog: getCatalog,
      getSceneKeys: function () {
        var out = copyMap(SCENE_KEYS);
        Object.keys(LEGACY_PICTURE_KEYS).forEach(function (k) {
          out[k] = (out[k] || []).concat(LEGACY_PICTURE_KEYS[k]);
        });
        Object.keys(GALLERY_FALLBACK_KEYS).forEach(function (k) {
          out[k] = (out[k] || []).concat(GALLERY_FALLBACK_KEYS[k]);
        });
        return out;
      },
      getAutoSelected: function () { return copyMap(AUTO_SELECTED); },
      getStudyPictures: function () { return { keys: STUDY_KEYS, geo: STUDY_GEO }; }
    }),
    writable: false, configurable: false, enumerable: true
  });

  root.GsaBibleScenePicHtml = picHtml;
  root.GsaBibleScenesHtml = scenesHtml;
  root.GsaBibleSceneGalleryHtml = galleryHtml;
  root.GsaBibleScenePicClose = closeLightbox;
})(typeof window !== "undefined" ? window : this);
