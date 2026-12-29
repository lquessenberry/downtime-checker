/**
 * Global Status 2D Situational Awareness Website View.
 * Driven by Drupal gs_app_data (site-catalogs, layer-status, ticker resolved
 * through app-config.json) with deterministic fallback to drupalSettings seed.
 * Uses Leaflet 4-basemap switcher (Satellite, Street, Topo, Dark), grid off by
 * default, working full screen, and Presentation Mode. Zero Cesium.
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

  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }

  function feedsFromCatalog(catalog, layerStatus) {
    var raw = (catalog && Array.isArray(catalog.featured_cards)) ? catalog.featured_cards : [];
    var hidden = {};
    if (catalog && Array.isArray(catalog.hidden_layers)) {
      catalog.hidden_layers.forEach(function (k) { hidden[k] = true; });
    }
    var overrides = (catalog && catalog.layer_overrides && typeof catalog.layer_overrides === 'object') ? catalog.layer_overrides : {};
    var statusMap = (layerStatus && layerStatus.layers && typeof layerStatus.layers === 'object') ? layerStatus.layers : {};

    return raw.filter(function (it) {
      if (!it || !it.key) return false;
      if (hidden[it.key]) return false;
      if (overrides[it.key] && overrides[it.key].hidden === true) return false;
      return true;
    }).map(function (it) {
      var ov = overrides[it.key] || {};
      var liveSt = statusMap[it.key];
      return {
        key: it.key,
        layer: it.layer || it.key,
        title: (typeof ov.title === 'string' && ov.title.trim()) ? ov.title.trim() : (it.title || it.key),
        summary: (typeof ov.summary === 'string' && ov.summary.trim()) ? ov.summary.trim() : (it.summary || ''),
        category: it.category || 'Situational Awareness',
        status: (liveSt && liveSt.status) ? String(liveSt.status) : (it.status || 'Live'),
      };
    });
  }

  function init() {
    var mapEl = document.getElementById('gs-sa-map');
    var gridEl = document.getElementById('gs-sa-grid');
    var pillEl = document.getElementById('gs-sa-sync-pill');
    var subEl = document.getElementById('gs-sa-sub');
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

    var currentFeeds = feedsFromCatalog(window.GS_WEB_APP && window.GS_WEB_APP.catalog, null);
    var searchInput = document.getElementById('search');

    function renderCards(items, query) {
      var q = (query || '').trim().toLowerCase();
      gridEl.innerHTML = '';
      items.filter(function (it) {
        return !q || (it.title + ' ' + it.summary + ' ' + it.key + ' ' + it.category).toLowerCase().indexOf(q) !== -1;
      }).forEach(function (it) {
        var card = document.createElement('article');
        card.className = 'gs-sa-card';
        card.setAttribute('data-layer', it.key);
        card.innerHTML =
          '<div><h3>' + esc(it.title) + '</h3><p>' + esc(it.summary) + '</p></div>' +
          '<div class="gs-sa-card-foot">' +
            '<span class="gs-sa-badge">' + esc(it.status) + '</span>' +
            '<a class="btn small primary" href="/app/globe/?layer=' + encodeURIComponent(it.layer) + '&sidebar=collapsed">Open in 3D</a>' +
          '</div>';
        gridEl.appendChild(card);
      });
    }

    renderCards(currentFeeds, '');

    if (searchInput) {
      searchInput.addEventListener('input', function () {
        renderCards(currentFeeds, searchInput.value);
      });
    }

    function applyState(state) {
      if (!state) return;
      var catalog = state.siteCatalog || {};
      currentFeeds = feedsFromCatalog(catalog, state.layerStatus);
      if (subEl && typeof catalog.focus === 'string' && catalog.focus.trim()) {
        subEl.textContent = catalog.focus.trim();
      }
      renderCards(currentFeeds, searchInput ? searchInput.value : '');
      if (pillEl) {
        if (state.source === 'gs_app_data') {
          pillEl.textContent = 'Synced with Drupal gs_app_data';
        } else if (state.source === 'partial_fallback') {
          pillEl.textContent = 'CMS Partial Sync (Fallback Active)';
        } else {
          pillEl.textContent = 'CMS Seed Fallback Ready';
        }
      }
    }

    if (window.GS_APP_DATA_STATE) {
      applyState(window.GS_APP_DATA_STATE);
    }
    if (window.GS_APP_DATA_SYNC) {
      window.GS_APP_DATA_SYNC.then(applyState);
    }
    window.addEventListener('gs:app-data-synced', function (ev) {
      if (ev && ev.detail) applyState(ev.detail);
    });

    // Wire Presentation Mode if shared presentation engine is loaded.
    var presBtn = document.getElementById('open-presentation');
    if (presBtn && window.SharedPresentation && typeof window.SharedPresentation.register === 'function') {
      window.SharedPresentation.register({
        siteName: (window.GS_WEB_APP && window.GS_WEB_APP.label) || 'Global Status',
        loadItems: function () {
          return Promise.resolve(currentFeeds.map(function (f) {
            return {
              id: f.key,
              title: f.title,
              category: f.category,
              summary: f.summary,
              status: f.status,
              globeUrl: '/app/globe/?layer=' + encodeURIComponent(f.layer) + '&sidebar=collapsed',
            };
          }));
        },
      });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
