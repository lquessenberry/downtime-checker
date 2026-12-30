/* Shareable map link.
   The address bar holds the camera and the layers that are on:
     lat, lon   camera position in degrees
     z          camera height in meters
     hd, pt     heading and pitch in degrees, only when the view is not straight down
     on         comma-separated layers that are on
                bare key = map layer, x: = extra layer, c: = live cams, f: = community feed
     sim        simulator to open (allowlisted passive simulators only)
     sdr        comma-separated passive RF map layers (hfspots, repeaters, rfcov)
     pin        optional pin name to open inside an enabled extra layer
   splash= and welcome= stay in the URL. A visit with no lat/lon/z is unchanged.
   SDR hardware radio stays out of the link so opening one never starts a radio. */
(function (root) {
  "use strict";

  var KEY = /^[a-z0-9][a-z0-9_-]{0,80}$/i;
  var RAW = { lat: 1, lon: 1, z: 1, hd: 1, pt: 1, on: 1, sim: 1, sdr: 1 };
  var ALLOWED_SIMS = {
    disease: 1, chembio: 1, tornado: 1, asteroid: 1, volcano: 1,
    wildfire: 1, hurricane: 1, flood: 1, dambreak: 1, earthquake: 1,
  };
  var ALLOWED_SDR_RF = { hfspots: 1, repeaters: 1, rfcov: 1 };
  var deepTimer = 0;
  var viewer = null;
  var armed = false;
  var applying = false;
  var allowWrite = false;
  var timer = 0;
  var copyTimer = 0;
  var pinTimer = 0;

  function params() {
    try { return new URLSearchParams(root.location.search); }
    catch (e) { return new URLSearchParams(); }
  }

  function num(value) {
    if (value == null || value === "") return null;
    var n = Number(value);
    return Number.isFinite(n) ? n : null;
  }

  function hasView(q) {
    q = q || params();
    var lat = num(q.get("lat"));
    var lon = num(q.get("lon"));
    var z = num(q.get("z"));
    return lat != null && lon != null && z != null && lat >= -90 && lat <= 90 && lon >= -180 && lon <= 180 && z >= 0 && z <= 80000000;
  }

  function serialize(q) {
    var parts = [];
    q.forEach(function (value, key) {
      if (RAW[key]) parts.push(key + "=" + value);
      else parts.push(encodeURIComponent(key) + "=" + encodeURIComponent(value));
    });
    return parts.join("&");
  }

  function replace(q) {
    var next = serialize(q);
    var cur = root.location.search.replace(/^\?/, "");
    if (next === cur) return;
    root.history.replaceState(root.history.state, "", root.location.pathname + (next ? "?" + next : "") + root.location.hash);
  }

  function fmtDeg(n) {
    var s = (Math.round(n * 10000) / 10000).toFixed(4);
    return s === "-0.0000" ? "0.0000" : s;
  }

  function fmt1(n) {
    var s = (Math.round(n * 10) / 10).toFixed(1);
    return s === "-0.0" ? "0.0" : s;
  }

  function wrap180(deg) {
    var n = deg;
    while (n > 180) n -= 360;
    while (n < -180) n += 360;
    return n;
  }

  function snapshot() {
    var C = root.Cesium;
    if (!viewer || !C || !viewer.camera) return null;
    var cart = C.Cartographic.fromCartesian(viewer.camera.positionWC);
    if (!cart) return null;
    var lat = C.Math.toDegrees(cart.latitude);
    var lon = C.Math.toDegrees(cart.longitude);
    var z = cart.height;
    if (!Number.isFinite(lat) || !Number.isFinite(lon) || !Number.isFinite(z)) return null;
    return {
      lat: lat,
      lon: wrap180(lon),
      z: z,
      hd: wrap180(C.Math.toDegrees(viewer.camera.heading)),
      pt: C.Math.toDegrees(viewer.camera.pitch),
    };
  }

  function tokens() {
    var list = [];
    function add(prefix, key) {
      if (!KEY.test(key)) return;
      list.push(prefix ? prefix + key : key);
    }
    if (root.GsaMap && root.GsaMap.onKeys) {
      root.GsaMap.onKeys().forEach(function (key) { add("", key); });
    }
    if (root.GsaExtraLayers && root.GsaExtraLayers.state) {
      Object.keys(root.GsaExtraLayers.state).forEach(function (key) {
        if (root.GsaExtraLayers.isOn(key)) add("x:", key);
      });
    }
    if (root.GsaLiveCams && root.GsaLiveCams.LAYERS) {
      root.GsaLiveCams.LAYERS.forEach(function (layer) {
        if (root.GsaLiveCams.isOn(layer.key)) add("c:", layer.key);
      });
    }
    if (root.GsaCommunity && root.GsaCommunity.keys && root.GsaCommunity.isOn) {
      root.GsaCommunity.keys.forEach(function (key) {
        if (root.GsaCommunity.isOn(key)) add("f:", key);
      });
    }
    list.sort();
    return list.join(",");
  }

  function sane(shot) {
    return Boolean(shot && shot.z >= 100 && shot.z <= 80000000 && Math.abs(shot.lat) <= 90 && Math.abs(shot.lon) <= 180);
  }

  function write() {
    if (applying || !viewer) return false;
    var shot = snapshot();
    if (!sane(shot)) return false;
    var q = params();
    q.set("lat", fmtDeg(shot.lat));
    q.set("lon", fmtDeg(shot.lon));
    q.set("z", String(Math.max(0, Math.round(shot.z))));
    if (Math.abs(shot.hd) >= 0.5) q.set("hd", fmt1(shot.hd));
    else q.delete("hd");
    if (Math.abs(shot.pt + 90) >= 1) q.set("pt", fmt1(shot.pt));
    else q.delete("pt");
    var on = tokens();
    if (on) q.set("on", on);
    else q.delete("on");
    replace(q);
    var host = document.getElementById("cesium");
    if (host) host.dataset.mapLink = "1";
    return true;
  }

  function schedule() {
    root.clearTimeout(timer);
    timer = root.setTimeout(write, 200);
  }

  function allow() {
    allowWrite = true;
  }

  function note() {
    if (!armed || applying) return;
    allowWrite = true;
    schedule();
  }

  function introBusy() {
    var welcome = root.GsaWelcome;
    if (!welcome) return false;
    if (welcome.isSpinning && welcome.isSpinning()) return true;
    if (welcome.introState) {
      var state = welcome.introState();
      if (state && state.phase === "flying") return true;
    }
    return false;
  }

  function noteCamera() {
    if (!armed || applying || introBusy() || !allowWrite) return;
    schedule();
  }

  function splitOn(raw) {
    var built = [];
    var extra = [];
    var cams = [];
    var feed = [];
    String(raw || "").split(",").forEach(function (token) {
      token = token.trim();
      if (!token) return;
      var kind = "";
      var key = token;
      if (token.length > 2 && token.charAt(1) === ":" && (token.charAt(0) === "x" || token.charAt(0) === "c" || token.charAt(0) === "f")) {
        kind = token.charAt(0);
        key = token.slice(2);
      }
      if (!KEY.test(key)) return;
      if (kind === "x") extra.push(key);
      else if (kind === "c") cams.push(key);
      else if (kind === "f") feed.push(key);
      else built.push(key);
    });
    return { built: built, extra: extra, cams: cams, feed: feed };
  }

  function wantSet(list) {
    var set = {};
    for (var i = 0; i < list.length; i += 1) set[list[i]] = true;
    return set;
  }

  function applyCamera(v) {
    var q = params();
    if (!hasView(q) || !v || !root.Cesium) return false;
    var C = root.Cesium;
    var lat = num(q.get("lat"));
    var lon = num(q.get("lon"));
    var z = num(q.get("z"));
    var hd = num(q.get("hd"));
    var pt = num(q.get("pt"));
    if (hd == null) hd = 0;
    if (pt == null) pt = -90;
    if (root.GsaWelcome && root.GsaWelcome.releaseCamera) root.GsaWelcome.releaseCamera();
    if (v.camera.cancelFlight) v.camera.cancelFlight();
    allowWrite = true;
    v.camera.setView({
      destination: C.Cartesian3.fromDegrees(lon, lat, z),
      orientation: {
        heading: C.Math.toRadians(hd),
        pitch: C.Math.toRadians(pt),
        roll: 0,
      },
    });
    var host = document.getElementById("cesium");
    if (host) host.dataset.mapLink = "1";
    return true;
  }

  function applyDeepFeatures() {
    var q = params();
    var wantSim = String(q.get("sim") || "").trim().toLowerCase();
    if (!Object.prototype.hasOwnProperty.call(ALLOWED_SIMS, wantSim)) wantSim = "";
    var wantSdr = String(q.get("sdr") || "").split(",").map(function (s) {
      return s.trim().toLowerCase();
    }).filter(function (s) { return Object.prototype.hasOwnProperty.call(ALLOWED_SDR_RF, s); });
    if (!wantSim && !wantSdr.length) return;

    var doneSim = !wantSim;
    var doneSdr = {};
    var tries = 0;
    var maxTries = 60; // up to ~18s for late-loaded controls

    function tick() {
      tries += 1;
      if (!doneSim) {
        var simBtn = document.querySelector('[data-sim-toggle="' + wantSim + '"]');
        if (simBtn) {
          if (simBtn.getAttribute("aria-pressed") !== "true") simBtn.click();
          doneSim = true;
          var hostSim = document.getElementById("cesium");
          if (hostSim) hostSim.dataset.mapLinkSim = wantSim;
        }
      }

      var sdrLeft = false;
      for (var j = 0; j < wantSdr.length; j += 1) {
        var sk = wantSdr[j];
        if (Object.prototype.hasOwnProperty.call(doneSdr, sk)) continue;
        var sdrBtn = document.querySelector('[data-sdr-toggle="' + sk + '"], [data-rf-layer="' + sk + '"]');
        if (sdrBtn) {
          if (sdrBtn.getAttribute("aria-pressed") !== "true") sdrBtn.click();
          doneSdr[sk] = true;
          var hostSdr = document.getElementById("cesium");
          if (hostSdr) hostSdr.dataset.mapLinkSdr = wantSdr.join(",");
        } else {
          sdrLeft = true;
        }
      }

      if ((!doneSim || sdrLeft) && tries < maxTries) {
        deepTimer = root.setTimeout(tick, 300);
      }
    }

    root.clearTimeout(deepTimer);
    deepTimer = root.setTimeout(tick, 150);
  }

  function applyPinLink(spec) {
    var q = params();
    var wantPin = String(q.get("pin") || "").trim();
    if (!wantPin) return;
    var pendingExtra = spec && spec.extra ? spec.extra.slice() : [];
    var donePin = false;
    var tries = 0;
    var maxTries = 60; // up to ~18s for late-registered layers & async packs

    function tick() {
      tries += 1;
      var remainingExtra = [];
      if (pendingExtra.length && root.GsaExtraLayers && root.GsaExtraLayers.setActive) {
        for (var i = 0; i < pendingExtra.length; i += 1) {
          var ek = pendingExtra[i];
          if (root.GsaExtraLayers.isOn(ek)) continue;
          // Retry late-registered extra layers (e.g. Bible History dynamic layers).
          var hasReg = Boolean(root.GsaExtraLayers.registry && root.GsaExtraLayers.registry.layers &&
            root.GsaExtraLayers.registry.layers.some(function (l) { return l.key === ek; }));
          if (hasReg || (root.GsaExtraLayers.state && Object.prototype.hasOwnProperty.call(root.GsaExtraLayers.state, ek))) {
            applying = true;
            try { root.GsaExtraLayers.setActive(ek, true); } finally { applying = false; }
          } else {
            remainingExtra.push(ek);
          }
        }
        pendingExtra = remainingExtra;
      }

      if (!donePin && root.GsaExtraLayers && root.GsaExtraLayers.findPin && root.GsaMap && root.GsaMap.showCard) {
        var found = root.GsaExtraLayers.findPin(wantPin, spec ? spec.extra : []);
        if (found) {
          donePin = true;
          if (!hasView(q) && viewer && root.Cesium && Number.isFinite(found.lat) && Number.isFinite(found.lon)) {
            if (root.GsaWelcome && root.GsaWelcome.releaseCamera) root.GsaWelcome.releaseCamera();
            viewer.camera.setView({
              destination: root.Cesium.Cartesian3.fromDegrees(found.lon, found.lat, 450000),
              orientation: { heading: 0, pitch: root.Cesium.Math.toRadians(-90), roll: 0 },
            });
          }
          try {
            // showCard takes card HTML, not the pin object.
            var pinEsc = (root.GsaExtraLayers && root.GsaExtraLayers.esc) || function (s) {
              return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
                return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
              });
            };
            var pinExtra = "";
            try { pinExtra = (root.GsaExtraLayers.popupHtml && root.GsaExtraLayers.popupHtml(found)) || ""; } catch (e2) {}
            var pinHtml = "<b>" + pinEsc(found.kind || "") + "</b> " + pinEsc(found.name || wantPin);
            if (Number.isFinite(found.lat) && Number.isFinite(found.lon)) {
              pinHtml += "<br>" + Number(found.lat).toFixed(2) + ", " + Number(found.lon).toFixed(2);
            }
            root.GsaMap.showCard(pinHtml + pinExtra);
          } catch (e) {}
          var hostPin = document.getElementById("cesium");
          if (hostPin) hostPin.dataset.mapLinkPin = found.name || wantPin;
        }
      }

      if ((!donePin || pendingExtra.length) && tries < maxTries) {
        pinTimer = root.setTimeout(tick, 300);
      }
    }

    root.clearTimeout(pinTimer);
    pinTimer = root.setTimeout(tick, 150);
  }

  function applyLayers() {
    var q = params();
    var hasPin = Boolean(String(q.get("pin") || "").trim());
    if (!q.has("on")) {
      var hasDeep = Boolean(q.get("sim") || q.get("sdr"));
      if (hasDeep) applyDeepFeatures();
      if (hasPin) applyPinLink({ built: [], extra: [], cams: [], feed: [] });
      return hasPin || hasDeep;
    }
    var spec = splitOn(q.get("on"));
    applying = true;
    try {
      var built = wantSet(spec.built);
      if (root.GsaMap && root.GsaMap.layerKeys && root.GsaMap.setLayer) {
        root.GsaMap.layerKeys().forEach(function (key) {
          var on = Boolean(built[key]);
          if (Boolean(root.GsaMap.isOn(key)) !== on) root.GsaMap.setLayer(key, on, { fly: false, quiet: true });
        });
      }
      if (root.GsaExtraLayers && root.GsaExtraLayers.setActive) {
        var extra = wantSet(spec.extra);
        Object.keys(root.GsaExtraLayers.state || {}).forEach(function (key) {
          if (root.GsaExtraLayers.isOn(key) && !extra[key]) root.GsaExtraLayers.setActive(key, false);
        });
        spec.extra.forEach(function (key) {
          if (!root.GsaExtraLayers.isOn(key)) root.GsaExtraLayers.setActive(key, true);
        });
      }
      if (root.GsaLiveCams && root.GsaLiveCams.LAYERS && root.GsaLiveCams.setActive) {
        var cams = wantSet(spec.cams);
        root.GsaLiveCams.LAYERS.forEach(function (layer) {
          var on = Boolean(cams[layer.key]);
          if (root.GsaLiveCams.isOn(layer.key) !== on) root.GsaLiveCams.setActive(layer.key, on);
        });
      }
      if (root.GsaCommunity && root.GsaCommunity.keys && root.GsaCommunity.setLayer) {
        var feed = wantSet(spec.feed);
        root.GsaCommunity.keys.forEach(function (key) {
          var on = Boolean(feed[key]);
          if (Boolean(root.GsaCommunity.isOn(key)) !== on) root.GsaCommunity.setLayer(key, on);
        });
      }
    } finally {
      applying = false;
    }
    applyDeepFeatures();
    if (hasPin) applyPinLink(spec);
    return true;
  }

  function arm(v) {
    viewer = v || viewer;
    if (!viewer || armed) {
      armed = true;
      return;
    }
    armed = true;
    if (viewer.camera && viewer.camera.moveEnd) viewer.camera.moveEnd.addEventListener(noteCamera);
    var canvas = viewer.scene && viewer.scene.canvas;
    if (canvas && !canvas.dataset.mapLinkInput) {
      canvas.dataset.mapLinkInput = "1";
      var mark = function () { allowWrite = true; };
      canvas.addEventListener("pointerdown", mark, true);
      canvas.addEventListener("wheel", mark, { capture: true, passive: true });
    }
  }

  function markCopied(text) {
    var buttons = [document.getElementById("copy-link"), document.getElementById("copy-link-mobile")];
    buttons.forEach(function (button) {
      if (!button) return;
      button.classList.add("is-copied");
      if (button.id === "copy-link") button.textContent = text;
      button.setAttribute("aria-label", text === "COPIED" ? "Link copied" : "Map link is in the address bar");
    });
    root.clearTimeout(copyTimer);
    copyTimer = root.setTimeout(function () {
      buttons.forEach(function (button) {
        if (!button) return;
        button.classList.remove("is-copied");
        if (button.id === "copy-link") button.textContent = "COPY LINK";
        button.setAttribute("aria-label", button.id === "copy-link" ? "Copy map link" : "Copy map link");
      });
    }, 1600);
  }

  function copy() {
    root.clearTimeout(timer);
    allowWrite = true;
    write();
    var text = root.location.href;
    var done = function () { markCopied("COPIED"); };
    var failed = function () { markCopied("IN BAR"); };
    if (root.navigator.clipboard && root.navigator.clipboard.writeText) {
      root.navigator.clipboard.writeText(text).then(done).catch(failed);
      return;
    }
    failed();
  }

  function bind() {
    ["copy-link", "copy-link-mobile"].forEach(function (id) {
      var button = document.getElementById(id);
      if (!button || button.dataset.mapLinkBound) return;
      button.dataset.mapLinkBound = "1";
      button.addEventListener("click", function (event) {
        event.preventDefault();
        copy();
      });
    });
  }

  bind();
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", bind);

  root.GsaMapLink = {
    hasView: function () { return hasView(); },
    allow: allow,
    applyCamera: applyCamera,
    applyLayers: applyLayers,
    arm: arm,
    note: note,
    write: write,
    copy: copy,
  };
})(window);
