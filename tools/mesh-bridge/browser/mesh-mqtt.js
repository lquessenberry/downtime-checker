/**
 * Global Status option A: browser MQTT over secure WebSockets.
 *
 * Plain script. No build step. Nothing connects unless start() is called
 * with a config that passes configProblems(). The example config is off.
 *
 * Do not put a broker password or a channel key in a page that visitors
 * load. Anyone who can view source can publish and subscribe with those
 * values. This path cannot post source=mesh into relay.php, because the
 * bridge secret must not be in the browser. Mesh lines stay in this
 * browser only. Other visitors see them only when option B is running.
 *
 * The public Meshtastic broker is not used here. A browser needs a wss://
 * URL, and this draft does not ship one.
 */
(function (root) {
  "use strict";

  var MAX_MESH_BYTES = 200;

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

  function configProblems(cfg) {
    var problems = [];
    if (!cfg || cfg.enabled !== true) problems.push("enabled");
    var url = String(cfg && cfg.url || "");
    if (url.indexOf("wss://") !== 0 || url.indexOf("YOUR_BROKER") !== -1 || url.indexOf("example") !== -1) {
      problems.push("url");
    }
    var user = String(cfg && cfg.username || "");
    var password = String(cfg && cfg.password || "");
    if (!user || user.indexOf("YOUR_") === 0 || user.indexOf("REPLACE") === 0) problems.push("username");
    if (!password || password.indexOf("YOUR_") === 0 || password.indexOf("REPLACE") === 0) problems.push("password");
    if (cfg && cfg.sendPosition === true) problems.push("position");
    if (cfg && cfg.hopLimit && Number(cfg.hopLimit) !== 0) problems.push("hopLimit");
    return problems;
  }

  function downlink(text, gatewayDecimal, channelIndex) {
    var raw = String(text || "");
    if (utf8Bytes(raw) < 1 || utf8Bytes(raw) > MAX_MESH_BYTES) return null;
    var from = Number(gatewayDecimal);
    var channel = Number(channelIndex);
    if (!isFinite(from) || from <= 0 || !isFinite(channel) || channel < 0 || channel > 7) return null;
    return { from: from, channel: channel, type: "sendtext", payload: raw };
  }

  function uplinkText(payload) {
    if (!payload || typeof payload !== "object") return null;
    var kind = String(payload.type || "").toLowerCase();
    if (kind !== "text") return null;
    var inner = payload.payload;
    var text = "";
    if (inner && typeof inner === "object") text = String(inner.text || "");
    else if (typeof inner === "string") text = inner;
    text = text.replace(/\s+/g, " ").trim();
    if (!text || utf8Bytes(text) > MAX_MESH_BYTES) return null;
    return { source: "mesh", text: text, from: payload.from };
  }

  function start(cfg, hooks) {
    var problems = configProblems(cfg);
    if (problems.length) {
      return { ok: false, problems: problems };
    }
    if (!root.mqtt || typeof root.mqtt.connect !== "function") {
      return { ok: false, problems: ["client"] };
    }
    if (root.console && root.console.warn) {
      root.console.warn("Global Status mesh MQTT is using credentials that every visitor can read.");
    }
    var client = root.mqtt.connect(cfg.url, {
      username: cfg.username,
      password: cfg.password,
      reconnectPeriod: 5000,
      protocolVersion: 4
    });
    var lastSent = 0;
    client.on("connect", function () {
      if (cfg.subscribe) client.subscribe(cfg.subscribe);
    });
    client.on("message", function (_topic, message) {
      var parsed = null;
      try { parsed = JSON.parse(String(message)); } catch (e) { return; }
      var item = uplinkText(parsed);
      if (item && hooks && typeof hooks.onText === "function") hooks.onText(item);
    });
    return {
      ok: true,
      problems: [],
      publishText: function (text, radioOn, now) {
        if (!radioOn) return false;
        var body = downlink(text, cfg.gatewayDecimal, cfg.channelIndex || 0);
        if (!body || !cfg.publish) return false;
        var at = now || Date.now();
        if (at - lastSent < 10000) return false;
        lastSent = at;
        client.publish(cfg.publish, JSON.stringify(body));
        return true;
      }
    };
  }

  var api = {
    configProblems: configProblems,
    downlink: downlink,
    uplinkText: uplinkText,
    utf8Bytes: utf8Bytes,
    start: start
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = {
      configProblems: configProblems,
      downlink: downlink,
      uplinkText: uplinkText,
      utf8Bytes: utf8Bytes
    };
  }
  root.GsaMeshMqtt = api;
})(typeof window !== "undefined" ? window : globalThis);
