/* globalwarhistory.app: register the site's historical entries on the 3D globe. */
(function (root) {
  "use strict";
  var q = new URLSearchParams(location.search);
  root.GsaWarLaunch = {
    layer: q.get("layer") || "",
    on: q.get("on") || "",
    entry: q.get("entry") || "",
    lat: q.get("lat"), lon: q.get("lon"), z: q.get("z")
  };
  var version = (document.currentScript && new URL(document.currentScript.src).searchParams.get("v")) || "";
  var reg = root.GSX_REGISTRY;
  if (!reg) return;
  var dataPromise = null;
  function data() {
    if (!dataPromise) {
      dataPromise = fetch("/globalwarhistory-web/data/index.json?v=" + encodeURIComponent(version))
        .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); });
      dataPromise.catch(function () { dataPromise = null; });
    }
    return dataPromise;
  }
  var defs = [
    {key:"war-web-conflicts", name:"World Wars and Battles", group:"conflict-military", color:"#f97316", warGroup:"Conflict", desc:"Wars and battles from antiquity to the present."},
    {key:"war-web-history", name:"Military History and Historical Context", group:"history-archaeology", color:"#60a5fa", warGroup:"History", desc:"Commanders, treaties, military innovations, and the history of the Khazar Khaganate."}
  ];
  defs.forEach(function (d) {
    if (!reg.layers.some(function (l) { return l.key === d.key; })) reg.layers.push({key:d.key,name:d.name,group:d.group,sub:"War History",kind:"war-web",color:d.color,desc:d.desc,credit:"",warGroup:d.warGroup});
  });

  var esc = function (v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});
  };
  var loader = {
    add: function (L, s, api) {
      root.GsaWarApi = api;
      return data().then(function (d) {
        var items = d.entries.filter(function (e) { return e.layer === L.warGroup; }).map(function (e) {
          var selected = e.id === root.GsaWarLaunch.entry;
          return {lat:e.lat,lon:e.lon,name:e.title,region:e.location,era:e.date,summary:e.excerpt,
                  size:selected ? 16 : 8,warId:e.id,image:e.image};
        });
        return api.drawPins(L,s,items);
      });
    },
    remove: function (L,s,api) { api.removePins(L); },
    popupHtml: function (item, opts) {
      var out = [];
      if (!(opts && opts.list) && item.image) {
        out.push('<img class="war-globe-image" src="' + esc(item.image) + '" alt="' + esc(item.name) + '" loading="lazy">');
      }
      out.push('<span class="gsx-card-era">' + esc(item.era) + '</span>');
      out.push('<span class="gsx-card-region">' + esc(item.region) + '</span>');
      out.push('<span class="gsx-card-sum">' + esc(item.summary) + '</span>');
      out.push('<a class="war-globe-read" href="/app/?entry=' + encodeURIComponent(item.warId) + '">Read the full entry</a>');
      return out.join("<br>");
    }
  };
  if (root.GsaExtraLayers) root.GsaExtraLayers.register("war-web",loader);
  root.GsaWarData = data;
})(window);
