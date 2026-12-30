/* globalbiblehistory.app only — Ten Plagues of Egypt (Exodus 7–12) (GS-327):
 *   Ten Plagues of Egypt (Exodus 7–12) -> 1500–1050 BC · Exodus, Conquest & Judges (bible-era-2)
 * 10 numbered, dated (1446 BC) pins spread across biblical Egypt, one for each plague, from the Nile
 * turned to blood to the death of the firstborn and the Passover. Every pin pairs "What Scripture Said"
 * with "What Happened" and notes the Egyptian gods the LORD judged (Exodus 12:12; Numbers 33:4).
 * The 1446 BC date follows the site's Exodus chronology (1 Kings 6:1).
 * Zero outbound links.
 */
(function (root) {
  "use strict";
  var REG = root.GSX_REGISTRY || (root.GSX_REGISTRY = { layers: [], newGroups: [] });
  if (!REG.layers) return;

  var KIND = "bible-ten-plagues";
  var KV = "bex-ten-plagues";

  var LAYERS = {};
  LAYERS[KV] = {
    key: KV, name: "Ten Plagues of Egypt (Exodus 7–12)", group: "bible-era-2", sub: "Exodus, Conquest & Judges", color: "#b91c1c",
    episodes: "Exodus 7–12; Exodus 12:12; Numbers 33:4; Psalm 78:43–51; Psalm 105:27–36",
    desc: "10 numbered, dated pins (1446 BC), one for each of the ten plagues of Egypt: water turned to blood, frogs, gnats, swarms of flies, death of livestock, boils, hail and fire, locusts, three days of darkness, and the death of the firstborn with the Passover. Each pin gives the Scripture, what happened, and the Egyptian gods the LORD judged, and shows its own painting.",
    fly: [31.65, 30.35, 420000]
  };
  var CREDIT = "Sources: Exodus 7–12; Numbers 33:4; Psalm 78:43–51; Psalm 105:27–36. The notes on the Egyptian gods follow the biblical statement that the LORD executed judgment against all the gods of Egypt (Exodus 12:12; Numbers 33:4). The 1446 BC date follows the site's Exodus chronology. Zero outbound links.";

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

  var GOLD = "#f59e0b";
  var PINS = {};
  PINS[KV] = [
    P("plague-01-blood", "Plague 1 · Water Turned to Blood", 30.95, 31.60, "#b91c1c", "Plague 1: Water Turned to Blood", "1446 BC", "Nile riverbank near Pi-Ramesse (Qantir) · Eastern Nile Delta",
      "Exodus 7:14–25", "“All the waters that were in the river were turned to blood. And the fish that was in the river died; and the river stank, and the Egyptians could not drink of the water of the river.” (Ex 7:20–21)",
      "The LORD struck the Nile, the lifeblood of Egypt, and turned its water to blood. This was a judgment on Egypt's gods tied to the Nile, such as Hapi, the spirit of the Nile's flooding, and Khnum, the ram-headed guardian of the Nile's source.",
      "Moses and Aaron met Pharaoh at the river in the morning, and Aaron stretched out his rod over the waters of Egypt. The fish died, the river stank, and the Egyptians dug around the river for water to drink. Pharaoh's magicians did the same with their enchantments, and Pharaoh's heart was hardened. The plague lasted seven days (Ex 7:25).",
      "Exodus 7:14–25; Exodus 12:12; Numbers 33:4", { god: "Judgment on the gods of the Nile: Hapi and Khnum" }),
    P("plague-02-frogs", "Plague 2 · Frogs", 30.80, 31.84, "#65a30d", "Plague 2: Frogs", "1446 BC", "Royal palace of Pi-Ramesse (Qantir) · Eastern Nile Delta",
      "Exodus 8:1–15", "“The river shall bring forth frogs abundantly, which shall go up and come into thine house, and into thy bedchamber, and upon thy bed… and into thine ovens, and into thy kneadingtroughs.” (Ex 8:3)",
      "Frogs came up out of the river and covered the land of Egypt, even Pharaoh's own house. This was a judgment on Heqet, the frog-headed goddess of fertility and birth.",
      "Aaron stretched out his hand over the waters, and frogs came up and covered the land. The magicians brought up frogs too, but they could not remove them. Pharaoh called for Moses and Aaron and begged, “Intreat the LORD, that he may take away the frogs from me, and from my people.” Moses set the time, the frogs died, and the Egyptians gathered them in heaps; but when Pharaoh saw there was respite, he hardened his heart.",
      "Exodus 8:1–15; Exodus 12:12", { god: "Judgment on Heqet, the frog-headed goddess of fertility" }),
    P("plague-03-gnats", "Plague 3 · Gnats from the Dust", 31.00, 31.93, "#a16207", "Plague 3: Gnats from the Dust", "1446 BC", "Zoan (Tanis) · Northeastern Nile Delta",
      "Exodus 8:16–19", "“Aaron stretched out his hand with his rod, and smote the dust of the earth, and it became lice in man, and in beast; all the dust of the land became lice throughout all the land of Egypt.” (Ex 8:17)",
      "The dust of the ground itself became gnats (lice) on people and animals. This was a judgment on Geb, the Egyptian god of the earth. Here the magicians failed and confessed, “This is the finger of God.”",
      "This plague came without warning. The magicians tried to bring forth gnats with their enchantments but could not, so there were gnats upon man and beast. Then the magicians said unto Pharaoh, “This is the finger of God”: but Pharaoh's heart was hardened, and he hearkened not unto them.",
      "Exodus 8:16–19; Psalm 78:43 (Zoan)", { god: "Judgment on Geb, the god of the earth" }),
    P("plague-04-flies", "Plague 4 · Swarms of Flies", 30.57, 31.51, "#78716c", "Plague 4: Swarms of Flies", "1446 BC", "Bubastis area · Nile Delta near the border of Goshen",
      "Exodus 8:20–32", "“I will sever in that day the land of Goshen, in which my people dwell, that no swarms of flies shall be there; to the end thou mayest know that I am the LORD in the midst of the earth.” (Ex 8:22)",
      "Swarms of flies filled the houses of the Egyptians and corrupted the land. This was a judgment on Egyptian deities such as Khepri, the scarab-beetle god of the rising sun. Here God first clearly separated His people: no swarms came to the land of Goshen, where Israel lived.",
      "The LORD told Moses to meet Pharaoh early as he came out to the water. Swarms of flies came into Pharaoh's house, his servants' houses, and all the land of Egypt. Pharaoh offered to let Israel sacrifice “in the land,” then agreed they could go into the wilderness if they would not go very far away. After Moses prayed and the flies were removed, Pharaoh hardened his heart again and would not let the people go.",
      "Exodus 8:20–32; Psalm 78:45", { god: "Judgment on Khepri, the scarab god · Goshen set apart" }),
    P("plague-05-livestock", "Plague 5 · Death of Egyptian Livestock", 29.85, 31.25, "#92400e", "Plague 5: Death of Egyptian Livestock", "1446 BC", "Memphis · center of the sacred Apis bull, Lower Egypt",
      "Exodus 9:1–7", "“The hand of the LORD is upon thy cattle which is in the field, upon the horses, upon the asses, upon the camels, upon the oxen, and upon the sheep: there shall be a very grievous murrain.” (Ex 9:3)",
      "A grievous pestilence killed the livestock of Egypt: horses, donkeys, camels, cattle and sheep. This was a judgment on the sacred bull Apis of Memphis and on Hathor, the cow goddess. Of the cattle of Israel not one died.",
      "The LORD set a fixed time: “To morrow the LORD shall do this thing in the land.” Pharaoh sent, and indeed not one of the cattle of the Israelites was dead. Yet Pharaoh's heart was hardened, and he did not let the people go.",
      "Exodus 9:1–7; Exodus 12:12", { god: "Judgment on Apis and Hathor · Israel's livestock spared" }),
    P("plague-06-boils", "Plague 6 · Boils", 30.46, 31.78, "#dc2626", "Plague 6: Boils", "1446 BC", "Royal court at Avaris–Ramesse · Eastern Nile Delta",
      "Exodus 9:8–12", "“They took ashes of the furnace, and stood before Pharaoh; and Moses sprinkled it up toward heaven; and it became a boil breaking forth with blains upon man, and upon beast.” (Ex 9:10)",
      "Boils broke out on people and animals throughout Egypt. This was a judgment on Egypt's healing deities, such as Isis and the deified physician Imhotep. The magicians themselves were struck and could not stand before Moses.",
      "The LORD told Moses and Aaron to take handfuls of ashes from a furnace and sprinkle them toward heaven in Pharaoh's sight. The ashes became fine dust over all Egypt and boils on man and beast. The magicians could not stand before Moses because of the boils, for the boil was upon them and upon all the Egyptians. The LORD hardened Pharaoh's heart.",
      "Exodus 9:8–12", { god: "Judgment on Isis and Imhotep, healing deities" }),
    P("plague-07-hail", "Plague 7 · Hail and Fire", 29.98, 31.13, "#38bdf8", "Plague 7: Hail and Fire", "1446 BC", "Giza and the flax and barley fields of Lower Egypt",
      "Exodus 9:13–35", "“The LORD sent thunder and hail, and the fire ran along upon the ground… So there was hail, and fire mingled with the hail, very grievous.” (Ex 9:23–24)",
      "The worst hailstorm in Egypt's history, with fire mingled with the hail, struck every person, animal and plant left in the field. This was a judgment on sky and storm powers such as Nut, the sky goddess, and Seth. Only in the land of Goshen, where the children of Israel were, was there no hail. Servants of Pharaoh who feared the word of the LORD brought their servants and livestock indoors and were spared.",
      "The hail struck the flax and the barley, for the barley was in the ear and the flax was bolled; but the wheat and the rie were not struck, for they had not grown up. Pharaoh confessed, “I have sinned this time: the LORD is righteous, and I and my people are wicked,” and asked Moses to pray. When the rain, hail and thunder stopped, Pharaoh sinned yet more and hardened his heart.",
      "Exodus 9:13–35; Psalm 78:47–48", { god: "Judgment on Nut and Seth · Goshen spared" }),
    P("plague-08-locusts", "Plague 8 · Swarms of Locusts", 30.56, 32.10, "#ca8a04", "Plague 8: Swarms of Locusts", "1446 BC", "Pithom (Wadi Tumilat) · Eastern Nile Delta",
      "Exodus 10:1–20", "“The LORD brought an east wind upon the land all that day, and all that night; and when it was morning, the east wind brought the locusts.” (Ex 10:13)",
      "Locusts covered the face of the whole earth so that the land was darkened, and they ate every plant and all the fruit of the trees that the hail had left. This was a judgment on Osiris and the crop and harvest deities of Egypt. Pharaoh's own servants pleaded with him: “Knowest thou not yet that Egypt is destroyed?”",
      "Moses warned that the locusts would fill the houses of Pharaoh, his servants and all the Egyptians, something neither their fathers nor their fathers' fathers had seen. Pharaoh's servants urged him to let the men go, and Pharaoh offered to let only the men go. Moses stretched out his rod, and the east wind brought the locusts. After Pharaoh confessed his sin, the LORD turned a mighty strong west wind, which took away the locusts and cast them into the Red Sea; there remained not one locust in all the coasts of Egypt.",
      "Exodus 10:1–20; Psalm 78:46; Psalm 105:34–35", { god: "Judgment on Osiris and the crop deities" }),
    P("plague-09-darkness", "Plague 9 · Three Days of Darkness", 30.13, 31.30, "#4338ca", "Plague 9: Three Days of Darkness", "1446 BC", "Heliopolis (biblical On) · center of the worship of the sun god Ra",
      "Exodus 10:21–29", "“There was a thick darkness in all the land of Egypt three days: they saw not one another, neither rose any from his place for three days: but all the children of Israel had light in their dwellings.” (Ex 10:22–23)",
      "A darkness that could be felt covered Egypt for three days. This was a judgment on Ra, the sun god, whose great center of worship was Heliopolis (On). All the children of Israel had light in their dwellings in Goshen.",
      "Moses stretched out his hand toward heaven, and there was thick darkness in all the land of Egypt for three days. Pharaoh called Moses and said Israel could go, but their flocks and herds must stay. Moses answered that not a hoof would be left behind. Pharaoh told Moses to get away from him and never see his face again, and Moses said, “Thou hast spoken well, I will see thy face again no more.”",
      "Exodus 10:21–29; Genesis 41:45 (On)", { god: "Judgment on Ra, the sun god · Israel had light" }),
    P("plague-10-passover", "Plague 10 · Death of the Firstborn & Passover", 30.62, 32.30, "#f8fafc", "Plague 10: Death of the Firstborn & Passover", "1446 BC", "Land of Goshen · Rameses and Succoth, where Israel began the Exodus",
      "Exodus 11:1–12:36", "“I will pass through the land of Egypt this night, and will smite all the firstborn in the land of Egypt, both man and beast; and against all the gods of Egypt I will execute judgment: I am the LORD.” (Ex 12:12)",
      "At midnight the LORD struck all the firstborn in Egypt, from the firstborn of Pharaoh to the firstborn of the captive and of the cattle. This was a judgment on Pharaoh himself, who was treated as a god, and “against all the gods of Egypt.” Each Israelite household killed an unblemished lamb and put its blood on the two side posts and the upper door post, and the LORD passed over those houses.",
      "There was a great cry in Egypt, for there was not a house where there was not one dead. Pharaoh called for Moses and Aaron by night and said, “Rise up, and get you forth from among my people.” The Egyptians urged the people to hurry out, and Israel left Rameses for Succoth, about six hundred thousand men on foot besides children, with flocks, herds and the goods the Egyptians gave them. The Passover became a lasting memorial for Israel.",
      "Exodus 11:1–12:36; Exodus 12:29–37; Numbers 33:3–4", { god: "Judgment on Pharaoh and against all the gods of Egypt (Ex 12:12)" })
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
    out.push('<div class="bex-compare">');
    out.push('<div class="bex-box bex-scripture"><div class="bex-box-title">&#128220; What Scripture Said</div><div class="bex-ref">' + esc(p.sRef) + '</div><div class="bex-quote">' + esc(p.sQuote) + '</div>' + (p.sNote ? '<div class="bex-note">' + esc(p.sNote) + '</div>' : "") + (p.god ? '<div class="bex-note bex-god"><b>' + esc(p.god) + '</b></div>' : "") + '</div>');
    out.push('<div class="bex-box bex-history"><div class="bex-box-title">&#127963; What Happened</div><div class="bex-hdate">' + esc(p.date) + '</div><div class="bex-htext">' + esc(p.hText) + '</div><div class="bex-wit"><b>Witnesses:</b> ' + esc(p.witnesses) + '</div></div>');
    out.push('</div>');
    return out.join("");
  }

  function legendHtml(k) {
    var out = ['<div class="bex-legend">'];
    (SHAPES[k] || []).forEach(function (s) {
      out.push('<span><i class="' + (s.type === "area" ? "bex-swatch" : "bex-swatch") + '" style="background:' + s.color + '"></i>' + esc(s.label) + '</span>');
    });
    (ROUTE_LEGEND[k] || []).forEach(function (r) {
      out.push('<span><i class="bex-line" style="background:' + ROUTE_COLORS[r[0]] + '"></i>' + esc(r[1]) + '</span>');
    });
    out.push('</div>');
    return out.join("");
  }

  function cardHtml(p) {
    var k = p.layerKey;
    var list = PINS[k];
    var out = ['<div class="bex-card" data-bex-layer="' + esc(k) + '">'];
    if (p.type) {
      out.push('<div class="bex-top"><span class="bex-step">' + (p.type === "area" ? "Dated area" : "Dated territory") + '</span><span class="bex-date">' + esc(p.date) + '</span></div>');
    } else {
      out.push('<div class="bex-top"><span class="bex-step">Pin ' + p.n + ' of ' + list.length + '</span><span class="bex-date">' + esc(p.date) + '</span></div>');
    }
    if (p.place) out.push('<div class="bex-place">' + esc(p.place) + '</div>');
    out.push(compareHtml(p));
    // GS-309: Batches 3-5 scene pictures (lookup in bible-pictures.js).
    if (p && p.id) out.push(root.GsaBibleScenesHtml ? root.GsaBibleScenesHtml("bex:" + (p.id)) : "");
    if (!p.type) {
      out.push('<div class="bex-nav">' + list.map(function (q) {
        return '<button type="button" class="bex-nav-btn' + (q.id === p.id ? " is-current" : "") + '" data-bex-jump="' + esc(k + "|" + q.id) + '" title="' + esc(q.name + " · " + q.date) + '">' + q.n + '</button>';
      }).join("") + '</div>');
    }
    out.push(legendHtml(k));
    out.push('<span class="bex-credit">' + esc(LAYERS[k].episodes) + '. ' + esc(CREDIT.replace(/^Sources: /, 'Other sources: ')) + '</span>');
    out.push('</div>');
    return out.join("");
  }

  function titleOf(p) { return (p.type ? p.label : p.name) + " · " + p.date; }

  // ------------------------------------------------------------------ popup chrome: minimize button
  function ensureMinButton() {
    var card = document.getElementById("selected");
    if (!card || card.querySelector(".bex-pin-min")) return;
    var b = document.createElement("button");
    b.type = "button";
    b.className = "bex-pin-min";
    b.title = "Minimize";
    b.setAttribute("aria-label", "Minimize");
    b.innerHTML = "&minus;";
    b.addEventListener("click", function (ev) {
      ev.stopPropagation();
      var min = card.classList.toggle("bex-pin-minimized");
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
    var ours = !!body.querySelector(".bex-card") && !card.hidden;
    if (ours) keepDockedPanel();
    var btn = card.querySelector(".bex-pin-min");
    if (ours) {
      ensureMinButton();
      card.classList.add("bex-pin-open");
    } else {
      if (btn) btn.remove();
      card.classList.remove("bex-pin-open", "bex-pin-minimized");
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
    var c = body.querySelector(".bex-card");
    if (c && (!k || c.getAttribute("data-bex-layer") === k)) {
      card.hidden = true;
      card.classList.remove("is-open", "bex-pin-open", "bex-pin-minimized");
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
    return { lat: p.lat, lon: p.lon, name: titleOf(p), bexId: p.id, bexLayer: key, xlKey: key, xl: true, layer: "xl:" + key, kind: kindLabel };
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
    var item = { lat: s.center[1], lon: s.center[0], name: titleOf(s), bexShape: s.id, bexLayer: key, xlKey: key, xl: true, layer: "xl:" + key, kind: LAYERS[key].name };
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
      card.classList.remove("bex-pin-minimized");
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
      var b = ev.target && ev.target.closest ? ev.target.closest("[data-bex-jump]") : null;
      if (!b) return;
      ev.preventDefault();
      openPin(b.getAttribute("data-bex-jump"));
    });
  }

  var loader = {
    add: function (Lr, s, api) {
      viewerRef = api && typeof api.viewer === "function" ? api.viewer() : root.viewer;
      var key = Lr.key;
      if (!LAYERS[key]) return { bex: false };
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
      return { bex: true, count: PINS[key].length };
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
      var key = item.bexLayer || item.xlKey;
      var p = item.bexShape ? pinIndex[key + "|shape:" + item.bexShape] : pinIndex[key + "|" + item.bexId];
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

  root.GsaBibleTenPlagues = {
    layers: LAYERS, pins: PINS, shapes: SHAPES, routes: ROUTES, cardHtml: cardHtml, openPin: openPin,
    entities: function (k) { return (entsByKey[k] || []).length; }, credit: CREDIT
  };
})(window);
