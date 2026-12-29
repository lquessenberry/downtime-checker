/* Genealogy person panels for the globalbiblehistory.app family trees.
 * Records are gs_wv_person nodes read from Drupal (/app/genealogy-people.json). */
(function (root) {
"use strict";
const esc = v => String(v == null ? "" : v).replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]));
const ID_RE = /\b(?:matthew|luke|family)-[a-z0-9]+(?:-[a-z0-9]+)*\b/g;
let dataPromise = null;
let data = null;
let dlg = null;
let opener = null;
let current = null;
const history = [];
let viewMode = "side";

function endpoint() {
  const s = root.drupalSettings && root.drupalSettings.gsWebApp;
  return (s && s.endpoints && s.endpoints.genealogyPeople) || "/app/genealogy-people.json";
}

function load() {
  if (!dataPromise) {
    dataPromise = fetch(endpoint(), {credentials: "same-origin", headers: {Accept: "application/json"}})
      .then(r => { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .then(d => { data = prepare(d); root.dispatchEvent(new CustomEvent("gs-genealogy-people")); return data; })
      .catch(() => { dataPromise = null; return null; });
  }
  return dataPromise;
}

function prepare(d) {
  d = d && typeof d === "object" ? d : {};
  const people = {};
  const raw = d.people && typeof d.people === "object" ? d.people : {};
  Object.values(raw).forEach(p => { if (p && p.id) people[p.id] = p; });
  const canon = id => {
    let guard = 0;
    while (people[id] && people[id].see && people[people[id].see] && guard++ < 5) id = people[id].see;
    return id;
  };
  const tree = d.tree || {};
  const notes = {};
  Object.keys(tree.notes || {}).forEach(k => { notes[k] = (tree.notes[k] || []).map(x => ({label: x.label, id: canon(x.id)})); });
  // Name index for linking relatives inside a panel.
  const byName = {};
  const add = (name, id) => {
    name = String(name || "").trim();
    if (name.length < 2) return;
    const k = name.toLowerCase();
    (byName[k] = byName[k] || new Set()).add(id);
  };
  Object.values(people).forEach(p => {
    if (p.see) return;
    add(p.name, p.id);
    add(String(p.name).replace(/\s*\(.*$/, ""), p.id);
    if (String(p.id).startsWith("family-") && String(p.name).includes(",")) add(String(p.name).split(",")[0], p.id);
    const m = String(p.name).match(/\(([^)]+)\)/);
    if (m && /^[A-Z][a-z]+$/.test(m[1].trim())) add(m[1], p.id);
  });
  Object.values(people).forEach(p => { if (p.see && people[p.see]) { add(p.name, canon(p.id)); add(String(p.name).replace(/\s*\(.*$/, ""), canon(p.id)); } });
  // Family-file Joseph is the same man as the genealogy Joseph.
  if (people["family-joseph"] && people["matthew-40-joseph"]) {
    ["family-joseph"].forEach(fid => { Object.keys(byName).forEach(k => { if (byName[k].has(fid)) { byName[k].delete(fid); byName[k].add("matthew-40-joseph"); } }); });
  }
  const names = Object.keys(byName).sort((a, b) => b.length - a.length);
  return {people, canon, tree: {matthew: (tree.matthew || []).map(x => x ? canon(x) : null), luke: (tree.luke || []).map(x => x ? canon(x) : null), mary: tree.mary ? canon(tree.mary) : null, notes}, byName, names, source: d.source || ""};
}

function person(id) {
  if (!data || !id) return null;
  const c = data.canon(id);
  return data.people[c] || null;
}

function slot(line, index) {
  if (!data) return null;
  const arr = data.tree[line] || [];
  return arr[index] || null;
}

function noteLinks(line, index) {
  if (!data) return [];
  return data.tree.notes[line + ":" + (index + 1)] || [];
}

/* ---------- text rendering ---------- */
function linkifyIds(html) {
  return html.replace(ID_RE, id => {
    const p = person(id);
    if (!p) return id;
    return '<button type="button" class="gfp-link" data-gfp-go="' + esc(p.id) + '">' + esc(p.name) + "</button>";
  });
}

function resolveName(key, ctx) {
  const set = data.byName[key];
  if (!set || !set.size) return null;
  const ids = [...set];
  if (ids.length === 1) return ids[0];
  // Prefer the candidate on the same line as the person being read.
  const line = ctx && ctx.line ? String(ctx.line) : "";
  const same = ids.filter(id => {
    const l = String((data.people[id] || {}).line || "");
    return line && (l === line || l === "Both" || line === "Both");
  });
  const pool = same.length ? same : ids;
  if (pool.length === 1) return pool[0];
  // Prefer the nearest generation in the same numbered list.
  const pos = p => {
    const m = String(p.id).match(/^(matthew|luke)-(\d+)-/);
    return m ? [m[1], Number(m[2])] : null;
  };
  const here = ctx ? pos(ctx) : null;
  if (here) {
    let best = null, dist = Infinity, tie = false;
    pool.forEach(id => {
      const q = pos(data.people[id]);
      if (!q || q[0] !== here[0]) return;
      const dd = Math.abs(q[1] - here[1]);
      if (dd < dist) { best = id; dist = dd; tie = false; } else if (dd === dist) tie = true;
    });
    if (best && !tie && dist <= 3) return best;
  }
  return null;
}

function linkifyNames(text, ctx, field) {
  // Work on raw text; returns HTML.
  const lower = text.toLowerCase();
  const taken = [];
  const hits = [];
  const overlaps = (a, b) => taken.some(([s, e]) => a < e && b > s);
  data.names.forEach(name => {
    let from = 0, at;
    while ((at = lower.indexOf(name, from)) !== -1) {
      const end = at + name.length;
      from = at + 1;
      const before = at > 0 ? text[at - 1] : " ";
      const after = end < text.length ? text[end] : " ";
      if (/[\p{L}\p{N}-]/u.test(before) || /[\p{L}\p{N}-]/u.test(after)) continue;
      if (overlaps(at, end)) continue;
      let id = resolveName(name, ctx);
      if (!id) continue;
      // In a father field, "Jacob" for Joseph means Jacob the father of Joseph.
      if (field === "father" && name === "jacob" && ctx && ctx.id === "matthew-40-joseph" && data.people["matthew-39-jacob"]) id = "matthew-39-jacob";
      if (ctx && id === ctx.id) continue;
      taken.push([at, end]);
      hits.push([at, end, id]);
    }
  });
  hits.sort((a, b) => a[0] - b[0]);
  let out = "", last = 0;
  hits.forEach(([s, e, id]) => {
    out += linkifyIds(esc(text.slice(last, s)));
    out += '<button type="button" class="gfp-link" data-gfp-go="' + esc(id) + '">' + esc(text.slice(s, e)) + "</button>";
    last = e;
  });
  out += linkifyIds(esc(text.slice(last)));
  return out;
}

function paragraphs(text, ctx, field, links) {
  const lines = String(text || "").split(/\n/).map(l => l.trim()).filter(Boolean);
  if (!lines.length) return "";
  const render = s => links ? linkifyNames(s, ctx, field) : linkifyIds(esc(s));
  let html = "", list = [];
  const flush = () => { if (list.length) { html += "<ul>" + list.map(x => "<li>" + x + "</li>").join("") + "</ul>"; list = []; } };
  lines.forEach(l => {
    if (/^-\s+/.test(l)) list.push(render(l.replace(/^-\s+/, "")));
    else { flush(); html += "<p>" + render(l) + "</p>"; }
  });
  flush();
  return html;
}

function splitViews(text) {
  const src = String(text || "");
  const re = /(?:^|[\s(])(View \d+):/g;
  const marks = [];
  let m;
  while ((m = re.exec(src))) marks.push({start: m.index + m[0].indexOf(m[1]), label: m[1]});
  if (marks.length < 2) return null;
  const intro = src.slice(0, marks[0].start).trim();
  const views = marks.map((mk, i) => {
    const end = i + 1 < marks.length ? marks[i + 1].start : src.length;
    return {label: mk.label, text: src.slice(mk.start + mk.label.length + 1, end).trim()};
  });
  // Trailing sentences after the last view that start a new thought stay with that view.
  return {intro, views};
}

function disputedHtml(text, ctx) {
  const split = splitViews(text);
  if (!split) return paragraphs(text, ctx, "disputed", false);
  const n = split.views.length;
  const tabs = split.views.map((v, i) => '<button type="button" role="tab" class="gfp-vtab" data-gfp-view="' + i + '" aria-selected="' + (viewMode === String(i) ? "true" : "false") + '">' + esc(v.label) + "</button>").join("");
  let body;
  if (viewMode === "side" || Number(viewMode) >= n) {
    body = '<div class="gfp-views side" style="--gfp-cols:' + Math.min(n, 3) + '">' + split.views.map(v => '<section class="gfp-view"><h4>' + esc(v.label) + "</h4>" + paragraphs(v.text, ctx, "disputed", false) + "</section>").join("") + "</div>";
  } else {
    const v = split.views[Number(viewMode)] || split.views[0];
    body = '<div class="gfp-views one"><section class="gfp-view"><h4>' + esc(v.label) + "</h4>" + paragraphs(v.text, ctx, "disputed", false) + "</section></div>";
  }
  return (split.intro ? paragraphs(split.intro, ctx, "disputed", false) : "") +
    '<div class="gfp-vtabs" role="tablist" aria-label="Show viewpoints">' + tabs +
    '<button type="button" role="tab" class="gfp-vtab" data-gfp-view="side" aria-selected="' + (viewMode === "side" || Number(viewMode) >= n ? "true" : "false") + '">Side by side</button></div>' + body;
}

const SECTIONS = [
  ["summary", "Summary"],
  ["role", "Role"],
  ["otherNames", "Other names / spellings"],
  ["meaning", "Meaning of name"],
  ["father", "Father", true],
  ["mother", "Mother", true],
  ["spouses", "Spouse(s)", true],
  ["children", "Children", true],
  ["era", "Era / approximate dates"],
  ["events", "Key events"],
  ["references", "Every Bible reference"],
  ["lessons", "Character / lessons"],
  ["prophecy", "Prophecy / covenant link"],
  ["disputed", "Disputed / notes"],
  ["confidence", "Confidence"],
];

function lineLabel(line) {
  if (line === "Both") return "Both lines: Joseph (Matthew 1) and Mary (Luke 3)";
  if (/^Joseph/.test(line || "")) return "Joseph’s line (Matthew 1)";
  if (/^Mary/.test(line || "")) return "Mary’s line (Luke 3)";
  return line || "";
}

function bodyHtml(p) {
  const alias = null;
  let html = '<div class="gfp-meta">';
  if (p.line) html += '<span class="gfp-chip">' + esc(lineLabel(p.line)) + "</span>";
  html += "</div>";
  if (p.position) html += '<p class="gfp-position">' + linkifyIds(esc(p.position)) + "</p>";
  const family = SECTIONS.filter(s => s[2] && p[s[0]]);
  SECTIONS.forEach(([key, title, fam]) => {
    if (fam) {
      if (family.length && family[0][0] === key) {
        html += '<section class="gfp-section gfp-family"><h3>Family</h3><dl>' + family.map(([k, t]) => "<dt>" + esc(t) + "</dt><dd>" + paragraphs(p[k], p, k, true) + "</dd>").join("") + "</dl></section>";
      }
      return;
    }
    if (!p[key]) return;
    html += '<section class="gfp-section"><h3>' + esc(title) + "</h3>" + (key === "disputed" ? disputedHtml(p[key], p) : paragraphs(p[key], p, key, false)) + "</section>";
  });
  return html + (alias || "");
}

/* ---------- dialog ---------- */
function ensureDialog() {
  if (dlg) return dlg;
  dlg = document.createElement("dialog");
  dlg.className = "gfp-dialog";
  dlg.setAttribute("aria-labelledby", "gfp-title");
  dlg.innerHTML =
    '<div class="gfp-head">' +
      '<button type="button" class="gfp-back" data-gfp-act="back" aria-label="Back to previous person" hidden>‹ Back</button>' +
      '<h2 id="gfp-title" class="gfp-title"></h2>' +
      '<div class="gfp-actions">' +
        '<button type="button" data-gfp-act="min" aria-label="Minimize person panel" title="Minimize">—</button>' +
        '<button type="button" data-gfp-act="full" aria-label="Full screen person panel" title="Full screen">⛶</button>' +
        '<button type="button" data-gfp-act="close" aria-label="Close person panel" title="Close">×</button>' +
      "</div>" +
    "</div>" +
    '<div class="gfp-body" tabindex="0"></div>' +
    '<div class="gfp-resize" aria-hidden="true"></div>';
  (document.querySelector(".gs-web-app-shell") || document.body).appendChild(dlg);
  dlg.addEventListener("click", ev => {
    const act = ev.target.closest("[data-gfp-act]");
    if (act) {
      const a = act.dataset.gfpAct;
      if (a === "close") close();
      if (a === "min") { if (!dlg.classList.contains("is-min")) rememberSize(); dlg.classList.toggle("is-min"); if (!dlg.classList.contains("is-min")) restoreSize(); else clearSize(); if (dlg.classList.contains("is-min")) dlg.classList.remove("is-full"); act.setAttribute("aria-label", dlg.classList.contains("is-min") ? "Restore person panel" : "Minimize person panel"); }
      if (a === "full") toggleFull();
      if (a === "back") back();
      return;
    }
    const go = ev.target.closest("[data-gfp-go]");
    if (go) { history.push(current); show(go.dataset.gfpGo); return; }
    const vt = ev.target.closest("[data-gfp-view]");
    if (vt) { viewMode = vt.dataset.gfpView; const top = dlg.querySelector(".gfp-body").scrollTop; render(); dlg.querySelector(".gfp-body").scrollTop = top; }
  });
  dlg.addEventListener("cancel", ev => { ev.preventDefault(); close(); });
  dlg.addEventListener("close", () => { if (opener && opener.isConnected) opener.focus({preventScroll: true}); });
  // Pointer resizing (works with mouse and touch, in addition to the CSS resize handle).
  const grip = dlg.querySelector(".gfp-resize");
  let rs = null;
  grip.addEventListener("pointerdown", ev => {
    if (dlg.classList.contains("is-full")) return;
    const r = dlg.getBoundingClientRect();
    rs = {x: ev.clientX, y: ev.clientY, w: r.width, h: r.height};
    grip.setPointerCapture(ev.pointerId);
    ev.preventDefault();
  });
  grip.addEventListener("pointermove", ev => {
    if (!rs) return;
    dlg.classList.remove("is-min");
    dlg.style.width = Math.max(280, Math.min(window.innerWidth - 8, rs.w + ev.clientX - rs.x)) + "px";
    dlg.style.height = Math.max(160, Math.min(window.innerHeight - 8, rs.h + ev.clientY - rs.y)) + "px";
  });
  const end = () => { rs = null; };
  grip.addEventListener("pointerup", end);
  grip.addEventListener("pointercancel", end);
  dlg.addEventListener("keydown", ev => {
    if (ev.key === "Escape") { ev.preventDefault(); ev.stopPropagation(); close(); }
  });
  return dlg;
}

let savedSize = null;
function rememberSize() { savedSize = {w: dlg.style.width, h: dlg.style.height}; }
function restoreSize() { if (savedSize) { dlg.style.width = savedSize.w; dlg.style.height = savedSize.h; } }
function clearSize() { dlg.style.width = ""; dlg.style.height = ""; }
function setFull(on) {
  if (on) { if (!dlg.classList.contains("is-full")) rememberSize(); dlg.classList.add("is-full"); clearSize(); }
  else { dlg.classList.remove("is-full"); restoreSize(); }
}

function toggleFull() {
  if (dlg.classList.contains("is-min")) { dlg.classList.remove("is-min"); restoreSize(); }
  if (document.fullscreenElement === dlg) { document.exitFullscreen().catch(() => {}); setFull(false); return; }
  if (dlg.classList.contains("is-full")) { setFull(false); return; }
  setFull(true);
  if (dlg.requestFullscreen) dlg.requestFullscreen().catch(() => {});

}
document.addEventListener("fullscreenchange", () => {
  if (dlg && document.fullscreenElement !== dlg && dlg.classList.contains("is-full") && dlg.dataset.gfpNative === "1") { dlg.dataset.gfpNative = ""; setFull(false); }
  if (dlg && document.fullscreenElement === dlg) dlg.dataset.gfpNative = "1";
});

function render() {
  const p = person(current);
  const title = dlg.querySelector(".gfp-title");
  const body = dlg.querySelector(".gfp-body");
  dlg.querySelector(".gfp-back").hidden = !history.length;
  if (!p) {
    title.textContent = "Person details";
    body.innerHTML = '<p class="gfp-empty">Details for this person are not available yet.</p>';
    return;
  }
  title.textContent = p.name;
  dlg.dataset.gfpPerson = p.id;
  body.innerHTML = bodyHtml(p);
  body.scrollTop = 0;
}

function show(id) {
  current = id;
  render();
}

function back() {
  if (!history.length) return;
  current = history.pop();
  render();
}

function open(id, from) {
  ensureDialog();
  opener = from || document.activeElement;
  history.length = 0;
  const start = () => {
    show(id);
    if (!dlg.open) dlg.showModal();
    dlg.classList.remove("is-min");
    dlg.querySelector('[data-gfp-act="close"]').focus({preventScroll: true});
  };
  if (data) start();
  else {
    ensureDialog();
    if (!dlg.open) dlg.showModal();
    dlg.querySelector(".gfp-title").textContent = "Person details";
    dlg.querySelector(".gfp-body").innerHTML = '<p class="gfp-empty">Loading…</p>';
    load().then(start);
  }
}

function close() {
  if (!dlg) return;
  if (document.fullscreenElement === dlg) document.exitFullscreen().catch(() => {});
  setFull(false);
  dlg.classList.remove("is-min");
  restoreSize();
  if (dlg.open) dlg.close();
}

root.GsGenealogyPeople = {load, open, close, slot, noteLinks, mary: () => data ? data.tree.mary : null, person, ready: () => !!data, data: () => data};
load();
})(window);
