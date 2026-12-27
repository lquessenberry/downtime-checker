/* Shared Drupal search client for the Cesium globe.
 * Calls /api/gs-search (Drupal + Meilisearch). Does not talk to Meilisearch
 * directly and does not change globe layers. Hits open the same /go/wiki or
 * /go/map state as wiki map links. */
(function (root) {
  "use strict";
  if (root.GsSearch) return;

  var DOMAINS = {
    "globalstatus.app": 1,
    "noglobe.app": 1,
    "quietearth.app": 1,
    "sdr-mesh.app": 1,
    "globalsims.app": 1,
    "globalhistory.app": 1,
    "globalbiblehistory.app": 1,
    "globalwarhistory.app": 1,
    "globalbigfootsightings.app": 1
  };

  function currentDomain() {
    var host = String(root.location && root.location.hostname || "").toLowerCase();
    if (host.indexOf("www.") === 0) host = host.slice(4);
    if (DOMAINS[host]) return host;
    var q = new URLSearchParams(root.location.search || "");
    var preview = String(q.get("brand_preview") || "").toLowerCase();
    if (DOMAINS[preview]) return preview;
    return "globalstatus.app";
  }

  function search(query, opts) {
    opts = opts || {};
    var params = new URLSearchParams();
    params.set("q", String(query || "").trim());
    params.set("limit", String(opts.limit || 20));
    params.set("domain", opts.domain || currentDomain());
    if (opts.type) params.set("type", opts.type);
    if (opts.layer) params.set("layer", opts.layer);
    return fetch("/api/gs-search?" + params.toString(), {
      credentials: "same-origin",
      headers: { Accept: "application/json" }
    }).then(function (res) {
      if (!res.ok) throw new Error("search unavailable");
      return res.json();
    }).then(function (data) {
      data.hits = Array.isArray(data.hits) ? data.hits : [];
      return data;
    });
  }

  function openHit(hit) {
    if (!hit) return;
    var dest = hit.go_url || "";
    if (!dest && hit.wiki_url) dest = hit.wiki_url;
    if (!dest) return;
    root.location.href = dest;
  }

  root.GsSearch = {
    contract: "gs-search-v1",
    domain: currentDomain,
    search: search,
    openHit: openHit
  };
})(window);
