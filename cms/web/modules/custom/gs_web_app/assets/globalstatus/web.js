/**
 * Global Status 2D Situational Awareness Website View.
 * Uses Leaflet 4-basemap switcher (Satellite, Street, Topo, Dark), grid off by
 * default, working full screen, and live gs_app_data feed sync. Zero Cesium.
 */
(function () {
  'use strict';

  var BASEMAPS = {
    satellite: {
      url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      maxZoom: 18,
    },
    street: {
      url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
      maxZoom: 19,
    },
    topo: {
      url: 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png',
      maxZoom: 17,
    },
    dark: {
      url: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
      maxZoom: 19,
    },
  };

  var CORE_FEEDS = [
    { key: 'aviation', title: 'Global Aviation', summary: 'Live commercial and regional air traffic corridors, airport status, and advisories.' },
    { key: 'maritime', title: 'Maritime & Shipping', summary: 'Major shipping lanes, port status, and vessel movement awareness.' },
    { key: 'weather', title: 'Severe Weather & Radar', summary: 'Active storms, radar reflectivity, hurricane tracks, and national weather alerts.' },
    { key: 'disasters', title: 'Earthquakes & Hazards', summary: 'Real-time seismic events, wildfire perimeters, and volcanic advisories.' },
    { key: 'power', title: 'Power Grid & Outages', summary: 'Regional electrical outages, grid status, and infrastructure disruptions.' },
    { key: 'space', title: 'Satellites & Space Weather', summary: 'Active orbital tracks, geomagnetic storms, and solar activity.' },
  ];

  function init() {
    var mapEl = document.getElementById('gs-sa-map');
    var gridEl = document.getElementById('gs-sa-grid');
    var pillEl = document.getElementById('gs-sa-sync-pill');
    if (!mapEl || !gridEl) return;

    var map = null;
    var activeTile = null;
    var gridLayer = null;

    if (typeof window.L !== 'undefined') {
      map = window.L.map(mapEl, { center: [22, 0], zoom: 2, worldCopyJump: true });
      activeTile = window.L.tileLayer(BASEMAPS.satellite.url, { maxZoom: BASEMAPS.satellite.maxZoom }).addTo(map);

      var baseBtns = document.querySelectorAll('#base-map [data-base]');
      baseBtns.forEach(function (btn) {
        btn.addEventListener('click', function () {
          var key = btn.getAttribute('data-base');
          if (!BASEMAPS[key] || !map) return;
          if (activeTile) map.removeLayer(activeTile);
          activeTile = window.L.tileLayer(BASEMAPS[key].url, { maxZoom: BASEMAPS[key].maxZoom }).addTo(map);
          baseBtns.forEach(function (b) { b.classList.toggle('active', b === btn); });
        });
      });

      var gridBtn = document.getElementById('grid-toggle');
      if (gridBtn) {
        gridBtn.addEventListener('click', function () {
          var on = gridBtn.getAttribute('aria-pressed') === 'true';
          if (on && gridLayer) {
            map.removeLayer(gridLayer);
            gridLayer = null;
            gridBtn.setAttribute('aria-pressed', 'false');
          } else {
            var lines = [];
            for (var lat = -60; lat <= 60; lat += 30) {
              lines.push(window.L.polyline([[lat, -180], [lat, 180]], { color: 'rgba(255,255,255,0.22)', weight: 1, interactive: false }));
            }
            for (var lon = -150; lon <= 180; lon += 30) {
              lines.push(window.L.polyline([[-85, lon], [85, lon]], { color: 'rgba(255,255,255,0.22)', weight: 1, interactive: false }));
            }
            gridLayer = window.L.layerGroup(lines).addTo(map);
            gridBtn.setAttribute('aria-pressed', 'true');
          }
        });
      }

      var fsBtn = document.getElementById('map-fullscreen');
      var ws = document.getElementById('workspace');
      if (fsBtn && ws) {
        fsBtn.addEventListener('click', function () {
          if (document.fullscreenElement) {
            document.exitFullscreen();
          } else if (ws.requestFullscreen) {
            ws.requestFullscreen();
          }
        });
        document.addEventListener('fullscreenchange', function () {
          var active = document.fullscreenElement === ws;
          fsBtn.setAttribute('aria-pressed', active ? 'true' : 'false');
          setTimeout(function () { if (map) map.invalidateSize(); }, 150);
        });
      }
    }

    function renderCards(items, query) {
      var q = (query || '').trim().toLowerCase();
      gridEl.innerHTML = '';
      items.filter(function (it) {
        return !q || (it.title + ' ' + it.summary + ' ' + it.key).toLowerCase().indexOf(q) !== -1;
      }).forEach(function (it) {
        var card = document.createElement('article');
        card.className = 'gs-sa-card';
        card.innerHTML =
          '<div><h3>' + it.title + '</h3><p>' + it.summary + '</p></div>' +
          '<div class="gs-sa-card-foot">' +
            '<span class="gs-sa-badge">' + (it.status || 'Live') + '</span>' +
            '<a class="btn small primary" href="/app/globe/?layer=' + encodeURIComponent(it.key) + '&sidebar=collapsed">Open in 3D</a>' +
          '</div>';
        gridEl.appendChild(card);
      });
    }

    renderCards(CORE_FEEDS, '');

    var searchInput = document.getElementById('search');
    if (searchInput) {
      searchInput.addEventListener('input', function () {
        renderCards(CORE_FEEDS, searchInput.value);
      });
    }

    if (window.GS_APP_DATA_SYNC) {
      window.GS_APP_DATA_SYNC.then(function (state) {
        if (pillEl) {
          var label = state.source === 'gs_app_data' ? 'Synced with Drupal gs_app_data' : 'CMS Catalog Ready';
          pillEl.textContent = label;
        }
      });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
