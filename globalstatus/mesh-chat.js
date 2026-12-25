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
  // Browser LoRa radio bridge (active whenever a Meshtastic or MeshCore radio is connected).
  var radioConnected = false;
  var radioInfo = null;
  var bridgeHighWater = 0;
  var bridgeInitialized = false;
  var webMessageHandlers = [];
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

  function isBridgeActive() {
    return !!(radioConnected && prefs.radio);
  }

  function bridgeSubText() {
    if (!radioConnected) return "CONNECT MESH RADIO TO BRIDGE";
    return prefs.radio ? "BRIDGING TO MESH RADIO" : "BRIDGE PAUSED";
  }

  function notifyWebMessage(room, msg) {
    if (!msg || msg.source === "mesh") return;
    for (var i = 0; i < webMessageHandlers.length; i += 1) {
      try { webMessageHandlers[i](room, msg); } catch (e) { /* ignore handler errors */ }
    }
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
    var savedRadio = storageGet(KEY.radio);
    prefs.radio = savedRadio === "1" ? true : (savedRadio === "0" ? false : radioConnected);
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
    if (root.document && root.document.hidden) return false;
    if (isBridgeActive()) return true;
    if (!prefs.recv) return false;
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
      var viaEl = el("span", "gs-mesh-chat-via" + (message.source === "mesh" ? " is-mesh" : ""), viaLabel(message));
      row.appendChild(viaEl);
      if (message.source === "mesh" && message.node) {
        row.appendChild(el("span", "gs-mesh-chat-node", String(message.node)));
      }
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
    ui.radio.setAttribute("aria-pressed", (radioConnected && prefs.radio) ? "true" : "false");
    ui.radio.disabled = !radioConnected;
    ui.radio.setAttribute("aria-disabled", radioConnected ? "false" : "true");
    ui.radio.classList.toggle("is-disabled", !radioConnected);
    ui.radio.title = radioConnected ? "Bridge messages between site chat and your connected mesh radio" : "Connect a Meshtastic or MeshCore radio in the MESH RADIO tab to bridge";
    if (ui.radioSub) {
      ui.radioSub.textContent = bridgeSubText();
      ui.radioSub.classList.toggle("is-live", radioConnected && prefs.radio);
      ui.radioSub.classList.toggle("is-paused", radioConnected && !prefs.radio);
    }
    ui.form.querySelector("[data-gs-mesh-send]").disabled = !prefs.send;
    var clean = cleanText(ui.draft.value);
    ui.count.textContent = clean.length + "/" + MAX_TEXT;
    renderLog();
    if (isBridgeActive()) {
      var rName = radioInfo && radioInfo.name ? " (" + radioInfo.name + ")" : "";
      setStatus("Bridging site chat ↔ your mesh radio" + rName + ". New web messages transmit over LoRa and over-the-air channel texts appear here.");
    } else if (!allowNetwork(prefs)) {
      setStatus("Off. No messages are sent or requested.");
    } else if (!prefs.recv) {
      setStatus("Share is on, receive is off. Your messages are sent, but you will not see other people's.");
    } else if (!prefs.send) {
      setStatus("Share is off. You can read the room, and nothing you type is sent.");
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
          var firstLoad = !bridgeInitialized && since === 0;
          var i;
          var fresh = [];
          for (i = 0; i < list.length; i += 1) {
            var item = list[i];
            var isNew = item && typeof item.id === "number" && !seen[item.id];
            upsert(item);
            if (isNew) fresh.push(item);
          }
          if (firstLoad) {
            bridgeHighWater = since;
            bridgeInitialized = true;
          } else if (isBridgeActive()) {
            for (i = 0; i < fresh.length; i += 1) {
              if (fresh[i].id > bridgeHighWater) {
                bridgeHighWater = fresh[i].id;
                if (fresh[i].source !== "mesh") notifyWebMessage(room, fresh[i]);
              }
            }
          }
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
    if (isBridgeActive() && utf8Bytes(text) > MAX_MESH_BYTES) {
      setStatus("Note: messages over 200 bytes are trimmed when bridged to LoRa.", "warn");
    }
    prefs.nick = nick;
    prefs.room = room;
    savePrefs();
    var body = { room: room, nick: nick, text: text };
    // Local browser LoRa bridge forwards directly via connected radio; no server HMAC radio flag needed.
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
        if (out.body.message.id > bridgeHighWater) bridgeHighWater = out.body.message.id;
        bridgeInitialized = true;
        if (isBridgeActive()) notifyWebMessage(room, out.body.message);
        ui.draft.value = "";
        paint();
        syncDots();
        setStatus(isBridgeActive() ? "Sent to site chat & queued for mesh radio." : "Sent.");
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
    if (which === "mqtt") { if (root.GsaSdr && root.GsaSdr.setMqttFeed) { var cur = Boolean(root.GsaSdr.mqttState && root.GsaSdr.mqttState().on); root.GsaSdr.setMqttFeed(!cur); } return; }
    if (which === "send") prefs.send = !prefs.send;
    if (which === "recv") prefs.recv = !prefs.recv;
    if (which === "area") prefs.area = !prefs.area;
    if (which === "radio") {
      if (!radioConnected) return;
      prefs.radio = !prefs.radio;
      if (prefs.radio) {
        bridgeHighWater = since;
        bridgeInitialized = since > 0;
      }
    }
    prefs.nick = currentNick() || prefs.nick;
    prefs.room = currentRoom() || prefs.room;
    savePrefs();
    paint();
    if (!wantsPoll()) stopPoll();
    else schedulePoll(300);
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
    var radio = toggle("radio", "Bridge site chat ↔ my mesh radio", radioConnected && prefs.radio);
    var radioSub = el("small", "gs-mesh-chat-toggle-sub", bridgeSubText());
    radio.querySelector(".gs-mesh-chat-toggle-label").appendChild(radioSub);
    radio.disabled = !radioConnected;
    radio.setAttribute("aria-disabled", radioConnected ? "false" : "true");
    radio.classList.toggle("is-disabled", !radioConnected);
    toggles.appendChild(send);
    toggles.appendChild(recv);
    toggles.appendChild(area);
    toggles.appendChild(radio);
    var mqttOn = Boolean(root.GsaSdr && root.GsaSdr.mqttState && root.GsaSdr.mqttState().on);
    var mqtt = toggle("mqtt", "Include Public MQTT Mesh Feed", mqttOn);
    var mqttSub = el("small", "gs-mesh-chat-toggle-sub", "Opt-in public Meshtastic MQTT pins (off by default)");
    mqtt.querySelector(".gs-mesh-chat-toggle-label").appendChild(mqttSub);
    mqtt.setAttribute("data-mesh-chat-mqtt", "");
    toggles.appendChild(mqtt);
    root.addEventListener("gs:mqtt-feed", function (ev) { var on = Boolean(ev && ev.detail && ev.detail.on); mqtt.setAttribute("aria-pressed", on ? "true" : "false"); });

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

    ui = { root: rootEl, room: room, nick: nick, send: send, recv: recv, area: area, radio: radio, radioSub: radioSub, log: log, form: form, draft: draft, count: count, status: status };
    room.addEventListener("change", function () {
      var next = currentRoom();
      if (!next) return;
      if (next !== prefs.room) {
        prefs.room = next;
        messages = [];
        seen = {};
        since = 0;
        bridgeHighWater = 0;
        bridgeInitialized = false;
        savePrefs();
        paint();
        if (wantsPoll()) schedulePoll(300);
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

  function setRadioConnected(connected, info) {
    radioConnected = Boolean(connected);
    radioInfo = radioConnected ? (info || null) : null;
    if (radioConnected) {
      var saved = storageGet(KEY.radio);
      // Auto-on when a mesh radio connects unless user explicitly paused it ("0")
      prefs.radio = saved !== "0";
      bridgeHighWater = since;
      bridgeInitialized = since > 0;
    } else {
      prefs.radio = false;
    }
    paint();
    if (wantsPoll()) schedulePoll(300);
    else stopPoll();
  }

  function onWebMessage(fn) {
    if (typeof fn === "function" && webMessageHandlers.indexOf(fn) === -1) {
      webMessageHandlers.push(fn);
    }
  }

  function injectMessage(msg) {
    if (!msg || typeof msg.id !== "number") return;
    upsert(msg);
    if (msg.id > bridgeHighWater) bridgeHighWater = msg.id;
    renderLog();
    syncDots();
  }

  function getRoom() {
    return currentRoom() || prefs.room || "global";
  }

  // ------------------------------------------------------------------ GS-247 mesh upgrades (pure helpers)
  // Hop / signal line colours, delivery badges, offline reconnect queue and DM isolation.
  var HOP_LINE_COLORS = { strong: "#12b76a", medium: "#f59e0b", weak: "#f87171", unknown: "#38bdf8" };
  function linkQuality(snr, rssi) {
    var s = typeof snr === "number" && isFinite(snr) ? snr : null;
    var r = typeof rssi === "number" && isFinite(rssi) && rssi !== 0 ? rssi : null;
    var level = "unknown";
    if (s != null) level = s >= 5 ? "strong" : s >= -5 ? "medium" : "weak";
    else if (r != null) level = r >= -95 ? "strong" : r >= -115 ? "medium" : "weak";
    return { level: level, color: HOP_LINE_COLORS[level], dashed: level === "unknown" };
  }

  // Presence payload for /mesh/relay.php?action=presence: the reporting radio plus every
  // heard over-the-air neighbour with coordinates (when known), snr, rssi and hopsAway.
  function presencePayload(radio, neighbors) {
    radio = radio || {};
    var out = {
      nodeId: String(radio.nodeId || ""),
      shortName: String(radio.shortName || ""),
      longName: String(radio.longName || ""),
      protocol: radio.protocol === "meshcore" ? "meshcore" : "meshtastic",
      lat: radio.lat,
      lon: radio.lon,
      locSource: radio.locSource === "site-geo" ? "site-geo" : "radio-gps",
      neighbors: []
    };
    var tele = {};
    ["battery", "voltage", "chUtil", "airUtilTx", "uptime"].forEach(function (k) {
      if (typeof radio[k] === "number" && isFinite(radio[k])) tele[k] = radio[k];
    });
    if (Object.keys(tele).length) out.telemetry = tele;
    (neighbors || []).forEach(function (n) {
      if (!n || !n.nodeId || n.nodeId === out.nodeId || n.viaMqtt) return;
      var item = { nodeId: String(n.nodeId), shortName: String(n.shortName || ""), longName: String(n.longName || "") };
      if (typeof n.lat === "number" && typeof n.lon === "number" && isFinite(n.lat) && isFinite(n.lon)) { item.lat = n.lat; item.lon = n.lon; }
      if (typeof n.snr === "number" && isFinite(n.snr)) item.snr = n.snr;
      if (typeof n.rssi === "number" && isFinite(n.rssi)) item.rssi = n.rssi;
      var hops = typeof n.hopsAway === "number" ? n.hopsAway : n.hops;
      if (typeof hops === "number" && isFinite(hops)) { item.hops = hops; item.hopsAway = hops; }
      ["battery", "voltage", "chUtil", "airUtilTx"].forEach(function (k) {
        if (typeof n[k] === "number" && isFinite(n[k])) item[k] = n[k];
      });
      out.neighbors.push(item);
    });
    return out;
  }

  // Hop lines from the peers list: each site radio -> each neighbour it hears, and one line
  // between two connected site radios when either reports hearing the other over LoRa.
  function hopLinksFromPeers(peers) {
    var byId = {}, links = [], seen = {};
    (peers || []).forEach(function (p) { if (p && p.nodeId) byId[p.nodeId] = p; });
    function ok(lat, lon) { return typeof lat === "number" && typeof lon === "number" && isFinite(lat) && isFinite(lon) && !(Math.abs(lat) < 1e-4 && Math.abs(lon) < 1e-4); }
    function nm(x) { return (x && (x.shortName || x.longName || x.nodeId)) || "?"; }
    (peers || []).forEach(function (p) {
      if (!p || !p.nodeId || !ok(p.lat, p.lon) || !Array.isArray(p.neighbors)) return;
      p.neighbors.forEach(function (nb) {
        if (!nb || !nb.nodeId || nb.nodeId === p.nodeId) return;
        var other = byId[nb.nodeId];
        var lat = other && ok(other.lat, other.lon) ? other.lat : nb.lat;
        var lon = other && ok(other.lat, other.lon) ? other.lon : nb.lon;
        if (!ok(lat, lon)) return;
        var key = [p.nodeId, nb.nodeId].sort().join("|");
        if (seen[key]) {
          // keep the better-known signal if the reverse direction reports one
          var ex = seen[key];
          if (ex.snr == null && typeof nb.snr === "number") ex.snr = nb.snr;
          if (ex.rssi == null && typeof nb.rssi === "number") ex.rssi = nb.rssi;
          return;
        }
        var ln = {
          id: "hop-" + key, aId: p.nodeId, bId: nb.nodeId,
          aName: nm(p), bName: other ? nm(other) : nm(nb),
          aLat: p.lat, aLon: p.lon, bLat: lat, bLon: lon,
          peerToPeer: Boolean(other), hops: typeof nb.hopsAway === "number" ? nb.hopsAway : nb.hops
        };
        if (typeof nb.snr === "number" && isFinite(nb.snr)) ln.snr = nb.snr;
        if (typeof nb.rssi === "number" && isFinite(nb.rssi)) ln.rssi = nb.rssi;
        seen[key] = ln;
        links.push(ln);
      });
    });
    return links;
  }

  // Delivery status badge for an outbound LoRa message.
  // queued -> sent -> ack (green) | noack / failed (amber/red)
  function ackBadge(msg) {
    var stt = msg && msg.status;
    if (stt === "queued") return { key: "queued", text: "Queued", cls: "is-queued" };
    if (stt === "sending") return { key: "sending", text: "Sending\u2026", cls: "is-sending" };
    if (stt === "delivered" || stt === "ack") return { key: "ack", text: "\u2713 ACK", cls: "is-ack" };
    if (stt === "noack") return { key: "noack", text: "\u26a0 No ACK", cls: "is-noack" };
    if (stt === "failed") return { key: "failed", text: "\u26a0 " + ((msg && msg.statusText) || "Failed"), cls: "is-failed" };
    if (stt === "sent") {
      if (msg && msg.awaitAck) return { key: "sent", text: "Sent \u00b7 waiting for ACK", cls: "is-sent" };
      return { key: "sent", text: "Sent", cls: "is-sent" };
    }
    return { key: "", text: (msg && msg.statusText) || "", cls: "" };
  }

  // In-memory offline reconnect queue: capped (20) with a 5-minute expiry.
  function createOfflineQueue(opts) {
    opts = opts || {};
    var cap = opts.cap || 20, ttl = opts.ttlMs || 5 * 60e3;
    var now = opts.now || function () { return Date.now(); };
    var items = [];
    function prune() { var cut = now() - ttl; items = items.filter(function (x) { return x.queuedAt >= cut; }); }
    return {
      push: function (item) {
        prune();
        var rec = Object.assign({}, item, { queuedAt: now() });
        items.push(rec);
        var dropped = null;
        while (items.length > cap) dropped = items.shift();
        return { size: items.length, dropped: dropped };
      },
      drain: function () { prune(); var out = items; items = []; return out; },
      size: function () { prune(); return items.length; },
      list: function () { prune(); return items.slice(); },
      clear: function () { items = []; }
    };
  }

  // Direct (unicast) LoRa messages must never be posted into public GLOBAL CHAT.
  function isPublicBridgeable(ev) {
    if (!ev || ev.dm) return false;
    if (ev.broadcast === false) return false;
    if (ev.to != null && ev.to !== 0xffffffff) return false;
    return !!ev.text;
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
    ensureTab: ensureTab,
    setRadioConnected: setRadioConnected,
    isBridgeActive: isBridgeActive,
    getRoom: getRoom,
    onWebMessage: onWebMessage,
    injectMessage: injectMessage,
    linkQuality: linkQuality,
    presencePayload: presencePayload,
    hopLinksFromPeers: hopLinksFromPeers,
    ackBadge: ackBadge,
    createOfflineQueue: createOfflineQueue,
    isPublicBridgeable: isPublicBridgeable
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
      viaLabel: viaLabel,
      linkQuality: linkQuality,
      presencePayload: presencePayload,
      hopLinksFromPeers: hopLinksFromPeers,
      ackBadge: ackBadge,
      createOfflineQueue: createOfflineQueue,
      isPublicBridgeable: isPublicBridgeable
    };
  }
  root.GsaMeshChat = api;
  if (root.document) boot();
})(typeof window !== "undefined" ? window : globalThis);
