/**
 * Global Status GLOBAL CHAT tab in the Mesh Workbench (from the SuperGrok
 * stage 1 + stage 2 drafts, see docs/mesh/). Talks only to /mesh/relay.php.
 * Plain script. Cesium 1.128 may already be on the page. This file does not
 * edit cesium.css and does not touch the Share Live Feed switch.
 *
 * "Share messages", "Receive messages", "Show my area", and "Send to radio
 * mesh" all start off. With share and receive off the page makes no request.
 * The radio switch does not start a request by itself, and it does not send
 * a location. When area is on, the browser rounds the fix to a 0.25 degree
 * grid before sending, and the server rounds it again. One dot per nickname,
 * with clustering left off. Each line is tagged via web or via mesh.
 *
 * The GLOBAL CHAT tab lives in #sdr-workbench (sdr-popup.js lists it in TABS).
 * The radio bridge is dormant: "Send to radio mesh" is shown disabled with
 * "radio bridge not connected" and no send ever carries radio: true. GsaMeshChat.install({ viewer: function () { return viewer; } })
 * is the map hook, matching the other Global Status modules.
 */
(function (root) {
  "use strict";

  var POLL_MS = 4000;
  // Flip only after the off-site radio bridge and the relay secret are set up.
  var RADIO_ENABLED = false;
  var GRID = 0.25;
  var MAX_TEXT = 280;
  var MAX_MESH_BYTES = 200;
  var KEY = {
    send: "gs-mesh-chat-send",
    recv: "gs-mesh-chat-recv",
    area: "gs-mesh-chat-area",
    radio: "gs-mesh-chat-radio",
    nick: "gs-mesh-chat-nick",
    room: "gs-mesh-chat-room"
  };

  function cleanText(text) {
    text = String(text == null ? "" : text);
    text = text.split("\0").join("");
    text = text.replace(/&#(\d+);/g, function (_, n) {
      var code = Number(n);
      if (!isFinite(code) || code < 32 || code === 127) return "";
      try { return String.fromCodePoint(code); } catch (e) { return ""; }
    });
    text = text.replace(/&#x([0-9a-f]+);/gi, function (_, hex) {
      var code = parseInt(hex, 16);
      if (!isFinite(code) || code < 32 || code === 127) return "";
      try { return String.fromCodePoint(code); } catch (e) { return ""; }
    });
    text = text.replace(/&lt;/gi, "<").replace(/&gt;/gi, ">");
    text = text.replace(/&quot;/gi, "\"").replace(/&#39;|&apos;/gi, "'");
    text = text.replace(/&amp;/gi, "&");
    text = text.replace(/<[^>]*>/g, "");
    text = text.replace(/https?:\/\/\S+/gi, "");
    text = text.replace(/www\.\S+/gi, "");
    text = text.replace(/[\r\n\t\f\v]+/g, " ");
    text = text.replace(/[\u0000-\u001F\u007F]/g, "");
    text = text.replace(/[<>]/g, "");
    text = text.replace(/\s+/g, " ").trim();
    return text;
  }

  function validNick(nick) {
    return /^[A-Za-z0-9_-]{2,24}$/.test(String(nick || ""));
  }

  function validRoom(room) {
    return /^[A-Za-z0-9_-]{1,32}$/.test(String(room || ""));
  }

  function blurCoord(value) {
    if (typeof value !== "number" || !isFinite(value)) return null;
    var n = Math.round(value / GRID) * GRID;
    if (Object.is(n, -0)) n = 0;
    return Math.round(n * 100) / 100;
  }

  function blurPair(lat, lon) {
    if (typeof lat !== "number" || typeof lon !== "number") return null;
    if (lat < -90 || lat > 90 || lon < -180 || lon > 180) return null;
    var la = blurCoord(lat);
    var lo = blurCoord(lon);
    if (la == null || lo == null) return null;
    if (la > 90) la = 90;
    if (la < -90) la = -90;
    if (lo > 180) lo = 180;
    if (lo < -180) lo = -180;
    return { lat: la, lon: lo };
  }

  function allowNetwork(prefs) {
    return !!(prefs && (prefs.send || prefs.recv));
  }

  function wantsRadio(prefs) {
    return !!(prefs && prefs.radio);
  }

  function utf8Bytes(text) {
    var s = String(text || "");
    var bytes = 0;
    var i;
    for (i = 0; i < s.length; i += 1) {
      var code = s.charCodeAt(i);
      if (code < 0x80) bytes += 1;
      else if (code < 0x800) bytes += 2;
      else if (code >= 0xD800 && code <= 0xDBFF) {
        bytes += 4;
        i += 1;
      } else bytes += 3;
    }
    return bytes;
  }

  function viaLabel(message) {
    return message && message.source === "mesh" ? "via mesh" : "via web";
  }

  var prefs = { send: false, recv: false, area: false, radio: false, nick: "", room: "global" };
  var messages = [];
  var seen = {};
  var since = 0;
  var timer = 0;
  var pollBusy = false;
  var viewerGetter = null;
  var dotSource = null;
  var watchId = 0;
  var fix = null;
  var ui = null;
  var booted = false;

  function storageGet(key) {
    try { return root.localStorage ? root.localStorage.getItem(key) : null; }
    catch (e) { return null; }
  }

  function storageSet(key, value) {
    try { if (root.localStorage) root.localStorage.setItem(key, value); }
    catch (e) { /* private mode */ }
  }

  function loadPrefs() {
    prefs.send = storageGet(KEY.send) === "1";
    prefs.recv = storageGet(KEY.recv) === "1";
    prefs.area = storageGet(KEY.area) === "1";
    prefs.radio = RADIO_ENABLED && storageGet(KEY.radio) === "1";
    var nick = storageGet(KEY.nick);
    var room = storageGet(KEY.room);
    prefs.nick = validNick(nick) ? nick : "";
    prefs.room = validRoom(room) ? room : "global";
    return prefs;
  }

  function savePrefs() {
    storageSet(KEY.send, prefs.send ? "1" : "0");
    storageSet(KEY.recv, prefs.recv ? "1" : "0");
    storageSet(KEY.area, prefs.area ? "1" : "0");
    storageSet(KEY.radio, prefs.radio ? "1" : "0");
    storageSet(KEY.nick, prefs.nick || "");
    storageSet(KEY.room, prefs.room || "global");
  }

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  function setStatus(text, kind) {
    if (!ui || !ui.status) return;
    ui.status.textContent = text;
    ui.status.classList.toggle("is-warn", kind === "warn");
  }

  function currentRoom() {
    var room = ui && ui.room ? ui.room.value.trim() : prefs.room;
    return validRoom(room) ? room : "";
  }

  function currentNick() {
    var nick = ui && ui.nick ? ui.nick.value.trim() : prefs.nick;
    return validNick(nick) ? nick : "";
  }

  function chatVisible() {
    var pane = document.querySelector('[data-gsr-pane="gchat"]');
    if (!pane) return false;
    var wb = document.getElementById("sdr-workbench");
    if (wb && wb.hidden) return false;
    return !pane.hidden;
  }

  function wantsPoll() {
    if (!prefs.recv) return false;
    if (root.document && root.document.hidden) return false;
    if (!chatVisible()) return false;
    return true;
  }

  function stopPoll() {
    if (timer) clearTimeout(timer);
    timer = 0;
  }

  function schedulePoll(delay) {
    stopPoll();
    if (!wantsPoll()) return;
    timer = setTimeout(poll, delay);
  }

  function upsert(message) {
    if (!message || typeof message.id !== "number") return;
    if (seen[message.id]) return;
    seen[message.id] = true;
    messages.push(message);
    if (message.id > since) since = message.id;
    if (messages.length > 200) {
      messages = messages.slice(-200);
    }
  }

  function renderLog() {
    if (!ui || !ui.log) return;
    var nearBottom = ui.log.scrollHeight - ui.log.scrollTop - ui.log.clientHeight < 32;
    ui.log.textContent = "";
    if (!messages.length) {
      ui.log.appendChild(el("p", "gs-mesh-chat-empty", prefs.recv
        ? "No messages in this room yet."
        : "Receive is off. Turn it on to load messages."));
      return;
    }
    var i;
    for (i = 0; i < messages.length; i += 1) {
      var message = messages[i];
      var row = el("article", "gs-mesh-chat-msg");
      var stamp = el("time", "gs-mesh-chat-time");
      var when = new Date((message.ts || 0) * 1000);
      stamp.dateTime = isNaN(when.getTime()) ? "" : when.toISOString();
      stamp.textContent = isNaN(when.getTime()) ? "" : when.toLocaleTimeString();
      row.appendChild(stamp);
      row.appendChild(el("b", "gs-mesh-chat-nick", message.nick || ""));
      row.appendChild(el("span", "gs-mesh-chat-via", viaLabel(message)));
      row.appendChild(el("span", "gs-mesh-chat-node", message.source === "mesh" && message.node ? String(message.node) : ""));
      row.appendChild(el("p", "gs-mesh-chat-text", message.text || ""));
      if (typeof message.lat === "number" && typeof message.lon === "number") {
        row.appendChild(el("span", "gs-mesh-chat-area", "area " + message.lat.toFixed(2) + ", " + message.lon.toFixed(2)));
      }
      ui.log.appendChild(row);
    }
    if (nearBottom) ui.log.scrollTop = ui.log.scrollHeight;
  }

  function paint() {
    if (!ui) return;
    ui.send.setAttribute("aria-pressed", prefs.send ? "true" : "false");
    ui.recv.setAttribute("aria-pressed", prefs.recv ? "true" : "false");
    ui.area.setAttribute("aria-pressed", prefs.area ? "true" : "false");
    ui.radio.setAttribute("aria-pressed", prefs.radio ? "true" : "false");
    ui.form.querySelector("[data-gs-mesh-send]").disabled = !prefs.send;
    var clean = cleanText(ui.draft.value);
    ui.count.textContent = clean.length + "/" + MAX_TEXT;
    renderLog();
    if (!allowNetwork(prefs)) {
      setStatus("Off. No messages are sent or requested.");
    } else if (!prefs.recv) {
      setStatus("Share is on, receive is off. Your messages are sent, but you will not see other people's.");
    } else if (!prefs.send) {
      setStatus("Share is off. You can read the room, and nothing you type is sent.");
    } else if (prefs.radio) {
      setStatus("On. Share also queues text for the radio mesh. Locations stay on the website.");
    } else {
      setStatus("On. New messages are checked every few seconds while this tab is open.");
    }
  }

  function readJson(response) {
    return response.json().catch(function () { return {}; }).then(function (body) {
      return { response: response, body: body || {} };
    });
  }

  function poll() {
    timer = 0;
    if (!wantsPoll() || pollBusy) {
      schedulePoll(POLL_MS);
      return;
    }
    var room = currentRoom();
    if (!room) {
      setStatus("Room needs 1 to 32 letters, numbers, _ or -.", "warn");
      schedulePoll(POLL_MS);
      return;
    }
    pollBusy = true;
    var url = "/mesh/relay.php?action=poll&room=" + encodeURIComponent(room) + "&since=" + String(since);
    fetch(url, { method: "GET", credentials: "omit", cache: "no-store" })
      .then(readJson)
      .then(function (out) {
        var list = out.body && out.body.messages;
        if (out.response.ok && Array.isArray(list)) {
          var i;
          for (i = 0; i < list.length; i += 1) upsert(list[i]);
          renderLog();
          syncDots();
        } else if (out.response.status !== 429) {
          setStatus("The room did not load. It will try again.", "warn");
        }
      })
      .catch(function () {
        setStatus("Can't reach Global Status right now.", "warn");
      })
      .then(function () {
        pollBusy = false;
        schedulePoll(POLL_MS);
      });
  }

  function sendMessage(event) {
    if (event) event.preventDefault();
    if (!prefs.send) return;
    var room = currentRoom();
    var nick = currentNick();
    var text = cleanText(ui.draft.value);
    if (!room) {
      setStatus("Room needs 1 to 32 letters, numbers, _ or -.", "warn");
      return;
    }
    if (!nick) {
      setStatus("Nickname needs 2 to 24 letters, numbers, _ or -.", "warn");
      return;
    }
    if (!text || text.length > MAX_TEXT) {
      setStatus("Write 1 to 280 characters. Links and HTML are removed.", "warn");
      return;
    }
    if (prefs.radio && utf8Bytes(text) > MAX_MESH_BYTES) {
      setStatus("Radio mesh keeps messages to 200 bytes. Shorten this one.", "warn");
      return;
    }
    prefs.nick = nick;
    prefs.room = room;
    savePrefs();
    var body = { room: room, nick: nick, text: text };
    if (RADIO_ENABLED && prefs.radio) body.radio = true;
    if (prefs.area && fix) {
      body.lat = fix.lat;
      body.lon = fix.lon;
    }
    var button = ui.form.querySelector("[data-gs-mesh-send]");
    button.disabled = true;
    fetch("/mesh/relay.php?action=send", {
      method: "POST",
      credentials: "omit",
      cache: "no-store",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body)
    })
      .then(readJson)
      .then(function (out) {
        if (out.response.status === 429) {
          var wait = out.body && out.body.retrySec ? out.body.retrySec : 3;
          setStatus("Slow down. Try again in " + wait + " s.", "warn");
          return;
        }
        if (!out.response.ok || !out.body || !out.body.message) {
          setStatus("The message was not saved.", "warn");
          return;
        }
        upsert(out.body.message);
        ui.draft.value = "";
        paint();
        syncDots();
        setStatus("Sent.");
      })
      .catch(function () {
        setStatus("Can't reach Global Status right now.", "warn");
      })
      .then(function () {
        button.disabled = !prefs.send;
      });
  }

  function viewer() {
    if (typeof viewerGetter !== "function") return null;
    try { return viewerGetter() || null; }
    catch (e) { return null; }
  }

  function dotSourceFor(map) {
    var Cesium = root.Cesium;
    if (!map || !Cesium || !map.dataSources) return null;
    if (dotSource) return dotSource;
    var existing = map.dataSources.getByName ? map.dataSources.getByName("gs-mesh-chat") : [];
    dotSource = existing && existing[0] ? existing[0] : new Cesium.CustomDataSource("gs-mesh-chat");
    if (map.dataSources.contains && !map.dataSources.contains(dotSource)) {
      map.dataSources.add(dotSource);
    } else if (!existing || !existing[0]) {
      map.dataSources.add(dotSource);
    }
    if (dotSource.clustering) dotSource.clustering.enabled = false;
    return dotSource;
  }

  function syncDots() {
    var map = viewer();
    var Cesium = root.Cesium;
    var source = dotSourceFor(map);
    if (!source || !Cesium) return;
    var wanted = {};
    var i;
    if (prefs.recv) {
      for (i = 0; i < messages.length; i += 1) {
        var message = messages[i];
        if (typeof message.lat !== "number" || typeof message.lon !== "number") continue;
        if (!validNick(message.nick)) continue;
        wanted[message.nick] = { lat: message.lat, lon: message.lon, self: false };
      }
    }
    var mine = currentNick();
    if (prefs.area && fix && mine) {
      wanted[mine] = { lat: fix.lat, lon: fix.lon, self: true };
    }
    var keep = {};
    var values = source.entities.values.slice();
    for (i = 0; i < values.length; i += 1) {
      var id = values[i].id;
      var nick = id.indexOf("gsmc-") === 0 ? id.slice(5) : "";
      if (!wanted[nick]) source.entities.remove(values[i]);
      else keep[nick] = values[i];
    }
    Object.keys(wanted).forEach(function (nick) {
      var spot = wanted[nick];
      var entity = keep[nick];
      var color = Cesium.Color.fromCssColorString(spot.self ? "#12b76a" : "#38bdf8");
      var position = Cesium.Cartesian3.fromDegrees(spot.lon, spot.lat);
      if (!entity) {
        source.entities.add({
          id: "gsmc-" + nick,
          name: nick,
          position: position,
          point: {
            pixelSize: 11,
            color: color,
            outlineColor: Cesium.Color.fromCssColorString("#0f172a"),
            outlineWidth: 1,
            disableDepthTestDistance: Number.POSITIVE_INFINITY,
            heightReference: Cesium.HeightReference ? Cesium.HeightReference.CLAMP_TO_GROUND : undefined
          },
          properties: { gsMeshChat: true }
        });
      } else {
        entity.position = position;
        if (entity.point) entity.point.color = color;
      }
    });
  }

  function clearWatch() {
    if (watchId && root.navigator && root.navigator.geolocation) {
      root.navigator.geolocation.clearWatch(watchId);
    }
    watchId = 0;
    fix = null;
  }

  function watchArea() {
    clearWatch();
    if (!prefs.area) {
      syncDots();
      return;
    }
    var geo = root.navigator && root.navigator.geolocation;
    if (!geo) {
      setStatus("This browser has no location. Messages can still send without an area.", "warn");
      return;
    }
    watchId = geo.watchPosition(function (pos) {
      var blurred = blurPair(pos.coords.latitude, pos.coords.longitude);
      if (!blurred) return;
      fix = blurred;
      syncDots();
    }, function () {
      setStatus("Location stayed off. Messages can still send without an area.", "warn");
    }, { enableHighAccuracy: false, maximumAge: 60000, timeout: 10000 });
  }

  function onToggle(which) {
    if (which === "send") prefs.send = !prefs.send;
    if (which === "recv") prefs.recv = !prefs.recv;
    if (which === "area") prefs.area = !prefs.area;
    if (which === "radio") {
      if (!RADIO_ENABLED) return;
      prefs.radio = !prefs.radio;
    }
    prefs.nick = currentNick() || prefs.nick;
    prefs.room = currentRoom() || prefs.room;
    savePrefs();
    paint();
    if (!allowNetwork(prefs)) stopPoll();
    else if (prefs.recv) schedulePoll(300);
    if (which === "area") watchArea();
    else syncDots();
  }

  function buildChat() {
    var rootEl = el("section", "gs-mesh-chat");
    rootEl.setAttribute("data-gs-mesh-chat", "");
    rootEl.appendChild(el("h4", "gs-mesh-chat-title", "GLOBAL CHAT"));
    rootEl.appendChild(el("p", "gs-mesh-chat-lead", "Opt-in text with people on Global Status right now. Every switch starts off, and nothing is requested until you turn share or receive on. Messages are public and last 24 hours. This is separate from Share Live Feed."));

    var roomLabel = el("label", "gs-mesh-chat-field", "Room");
    var room = document.createElement("input");
    room.className = "gs-mesh-chat-input";
    room.maxLength = 32;
    room.autocomplete = "off";
    room.spellcheck = false;
    room.setAttribute("aria-label", "Room");
    room.value = prefs.room || "global";
    roomLabel.appendChild(room);

    var nickLabel = el("label", "gs-mesh-chat-field", "Nickname");
    var nick = document.createElement("input");
    nick.className = "gs-mesh-chat-input";
    nick.maxLength = 24;
    nick.autocomplete = "nickname";
    nick.spellcheck = false;
    nick.setAttribute("aria-label", "Nickname");
    nick.value = prefs.nick || "";
    nickLabel.appendChild(nick);

    function toggle(name, label, pressed) {
      var button = document.createElement("button");
      button.type = "button";
      button.className = "gs-mesh-chat-toggle";
      button.setAttribute("aria-pressed", pressed ? "true" : "false");
      button.appendChild(el("span", "gs-mesh-chat-toggle-label", label));
      var knob = el("span", "gs-mesh-chat-switch");
      knob.appendChild(el("i"));
      button.appendChild(knob);
      button.addEventListener("click", function () { onToggle(name); });
      return button;
    }

    var toggles = el("div", "gs-mesh-chat-toggles");
    var send = toggle("send", "Share messages", prefs.send);
    var recv = toggle("recv", "Receive messages", prefs.recv);
    var area = toggle("area", "Show my area", prefs.area);
    var radio = toggle("radio", "Send to radio mesh", prefs.radio);
    if (!RADIO_ENABLED) {
      radio.disabled = true;
      radio.setAttribute("aria-disabled", "true");
      radio.title = "Radio bridge not connected";
      radio.classList.add("is-disabled");
      radio.querySelector(".gs-mesh-chat-toggle-label").appendChild(el("small", "gs-mesh-chat-toggle-sub", "radio bridge not connected"));
    }
    toggles.appendChild(send);
    toggles.appendChild(recv);
    toggles.appendChild(area);
    toggles.appendChild(radio);

    var log = el("div", "gs-mesh-chat-log");
    log.setAttribute("role", "log");
    log.setAttribute("aria-live", "polite");

    var form = document.createElement("form");
    form.className = "gs-mesh-chat-form";
    var draft = document.createElement("textarea");
    draft.className = "gs-mesh-chat-draft";
    draft.maxLength = MAX_TEXT;
    draft.rows = 3;
    draft.placeholder = "Write a message";
    draft.setAttribute("aria-label", "Message");
    var row = el("div", "gs-mesh-chat-row");
    var count = el("span", "gs-mesh-chat-count", "0/" + MAX_TEXT);
    var submit = document.createElement("button");
    submit.type = "submit";
    submit.className = "gs-mesh-chat-submit";
    submit.setAttribute("data-gs-mesh-send", "");
    submit.textContent = "SEND";
    submit.disabled = !prefs.send;
    row.appendChild(count);
    row.appendChild(submit);
    form.appendChild(draft);
    form.appendChild(row);
    form.addEventListener("submit", sendMessage);
    draft.addEventListener("input", function () {
      count.textContent = cleanText(draft.value).length + "/" + MAX_TEXT;
    });

    var status = el("p", "gs-mesh-chat-status", "");
    status.setAttribute("role", "status");
    var note = el("p", "gs-mesh-chat-note", "Nicknames are not checked. Your area, if you share it, is blurred to about 25 km before it is saved. One dot per person, with no cluster. Locations are not sent to the radio mesh.");

    rootEl.appendChild(roomLabel);
    rootEl.appendChild(nickLabel);
    rootEl.appendChild(toggles);
    rootEl.appendChild(log);
    rootEl.appendChild(form);
    rootEl.appendChild(status);
    rootEl.appendChild(note);

    ui = { root: rootEl, room: room, nick: nick, send: send, recv: recv, area: area, radio: radio, log: log, form: form, draft: draft, count: count, status: status };
    room.addEventListener("change", function () {
      var next = currentRoom();
      if (!next) return;
      if (next !== prefs.room) {
        prefs.room = next;
        messages = [];
        seen = {};
        since = 0;
        savePrefs();
        paint();
        if (prefs.recv) schedulePoll(300);
      }
    });
    return rootEl;
  }

  function syncTabVisibility() {
    // The tab stays visible like every other Workbench tab.
    var button = document.querySelector('[data-gsr-tab="gchat"]');
    if (button && button.hidden) button.hidden = false;
  }

  function ensureTab() {
    if (!root.document) return;
    var wb = document.getElementById("sdr-workbench");
    if (!wb) return;
    var tabs = wb.querySelector(".gsr-tabs");
    var body = wb.querySelector(".gsr-wb-body");
    if (!tabs || !body) return;
    if (!wb.querySelector('[data-gsr-tab="gchat"]')) {
      var button = document.createElement("button");
      button.type = "button";
      button.setAttribute("role", "tab");
      button.dataset.gsrTab = "gchat";
      button.setAttribute("aria-selected", "false");
      button.textContent = "GLOBAL CHAT";
      tabs.appendChild(button);
    }
    var pane = wb.querySelector('[data-gsr-pane="gchat"]');
    if (!pane) {
      pane = document.createElement("div");
      pane.className = "gsr-pane";
      pane.dataset.gsrPane = "gchat";
      pane.hidden = true;
      body.appendChild(pane);
    }
    if (!pane.querySelector("[data-gs-mesh-chat]")) {
      loadPrefs();
      pane.appendChild(buildChat());
      paint();
      if (prefs.area) watchArea();
      if (prefs.recv) schedulePoll(300);
    }
    syncTabVisibility();
    if (!pane._gsMeshWatch) {
      pane._gsMeshWatch = true;
      var paneObs = new MutationObserver(function () {
        if (!wantsPoll()) stopPoll();
        else if (!timer && !pollBusy) schedulePoll(300);
      });
      paneObs.observe(pane, { attributes: true, attributeFilter: ["hidden"] });
    }
    if (!wb._gsMeshWatch) {
      wb._gsMeshWatch = true;
      var wbObs = new MutationObserver(function () {
        if (!wantsPoll()) stopPoll();
        else if (!timer && !pollBusy) schedulePoll(300);
      });
      wbObs.observe(wb, { attributes: true, attributeFilter: ["hidden"] });
    }
  }

  function watchWorkbench() {
    if (!root.document || typeof MutationObserver === "undefined") return;
    var timerId = setInterval(function () {
      var wb = document.getElementById("sdr-workbench");
      if (!wb) return;
      clearInterval(timerId);
      ensureTab();
      var obs = new MutationObserver(function () {
        ensureTab();
        syncTabVisibility();
      });
      obs.observe(wb, { childList: true, subtree: true, characterData: true });
    }, 1000);
  }

  function onVisibility() {
    if (!root.document) return;
    if (root.document.hidden || !wantsPoll()) stopPoll();
    else schedulePoll(300);
  }

  function install(options) {
    if (options && typeof options.viewer === "function") viewerGetter = options.viewer;
    if (root.document) {
      ensureTab();
      syncDots();
    }
    return api;
  }

  function boot() {
    if (booted || !root.document) return;
    booted = true;
    loadPrefs();
    if (root.document.readyState === "loading") {
      root.document.addEventListener("DOMContentLoaded", function () {
        ensureTab();
        watchWorkbench();
      });
    } else {
      ensureTab();
      watchWorkbench();
    }
    root.document.addEventListener("visibilitychange", onVisibility);
  }

  var api = {
    cleanText: cleanText,
    validNick: validNick,
    validRoom: validRoom,
    blurPair: blurPair,
    allowNetwork: allowNetwork,
    wantsRadio: wantsRadio,
    utf8Bytes: utf8Bytes,
    viaLabel: viaLabel,
    loadPrefs: loadPrefs,
    install: install,
    ensureTab: ensureTab
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = {
      cleanText: cleanText,
      validNick: validNick,
      validRoom: validRoom,
      blurPair: blurPair,
      allowNetwork: allowNetwork,
      wantsRadio: wantsRadio,
      utf8Bytes: utf8Bytes,
      viaLabel: viaLabel
    };
  }
  root.GsaMeshChat = api;
  if (root.document) boot();
})(typeof window !== "undefined" ? window : globalThis);
