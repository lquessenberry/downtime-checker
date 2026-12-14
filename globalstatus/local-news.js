/* Global Status · LOCAL NEWS: breaking news near you, as in-app toasts and
 * (opt-in) browser notifications. Server: /api/local-news and /api/push/*
 * (local-news.php, web-push.php). Design: docs/local-news-push.md.
 *
 * Opt-in only. Nothing is fetched until the visitor turns LOCAL NEWS on with a
 * tap. It reuses the map's location (window.GsaOrigin, set by MY EXACT
 * LOCATION or MY AREA in geocoder.js); with no location yet, the tap runs MY
 * AREA (approximate, no permission prompt) or MY EXACT LOCATION if asked.
 * The location is snapped to a 0.2 degree grid (about 20 km) here, before it
 * leaves the device; the server maps it to a county and stores only that.
 * Toasts are rate-limited, dismissible and mutable. Notifications need a
 * second tap (the browser permission prompt only appears then).
 */
(function (root) {
  "use strict";
  const API = "/api/local-news";
  const GRID = 0.2;
  const POLL_MS = 10 * 60 * 1000;
  const STORE = "gs-localnews-v1";
  const FREQ = {
    off: { label: "Off", perHour: 0, gapMin: 0 },
    breaking: { label: "Breaking only", perHour: 3, gapMin: 0, breakingOnly: true },
    normal: { label: "Normal (up to 4 an hour)", perHour: 4, gapMin: 10 },
    lots: { label: "Lots (up to 12 an hour)", perHour: 12, gapMin: 3 },
  };
  const SRC = {
    nws: { label: "NWS", color: "#ef4444" },
    usgs: { label: "USGS", color: "#f59e0b" },
    gdelt: { label: "GDELT", color: "#f97316" },
    "google-news": { label: "NEWS", color: "#38bdf8" },
  };
  const BELL = '<svg aria-hidden="true" viewBox="0 0 16 16" width="15" height="15"><path d="M8 1.5c-2.3 0-4 1.8-4 4.1v2.7L2.6 10.6v1h10.8v-1L12 8.3V5.6c0-2.3-1.7-4.1-4-4.1z" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M6.4 13a1.6 1.6 0 0 0 3.2 0" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>';

  const S = {
    cfg: load(),
    feed: null,
    timer: 0,
    queue: [],
    showing: 0,
    loading: false,
    panel: null,
    toasts: null,
    pushState: "unknown", // unknown | unsupported | off | on | denied | disabled
    pushKey: null,
  };

  function load() {
    const d = { on: false, area: null, freq: "normal", muteUntil: 0, seen: [], shown: [], nudged: false,
      push: false, quietStart: 22, quietEnd: 7, cap: 3, severeInQuiet: true };
    try { return Object.assign(d, JSON.parse(root.localStorage.getItem(STORE) || "{}")); } catch (e) { return d; }
  }
  function save() {
    S.cfg.seen = S.cfg.seen.slice(-400);
    S.cfg.shown = S.cfg.shown.filter((t) => t > Date.now() - 3600 * 1000);
    try { root.localStorage.setItem(STORE, JSON.stringify(S.cfg)); } catch (e) { /* private mode */ }
  }
  function snap(v) { return Math.round(Math.round(v / GRID) * GRID * 100) / 100; }
  function esc(v) { return String(v == null ? "" : v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }
  function ago(t) {
    const m = Math.max(0, Math.round((Date.now() / 1000 - t) / 60));
    if (m < 1) return "just now";
    if (m < 60) return m + " min ago";
    const h = Math.round(m / 60);
    return h < 48 ? h + " h ago" : Math.round(h / 24) + " d ago";
  }
  function miles(km) { return km > 0 ? Math.round(km / 1.609) + " mi" : "your area"; }
  function safeUrl(u) { return /^https:\/\//.test(u || "") ? u : ""; }

  // ---- Location (reuses the map's MY EXACT LOCATION / MY AREA) ------------------
  function originCoarse() {
    const o = root.GsaOrigin && root.GsaOrigin.get();
    if (!o || !Number.isFinite(o.lat) || !Number.isFinite(o.lon)) return null;
    return { lat: snap(o.lat), lon: snap(o.lon) };
  }
  function waitForOrigin(ms) {
    return new Promise((resolve) => {
      const done = () => { clearTimeout(t); root.removeEventListener("gsa-origin", on); resolve(originCoarse()); };
      const on = () => { if (originCoarse()) done(); };
      const t = setTimeout(done, ms);
      root.addEventListener("gsa-origin", on);
    });
  }
  async function locate(kind) {
    const have = originCoarse();
    const o = root.GsaOrigin && root.GsaOrigin.get();
    if (have && (kind !== "exact" || (o && o.exact))) return have;
    const btn = document.querySelector('[data-gsa-locate="' + (kind === "exact" ? "exact" : "approx") + '"]');
    if (btn && !btn.classList.contains("is-on")) btn.click();
    return waitForOrigin(kind === "exact" ? 45000 : 15000);
  }

  // ---- Feed --------------------------------------------------------------------
  async function fetchFeed() {
    if (!S.cfg.on || S.loading) return;
    let q;
    if (S.cfg.area) q = "area=" + encodeURIComponent(S.cfg.area);
    else {
      const c = originCoarse();
      if (!c) return;
      q = "lat=" + c.lat + "&lon=" + c.lon;
    }
    S.loading = true;
    renderPanel();
    try {
      const r = await fetch(API + "?" + q, { credentials: "omit" });
      const j = await r.json();
      if (j && j.ok) {
        const first = !S.feed;
        S.feed = j;
        if (j.area && j.area.key) S.cfg.area = j.area.key;
        onItems(j.items || [], first);
        save();
      }
    } catch (e) { /* keep the last feed */ }
    S.loading = false;
    renderPanel();
    syncButton();
  }
  function schedule() {
    clearInterval(S.timer);
    if (!S.cfg.on) return;
    S.timer = setInterval(() => { if (document.visibilityState === "visible") fetchFeed(); }, POLL_MS);
  }
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && S.cfg.on && S.feed && Date.now() / 1000 - S.feed.updated > 300) fetchFeed();
  });

  // ---- Toasts --------------------------------------------------------------------
  function muted() { return S.cfg.freq === "off" || S.cfg.muteUntil > Date.now(); }
  function onItems(items, first) {
    const seen = new Set(S.cfg.seen);
    const fresh = items.filter((it) => !seen.has(it.id));
    fresh.forEach((it) => S.cfg.seen.push(it.id));
    // First load: do not flood. Only items from the last hour, best 2.
    const nowS = Date.now() / 1000;
    let pick = fresh.filter((it) => !it.listOnly && nowS - it.t < (first ? 3600 : 6 * 3600));
    const f = FREQ[S.cfg.freq] || FREQ.normal;
    if (f.breakingOnly) pick = pick.filter((it) => it.breaking);
    pick = pick.slice(0, first ? 2 : 5);
    pick.forEach((it) => S.queue.push(it));
    pump();
  }
  function canToast(it) {
    if (muted()) return false;
    const f = FREQ[S.cfg.freq] || FREQ.normal;
    const hour = S.cfg.shown.filter((t) => t > Date.now() - 3600 * 1000);
    const cap = f.perHour + (it.breaking ? 2 : 0);
    if (hour.length >= cap) return false;
    const last = hour.length ? hour[hour.length - 1] : 0;
    if (!it.breaking && Date.now() - last < f.gapMin * 60 * 1000) return false;
    return true;
  }
  function pump() {
    if (S.showing >= 2) return;
    while (S.queue.length) {
      const it = S.queue.shift();
      if (!canToast(it)) continue;
      S.cfg.shown.push(Date.now());
      save();
      toast(it);
      if (S.showing >= 2) break;
      if (S.queue.length) { setTimeout(pump, 4000); break; }
    }
  }
  function toastHost() {
    if (S.toasts) return S.toasts;
    S.toasts = document.createElement("div");
    S.toasts.id = "ln-toasts";
    S.toasts.setAttribute("aria-live", "polite");
    S.toasts.setAttribute("role", "region");
    S.toasts.setAttribute("aria-label", "Local news alerts");
    document.body.appendChild(S.toasts);
    return S.toasts;
  }
  function toast(it, opts) {
    const host = toastHost();
    const el = document.createElement("div");
    const src = SRC[it.src] || SRC["google-news"];
    el.className = "ln-toast" + (it.breaking ? " is-breaking" : "");
    el.innerHTML =
      '<div class="ln-toast-top"><span class="ln-dot" style="background:' + src.color + '"></span>' +
      "<b>" + (it.breaking ? "BREAKING · " : "") + "LOCAL</b><span>" + esc(ago(it.t)) + " · " + esc(miles(it.km)) + "</span>" +
      '<button type="button" class="ln-x" aria-label="Dismiss">×</button></div>' +
      '<p class="ln-h">' + esc(it.h) + "</p>" +
      '<div class="ln-toast-foot"><span class="ln-o">' + esc(it.o || src.label) + "</span>" +
      '<button type="button" data-ln-act="open">Open</button>' +
      (opts && opts.nudge ? "" : '<button type="button" data-ln-act="mute">Mute 1 h</button>') + "</div>";
    const close = () => { if (!el.parentNode) return; el.remove(); S.showing = Math.max(0, S.showing - 1); setTimeout(pump, 1500); };
    el.addEventListener("click", (ev) => {
      const b = ev.target.closest("button");
      if (!b) return;
      if (b.classList.contains("ln-x")) close();
      else if (b.dataset.lnAct === "open") { close(); if (opts && opts.onOpen) opts.onOpen(); else openPanel(it.id); }
      else if (b.dataset.lnAct === "mute") { S.cfg.muteUntil = Date.now() + 3600 * 1000; save(); close(); }
    });
    host.appendChild(el);
    S.showing += 1;
    setTimeout(close, (opts && opts.ms) || (it.breaking ? 30000 : 12000));
  }

  // ---- Panel ---------------------------------------------------------------------
  function panel() {
    if (S.panel) return S.panel;
    const p = document.createElement("section");
    p.id = "ln-panel";
    p.hidden = true;
    p.setAttribute("role", "dialog");
    p.setAttribute("aria-label", "Local news");
    document.body.appendChild(p);
    p.addEventListener("click", onPanelClick);
    p.addEventListener("change", onPanelChange);
    S.panel = p;
    return p;
  }
  function openPanel(focusId) {
    const p = panel();
    p.hidden = false;
    p.dataset.focus = focusId || "";
    renderPanel();
    refreshPushState().then(renderPanel);
    if (S.cfg.on && (!S.feed || Date.now() / 1000 - S.feed.updated > 300)) fetchFeed();
  }
  function closePanel() { if (S.panel) S.panel.hidden = true; }

  function opt(v, label, cur) { return '<option value="' + v + '"' + (String(cur) === String(v) ? " selected" : "") + ">" + esc(label) + "</option>"; }
  function hours(cur) {
    let o = "";
    for (let h = 0; h < 24; h += 1) o += opt(h, (h % 12 || 12) + (h < 12 ? " am" : " pm"), cur);
    return o;
  }

  function renderPanel() {
    const p = S.panel;
    if (!p || p.hidden) return;
    const area = S.feed && S.feed.area ? S.feed.area.name : null;
    let h = '<header><h2>' + BELL + ' LOCAL NEWS</h2><button type="button" class="ln-x" data-ln="close" aria-label="Close">×</button></header>';
    if (!S.cfg.on) {
      h += '<p class="ln-lead">Breaking news, severe weather and earthquakes near you, as quiet pop-ups while the map is open.</p>' +
        '<p class="ln-fine">We use your map location rounded to about 20 km (county level). It never leaves your device more precisely than that and we never store it.</p>' +
        '<div class="ln-row"><button type="button" class="ln-primary" data-ln="on-approx">Turn on for my area</button>' +
        '<button type="button" data-ln="on-exact">Use my exact location</button></div>';
    } else {
      h += '<p class="ln-area">' + (area ? "Near <b>" + esc(area) + "</b>" : S.loading ? "Finding your area…" : "Waiting for your location…") +
        ' <button type="button" class="ln-link" data-ln="relocate">Update location</button></p>';
      h += '<ol class="ln-list">';
      const items = (S.feed && S.feed.items) || [];
      if (!items.length) h += '<li class="ln-empty">' + (S.loading ? "Loading…" : "Nothing new nearby right now. We check every 10 minutes.") + "</li>";
      items.forEach((it) => {
        const src = SRC[it.src] || SRC["google-news"];
        const u = safeUrl(it.u);
        h += '<li class="' + (it.breaking ? "is-breaking " : "") + (p.dataset.focus === it.id ? "is-focus" : "") + '" data-id="' + esc(it.id) + '">' +
          '<span class="ln-dot" style="background:' + src.color + '"></span>' +
          '<div><p class="ln-h">' + (it.breaking ? "<b>BREAKING</b> " : "") + esc(it.h) + "</p>" +
          '<p class="ln-meta">' + esc(it.o || src.label) + " · " + esc(ago(it.t)) + " · " + esc(miles(it.km)) + (it.also ? " · +" + it.also + " similar" : "") + "</p>" +
          '<p class="ln-acts"><button type="button" class="ln-link" data-ln="map" data-id="' + esc(it.id) + '">Show on map</button>' +
          (u ? ' <a class="ln-link" href="' + esc(u) + '" target="_blank" rel="noopener noreferrer nofollow">Read at ' + esc(it.o || src.label) + "</a>" : "") + "</p></div></li>";
      });
      h += "</ol>";
      h += '<details class="ln-settings"' + (p.dataset.settings === "1" ? " open" : "") + '><summary>Pop-ups and notifications</summary>' +
        '<label>Pop-ups <select data-ln="freq">' + Object.keys(FREQ).map((k) => opt(k, FREQ[k].label, S.cfg.freq)).join("") + "</select></label>" +
        (S.cfg.muteUntil > Date.now() ? '<p class="ln-fine">Muted until ' + esc(new Date(S.cfg.muteUntil).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })) + ' <button type="button" class="ln-link" data-ln="unmute">Unmute</button></p>'
          : '<div class="ln-row"><button type="button" data-ln="mute1">Mute 1 h</button><button type="button" data-ln="mute-day">Mute until tomorrow</button></div>') +
        pushBlock() +
        '<p class="ln-row"><button type="button" class="ln-link" data-ln="off">Turn LOCAL NEWS off</button></p></details>';
    }
    h += '<p class="ln-credit">Sources: Google News (headlines belong to their outlets), National Weather Service, USGS, The GDELT Project. No ads in alerts.</p>';
    p.innerHTML = h;
    const f = p.querySelector(".is-focus");
    if (f && f.scrollIntoView) f.scrollIntoView({ block: "nearest" });
  }

  function pushBlock() {
    const st = S.pushState;
    let h = '<div class="ln-push"><h3>Browser notifications</h3>';
    if (st === "unsupported") return h + '<p class="ln-fine">This browser cannot show notifications from websites. On iPhone, add Global Status to your Home Screen first.</p></div>';
    if (st === "disabled") return h + '<p class="ln-fine">Notifications are not switched on for this site yet.</p></div>';
    if (st === "denied") return h + '<p class="ln-fine">Notifications are blocked for this site in your browser settings.</p></div>';
    if (st !== "on") {
      h += '<p class="ln-fine">Get only breaking news and severe weather near you, even when this tab is closed. Your browser will ask first.</p>' +
        '<button type="button" class="ln-primary" data-ln="push-on">Turn on notifications</button>';
    } else {
      h += '<p class="ln-fine">On for ' + esc((S.feed && S.feed.area && S.feed.area.name) || "your area") + '. <button type="button" class="ln-link" data-ln="push-test">Send a test</button></p>';
    }
    h += '<label>Quiet from <select data-ln="qs">' + hours(S.cfg.quietStart) + '</select></label> <label>to <select data-ln="qe">' + hours(S.cfg.quietEnd) + "</select></label>" +
      '<label>At most <select data-ln="cap">' + [1, 3, 5, 10].map((n) => opt(n, n + " a day", S.cfg.cap)).join("") + "</select></label>" +
      '<label class="ln-check"><input type="checkbox" data-ln="sev"' + (S.cfg.severeInQuiet ? " checked" : "") + "> Extreme weather warnings (like a tornado warning) may still alert during quiet hours</label>";
    if (st === "on") h += '<button type="button" class="ln-link" data-ln="push-off">Turn notifications off</button>';
    return h + "</div>";
  }

  async function onPanelClick(ev) {
    const b = ev.target.closest("[data-ln]");
    if (!b || b.tagName === "SELECT" || b.tagName === "INPUT") return;
    const a = b.dataset.ln;
    if (a === "close") closePanel();
    else if (a === "on-approx" || a === "on-exact" || a === "relocate") {
      S.cfg.on = true;
      S.cfg.area = null;
      save();
      renderPanel();
      const c = await locate(a === "on-exact" ? "exact" : (a === "relocate" ? "exact" : "approx"));
      if (!c) { S.loading = false; renderPanel(); return; }
      S.feed = null;
      await fetchFeed();
      schedule();
      if (S.pushState === "on") syncPushArea();
    } else if (a === "off") {
      S.cfg.on = false; S.cfg.area = null; S.feed = null; save(); clearInterval(S.timer); renderPanel(); syncButton();
      if (S.pushState === "on") pushOff();
    } else if (a === "mute1") { S.cfg.muteUntil = Date.now() + 3600 * 1000; save(); keepSettings(); }
    else if (a === "mute-day") { const d = new Date(); d.setHours(24, 0, 0, 0); S.cfg.muteUntil = d.getTime() + 7 * 3600 * 1000; save(); keepSettings(); }
    else if (a === "unmute") { S.cfg.muteUntil = 0; save(); keepSettings(); }
    else if (a === "push-on") pushOn();
    else if (a === "push-off") pushOff();
    else if (a === "push-test") pushTest(b);
    else if (a === "map") showOnMap(b.dataset.id);
  }
  function keepSettings() { if (S.panel) S.panel.dataset.settings = "1"; renderPanel(); }
  function onPanelChange(ev) {
    const t = ev.target;
    const a = t.dataset && t.dataset.ln;
    if (!a) return;
    if (a === "freq") S.cfg.freq = t.value;
    else if (a === "qs") S.cfg.quietStart = Number(t.value);
    else if (a === "qe") S.cfg.quietEnd = Number(t.value);
    else if (a === "cap") S.cfg.cap = Number(t.value);
    else if (a === "sev") S.cfg.severeInQuiet = t.checked;
    save();
    if (a !== "freq" && S.pushState === "on") syncPushArea();
    keepSettings();
  }

  function showOnMap(id) {
    const it = ((S.feed && S.feed.items) || []).find((x) => x.id === id);
    if (!it) return;
    if (it.src === "gdelt" && it.gid && root.GsaNews && root.GsaNews.showById) { root.GsaNews.showById(it.gid); return; }
    const v = root.GsaMap && root.GsaMap.viewer && root.GsaMap.viewer();
    const C = root.Cesium;
    if (v && C && Number.isFinite(it.lat)) v.camera.flyTo({ destination: C.Cartesian3.fromDegrees(it.lon, it.lat, it.km > 0 ? 40000 : 90000), duration: 1.6 });
  }

  // ---- Web push ------------------------------------------------------------------
  function pushSupported() { return "serviceWorker" in navigator && "PushManager" in root && "Notification" in root && root.isSecureContext; }
  function b64uToBytes(s) {
    const pad = "=".repeat((4 - (s.length % 4)) % 4);
    const raw = atob((s + pad).replace(/-/g, "+").replace(/_/g, "/"));
    return Uint8Array.from(raw, (c) => c.charCodeAt(0));
  }
  async function registration() {
    let reg = await navigator.serviceWorker.getRegistration("/");
    if (!reg) reg = await navigator.serviceWorker.register("/sw.js");
    return navigator.serviceWorker.ready.then(() => reg);
  }
  async function refreshPushState() {
    if (!pushSupported()) { S.pushState = "unsupported"; return; }
    if (Notification.permission === "denied") { S.pushState = "denied"; return; }
    try {
      if (!S.pushKey) {
        const k = await (await fetch("/api/push/key", { credentials: "omit" })).json();
        if (!k.enabled) { S.pushState = "disabled"; return; }
        S.pushKey = k.key;
      }
      const reg = await registration();
      const sub = await reg.pushManager.getSubscription();
      S.pushState = sub && S.cfg.push ? "on" : "off";
    } catch (e) { S.pushState = "disabled"; }
  }
  function prefs() {
    let tz = "America/Chicago";
    try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || tz; } catch (e) { /* default */ }
    return { tz, quietStart: S.cfg.quietStart, quietEnd: S.cfg.quietEnd, cap: S.cfg.cap, severeInQuiet: S.cfg.severeInQuiet };
  }
  async function postJson(url, body) {
    const r = await fetch(url, { method: "POST", credentials: "omit", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    return r.json().catch(() => ({ ok: false }));
  }
  async function pushOn() {
    if (!S.cfg.on || !S.cfg.area) { alertNote("Turn on LOCAL NEWS for your area first."); return; }
    const perm = await Notification.requestPermission(); // this tap is the user gesture
    if (perm !== "granted") { S.pushState = perm === "denied" ? "denied" : "off"; keepSettings(); return; }
    try {
      await refreshPushState();
      if (!S.pushKey) { keepSettings(); return; }
      const reg = await registration();
      let sub = await reg.pushManager.getSubscription();
      if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64uToBytes(S.pushKey) });
      const res = await postJson("/api/push/subscribe", { subscription: sub.toJSON(), area: S.cfg.area, prefs: prefs() });
      if (!res.ok) { alertNote(res.error || "Could not turn on notifications."); await sub.unsubscribe(); S.pushState = "off"; keepSettings(); return; }
      S.cfg.push = true; save();
      S.pushState = "on";
      postJson("/api/push/test", { endpoint: sub.endpoint });
    } catch (e) { alertNote("Could not turn on notifications in this browser."); }
    keepSettings();
  }
  async function syncPushArea() {
    try {
      const reg = await registration();
      const sub = await reg.pushManager.getSubscription();
      if (sub && S.cfg.area) await postJson("/api/push/subscribe", { subscription: sub.toJSON(), area: S.cfg.area, prefs: prefs() });
    } catch (e) { /* next change retries */ }
  }
  async function pushOff() {
    try {
      const reg = await registration();
      const sub = await reg.pushManager.getSubscription();
      if (sub) { await postJson("/api/push/unsubscribe", { endpoint: sub.endpoint }); await sub.unsubscribe(); }
    } catch (e) { /* already gone */ }
    S.cfg.push = false; save();
    S.pushState = pushSupported() ? "off" : "unsupported";
    keepSettings();
  }
  async function pushTest(btn) {
    btn.disabled = true;
    try {
      const reg = await registration();
      const sub = await reg.pushManager.getSubscription();
      const r = sub ? await postJson("/api/push/test", { endpoint: sub.endpoint }) : { ok: false };
      btn.textContent = r.ok ? "Sent" : "Try again in a minute";
    } catch (e) { btn.textContent = "Could not send"; }
  }
  function alertNote(msg) { toast({ id: "note", h: msg, t: Date.now() / 1000, km: 0, src: "google-news", o: "Global Status" }, { nudge: true, ms: 8000, onOpen: () => openPanel() }); }

  // ---- Toolbar button (next to MY EXACT LOCATION / MY AREA) -------------------------
  function syncButton() {
    const b = document.querySelector("[data-ln-open]");
    if (!b) return;
    b.classList.toggle("is-on", Boolean(S.cfg.on));
    b.setAttribute("aria-pressed", S.cfg.on ? "true" : "false");
    const n = S.feed ? (S.feed.items || []).filter((it) => it.breaking).length : 0;
    b.querySelector("i").textContent = n ? String(n) : "";
  }
  function addButton() {
    const box = document.querySelector(".gsa-locate");
    if (!box || box.querySelector("[data-ln-open]")) return Boolean(box);
    const b = document.createElement("button");
    b.type = "button";
    b.dataset.lnOpen = "1";
    b.title = "Local news near you";
    b.setAttribute("aria-label", "Local news near you");
    b.innerHTML = BELL + "<b>LOCAL NEWS</b><i class=\"ln-badge\" aria-hidden=\"true\"></i>";
    b.addEventListener("click", () => (S.panel && !S.panel.hidden ? closePanel() : openPanel()));
    const note = box.querySelector(".gsa-locate-note");
    box.insertBefore(b, note || null);
    syncButton();
    return true;
  }

  function start() {
    let tries = 0;
    const t = setInterval(() => { if (addButton() || ++tries > 120) clearInterval(t); }, 500);
    const params = new URLSearchParams(root.location.search);
    if (params.get("localnews") === "1") setTimeout(() => openPanel(params.get("item") || ""), 1500);
    if (navigator.serviceWorker) {
      navigator.serviceWorker.addEventListener("message", (ev) => {
        if (ev.data && ev.data.type === "gs-localnews-open") {
          const u = new URL(ev.data.url || "/?localnews=1", root.location.origin);
          openPanel(u.searchParams.get("item") || "");
        }
      });
    }
    if (S.cfg.on) {
      // Already opted in on an earlier visit: the saved county key is enough.
      setTimeout(() => { fetchFeed(); schedule(); }, 4000);
    } else if (!S.cfg.nudged) {
      // One gentle, dismissible invitation after a minute of use. No permission prompt.
      setTimeout(() => {
        if (S.cfg.on || S.cfg.nudged || document.visibilityState !== "visible") return;
        S.cfg.nudged = true; save();
        toast({ id: "nudge", h: "Want breaking news and severe weather near you? Tap Open to turn on LOCAL NEWS.", t: Date.now() / 1000, km: 0, src: "google-news", o: "Global Status" }, { nudge: true, ms: 15000 });
      }, 60000);
    }
  }

  root.GsaLocalNews = { open: openPanel, refresh: fetchFeed, state: () => ({ on: S.cfg.on, area: S.cfg.area, push: S.pushState, items: S.feed ? S.feed.count : 0 }) };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})(window);
