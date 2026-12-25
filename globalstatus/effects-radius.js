/* Global Status effects-radius layer.
 * Will Casey's CEX-62.2 / Glasstone & Dolan calculator, drawn on the
 * existing Cesium globe. Not NUKEMAP, and not the NUCLEAR layer in blast.js.
 */
(function (root) {
  "use strict";

// Published CEX-62.2 coefficients. Input and output units are the report's.
var CEX = {
  surfaceScaledMiles: [-0.1307982, -0.6836211, 0.1091296, -0.0167348],
  airScaledMiles: [0.1292768, -0.7227471, 0.0147366, 0.0135239],
  scaledHeightFeet: [3.2015016, -0.3263444],
  thermalMilesFromQOverW: [-0.0193419, -0.4804553, -0.0055685, 0.0002013],
  firstDegreeCal: [0.3141555, 0.059904, 0.0007636, -0.0002015],
  secondDegreeCal: [0.6025982, 0.0201394, 0.0139640, 0.0008559]
};
var MILES_TO_KM = 1.609344;
var FEET_PER_MILE = 5280;
// 7.06 cal/cm² at 1 kt is the third-degree exposure that equation 2.108
// places at 0.37 miles, the usual tabulated 1 kt radius. Yield dependence
// follows the report's second-degree curve.
var THIRD_DEGREE_AT_1KT = 7.06;

// log10 polynomial used by the CEX-62.2 curve fits: 10^(a0 + a1 log10 x + ...).
function logPoly(x, coeffs) {
  var lx = Math.log(x) / Math.LN10;
  var sum = 0;
  var power = 1;
  for (var i = 0; i < coeffs.length; i++) {
    sum += coeffs[i] * power;
    power *= lx;
  }
  return Math.pow(10, sum);
}

function referenceYield(kt) {
  if (kt > 20000) return { kt: kt / 1000, scale: 10 };
  if (kt < 1) return { kt: kt * 1000, scale: 0.1 };
  return { kt: kt, scale: 1 };
}

function blastMiles(kt, psi, airburst) {
  var ref = referenceYield(kt);
  var coeffs = airburst ? CEX.airScaledMiles : CEX.surfaceScaledMiles;
  var scaled = logPoly(psi, coeffs);
  return scaled * Math.pow(ref.kt, 1 / 3) * ref.scale;
}

function optimumHeightFeet(kt, psi) {
  var ref = referenceYield(kt);
  return logPoly(psi, CEX.scaledHeightFeet) * Math.pow(ref.kt, 1 / 3) * ref.scale;
}

function exposureCal(kt, kind) {
  var ref = referenceYield(kt);
  if (kind === "first") return logPoly(ref.kt, CEX.firstDegreeCal);
  var second = logPoly(ref.kt, CEX.secondDegreeCal);
  if (kind === "second") return second;
  var secondAt1 = logPoly(1, CEX.secondDegreeCal);
  return THIRD_DEGREE_AT_1KT * (second / secondAt1);
}

function thermalSlantMiles(kt, calories, airburst) {
  var ref = referenceYield(kt);
  var divisor = airburst ? ref.kt : 0.7 * ref.kt;
  var ratio = calories / divisor;
  if (!(ratio > 0)) return null;
  return logPoly(ratio, CEX.thermalMilesFromQOverW) * ref.scale;
}

// CEX-62.2 equation 2.116. Slant range in miles from yield (kt) and dose (rem).
function promptSlantMiles(kt, rem) {
  var a = 0.1237561, a_ = 0.0143624;
  var b = 0.0994027, b_ = -0.0000816;
  var c = 0.0011878, c_ = -0.0000014;
  var d = -0.0002481, d_ = 0.0054734;
  var e = 0.0000096, e_ = -0.0003272;
  var f = -0.1308215, f_ = 0.0000106;
  var g = 0.0009881, g_ = -0.0001220;
  var h = -0.0032363, h_ = 0.0000217;
  var i = 0.0000111, i_ = -0.0000006;
  var logI = Math.log(rem) / Math.LN10;
  var logI2 = logI * logI;
  var logI3 = logI2 * logI;
  var logW = Math.log(kt) / Math.LN10;
  var distance = a + (b + a_ * logI + d_ * logI2 + g_ * logI3) * logW;
  distance += (c + b_ * logI + e_ * logI2 + h_ * logI3) * Math.pow(logW, 3);
  distance += (d + c_ * logI + f_ * logI2 + i_ * logI3) * Math.pow(logW, 5);
  distance += e * Math.pow(logW, 7) + f * logI + g * logI2 + h * logI3;
  distance += i * Math.pow(logI, 5);
  return Math.pow(10, distance);
}

// Glasstone & Dolan 2.127. Maximum radius is about twice the breakaway radius.
function fireballMiles(kt, surface) {
  var breakawayFeet = (surface ? 145 : 110) * Math.pow(kt, 0.4);
  return (2 * breakawayFeet) / FEET_PER_MILE;
}

// Glasstone & Dolan 6.09. Apparent crater radius in dry soil, contact burst.
function craterMiles(kt) {
  return (60 * Math.pow(kt, 1 / 3)) / FEET_PER_MILE;
}

function groundFromSlant(slantMiles, heightFeet) {
  var heightMiles = heightFeet / FEET_PER_MILE;
  if (slantMiles <= heightMiles) return 0;
  return Math.sqrt(slantMiles * slantMiles - heightMiles * heightMiles);
}

function formatRadius(miles) {
  if (miles === 0) return "Does not reach the ground";
  if (!(miles > 0) || !isFinite(miles)) return "Outside the published curve";
  var km = miles * MILES_TO_KM;
  var feet = miles * FEET_PER_MILE;
  if (km < 1) {
    return round(km * 1000) + " m  ·  " + round(feet) + " ft";
  }
  return round(km) + " km  ·  " + round(miles) + " mi";
}

function round(n) {
  var abs = Math.abs(n);
  var digits = abs >= 100 ? 0 : abs >= 10 ? 1 : 2;
  return n.toFixed(digits);
}

function formatYield(kt) {
  var amount = kt;
  var unit = " kilotons";
  if (kt < 1) {
    amount = kt * 1000;
    unit = " tons";
  } else if (kt >= 1000) {
    amount = kt / 1000;
    unit = " megatons";
  }
  var text = Math.abs(amount - Math.round(amount)) < 1e-8 ? String(Math.round(amount)) : round(amount).replace(/(\.\d*?)0+$/, "$1").replace(/\.$/, "");
  return text + unit;
}


  var M_PER_MILE = 1609.344;

  function formatRadiusMiKm(miles) {
    if (miles === 0) return "Does not reach the ground";
    if (!(miles > 0) || !isFinite(miles)) return "Outside the published curve";
    var km = miles * MILES_TO_KM;
    var text = round(miles) + " mi  ·  " + round(km) + " km";
    if (km < 1) text += "  (" + round(km * 1000) + " m)";
    return text;
  }

  function formatRadiusParts(miles) {
    if (!(miles > 0) || !isFinite(miles)) return { mi: "—", km: "—", m: "—" };
    var km = miles * MILES_TO_KM;
    return { mi: round(miles) + " mi", km: round(km) + " km", m: round(km * 1000) + " m" };
  }

  function distanceMiles(lon1, lat1, lon2, lat2) {
    var R = 3958.8;
    var p1 = lat1 * Math.PI / 180, p2 = lat2 * Math.PI / 180;
    var dphi = (lat2 - lat1) * Math.PI / 180;
    var dl = (lon2 - lon1) * Math.PI / 180;
    var a = Math.sin(dphi / 2) * Math.sin(dphi / 2) +
      Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) * Math.sin(dl / 2);
    return 2 * R * Math.asin(Math.min(1, Math.sqrt(a)));
  }

  function row(name, meaning, miles, group, color) {
    var cls = group ? "group" : "";
    var value = (typeof miles === "string") ? miles : formatRadiusMiKm(miles);
    var swatch = color ? "<span class=\"swatch\" style=\"background:" + color + "\"></span>" : "";
    return "<tr><td class=\"" + cls + "\">" + swatch + name + "</td><td>" + meaning + "</td><td class=\"num\">" + value + "</td></tr>";
  }

  function el(id) {
    return document.getElementById(id);
  }

  function weaponLabelIfCurrent() {
    var select = el("effects-weapon");
    if (!select) return "";
    var opt = select.options[select.selectedIndex];
    if (!opt || !opt.value) return "";
    if (opt.getAttribute("data-amount") !== el("effects-yield").value.trim()) return "";
    if (opt.getAttribute("data-unit") !== el("effects-unit").value) return "";
    return opt.textContent;
  }

  function applyWeapon() {
    var select = el("effects-weapon");
    if (!select) return;
    var opt = select.options[select.selectedIndex];
    if (!opt || !opt.value) return;
    el("effects-yield").value = opt.getAttribute("data-amount");
    el("effects-unit").value = opt.getAttribute("data-unit");
  }

  function markPreset(kt) {
    document.querySelectorAll("#effects-presets .chip").forEach(function (button) {
      var match = Math.abs(Number(button.getAttribute("data-kt")) - kt) < 1e-9;
      button.setAttribute("aria-pressed", match ? "true" : "false");
    });
  }

  function readYieldKt() {
    var raw = Number(el("effects-yield").value);
    var unit = Number(el("effects-unit").value);
    if (!(raw > 0) || !isFinite(raw)) return null;
    return raw * unit;
  }

  function computeEffects(kt, air) {
    var hob = air ? optimumHeightFeet(kt, 5) : 0;
    var weapon = weaponLabelIfCurrent();
    var lead = weapon ? weapon + ". " : "";
    var note;
    if (air) {
      note = lead + "Optimum height for the 5 psi ring is " +
        round(hob * 0.3048) + " m (" + round(hob) + " ft). Blast radii below are already ground ranges at that height. Thermal and radiation radii are ground ranges from the slant range.";
    } else {
      note = lead + "Contact surface burst. Early fallout is a plume, not one of these circles, so it is not listed.";
    }
    var burstLabel = air ? "Airburst, optimum height" : "Contact surface burst";
    var yieldText = formatYield(kt) + " · " + burstLabel;
    var yieldLine = weapon ? weapon + " · " + yieldText : yieldText;

    var html = "";
    var rings = [];
    function addGroup(name, meaning) {
      html += row(name, meaning || "", "", true, "");
    }
    var phase = 0;
    function addRing(name, meaning, miles, color, opacity, stroke) {
      html += row(name, meaning, miles, false, color);
      if (typeof miles === "number" && miles > 0 && isFinite(miles)) {
        rings.push({
          phase: phase,
          name: name,
          meaning: meaning,
          miles: miles,
          color: color,
          opacity: opacity,
          stroke: stroke || color
        });
      }
    }

    addRing("Fireball", "Maximum luminous fireball. About twice the breakaway radius.", fireballMiles(kt, !air), "#ffe014", 0.92, "#e0b800");
    if (!air) {
      addRing("Crater", "Apparent crater radius in dry soil. Real craters vary with the ground.", craterMiles(kt), "#8d5a32", 0.55, "#6b3f22");
    }

    phase = 2;
    addGroup("Blast");
    addRing("20 psi", "Heavy damage. Reinforced concrete buildings are destroyed.", blastMiles(kt, 20, air), "#e10600", 0.5, "#b00000");
    addRing("5 psi", "Medium damage. Most houses collapse. This is the usual “blast radius.”", blastMiles(kt, 5, air), "#7a7a7a", 0.42, "#4e4e4e");
    addRing("1 psi", "Light damage. Windows break.", blastMiles(kt, 1, air), "#d0d0d0", 0.72, "#6a6a6a");

    phase = 1;
    addGroup("Thermal, on the ground", "Clear-air radiant heat. A wall or the curve of the earth blocks it.");
    [
      ["third", "3rd-degree burns", "About a 50% chance of a third-degree burn on bare skin.", "#ff8f1f", 0.48, "#e06a00"],
      ["second", "2nd-degree burns", "About a 50% chance of a second-degree burn on bare skin.", "#ffb04a", 0.4, "#e08920"],
      ["first", "1st-degree burns", "About a 50% chance of a first-degree burn on bare skin.", "#ffd27a", 0.55, "#e0a040"]
    ].forEach(function (item) {
      var slant = thermalSlantMiles(kt, exposureCal(kt, item[0]), air);
      var ground = slant == null ? null : groundFromSlant(slant, hob);
      addRing(item[1], item[2], ground, item[3], item[4], item[5]);
    });

    phase = 3;
    addGroup("Prompt radiation, on the ground", "Neutrons and gamma rays in the first minute. Not fallout.");
    [
      [1000, "Usually lethal even with medical care.", "#146b2e", 0.5, "#0d4a1f"],
      [500, "Often lethal without medical care.", "#2bd15a", 0.55, "#14913a"],
      [100, "Radiation sickness is likely. Cancer risk rises.", "#8fe7a8", 0.6, "#3aaa62"]
    ].forEach(function (item) {
      var rem = item[0];
      var slant = promptSlantMiles(kt, rem);
      var ground = groundFromSlant(slant, hob);
      addRing(rem + " rem", rem + " rem slant dose. " + item[1], ground, item[2], item[3], item[4]);
    });

    return { kt: kt, air: air, hob: hob, note: note, yieldLine: yieldLine, html: html, rings: rings };
  }

  var viewer = null;
  var source = null;
  var hooks = {};
  var bound = false;
  var active = false;
  var groundZero = null;
  var markerEntity = null;
  var ringEntities = [];
  var lastEffects = null;
  var positioned = false;
  // Every submitted test stays on the map as its own blast with its own
  // entities and results. currentBlast is the one tied to the current ground
  // zero (re-submitting there updates it); shownBlast is the one in the popup.
  var blasts = [];
  var blastSeq = 0;
  var currentBlast = null;
  var shownBlast = null;
  var savedBlast = null;

  function syncReopen() {
    var hudBtn = el("open-effects-hud");
    var blastBtn = el("open-effects-results");
    var hud = el("effects-hud");
    var popup = el("effects-results");
    if (hudBtn) hudBtn.hidden = !(active && hud && hud.hidden);
    if (blastBtn) blastBtn.hidden = !(active && savedBlast && popup && popup.hidden);
  }

  function blastFxHidden(on) {
    if (root.GsaNukeBlast && typeof root.GsaNukeBlast.setHidden === "function") {
      try { root.GsaNukeBlast.setHidden(on); } catch (err) {}
    }
  }

  function hideHud() {
    var hud = el("effects-hud");
    if (hud) hud.hidden = true;
    // Closing the panel lifts the blast picture; reopening brings it back.
    blastFxHidden(true);
    syncReopen();
  }

  function showHud() {
    if (!active) return;
    var hud = el("effects-hud");
    if (hud) hud.hidden = false;
    blastFxHidden(false);
    if (isMobile()) {
      var popup = el("effects-results");
      if (popup && !popup.hidden) {
        if (shownBlast) savedBlast = shownBlast;
        shownBlast = null;
        popup.hidden = true;
        popup.classList.remove("mobile-sheet");
      }
    }
    syncReopen();
  }

  function showSavedResults() {
    if (savedBlast) openBlast(savedBlast);
  }

  function isMobile() {
    return window.matchMedia && window.matchMedia("(max-width: 800px)").matches;
  }

  function setNote(text) {
    var note = el("effects-note");
    if (note) note.textContent = text;
  }

  function updateLede() {
    var lede = el("effects-lede");
    if (!lede) return;
    if (!groundZero) {
      lede.textContent = "Tap the globe to choose ground zero, then pick a weapon or type a yield and press Launch Nuke.";
    } else {
      lede.textContent = "Ground zero set. Adjust the settings and press Launch Nuke. Tap a new spot to move it.";
    }
  }

  function hidePopup() {
    var popup = el("effects-results");
    if (shownBlast) savedBlast = shownBlast;
    shownBlast = null;
    if (popup) {
      popup.hidden = true;
      popup.classList.remove("mobile-sheet");
    }
    hideRingCard();
    syncReopen();
  }

  var shownRing = null;
  var ringClickPos = null;

  function hideRingCard() {
    var card = el("effects-ring-card");
    shownRing = null;
    if (card) card.hidden = true;
  }

  function showRingCard(blast, ring, position) {
    var card = el("effects-ring-card");
    if (!card || !ring) return;
    // Don't use hidePopup() here — that would recurse into hideRingCard.
    var popup = el("effects-results");
    if (shownBlast) savedBlast = shownBlast;
    shownBlast = null;
    if (popup) {
      popup.hidden = true;
      popup.classList.remove("mobile-sheet");
    }
    shownRing = { blast: blast, ring: ring };
    ringClickPos = position || null;
    var swatch = el("effects-ring-swatch");
    var name = el("effects-ring-name");
    var meaning = el("effects-ring-meaning");
    var mi = el("effects-ring-mi");
    var km = el("effects-ring-km");
    var meters = el("effects-ring-m");
    if (swatch) swatch.style.background = ring.color || "#9fd4e2";
    if (name) name.textContent = ring.name;
    if (meaning) meaning.textContent = ring.meaning || "";
    var parts = formatRadiusParts(ring.miles);
    if (mi) mi.textContent = parts.mi;
    if (km) km.textContent = parts.km;
    if (meters) meters.textContent = parts.m;
    card.hidden = false;
    if (isMobile()) {
      var hud = el("effects-hud");
      if (hud) hud.hidden = true;
    }
    positionRingCard();
    syncReopen();
  }

  function positionRingCard() {
    var card = el("effects-ring-card");
    if (!card || card.hidden || !viewer) return;
    if (isMobile()) {
      card.style.left = "";
      card.style.top = "";
      card.style.transform = "";
      return;
    }
    var host = document.getElementById("cesium") || document.querySelector(".stage");
    var rect = host ? host.getBoundingClientRect() : { left: 12, top: 12, right: window.innerWidth - 12, bottom: window.innerHeight - 12 };
    var w = card.offsetWidth || 320;
    var h = card.offsetHeight || 200;
    var pad = 12;
    var cx, cy;
    if (ringClickPos && viewer.scene && viewer.scene.canvas) {
      var crect = viewer.scene.canvas.getBoundingClientRect();
      cx = crect.left + ringClickPos.x;
      cy = crect.top + ringClickPos.y;
    } else {
      cx = rect.right - w / 2;
      cy = rect.top + 40;
    }
    var label = el("effects-gz-label");
    var lr = label && !label.hidden ? label.getBoundingClientRect() : null;
    function overlaps(x, y, box) {
      if (!box) return false;
      return !(x + w + 8 < box.left || x - 8 > box.right || y + h + 8 < box.top || y - 8 > box.bottom);
    }
    function clamp(x, y) {
      x = Math.max(rect.left + pad, Math.min(x, rect.right - w - pad));
      y = Math.max(rect.top + pad, Math.min(y, rect.bottom - h - pad));
      return [x, y];
    }
    var candidates = [
      [cx + 16, cy - h / 2],
      [cx - w - 16, cy - h / 2],
      [cx + 16, cy + 18],
      [cx - w - 16, cy + 18],
      [cx - w / 2, cy + 24],
      [cx + 16, cy - h - 16],
      [cx - w - 16, cy - h - 16],
      [rect.right - w - pad, rect.top + pad],
      [rect.left + pad, rect.top + pad],
      [rect.right - w - pad, rect.bottom - h - pad],
      [rect.left + pad, rect.bottom - h - pad]
    ];
    var chosen = null;
    for (var i = 0; i < candidates.length; i++) {
      var p = clamp(candidates[i][0], candidates[i][1]);
      if (overlaps(p[0], p[1], lr)) continue;
      chosen = p;
      break;
    }
    if (!chosen) chosen = clamp(cx + 16, cy - 20);
    card.style.left = Math.round(chosen[0]) + "px";
    card.style.top = Math.round(chosen[1]) + "px";
    card.style.transform = "none";
  }

  function canvasToStage(pos) {
    if (!pos || !viewer || !viewer.scene) return null;
    var canvas = viewer.scene.canvas;
    var stage = document.querySelector(".stage") || canvas;
    var crect = canvas.getBoundingClientRect();
    var srect = stage.getBoundingClientRect();
    return { x: crect.left - srect.left + pos.x, y: crect.top - srect.top + pos.y, cw: canvas.clientWidth, ch: canvas.clientHeight };
  }

  function projectLonLat(lon, lat) {
    if (!viewer) return null;
    var cartesian = Cesium.Cartesian3.fromDegrees(lon, lat);
    var pos = Cesium.SceneTransforms.worldToWindowCoordinates(viewer.scene, cartesian);
    if (!pos || !isFinite(pos.x) || !isFinite(pos.y)) return null;
    return pos;
  }

  function largestRingKm(effects) {
    var miles = 0;
    ((effects && effects.rings) || []).forEach(function (ring) {
      if (ring.miles > miles) miles = ring.miles;
    });
    return miles * MILES_TO_KM;
  }

  // Same placement as the disease / chem-bio deaths tag in hazard-sim.js:
  // a point 1.06 × the outer ring south of the origin, then 6 px below it.
  var RING_LABEL_SOUTH = 1.06;
  var RING_LABEL_PAD_Y = 6;

  function southOf(lon, lat, km) {
    return { lon: lon, lat: lat - (km / 111.2) };
  }

  // Visible part of the globe in stage coordinates, above any bottom sheet.
  function visibleOverlayBox() {
    var stage = document.querySelector(".stage") || (viewer && viewer.scene && viewer.scene.canvas);
    if (!stage) return { left: 8, top: 8, right: 800, bottom: 600 };
    var srect = stage.getBoundingClientRect();
    var pad = 8;
    var box = {
      left: pad,
      top: pad,
      right: (stage.clientWidth || srect.width) - pad,
      bottom: (stage.clientHeight || srect.height) - pad
    };
    function clipBottom(node) {
      if (!node || node.hidden) return;
      var r = node.getBoundingClientRect();
      if (r.width < 8 || r.height < 8) return;
      var topIn = r.top - srect.top;
      if (topIn > (srect.height * 0.35) && topIn < box.bottom) box.bottom = topIn - pad;
    }
    clipBottom(el("effects-results"));
    clipBottom(el("effects-hud"));
    return box;
  }

  function positionOverlays() {
    var aim = el("effects-aim");
    var label = el("effects-gz-label");
    function samePoint(a, b) {
      return a && b && Math.abs(a.lon - b.lon) < 1e-7 && Math.abs(a.lat - b.lat) < 1e-7;
    }
    var detonatedHere = Boolean(launch && launch.phase && launch.phase !== "alarm" && samePoint(launch.gz, groundZero));
    blasts.forEach(function (b) {
      if (samePoint(b.groundZero, groundZero)) detonatedHere = true;
    });
    var showAim = Boolean(groundZero && !detonatedHere);
    if (aim) {
      if (showAim && groundZero) {
        var ap = projectLonLat(groundZero.lon, groundZero.lat);
        var st = ap && canvasToStage(ap);
        if (st && st.x >= -40 && st.y >= -40 && st.x <= st.cw + 40 && st.y <= st.ch + 40) {
          aim.hidden = false;
          aim.style.left = Math.round(st.x) + "px";
          aim.style.top = Math.round(st.y) + "px";
        } else {
          aim.hidden = true;
        }
      } else {
        aim.hidden = true;
      }
    }
    function deathCaption(blast) {
      if (!blast) return "Counting deaths in the blast area…";
      if (blast.blastDeaths > 0) return Math.round(blast.blastDeaths).toLocaleString("en-US") + " deaths in the blast area";
      if (blast.blastDeaths === 0) return "No population estimate in the blast area";
      return "Counting deaths in the blast area…";
    }
    function blastFor(gz) {
      var found = null;
      blasts.forEach(function (b) {
        if (samePoint(b.groundZero, gz)) found = b;
      });
      return found;
    }
    var gzItem = null;
    if (launch && launch.phase && launch.phase !== "alarm" && launch.gz) {
      gzItem = { gz: launch.gz, effects: launch.effects, text: "Ground zero · " + formatYield(launch.effects.kt), deaths: deathCaption(blastFor(launch.gz)) };
    } else if (currentBlast) {
      gzItem = { gz: currentBlast.groundZero, effects: currentBlast.effects, text: "Ground zero · " + formatYield(currentBlast.effects.kt), deaths: deathCaption(currentBlast) };
    } else if (blasts.length) {
      var last = blasts[blasts.length - 1];
      gzItem = { gz: last.groundZero, effects: last.effects, text: "Ground zero · " + formatYield(last.effects.kt), deaths: deathCaption(last) };
    }
    if (label) {
      if (!gzItem) {
        label.hidden = true;
      } else {
        var km = largestRingKm(gzItem.effects);
        var anchor = km > 0 ? southOf(gzItem.gz.lon, gzItem.gz.lat, km * RING_LABEL_SOUTH) : gzItem.gz;
        var gp = projectLonLat(anchor.lon, anchor.lat);
        var gs = gp && canvasToStage(gp);
        var gzPos = projectLonLat(gzItem.gz.lon, gzItem.gz.lat);
        var gzScreen = gzPos && canvasToStage(gzPos);
        if (!gs && !gzScreen) {
          label.hidden = true;
        } else {
          label.hidden = false;
          var chip = gzItem.text + "\n" + gzItem.deaths;
          if (label.dataset.text !== chip) {
            label.innerHTML = '<span class="gz-dot"></span><span class="gz-copy"><span class="gz-title">' + gzItem.text + '</span><span class="gz-deaths">' + gzItem.deaths + "</span></span>";
            label.dataset.text = chip;
          }
          var lw = label.offsetWidth || 160;
          var lh = label.offsetHeight || 28;
          var box = visibleOverlayBox();
          var x, y;
          // Stay pinned under the outer ring whenever that point is still on the
          // canvas — including the part covered by a phone results sheet. The old
          // always-on clamp to visibleOverlayBox pulled the chip up onto the rings
          // (and over to the left) while panning or zooming on a phone.
          var onCanvas = gs && isFinite(gs.x) && isFinite(gs.y)
            && gs.x >= 0 && gs.y >= 0 && gs.x <= gs.cw && gs.y <= gs.ch;
          if (onCanvas) {
            x = gs.x - lw / 2;
            y = gs.y + RING_LABEL_PAD_Y;
          } else {
            // Ring bottom is off-screen or behind the globe: keep the chip on the
            // open map (above a phone sheet), never flipped above the rings.
            var cx = (gs && isFinite(gs.x) ? gs.x : (gzScreen ? gzScreen.x : (box.left + box.right) / 2));
            x = cx - lw / 2;
            x = Math.max(box.left, Math.min(x, box.right - lw));
            y = (gs && isFinite(gs.y) && gs.y < 0) ? box.top : (box.bottom - lh);
          }
          label.style.left = Math.round(x) + "px";
          label.style.top = Math.round(y) + "px";
        }
      }
    }
    positionRingCard();
  }

  // Innermost ring whose radius contains the tap, by ground distance from
  // that blast's ground zero. Overlapping fills therefore resolve correctly.
  function ringAt(lon, lat) {
    var best = null;
    var bestDist = Infinity;
    blasts.forEach(function (blast) {
      var d = distanceMiles(lon, lat, blast.groundZero.lon, blast.groundZero.lat);
      var inner = null;
      (blast.effects.rings || []).forEach(function (ring) {
        if (blast.phase != null && (ring.phase || 0) > blast.phase) return;
        if (ring.miles > 0 && isFinite(ring.miles) && d <= ring.miles) {
          if (!inner || ring.miles < inner.miles) inner = ring;
        }
      });
      if (inner && d < bestDist) {
        best = { blast: blast, ring: inner };
        bestDist = d;
      }
    });
    return best;
  }

  function removeEntities(list) {
    if (!source) return;
    list.forEach(function (entity) {
      try { source.entities.remove(entity); } catch (err) {}
    });
  }

  function rebuildRingList() {
    ringEntities = [];
    blasts.forEach(function (blast) {
      ringEntities = ringEntities.concat(blast.entities);
    });
    lastEffects = blasts.length ? blasts[blasts.length - 1].effects : null;
    if (typeof hooks.setCount === "function") hooks.setCount("effects", blasts.length);
  }

  function dropCloud(holder) {
    if (holder && holder.cloud) {
      try { holder.cloud.fadeOut(); } catch (err) {}
      holder.cloud = null;
    }
  }

  function removeBlast(blast) {
    dropCloud(blast);
    removeEntities(blast.entities);
    if (blast.marker) removeEntities([blast.marker]);
    blasts = blasts.filter(function (b) { return b !== blast; });
    if (currentBlast === blast) currentBlast = null;
    if (shownBlast === blast) shownBlast = null;
    rebuildRingList();
  }

  function clearRings() {
    if (root.GsaNukeDamage && typeof root.GsaNukeDamage.clear === "function") {
      try { root.GsaNukeDamage.clear(); } catch (err) {}
    }
    blasts.slice().forEach(function (blast) {
      dropCloud(blast);
      removeEntities(blast.entities);
      if (blast.marker) removeEntities([blast.marker]);
    });
    blasts = [];
    currentBlast = null;
    shownBlast = null;
    rebuildRingList();
    if (tlPlayer) tlPlayer.pause();
    try { renderTimeline(); } catch (err) {}
  }

  function clearMarker() {
    if (source && markerEntity) {
      try { source.entities.remove(markerEntity); } catch (err) {}
    }
    markerEntity = null;
    groundZero = null;
  }

  function clearAll() {
    if (typeof cancelLaunch === "function") cancelLaunch();
    clearRings();
    clearMarker();
    savedBlast = null;
    shownBlast = null;
    hidePopup();
    updateLede();
    positionOverlays();
    if (typeof hooks.statusLive === "function") hooks.statusLive();
  }

  function circlePositions(lon, lat, miles) {
    var R = 3958.8, n = 128, d = miles / R;
    var la = lat * Math.PI / 180, lo = lon * Math.PI / 180, pts = [];
    for (var i = 0; i < n; i++) {
      var brg = 2 * Math.PI * i / n;
      var la2 = Math.asin(Math.sin(la) * Math.cos(d) + Math.cos(la) * Math.sin(d) * Math.cos(brg));
      var lo2 = lo + Math.atan2(Math.sin(brg) * Math.sin(d) * Math.cos(la), Math.cos(d) - Math.sin(la) * Math.sin(la2));
      pts.push(Cesium.Cartesian3.fromRadians(lo2, la2));
    }
    return pts;
  }

  function colorMaterial(css, opacity) {
    var color = Cesium.Color.fromCssColorString(css);
    return color.withAlpha(opacity);
  }

  function markerOptions(position, text, id) {
    return {
        id: id,
        position: position,
        point: {
          pixelSize: 14,
          color: Cesium.Color.fromCssColorString("#d31212"),
          outlineColor: Cesium.Color.fromCssColorString("#7a1010"),
          outlineWidth: 2,
          heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
          disableDepthTestDistance: Number.POSITIVE_INFINITY
        },
        label: {
          text: text,
          font: "14px IBM Plex Mono, monospace",
          fillColor: Cesium.Color.WHITE,
          outlineColor: Cesium.Color.BLACK,
          outlineWidth: 3,
          style: Cesium.LabelStyle.FILL_AND_OUTLINE,
          pixelOffset: new Cesium.Cartesian2(0, -22),
          heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
          disableDepthTestDistance: Number.POSITIVE_INFINITY
        }
    };
  }

  function setGroundZero(lon, lat) {
    if (!active || !source || typeof Cesium === "undefined") return;
    groundZero = { lon: lon, lat: lat };
    currentBlast = null;
    // No red "Ground zero" pin or label until the bomb detonates. A neutral
    // slate/cyan targeting reticle (HTML) marks the aim point instead.
    if (markerEntity) {
      try { source.entities.remove(markerEntity); } catch (err) {}
      markerEntity = null;
    }
    updateLede();
    positionOverlays();
    if (root.GsaNukeDamage && typeof root.GsaNukeDamage.prefetch === "function") {
      try { root.GsaNukeDamage.prefetch(lon, lat); } catch (err) {}
    }
  }

  // Frame the largest ring for a blast at gz.
  function flyToEffects(gz, effects) {
    if (!viewer || !gz || !effects || !effects.rings || !effects.rings.length) return;
    var largestMiles = 0;
    effects.rings.forEach(function (ring) { if (ring.miles > largestMiles) largestMiles = ring.miles; });
    if (!(largestMiles > 0)) return;
    var latRad = gz.lat * Math.PI / 180;
    var pad = largestMiles * 1.2;
    var dLat = pad / 69;
    var dLon = pad / (69 * Math.max(0.2, Math.cos(latRad)));
    var phone = isMobile();
    var dest = Cesium.Rectangle.fromDegrees(
      // Phones: the results sheet covers the lower half, so the rings and
      // the deaths label under them sit higher — same framing as disease.
      gz.lon - dLon * (phone ? 1 : 1.25),
      gz.lat - dLat * (phone ? 6.2 : 1.3),
      gz.lon + dLon * (phone ? 1 : 1.55),
      gz.lat + dLat * (phone ? 1.7 : 1.2)
    );
    var cam = viewer.camera;
    try {
      if (!Cesium.Matrix4.equals(cam.transform, Cesium.Matrix4.IDENTITY)) {
        cam.lookAtTransform(Cesium.Matrix4.IDENTITY);
      }
    } catch (e) {}
    var currentH = cam.positionCartographic ? cam.positionCartographic.height : 0;
    var neededH = 0;
    try {
      var pos = cam.getRectangleCameraCoordinates(dest);
      if (pos) neededH = Cesium.Cartographic.fromCartesian(pos).height;
    } catch (e) {}
    // Only frame out if the current zoom is tighter than the rings. Never dive
    // in closer than the view the visitor already had.
    if (!(neededH > 0) || currentH >= neededH * 0.9) return;
    viewer.camera.flyTo({
      destination: dest,
      duration: 1.35
    });
  }

  function drawRingsOnGlobe(effects, skipFly) {
    if (!groundZero || !source || typeof Cesium === "undefined") return null;
    // Re-submitting at the same ground zero updates that blast in place.
    // A new spot adds a new blast and keeps every earlier one on the map.
    if (currentBlast) removeBlast(currentBlast);
    blastSeq += 1;
    var blast = {
      id: blastSeq,
      groundZero: { lon: groundZero.lon, lat: groundZero.lat },
      effects: effects,
      entities: [],
      marker: null,
      blastDeaths: null
    };
    blast.base = blastSeq * 32;
    blast.phase = PHASES.length - 1;
    blast.tlStep = PHASES.length - 1;
    drawBands(blast);
    // No entity label at the hypocenter — the mushroom stem would cover it.
    // The "Ground zero · yield" chip is an HTML overlay sitting below the cloud.
    if (markerEntity) {
      try { source.entities.remove(markerEntity); } catch (err) {}
      markerEntity = null;
    }
    blast.marker = null;
    blasts.push(blast);
    currentBlast = blast;
    rebuildRingList();
    if (!skipFly) flyToEffects(blast.groundZero, effects);
    if (typeof hooks.statusLive === "function") hooks.statusLive();
    return blast;
  }

  // Bands for one blast, only the rings whose effect has started by blast.phase
  // (see PHASES). Each ring is a band from the next smaller shown ring out to its
  // own radius, so bands never overlap and every color matches the popup dot.
  function drawBands(blast) {
    removeEntities(blast.entities);
    blast.entities = [];
    var gz = blast.groundZero;
    var base = blast.base || 0;
    var shown = (blast.effects.rings || []).filter(function (ring) {
      return ring.miles > 0 && isFinite(ring.miles) && (ring.phase || 0) <= blast.phase;
    });
    var ascending = shown.slice().sort(function (a, b) { return a.miles - b.miles; });
    ascending.forEach(function (ring, index) {
      var inner = 0;
      for (var k = index - 1; k >= 0; k--) {
        if (ascending[k].miles > 0 && ascending[k].miles < ring.miles) { inner = ascending[k].miles; break; }
      }
      var outerPts = circlePositions(gz.lon, gz.lat, ring.miles);
      var hierarchy = inner > 0
        ? new Cesium.PolygonHierarchy(outerPts, [new Cesium.PolygonHierarchy(circlePositions(gz.lon, gz.lat, inner))])
        : new Cesium.PolygonHierarchy(outerPts);
      var band = source.entities.add({
        name: ring.name,
        polygon: {
          hierarchy: hierarchy,
          material: colorMaterial(ring.color, Math.max(ring.opacity, 0.6)),
          classificationType: Cesium.ClassificationType.BOTH,
          zIndex: base + index
        }
      });
      band._effectsBlast = blast;
      blast.entities.push(band);
      var edge = source.entities.add({
        name: ring.name + " edge",
        polyline: {
          positions: outerPts.concat([outerPts[0]]),
          width: 2,
          clampToGround: true,
          material: colorMaterial(ring.stroke, 0.95),
          zIndex: base + index
        }
      });
      edge._effectsBlast = blast;
      blast.entities.push(edge);
    });
    rebuildRingList();
    if (viewer && viewer.scene && viewer.scene.requestRender) viewer.scene.requestRender();
  }

  // ---- Effects over time ---------------------------------------------------
  // The first 10 minutes use only the effects this simulator already computes.
  // After that, the frames follow how fast fallout radiation fades (the t^-1.2
  // rule, about 10x weaker for every 7x more time) against public shelter
  // guidance. Where fallout lands (wind, rain, terrain) is not modeled.
  var PHASES = [
    { label: "Detonation", when: "0 seconds", text: "The fireball forms at its maximum size. On a surface burst the crater ring is shown too." },
    { label: "Heat flash", when: "First seconds", text: "Radiant heat reaches the burn rings in clear air. A wall or the curve of the earth blocks it." },
    { label: "Blast wave", when: "Seconds after", text: "The pressure rings: 20 psi heavy damage, 5 psi most houses collapse, 1 psi windows break. Deaths are counted from the people inside the 5 psi ring." },
    { label: "Prompt radiation", when: "First minute", text: "Neutron and gamma doses on the ground in the first minute. This is not fallout." },
    { label: "Cloud stabilized", when: "About 10 minutes", text: "The mushroom cloud reaches its final height about 10 minutes after the burst. Every ring is shown. Fallout starts to come down near the burst and downwind." }
  ];
  var NUKE_UNITS = ["minute", "hour", "day", "week", "month", "year"];
  var NUKE_MAX_DAYS = 99 * 365;
  var span = { n: 2, unit: "week", hours: 14 * 24, text: "2 weeks" };
  // Reference place: the edge of the dangerous fallout zone one hour after the burst.
  var REF_RATE = 10; // R/h at 1 hour (dangerous fallout zone line)
  var HOT_LINE = 0.01; // R/h (hot zone line, the common outer guidance)
  var FALLOUT_SOURCES = [
    { title: "Planning Guidance for Response to a Nuclear Detonation", publisher: "FEMA / U.S. Department of Homeland Security" },
    { title: "The Effects of Nuclear Weapons (Glasstone and Dolan)", publisher: "U.S. Department of Defense and Department of Energy" }
  ];
  function rateAt(h) { return REF_RATE * Math.pow(h, -1.2); }
  function hoursUntil(rate) { return Math.pow(REF_RATE / rate, 1 / 1.2); }
  function fmtHours(h) {
    var one = function (n, w) { n = Math.round(n); return n + " " + w + (n === 1 ? "" : "s"); };
    if (h < 1) return one(h * 60, "minute");
    if (h < 48) return one(h, "hour");
    var d = h / 24;
    if (d < 14) return one(d, "day");
    if (d < 60) return one(d / 7, "week");
    if (d < 730) return one(d / 30, "month");
    return one(d / 365, "year");
  }
  function dangerAt(h) {
    var r = rateAt(h);
    if (h < 24 && r >= HOT_LINE) return { key: "shelter", label: "Still dangerous: shelter", text: "Stay inside a solid building, away from walls and roofs, for at least the first 24 hours unless told to leave." };
    if (r >= HOT_LINE * 10) return { key: "stay", label: "Dangerous to stay", text: "Still more than 10 times the hot-zone line. Follow official instructions on when and how to leave." };
    if (r >= HOT_LINE) return { key: "falling", label: "Falling toward safe levels", text: "Within 10 times the hot-zone line and still falling. Short trips may be allowed by officials." };
    return { key: "below", label: "Below the common safe-return guidance", text: "Under the hot-zone line of 0.01 R/h used in public planning guidance. Officials decide when people can return." };
  }
  // Frames after 10 minutes: 1 hour, then spaced out on a log scale to the chosen length.
  function falloutHours() {
    var S = span.hours;
    if (!(S > 1 / 6)) return [];
    if (S <= 1) return [S];
    var K = Math.max(2, Math.min(22, Math.round(Math.log(S) / Math.log(1.6)) + 1));
    var out = [];
    for (var k = 0; k < K; k += 1) out.push(Math.pow(S, k / (K - 1)));
    return out;
  }
  function frames() {
    var f = PHASES.map(function (ph, k) { return { kind: "phase", k: k, ph: ph }; });
    falloutHours().forEach(function (h) { f.push({ kind: "fallout", hours: h }); });
    return f;
  }
  var tl = null;
  var tlPlayer = null;
  function tlBlast() { return currentBlast || shownBlast || (blasts.length ? blasts[blasts.length - 1] : null); }
  function stepOf(blast) { return blast ? (blast.tlStep != null ? blast.tlStep : blast.phase) : 0; }
  function setPhase(k) {
    var blast = tlBlast();
    if (!blast) return;
    var n = frames().length;
    var next = Math.max(0, Math.min(n - 1, k));
    blast.tlStep = next;
    var ring = Math.min(PHASES.length - 1, next);
    if (blast.phase !== ring) { blast.phase = ring; drawBands(blast); }
    renderTimeline();
  }
  function ensureTimeline() {
    if (tl || !root.GsaSimUI) return tl;
    // The results sheet is what shows after Launch Nuke, so the timeline sits there,
    // above the ring table.
    var note = el("effects-popup-note");
    var hud = el("effects-results");
    if (!hud) return null;
    var box = document.createElement("div");
    box.id = "nuke-tl-box";
    box.className = "nuke-tl-box";
    box.hidden = true;
    box.innerHTML = '<div class="hz-stage-head"><span>Effects over time</span></div><div id="nuke-tl"></div>' +
      '<div class="nuke-tl-text" id="nuke-tl-text" aria-live="polite"></div><div class="hz-counter" id="nuke-tl-stats"></div>';
    if (note && note.parentNode === hud) hud.insertBefore(box, note.nextSibling);
    else hud.appendChild(box);
    tlPlayer = root.GsaSimUI.player({
      baseMs: 1600,
      count: function () { return tlBlast() ? frames().length : 0; },
      index: function () { return stepOf(tlBlast()); },
      seek: function (i) { setPhase(i); },
      onChange: function () { renderTimeline(); }
    });
    tl = root.GsaSimUI.timeline(el("nuke-tl"), {
      onSpan: function (n, unit) {
        var r = root.GsaSimUI.clampLength(n, unit, NUKE_MAX_DAYS, NUKE_UNITS);
        span = { n: r.n, unit: r.unit, hours: r.days * 24, text: r.text };
        if (span.hours <= 1 / 6 && !r.note) r.note = "The first 10 minutes are always shown. Pick a longer length to follow fallout danger.";
        tlPlayer.pause();
        var b = tlBlast();
        if (b) { var n2 = frames().length; if (stepOf(b) > n2 - 1) setPhase(n2 - 1); }
        renderTimeline();
        return r;
      },
      onPlay: function () { tlPlayer.toggle(); },
      onReset: function () {
        tlPlayer.pause(); setPhase(0);
        // Reset replays the blast picture from the burst.
        var rb = tlBlast();
        if (rb && rb.cloud && typeof rb.cloud.restart === "function") { try { rb.cloud.restart(); } catch (err) {} }
      },
      onStep: function (d) { tlPlayer.pause(); var b = tlBlast(); if (b) setPhase(stepOf(b) + d); },
      onScrubStart: function () { if (tlPlayer.playing) tlPlayer.pause(); },
      onSeek: function (i) { setPhase(i); },
      onSpeed: function (x) { tlPlayer.setSpeed(x); }
    }, { units: NUKE_UNITS, n: 2, unit: "week" });
    return tl;
  }
  function falloutHtml(blast, h) {
    var air = blast.effects && blast.effects.air;
    var d = dangerAt(h);
    var rel = Math.pow(h, -1.2) * 100;
    var relText = rel >= 1 ? Math.round(rel) + "%" : rel >= 0.01 ? (Math.round(rel * 100) / 100) + "%" : "under 0.01%";
    var below = hoursUntil(HOT_LINE);
    return '<p class="hz-when">' + escHtml(fmtHours(h) + " after the burst · " + d.label) + "</p>" +
      "<p>" + escHtml(d.text) + "</p>" +
      "<p>Fallout radiation here is about " + escHtml(relText) + " of its level at 1 hour. It falls about 10 times for every 7 times longer (the t^-1.2 rule).</p>" +
      "<p>For a place at the edge of the dangerous fallout zone at 1 hour (10 R/h), the level is about " + escHtml(formatRate(rateAt(h))) +
      " now and drops below the hot-zone line (0.01 R/h) about " + escHtml(fmtHours(below)) + " after the burst. Places that start 10 times higher take about 7 times longer.</p>" +
      "<p>" + escHtml(air
        ? "This is an airburst. An airburst at this height leaves little local fallout, so most of the ground near it does not follow this curve unless rain brings fallout down."
        : "This is a surface burst. It makes heavy local fallout, mostly downwind.") +
      " Where fallout lands depends on wind, rain, terrain and burst type, and that is not modeled. Fallout on open water is not ground contamination. Illustrative estimate, not a prediction.</p>" +
      '<p class="hz-counter-label">Sources: ' + FALLOUT_SOURCES.map(function (x) { return escHtml(x.title + " · " + x.publisher); }).join("; ") + "</p>";
  }
  function formatRate(r) {
    if (r >= 1) return (Math.round(r * 10) / 10) + " R/h";
    if (r >= 0.001) return Math.round(r * 1000) + " mR/h";
    return "under 1 mR/h";
  }
  function renderTimeline() {
    if (!ensureTimeline()) return;
    var blast = tlBlast();
    var box = el("nuke-tl-box");
    if (box) box.hidden = !active || !blast;
    var list = frames();
    var k = Math.min(list.length - 1, stepOf(blast));
    var fr = list[k];
    var label = fr.kind === "phase" ? fr.ph.label + " · " + fr.ph.when : fmtHours(fr.hours) + " after · " + dangerAt(fr.hours).label;
    tl.update({
      count: list.length,
      index: k,
      enabled: Boolean(blast),
      playing: tlPlayer.playing,
      canPlay: true,
      spanShown: true,
      spanEnabled: true,
      spanN: span.n,
      spanUnit: span.unit,
      hint: "Pick how long to follow. The first 10 minutes are the blast effects; after that the frames show how long fallout stays dangerous. Longest is 99 years.",
      readout: blast ? "Stage " + (k + 1) + " of " + list.length + " · " + label : "Launch a nuke to start the timeline.",
      speed: tlPlayer.speed
    });
    var text = el("nuke-tl-text");
    if (text) text.innerHTML = !blast ? "" : fr.kind === "phase"
      ? '<p class="hz-when">' + escHtml(fr.ph.label + " · " + fr.ph.when) + "</p><p>" + escHtml(fr.ph.text) + "</p>"
      : falloutHtml(blast, fr.hours);
    var stats = el("nuke-tl-stats");
    if (stats) {
      stats.hidden = !blast;
      if (blast) {
        var ph = Math.min(PHASES.length - 1, k);
        var shownRings = (blast.effects.rings || []).filter(function (r) { return (r.phase || 0) <= ph; }).length;
        var deaths = ph >= 2 ? (blast.blastDeaths == null ? "…" : blast.blastDeaths > 0 ? "~" + Number(blast.blastDeaths).toLocaleString("en-US") : "No estimate") : "—";
        var third = fr.kind === "fallout"
          ? "<span><em>Fallout danger</em><strong>" + escHtml(dangerAt(fr.hours).label) + "</strong></span>"
          : "<span><em>Yield</em><strong>" + escHtml(formatYield(blast.effects.kt)) + "</strong></span>";
        var dmg = blast.propertyDamage;
        var dmgRow = ph >= 2
          ? '<div class="hz-counter-row">' +
            "<span><em>Buildings destroyed</em><strong>" + escHtml(dmg ? npRangeText(dmg.destroyedLo, dmg.destroyedHi) : "…") + "</strong></span>" +
            "<span><em>Buildings damaged</em><strong>" + escHtml(dmg ? npRangeText(dmg.damagedLo, dmg.damagedHi) : "…") + "</strong></span>" +
            "<span><em>Damage</em><strong>" + escHtml(dmg ? propertyDamageLine(dmg) : "…") + "</strong></span></div>"
          : "";
        stats.innerHTML = '<div class="hz-counter-row"><span><em>Deaths</em><strong>' + escHtml(deaths) + "</strong></span>" +
          "<span><em>Rings shown</em><strong>" + shownRings + " of " + (blast.effects.rings || []).length + "</strong></span>" + third + "</div>" +
          dmgRow +
          '<p class="hz-counter-label">Deaths are the people inside the 5 psi ring (2015 population), from the blast wave stage on. Property damage is an illustrative range for buildings in the 20, 5 and 1 psi rings. Blast area only; fallout deaths and fire losses are not modeled. Not a prediction.</p>';
      }
    }
  }
  function escHtml(v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; });
  }

  function positionPopup() {
    var popup = el("effects-results");
    if (!popup || popup.hidden || !viewer) return;
    if (isMobile()) {
      popup.classList.add("mobile-sheet");
      popup.style.left = "";
      popup.style.top = "";
      popup.style.transform = "";
      return;
    }
    popup.classList.remove("mobile-sheet");
    var host = document.getElementById("cesium") || document.querySelector(".stage");
    var rect = host ? host.getBoundingClientRect() : { left: 12, top: 12, right: window.innerWidth - 12, bottom: window.innerHeight - 12, width: window.innerWidth, height: window.innerHeight };
    var w = popup.offsetWidth || 420;
    var h = popup.offsetHeight || 280;
    var pad = 12;
    var maxY = rect.bottom - Math.min(h, rect.height - 24) - pad;
    var x = rect.right - w - pad;
    var y = rect.top + pad;
    var anchor = shownBlast ? shownBlast.groundZero : groundZero;
    if (anchor) {
      var cartesian = Cesium.Cartesian3.fromDegrees(anchor.lon, anchor.lat);
      var pos = Cesium.SceneTransforms.worldToWindowCoordinates(viewer.scene, cartesian);
      if (pos && isFinite(pos.x) && isFinite(pos.y)) {
        y = Math.max(rect.top + pad, Math.min(pos.y - 36, maxY));
      }
    }
    x = Math.max(rect.left + pad, Math.min(x, rect.right - w - pad));
    y = Math.max(rect.top + pad, Math.min(y, maxY));
    popup.style.left = Math.round(x) + "px";
    popup.style.top = Math.round(y) + "px";
    popup.style.transform = "none";
  }


  // Public-education property-damage estimate for the existing 20 / 5 / 1 psi
  // blast rings only. See sims/README.md. Not a prediction, and not a fire,
  // fallout, or economic-loss model.
  var NUKE_PROPERTY = {
    homesPerPerson: 0.424, // 2020 Census: 140.5 million housing units / 331.4 million people
    unitValueUsd: 360600, // Census ACS 2024 1-year, table B25077 / GCT2510
    dollarsYear: "2024",
    // BEA 2024 current-cost net stock of structures (Table 1.1):
    // residential $34,975,039 million; plus private nonresidential structures
    // $21,194,240 million = 1.61; plus all nonresidential structures
    // $38,811,971 million = 2.11.
    multiplierLo: 1.61,
    multiplierHi: 2.11,
    // Fractions of housing units in each annulus (clamped so dest + damaged <= 1).
    // Glasstone & Dolan 1977: reinforced concrete destroyed at 20 psi; typical
    // wood-frame house ruined beyond repair at 5 psi (5.55-5.57); at 1.7 psi a
    // test house stayed standing but was badly damaged and costly to restore
    // (5.59-5.61). 1 psi is light / window damage, as this simulator already says.
    heavy:  { destLo: 0.95, destHi: 1.00, dmgLo: 0.00, dmgHi: 0.05, repairLo: 0.50, repairHi: 0.80 },
    medium: { destLo: 0.75, destHi: 0.95, dmgLo: 0.05, dmgHi: 0.25, repairLo: 0.40, repairHi: 0.70 },
    light:  { destLo: 0.00, destHi: 0.15, dmgLo: 0.50, dmgHi: 0.85, repairLo: 0.10, repairHi: 0.30 }
  };
  var NUKE_PROPERTY_SOURCES = [
    { title: "The Effects of Nuclear Weapons, third edition", publisher: "U.S. Department of Defense and Energy Research and Development Administration (Glasstone and Dolan, 1977)" },
    { title: "Median Value of Owner-Occupied Housing Units, ACS 1-year table B25077", publisher: "U.S. Census Bureau, 2024" },
    { title: "2020 Census housing units and resident population", publisher: "U.S. Census Bureau" },
    { title: "Current-Cost Net Stock of Fixed Assets and Consumer Durable Goods, Table 1.1", publisher: "U.S. Bureau of Economic Analysis, 2024" },
    { title: "Planning Guidance for Response to a Nuclear Detonation", publisher: "FEMA" }
  ];

  function npAnnulus(outer, inner) {
    var a = outer > 0 ? outer : 0;
    var b = inner > 0 ? inner : 0;
    return Math.max(0, a - b);
  }
  function npApply(homes, ring, high) {
    var destF = high ? ring.destHi : ring.destLo;
    var dmgF = high ? ring.dmgHi : ring.dmgLo;
    var repair = high ? ring.repairHi : ring.repairLo;
    destF = Math.max(0, Math.min(1, destF));
    dmgF = Math.max(0, Math.min(1 - destF, dmgF));
    var destroyed = homes * destF;
    var damaged = homes * dmgF;
    var usd = destroyed * NUKE_PROPERTY.unitValueUsd + damaged * NUKE_PROPERTY.unitValueUsd * repair;
    return { destroyed: destroyed, damaged: damaged, usd: usd };
  }
  function npNice(n) {
    if (!(n > 0)) return 0;
    if (n < 20) return Math.round(n);
    var p = Math.pow(10, Math.floor(Math.log10(n)) - 1);
    return Math.round(n / p) * p;
  }
  function npFmtInt(n) { return Math.round(n).toLocaleString("en-US"); }
  function npRangeText(lo, hi) {
    var a = npNice(lo), b = npNice(hi);
    if (b < 1 && hi > 0) return hi < 0.5 ? "0" : "0–1";
    if (a === b) return npFmtInt(a);
    return npFmtInt(a) + "–" + npFmtInt(b);
  }
  function npUsd(n) {
    if (!(n > 0)) return "$0";
    if (n >= 1e12) return "$" + (Math.round(n / 1e11) / 10).toLocaleString("en-US") + " trillion";
    if (n >= 1e9) return "$" + (Math.round(n / 1e8) / 10).toLocaleString("en-US") + " billion";
    if (n >= 1e6) return "$" + (n >= 1e8 ? Math.round(n / 1e6) : Math.round(n / 1e5) / 10).toLocaleString("en-US") + " million";
    if (n >= 1e3) return "$" + Math.round(n / 1e3).toLocaleString("en-US") + "K";
    return "$" + Math.round(n).toLocaleString("en-US");
  }
  function npUsdRange(lo, hi) {
    var a = npUsd(lo), b = npUsd(hi);
    if (a === b) return a;
    var ua = a.split(" ")[1], ub = b.split(" ")[1];
    if (ua && ua === ub) return a.split(" ")[0] + "–" + b.split(" ")[0].replace("$", "") + " " + ub;
    return a + "–" + b;
  }
  function npUsdShort(lo, hi) {
    var u = hi >= 1e12 ? [1e12, "T"] : hi >= 1e9 ? [1e9, "B"] : hi >= 1e6 ? [1e6, "M"] : [1e3, "K"];
    var f = function (x) { var v = x / u[0]; return v >= 100 ? String(Math.round(v)) : String(Math.round(v * 10) / 10); };
    if (!(hi > 0)) return "$0";
    var a = f(lo), b = f(hi);
    return "$" + (a === b ? a : a + "–" + b) + u[1];
  }
  // ringPeople: { psi20, psi5, psi1 } cumulative people from GsaWorldPop.peopleInRadius.
  function estimatePropertyDamage(ringPeople) {
    var p20 = ringPeople && ringPeople.psi20;
    var p5 = ringPeople && ringPeople.psi5;
    var p1 = ringPeople && ringPeople.psi1;
    if (!(p20 >= 0) || !(p5 >= 0) || !(p1 >= 0)) return null;
    var heavyPeople = npAnnulus(p20, 0);
    var mediumPeople = npAnnulus(p5, p20);
    var lightPeople = npAnnulus(p1, p5);
    var hpp = NUKE_PROPERTY.homesPerPerson;
    var heavyHomes = heavyPeople * hpp;
    var mediumHomes = mediumPeople * hpp;
    var lightHomes = lightPeople * hpp;
    var loH = npApply(heavyHomes, NUKE_PROPERTY.heavy, false);
    var loM = npApply(mediumHomes, NUKE_PROPERTY.medium, false);
    var loL = npApply(lightHomes, NUKE_PROPERTY.light, false);
    var hiH = npApply(heavyHomes, NUKE_PROPERTY.heavy, true);
    var hiM = npApply(mediumHomes, NUKE_PROPERTY.medium, true);
    var hiL = npApply(lightHomes, NUKE_PROPERTY.light, true);
    var destLo = loH.destroyed + loM.destroyed + loL.destroyed;
    var destHi = hiH.destroyed + hiM.destroyed + hiL.destroyed;
    var dmgLo = loH.damaged + loM.damaged + loL.damaged;
    var dmgHi = hiH.damaged + hiM.damaged + hiL.damaged;
    return {
      people20: heavyPeople,
      people5: mediumPeople,
      people1: lightPeople,
      homes: heavyHomes + mediumHomes + lightHomes,
      destroyedLo: destLo,
      destroyedHi: destHi,
      damagedLo: dmgLo,
      damagedHi: dmgHi,
      usdLo: (loH.usd + loM.usd + loL.usd) * NUKE_PROPERTY.multiplierLo,
      usdHi: (hiH.usd + hiM.usd + hiL.usd) * NUKE_PROPERTY.multiplierHi,
      dollarsYear: NUKE_PROPERTY.dollarsYear
    };
  }
  function propertyDamageHtml(est) {
    if (!est) {
      return '<div class="hz-counter" id="effects-damage-box">' +
        '<div class="hz-counter-row">' +
        "<span><em>Buildings destroyed</em><strong>Unavailable</strong></span>" +
        "<span><em>Buildings damaged</em><strong>Unavailable</strong></span>" +
        "<span><em>Damage</em><strong>Unavailable</strong></span></div>" +
        '<p class="hz-counter-label">Property damage could not be estimated from the population lookup.</p></div>';
    }
    var src = NUKE_PROPERTY_SOURCES.map(function (x) { return escHtml(x.title + " · " + x.publisher); }).join("; ");
    return '<div class="hz-counter" id="effects-damage-box">' +
      '<div class="hz-counter-row">' +
      "<span><em>Buildings destroyed</em><strong>" + escHtml(npRangeText(est.destroyedLo, est.destroyedHi)) + "</strong></span>" +
      "<span><em>Buildings damaged</em><strong>" + escHtml(npRangeText(est.damagedLo, est.damagedHi)) + "</strong></span>" +
      "<span><em>Damage</em><strong>" + escHtml(npUsdShort(est.usdLo, est.usdHi)) + "</strong></span></div>" +
      '<p class="hz-counter-label">Illustrative property damage in the blast rings, ' +
      escHtml(est.dollarsYear) + " US dollars. Housing units from the same 2015 population layer " +
      "as the death count (0.424 units per person). Replacement uses the US median home value " +
      "and a residential-plus-commercial multiplier. Damage shares follow the 20, 5 and 1 psi " +
      "rings already on the map (heavy, moderate and light). Blast area only; fire and fallout " +
      "are not added. Outside the US the same rates are used; building types and values differ. " +
      "Not a prediction.</p>" +
      '<p class="hz-counter-label">Sources: ' + src + "</p></div>";
  }
  function propertyDamageLine(est) {
    if (!est) return "Unavailable";
    return npUsdShort(est.usdLo, est.usdHi);
  }

  var blastPeopleSeq = 0;
  function fillBlastPeople(effects, blast) {
    var seq = ++blastPeopleSeq;
    var box = el("effects-people");
    var gz = blast && blast.groundZero;
    var fn = root.GsaWorldPop && root.GsaWorldPop.peopleInRadius;
    if (!box) return;
    if (!gz || !fn) {
      box.textContent = "People inside these rings could not be counted.";
      return;
    }
    var rings = (effects.rings || []).filter(function (ring) {
      return ring && ring.miles > 0 && /psi/i.test(ring.name || "");
    });
    Promise.all(rings.map(function (ring) {
      return fn(gz.lon, gz.lat, ring.miles * 1.609344).then(function (n) {
        return { name: ring.name, n: n };
      }, function () {
        return { name: ring.name, n: null };
      });
    })).then(function (lines) {
      if (seq !== blastPeopleSeq) return;
      var host = el("effects-people");
      if (!host) return;
      var five = null;
      lines.forEach(function (line) {
        if (/^5 psi\b/i.test(line.name || "")) five = line.n;
      });
      if (blast) blast.blastDeaths = five > 0 ? Math.round(five) : 0;
      var peopleByName = {};
      lines.forEach(function (line) {
        peopleByName[String(line.name || "").toLowerCase()] = line.n;
      });
      var est = estimatePropertyDamage({
        psi20: peopleByName["20 psi"],
        psi5: peopleByName["5 psi"],
        psi1: peopleByName["1 psi"]
      });
      if (blast) blast.propertyDamage = est || null;
      try { renderTimeline(); } catch (err) {}
      try { positionOverlays(); } catch (err) {}
      var deathLine = five > 0
        ? "Deaths in the blast area: about " + Math.round(five).toLocaleString("en-US")
        : "Deaths in the blast area: no estimate";
      var text = lines.map(function (line) {
        var count = line.n > 0 ? Math.round(line.n).toLocaleString("en-US") : "no estimate";
        return line.name + ": about " + count + " people inside";
      }).join("\n");
      host.innerHTML = "<p>" + escHtml(deathLine) + "</p>" +
        "<p>Death rate: people inside the 5 psi ring, the usual blast radius. 20 psi is inside that ring and is not added again. The 1 psi ring is light damage and is not counted as deaths. Blast area only, not fallout. 2015 population, about 1 km cells.</p>" +
        "<p>" + escHtml(text).replace(/\n/g, "<br>") + "</p>" +
        propertyDamageHtml(est);
    });
  }

  var blastInfraSeq = 0;
  function fillBlastInfra(effects, blast) {
    var seq = ++blastInfraSeq;
    var box = el("effects-infra");
    var gz = blast && blast.groundZero;
    var fn = root.GsaBlastInfra && root.GsaBlastInfra.report;
    if (!box) return;
    if (!gz || !fn) {
      box.textContent = "Infrastructure inside these rings could not be counted.";
      return;
    }
    fn(gz.lon, gz.lat, effects.rings).then(function (text) {
      if (seq !== blastInfraSeq) return;
      var host = el("effects-infra");
      if (!host) return;
      host.textContent = text || "No blast rings to count.";
    }, function () {
      if (seq !== blastInfraSeq) return;
      var host = el("effects-infra");
      if (host) host.textContent = "Infrastructure inside these rings could not be counted.";
    });
  }

  function showResults(effects, blast) {
    var yieldLine = el("effects-yield-line");
    var popupNote = el("effects-popup-note");
    var rows = el("effects-rows");
    var popup = el("effects-results");
    if (yieldLine) yieldLine.textContent = effects.yieldLine;
    if (popupNote) popupNote.textContent = effects.note;
    if (rows) {
      rows.innerHTML = effects.html;
    }
    var impact = el("effects-impact") || rows;
    if (impact) {
      if (impact !== rows) impact.innerHTML = "";
      var people = document.createElement("div");
      people.id = "effects-people";
      people.style.whiteSpace = "pre-line";
      people.style.marginTop = "8px";
      people.style.fontSize = "13px";
      people.textContent = "Looking up people and property damage inside the blast rings…";
      impact.appendChild(people);
      var infra = document.createElement("div");
      infra.id = "effects-infra";
      infra.style.whiteSpace = "pre-line";
      infra.style.marginTop = "8px";
      infra.style.fontSize = "13px";
      infra.textContent = "Looking up power plants, transmission lines, hospitals, and airports inside these rings…";
      impact.appendChild(infra);
      fillBlastPeople(effects, blast);
      fillBlastInfra(effects, blast);
    }
    if (!popup) return;
    hideRingCard();
    shownBlast = blast || null;
    if (shownBlast) savedBlast = shownBlast;
    popup.hidden = false;
    // On a phone the results sheet covers the settings, so close the settings.
    var hud = el("effects-hud");
    if (isMobile() && hud) hud.hidden = true;
    if (isMobile()) popup.classList.add("mobile-sheet");
    positionPopup();
    syncReopen();
  }

  // ---- Launch sounds -------------------------------------------------------
  // Launch Nuke plays the alarm, then the detonation. The rings and results
  // appear when the detonation starts. Tap the indicator or press Escape to
  // skip the alarm. Muted, missing, or blocked audio shows the rings at once.
  var SOUND_KEY = "gsa-nuke-sound";
  var SOUND_URLS = { alarm: "sounds/nuke-alarm.mp3", blast: "sounds/nuke-blast.mp3" };
  var sounds = { alarm: null, blast: null };
  var launch = null;
  var launchSeq = 0;

  function isMuted() {
    try { return window.localStorage.getItem(SOUND_KEY) === "off"; } catch (err) { return false; }
  }

  function setMuted(on) {
    try { window.localStorage.setItem(SOUND_KEY, on ? "off" : "on"); } catch (err) {}
    if (on) {
      stopSound("blast");
      if (launch && launch.phase === "alarm") skipLaunch();
    }
    updateSoundChip();
  }

  function updateSoundChip() {
    var chip = el("effects-sound");
    if (!chip) return;
    var muted = isMuted();
    chip.textContent = muted ? "Sound off" : "Sound on";
    chip.setAttribute("aria-pressed", muted ? "false" : "true");
    chip.setAttribute("aria-label", muted ? "Launch sounds are off. Turn them on." : "Launch sounds are on. Turn them off.");
  }

  function getSound(name) {
    if (sounds[name] || typeof Audio === "undefined") return sounds[name];
    try {
      var audio = new Audio();
      audio.preload = "auto";
      audio.src = SOUND_URLS[name];
      audio.load();
      sounds[name] = audio;
    } catch (err) {
      sounds[name] = null;
    }
    return sounds[name];
  }

  function stopSound(name) {
    var audio = sounds[name];
    if (!audio) return;
    try { audio.pause(); audio.currentTime = 0; } catch (err) {}
  }

  function playSound(name) {
    if (isMuted()) return Promise.reject(new Error("muted"));
    var audio = getSound(name);
    if (!audio) return Promise.reject(new Error("no audio"));
    try {
      audio.currentTime = 0;
      var result = audio.play();
      return result && typeof result.then === "function" ? result : Promise.resolve();
    } catch (err) {
      return Promise.reject(err);
    }
  }

  function launchIndicator() {
    var box = el("effects-launching");
    if (box) return box;
    box = document.createElement("button");
    box.type = "button";
    box.id = "effects-launching";
    box.className = "effects-launching";
    box.hidden = true;
    box.innerHTML = "<span class=\"effects-launching-dot\" aria-hidden=\"true\"></span><span id=\"effects-launching-text\">Launching… tap to skip</span>";
    box.addEventListener("click", function (event) {
      event.preventDefault();
      event.stopPropagation();
      skipLaunch();
    });
    var host = document.querySelector(".stage") || document.body;
    host.appendChild(box);
    return box;
  }

  function showIndicator(on, text) {
    var box = on ? launchIndicator() : el("effects-launching");
    if (!box) return;
    if (on) {
      var label = el("effects-launching-text");
      if (label) label.textContent = text || "Launching… tap to skip";
    }
    box.hidden = !on;
  }

  function clearLaunchTimers(job) {
    if (!job) return;
    clearTimeout(job.loadTimer);
    clearTimeout(job.endTimer);
    clearTimeout(job.gifLoadTimer);
    clearTimeout(job.gifTimer);
    if (job.alarm && job.onEnded) {
      job.alarm.removeEventListener("ended", job.onEnded);
      job.alarm.removeEventListener("error", job.onEnded);
    }
  }

  // ---- Explosion GIF --------------------------------------------------------
  // When the blast sound starts, the mushroom cloud plays once with its base
  // on ground zero. When it ends it is removed and the rings are drawn.
  // Browsers loop or cache GIF animations, so the timing is driven here and
  // every launch gets a fresh object URL so the GIF starts from frame 1.
  var GIF_URL = "images/nuke-blast.gif";
  var GIF_MS = 2800;          // total frame time of images/nuke-blast.gif
  var GIF_BASE_Y = 0.96;      // the cloud's base, as a fraction of the image height
  var GIF_ASPECT = 415 / 600; // width / height
  var gifBlob = null;
  var gifFailed = false;
  var gifLoading = null;

  function preloadGif() {
    if (gifBlob || gifLoading || gifFailed) return;
    if (typeof fetch !== "function" || typeof URL === "undefined" || !URL.createObjectURL) return;
    gifLoading = fetch(GIF_URL).then(function (response) {
      if (!response.ok) throw new Error("GIF " + response.status);
      return response.blob();
    }).then(function (blob) {
      gifBlob = blob;
    }).catch(function () {
      gifFailed = true;
    }).then(function () {
      gifLoading = null;
    });
  }

  function gifHeight() {
    var canvas = viewer && viewer.scene && viewer.scene.canvas;
    var h = canvas ? canvas.clientHeight : window.innerHeight;
    return Math.round(Math.max(150, Math.min(440, h * 0.5)));
  }

  function positionGif() {
    var job = launch;
    if (!job || job.phase !== "gif" || !job.img || !viewer) return;
    var img = job.img;
    var pos = null;
    try {
      pos = Cesium.SceneTransforms.worldToWindowCoordinates(
        viewer.scene, Cesium.Cartesian3.fromDegrees(job.gz.lon, job.gz.lat));
    } catch (err) { pos = null; }
    if (!pos || !isFinite(pos.x) || !isFinite(pos.y)) {
      img.style.visibility = "hidden";
      return;
    }
    var rect = viewer.scene.canvas.getBoundingClientRect();
    var h = gifHeight();
    var w = Math.round(h * GIF_ASPECT);
    img.style.height = h + "px";
    img.style.width = w + "px";
    img.style.left = Math.round(rect.left + pos.x - w / 2) + "px";
    img.style.top = Math.round(rect.top + pos.y - h * GIF_BASE_Y) + "px";
    if (job.gifReady) img.style.visibility = "visible";
  }

  function removeGif(job) {
    if (!job || !job.img) return;
    var img = job.img;
    job.img = null;
    img.onload = null;
    img.onerror = null;
    if (img.parentNode) img.parentNode.removeChild(img);
    if (job.gifUrl && job.gifUrl.indexOf("blob:") === 0) {
      try { URL.revokeObjectURL(job.gifUrl); } catch (err) {}
    }
  }

  // Stop a launch before its rings are drawn: no rings, no sound, no GIF.
  function cancelLaunch() {
    if (!launch) return false;
    var job = launch;
    launch = null;
    clearLaunchTimers(job);
    stopSound("alarm");
    if (job.phase === "gif") stopSound("blast");
    removeGif(job);
    dropCloud(job);
    if (root.GsaNukeDamage && typeof root.GsaNukeDamage.stop === "function") {
      try { root.GsaNukeDamage.stop(); } catch (err) {}
    }
    showIndicator(false);
    return true;
  }

  // The GIF is done (or skipped, or could not load): draw the rings.
  function finishLaunch(job) {
    if (!job || launch !== job) return;
    launch = null;
    clearLaunchTimers(job);
    removeGif(job);
    showIndicator(false);
    if (root.GsaNukeDamage && typeof root.GsaNukeDamage.stop === "function") {
      try { root.GsaNukeDamage.stop(); } catch (err) {}
    }
    // Frame the rings and the deaths label under them, the same way the
    // disease / chem-bio sims frame their rings after a placement.
    var blast = drawRingsOnGlobe(job.effects, false);
    if (job.cloud) {
      if (blast) blast.cloud = job.cloud;
      else dropCloud(job);
      job.cloud = null;
    }
    showResults(job.effects, blast);
    if (tlPlayer) tlPlayer.pause();
    renderTimeline();
  }

  // Detonate: stop the alarm, start the blast sound, and play the GIF.
  function detonate(job) {
    if (!job || launch !== job || job.phase !== "alarm") return;
    clearLaunchTimers(job);
    stopSound("alarm");
    job.phase = "gif";
    positionOverlays();
    if (!isMuted()) playSound("blast").catch(function () {});
    if (root.GsaNukeDamage && typeof root.GsaNukeDamage.play === "function") {
      try {
        var started = root.GsaNukeDamage.play({
          viewer: viewer,
          gz: job.gz,
          effects: job.effects,
          job: job,
          mobile: window.matchMedia && window.matchMedia("(max-width: 800px)").matches,
          startCloud: function () { if (launch === job) startCloud(job); },
          finish: function () { finishLaunch(job); }
        });
        if (started) return;
      } catch (err) {}
    }
    if (startCloud(job)) return;
    // Stay at the current map zoom if the 3D cloud cannot be drawn.
    if (gifFailed || typeof document === "undefined") {
      finishLaunch(job);
      return;
    }
    showIndicator(true, "Detonation… tap to skip");
    var img = document.createElement("img");
    img.className = "effects-gif";
    img.alt = "";
    img.setAttribute("aria-hidden", "true");
    img.draggable = false;
    img.style.visibility = "hidden";
    img.addEventListener("click", function (event) {
      event.preventDefault();
      event.stopPropagation();
      skipLaunch();
    });
    img.onload = function () {
      if (launch !== job) return;
      clearTimeout(job.gifLoadTimer);
      job.gifReady = true;
      positionGif();
      job.gifTimer = setTimeout(function () { finishLaunch(job); }, GIF_MS);
    };
    img.onerror = function () {
      gifFailed = !gifBlob;
      finishLaunch(job);
    };
    job.img = img;
    job.gifUrl = gifBlob ? URL.createObjectURL(gifBlob) : GIF_URL + "?play=" + job.id;
    // A GIF that has not loaded in 4 s is skipped.
    job.gifLoadTimer = setTimeout(function () { finishLaunch(job); }, 4000);
    document.body.appendChild(img);
    positionGif();
    img.src = job.gifUrl;
  }

  // ---- 3D mushroom cloud (mushroom-cloud.js) ---------------------------------
  // True-scale cloud on the globe, sized from the yield. The rings and results
  // appear after CLOUD_RINGS_MS (or on tap); the cloud keeps growing to its
  // stabilized size and stays with the blast until it drifts apart or the
  // blast is cleared. Falls back to the GIF when the cloud cannot be drawn.
  var CLOUD_RINGS_MS = 7000;

  function flyToCloud(gz, effects, dims) {
    if (!viewer || !gz) return;
    var largest = 0;
    (effects.rings || []).forEach(function (ring) { if (ring.miles > largest) largest = ring.miles; });
    var radius = Math.max(largest * M_PER_MILE * 0.9, dims.topM * 0.7, dims.headRadiusM * 1.05);
    var center = Cesium.Cartesian3.fromDegrees(gz.lon, gz.lat, dims.topM * 0.45);
    // Portrait screens are narrow, so stand a little further back.
    var canvas = viewer.scene.canvas;
    var portrait = canvas && canvas.clientHeight > canvas.clientWidth ? 1.25 : 1;
    viewer.camera.flyToBoundingSphere(new Cesium.BoundingSphere(center, radius), {
      offset: new Cesium.HeadingPitchRange(viewer.camera.heading, Cesium.Math.toRadians(-16), radius * 3.3 * portrait),
      duration: 1.35
    });
  }

  function startCloud(job) {
    // Will's animated fireball / mushroom cloud (nuke-blast-fx.js), sized from the yield in
    // real-world meters. The 3D puff cloud below stays as the fallback.
    var B = root.GsaNukeBlast;
    if (B && viewer && B.supported(viewer)) {
      var sprite = null;
      try { sprite = B.start(viewer, { lon: job.gz.lon, lat: job.gz.lat, kt: job.effects.kt }); } catch (err) { sprite = null; }
      if (sprite) {
        job.cloud = sprite;
        showIndicator(true, "Detonation… tap to skip");
        job.gifTimer = setTimeout(function () { finishLaunch(job); }, CLOUD_RINGS_MS);
        return true;
      }
    }
    var M = root.GsaMushroom;
    if (!M || !viewer || !M.supported(viewer)) return false;
    var air = job.effects.air;
    var cloud = null;
    try {
      cloud = M.start(viewer, {
        lon: job.gz.lon,
        lat: job.gz.lat,
        kt: job.effects.kt,
        surface: !air,
        burstHeightM: air ? job.effects.hob * 0.3048 : 0,
        fireballM: fireballMiles(job.effects.kt, !air) * M_PER_MILE,
        mobile: window.matchMedia && window.matchMedia("(max-width: 800px)").matches
      });
    } catch (err) { cloud = null; }
    if (!cloud) return false;
    job.cloud = cloud;
    // Keep the current map zoom. flyToCloud used to dive to a close,
    // ground-level view of the stem during "Detonation… tap to skip".
    showIndicator(true, "Detonation… tap to skip");
    job.gifTimer = setTimeout(function () { finishLaunch(job); }, CLOUD_RINGS_MS);
    return true;
  }

  function skipLaunch() {
    if (!launch) return;
    if (launch.phase === "alarm") detonate(launch);
    else finishLaunch(launch);
  }

  function startLaunch(effects) {
    cancelLaunch();
    var hud = el("effects-hud");
    if (hud) hud.hidden = true;
    var popup = el("effects-results");
    if (popup && !popup.hidden) {
      if (shownBlast) savedBlast = shownBlast;
      popup.hidden = true;
      popup.classList.remove("mobile-sheet");
      shownBlast = null;
    }
    syncReopen();
    launchSeq += 1;
    var job = {
      id: launchSeq,
      phase: "alarm",
      effects: effects,
      gz: { lon: groundZero.lon, lat: groundZero.lat },
      alarm: null, onEnded: null, loadTimer: 0, endTimer: 0,
      img: null, gifUrl: "", gifReady: false, gifLoadTimer: 0, gifTimer: 0,
      cloud: null
    };
    launch = job;
    if (isMuted()) {
      detonate(job);
      return job;
    }
    preloadGif();
    getSound("blast");
    var alarm = getSound("alarm");
    // Already failed to load (for example a 404): do not wait for it.
    if (!alarm || alarm.error || alarm.networkState === 3) {
      detonate(job);
      return job;
    }
    job.alarm = alarm;
    job.onEnded = function () { detonate(job); };
    alarm.addEventListener("ended", job.onEnded);
    alarm.addEventListener("error", job.onEnded);
    showIndicator(true);
    // If the alarm has not started within 5 s, stop waiting for it.
    job.loadTimer = setTimeout(function () { detonate(job); }, 5000);
    playSound("alarm").then(function () {
      if (launch !== job) return;
      clearTimeout(job.loadTimer);
      // Safety net in case "ended" never arrives.
      var seconds = isFinite(alarm.duration) && alarm.duration > 0 ? alarm.duration : 12;
      job.endTimer = setTimeout(function () { detonate(job); }, (seconds + 2) * 1000);
    }).catch(function () {
      detonate(job);
    });
    return job;
  }

  function submitCalc() {
    var kt = readYieldKt();
    var burst = el("effects-burst");
    var air = !burst || burst.value === "air";
    if (kt === null) {
      setNote("Enter a yield greater than zero.");
      hidePopup();
      if (typeof hooks.statusLive === "function") hooks.statusLive();
      return false;
    }
    if (!groundZero) {
      setNote("Tap the globe to choose ground zero first.");
      return false;
    }
    var effects = computeEffects(kt, air);
    setNote(effects.note);
    markPreset(kt);
    startLaunch(effects);
    return true;
  }

  function blastAt(position) {
    if (!viewer || !position) return null;
    var picked;
    try { picked = viewer.scene.pick(position); } catch (err) { return null; }
    if (!picked) return null;
    var entity = picked.id || (picked.primitive && picked.primitive.id);
    if (entity && entity._effectsBlast && blasts.indexOf(entity._effectsBlast) !== -1) {
      return entity._effectsBlast;
    }
    return null;
  }

  // Reopen an earlier blast's own results and make it the current test,
  // so changing the settings and pressing Launch Nuke updates that blast.
  function openBlast(blast) {
    if (!blast) return false;
    cancelLaunch();
    if (markerEntity) {
      try { source.entities.remove(markerEntity); } catch (err) {}
      markerEntity = null;
    }
    groundZero = { lon: blast.groundZero.lon, lat: blast.groundZero.lat };
    currentBlast = blast;
    setNote(blast.effects.note);
    markPreset(blast.effects.kt);
    updateLede();
    showResults(blast.effects, blast);
    return true;
  }

  function handleClick(position) {
    if (!active || !viewer) return false;
    var cartesian = viewer.camera.pickEllipsoid(position, viewer.scene.globe.ellipsoid);
    if (cartesian) {
      var carto = Cesium.Cartographic.fromCartesian(cartesian);
      var lon = Cesium.Math.toDegrees(carto.longitude);
      var lat = Cesium.Math.toDegrees(carto.latitude);
      var ringHit = ringAt(lon, lat);
      if (ringHit) {
        showRingCard(ringHit.blast, ringHit.ring, position);
        return true;
      }
    }
    if (!cartesian) return false;
    var carto2 = Cesium.Cartographic.fromCartesian(cartesian);
    // A new spot cancels a launch in progress, closes the last results and
    // brings the settings back.
    cancelLaunch();
    hidePopup();
    showHud();
    setGroundZero(
      Cesium.Math.toDegrees(carto2.longitude),
      Cesium.Math.toDegrees(carto2.latitude)
    );
    return true;
  }

  var mediaWarm = false;
  function warmMedia() {
    if (mediaWarm) return;
    mediaWarm = true;
    getSound("alarm");
    getSound("blast");
    preloadGif();
  }

  function setActive(on) {
    active = Boolean(on);
    var hud = el("effects-hud");
    if (hud) hud.hidden = !active;
    if (!active) {
      cancelLaunch();
      stopSound("blast");
      clearAll();
      setNote("Pick a weapon or type a yield, then press Launch Nuke.");
    } else {
      updateLede();
      warmMedia();
      // Start loading the blast picture now so it shows the moment the bomb goes off.
      blastFxHidden(false);
      if (root.GsaNukeBlast && typeof root.GsaNukeBlast.preload === "function") {
        try { root.GsaNukeBlast.preload(); } catch (err) {}
      }
    }
    if (source) source.show = active;
    if (!active && tlPlayer) tlPlayer.pause();
    try { renderTimeline(); } catch (err) {}
    syncReopen();
    if (root.GsaNukeDamage && typeof root.GsaNukeDamage.setLayerActive === "function") {
      try { root.GsaNukeDamage.setLayerActive(active); } catch (err) {}
    }
  }

  function bind(opts) {
    opts = opts || {};
    viewer = opts.viewer || viewer;
    source = opts.source || source;
    if (root.GsaNukeDamage && typeof root.GsaNukeDamage.bind === "function") {
      try { root.GsaNukeDamage.bind({ viewer: viewer }); } catch (err) {}
    }
    hooks.setCount = opts.setCount || hooks.setCount;
    hooks.statusLive = opts.statusLive || hooks.statusLive;
    if (bound) return;
    bound = true;
    var weapon = el("effects-weapon");
    var form = el("effects-calc");
    var presets = el("effects-presets");
    var closeBtn = el("effects-close");
    if (weapon) weapon.addEventListener("change", applyWeapon);
    if (form) {
      form.addEventListener("submit", function (event) {
        event.preventDefault();
        submitCalc();
      });
    }
    if (presets) {
      presets.addEventListener("click", function (event) {
        var button = event.target.closest("button");
        if (!button) return;
        el("effects-yield").value = button.getAttribute("data-kt");
        el("effects-unit").value = "1";
        el("effects-weapon").value = "";
        if (groundZero) submitCalc();
        else markPreset(Number(button.getAttribute("data-kt")));
      });
    }
    if (closeBtn) closeBtn.addEventListener("click", hidePopup);
    var ringClose = el("effects-ring-close");
    if (ringClose) ringClose.addEventListener("click", hideRingCard);
    var openHud = el("open-effects-hud");
    var openResults = el("open-effects-results");
    if (openHud) openHud.addEventListener("click", showHud);
    if (openResults) openResults.addEventListener("click", showSavedResults);
    var goBtn = el("effects-go");
    if (goBtn && /^\s*submit\s*$/i.test(goBtn.textContent)) goBtn.textContent = "Launch Nuke";
    var hudBox = el("effects-hud");
    var chip = el("effects-sound");
    if (!chip && hudBox) {
      chip = document.createElement("button");
      chip.type = "button";
      chip.id = "effects-sound";
      chip.className = "effects-sound";
      var title = hudBox.querySelector("h2");
      if (title && title.nextSibling) hudBox.insertBefore(chip, title.nextSibling);
      else hudBox.appendChild(chip);
    }
    if (chip) {
      chip.addEventListener("click", function () { setMuted(!isMuted()); });
      updateSoundChip();
    }
    // Media (about 740 KB) loads when the layer is first turned on, not at page load.
    document.addEventListener("keydown", function (event) {
      if (event.key !== "Escape" && event.key !== "Esc") return;
      if (launch) {
        event.preventDefault();
        skipLaunch();
        return;
      }
      var card = el("effects-ring-card");
      if (card && !card.hidden) {
        event.preventDefault();
        hideRingCard();
      }
    });
    setNote("Pick a weapon or type a yield, then press Launch Nuke.");
    updateLede();
    window.addEventListener("resize", function () { positionPopup(); positionOverlays(); });
    if (viewer && viewer.scene) {
      viewer.scene.postRender.addEventListener(positionPopup);
      viewer.scene.postRender.addEventListener(positionGif);
      viewer.scene.postRender.addEventListener(positionOverlays);
      window.addEventListener("resize", positionGif);
      // The site's click handler ignores clicks on map entities, so taps on
      // a ring are handled here too (innermost ring containing the point).
      var blastClicks = new Cesium.ScreenSpaceEventHandler(viewer.scene.canvas);
      blastClicks.setInputAction(function (click) {
        if (!active) return;
        handleClick(click.position);
        if (viewer.selectedEntity && viewer.selectedEntity._effectsBlast) viewer.selectedEntity = undefined;
      }, Cesium.ScreenSpaceEventType.LEFT_CLICK);
    }
  }

  function hasResult() {
    return blasts.length > 0;
  }

  function setInputs(amount, unit, burst) {
    if (el("effects-yield")) el("effects-yield").value = String(amount);
    if (el("effects-unit")) el("effects-unit").value = String(unit);
    if (el("effects-burst")) el("effects-burst").value = burst;
    if (el("effects-weapon")) el("effects-weapon").value = "";
  }

  root.GsaEffectsRadius = {
    logPoly: logPoly,
    CEX: CEX,
    MILES_TO_KM: MILES_TO_KM,
    FEET_PER_MILE: FEET_PER_MILE,
    THIRD_DEGREE_AT_1KT: THIRD_DEGREE_AT_1KT,
    referenceYield: referenceYield,
    blastMiles: blastMiles,
    optimumHeightFeet: optimumHeightFeet,
    exposureCal: exposureCal,
    thermalSlantMiles: thermalSlantMiles,
    promptSlantMiles: promptSlantMiles,
    fireballMiles: fireballMiles,
    craterMiles: craterMiles,
    groundFromSlant: groundFromSlant,
    formatRadius: formatRadius,
    formatYield: formatYield,
    estimatePropertyDamage: estimatePropertyDamage,
    computeEffects: computeEffects,
    bind: bind,
    setActive: setActive,
    hideHud: hideHud,
    showHud: showHud,
    showSavedResults: showSavedResults,
    handleClick: handleClick,
    clear: clearAll,
    setGroundZero: setGroundZero,
    submit: submitCalc,
    setInputs: setInputs,
    getGroundZero: function () { return groundZero; },
    getLastEffects: function () { return lastEffects; },
    getRingEntities: function () { return ringEntities.slice(); },
    getBlasts: function () { return blasts.slice(); },
    isLaunching: function () { return Boolean(launch); },
    getLaunchPhase: function () { return launch ? launch.phase : ""; },
    gifUrl: GIF_URL,
    gifMs: GIF_MS,
    skipLaunch: skipLaunch,
    cancelLaunch: cancelLaunch,
    isMuted: isMuted,
    setMuted: setMuted,
    soundUrls: SOUND_URLS,
    getSounds: function () { return sounds; },
    getShownBlast: function () { return shownBlast; },
    openBlast: openBlast,
    hasResult: hasResult,
    isActive: function () { return active; },
    getBlastFx: function () {
      var holder = launch && launch.cloud ? launch.cloud : null;
      if (!holder) { for (var i = blasts.length - 1; i >= 0; i -= 1) { if (blasts[i].cloud) { holder = blasts[i].cloud; break; } } }
      return holder && holder.stats ? { kind: holder.kind || "puffs", alive: holder.isAlive(), stats: holder.stats, dimensions: holder.dimensions } : null;
    }
  };
})(typeof window !== "undefined" ? window : globalThis);
