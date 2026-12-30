/* Bible study cards for the globalbiblehistory.app Website View (this part: the guided salvation study).
 * Cards and page text come from Drupal content (gs_wv_bstudy). DEFAULTS are fallbacks only. */
(function () {
'use strict';
var CAT = 'bible-parables', URL_ = '/app/bible-studies.json';
var DEFAULTS = {"parables":"Parables","parables_intro":"The parables Jesus told, each with the words of Scripture, Matthew Henry's reading, the place where it was told and notes on everyday life in that time. Interpretations are offered for your own study.","home_title":"Parables of Jesus","all_parables":"All parables →","says":"What it says","means":"What it means","where":"Where Jesus told it","background":"Everyday background","overview":"Overview","timeline":"Timeline","notes":"Notes","two_views":"Two interpretations","interpretation":"Interpretation","kjv":"King James Version","parallel":"Parallel accounts","scripture":"Scripture","history":"History","both":"Side by Side","sources":"Sources"};
var cfg = (window.drupalSettings && window.drupalSettings.gsBibleStudies) || null;
var owned = {}, cache = {};
function L(k) { return (cfg && cfg.labels && cfg.labels[k]) || DEFAULTS[k] || ''; }
function local(u) { return typeof u === 'string' && /^\/(?!\/)/.test(u) ? u : ''; }
function fetchJson(u) {
  return fetch(u, { credentials: 'same-origin' }).then(function (r) { if (!r.ok) throw new Error('Could not load study (' + r.status + ')'); return r.json(); });
}
function load() {
  if (cfg) return Promise.resolve(cfg);
  return fetchJson(URL_).then(function (d) { cfg = d; return d; }).catch(function () { cfg = { studies: [] }; return cfg; });
}
function addTo(cat) {
  if (!cfg || !Array.isArray(cfg.studies) || !cat || !cat.layers || !Array.isArray(cat.categories)) return cat;
  var find = function (id) { return cat.categories.filter(function (c) { return c.id === id; })[0]; };
  if (window.GsSalvation) window.GsSalvation.addTo(cat, cfg.studies);
  cfg.studies.forEach(function (s) {
    if (!s || !s.id || s.category === 'guided-study' || s.category === 'study-guide' || (cat.layers[s.id] && !cat.layers[s.id].cmsStudy)) return;
    var c = find(s.category);
    if (!c && s.category === CAT) {
      c = { id: CAT, label: L('parables'), layers: [] };
      var at = cat.categories.indexOf(find('bible-prophecy'));
      cat.categories.splice(at < 0 ? cat.categories.length : at + 1, 0, c);
    }
    if (!c) return;
    owned[s.id] = s;
    cat.layers[s.id] = { id: s.id, name: s.title, category: c.id, sub: s.sub || '', desc: s.desc || '', group: s.group || '', color: '#e2b857', credit: '', kind: 'bible-study-card', webOnly: true, cmsStudy: true, thumb: local(s.picture) };
    if (c.layers.indexOf(s.id) < 0) c.layers.push(s.id);
  });
  return cat;
}
function owns(id) { return Object.prototype.hasOwnProperty.call(owned, id) || !!(window.GsSalvation && window.GsSalvation.owns(id)); }
function get(id) {
  if (!cache[id]) cache[id] = fetchJson((local(cfg && cfg.url) || URL_) + '?id=' + encodeURIComponent(id)).catch(function (e) { delete cache[id]; throw e; });
  return cache[id];
}
function model(id) {
  var W = window.GsWordsOfChrist;
  return Promise.all([get(id), W ? W.load() : null]).then(function (r) {
    var d = r[0];
    if (window.GsSalvation && window.GsSalvation.owns(id)) return window.GsSalvation.model(d);
    throw new Error('No page for study ' + id);
  });
}
window.GsBibleStudies = { load: load, addTo: addTo, owns: owns, model: model, get: get, label: L };
})();
