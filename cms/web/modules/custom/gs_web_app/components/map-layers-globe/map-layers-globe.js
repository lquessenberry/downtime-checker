/**
 * @file
 * Shared Map Layers dropdown, 2D/3D orthographic globe, and mobile map lock
 * for all 9 Global Status /app/ Website Views.
 */
(function (Drupal, once) {
  'use strict';

  var PHONE_MQ = '(max-width: 760px)';
  var PALETTE = [
    '#e5b869', '#f43f5e', '#38bdf8', '#22c55e', '#a855f7',
    '#f97316', '#14b8a6', '#eab308', '#ec4899', '#60a5fa'
  ];

  function isPhone() {
    return typeof window !== 'undefined' && window.matchMedia && window.matchMedia(PHONE_MQ).matches;
  }

  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function hashColor(str) {
    var s = String(str || '');
    var h = 0;
    for (var i = 0; i < s.length; i++) {
      h = ((h << 5) - h + s.charCodeAt(i)) | 0;
    }
    return PALETTE[Math.abs(h) % PALETTE.length];
  }

  /**
   * Fallback pin extractor from a Leaflet map when a provider does not supply
   * explicit coordinates for every active layer.
   */
  function extractLeafletPins(map) {
    var pins = [];
    if (!map || typeof map.eachLayer !== 'function') return pins;
    try {
      map.eachLayer(function (layer) {
        if (pins.length >= 2500) return;
        if (layer && typeof layer.getLatLng === 'function') {
          var ll = layer.getLatLng();
          if (ll && Number.isFinite(ll.lat) && Number.isFinite(ll.lng)) {
            var color = (layer.options && (layer.options.fillColor || layer.options.color)) || '#e5b869';
            var label = '';
            if (typeof layer.getTooltip === 'function' && layer.getTooltip()) {
              label = String(layer.getTooltip().getContent() || '').replace(/<[^>]*>/g, ' ').trim();
            }
            pins.push({
              lat: ll.lat,
              lon: ll.lng,
              color: color,
              label: label || 'Location',
              onClick: function () {
                if (typeof layer.fire === 'function') layer.fire('click');
              }
            });
          }
        }
      });
    } catch (e) {
      // Ignore Leaflet internals errors.
    }
    return pins;
  }

  /**
   * Lightweight 3D orthographic globe (D3 + NASA Blue Marble + Natural Earth).
   */
  function createGlobeController(wrap, assetBase, getLocked, getPins) {
    var canvas = wrap.querySelector('[data-gs-globe-canvas]');
    var tip = wrap.querySelector('[data-gs-globe-tip]');
    var statusEl = wrap.querySelector('[data-gs-globe-status]');
    var ctx = canvas ? canvas.getContext('2d') : null;
    var glCanvas = document.createElement('canvas');
    var gl = null;
    var glTex = null;
    var uniforms = {};
    var nasaImg = null;
    var landGeo = null;
    var assetsStarted = false;
    var rot = [-15, -22, 0];
    var zoom = 1;
    var dragging = false;
    var moved = false;
    var startX = 0;
    var startY = 0;
    var startRot = [0, 0, 0];
    var projectedPins = [];
    var rafId = 0;
    var visible = false;

    function initGL() {
      if (gl || !nasaImg) return;
      try {
        gl = glCanvas.getContext('webgl', {
          alpha: true,
          premultipliedAlpha: false,
          antialias: true,
          preserveDrawingBuffer: true
        });
        if (!gl) return;
        var vs = 'attribute vec2 pos;void main(){gl_Position=vec4(pos,0.0,1.0);}';
        var fs = [
          'precision highp float;',
          'uniform vec2 resolution;uniform vec3 sphere;uniform vec2 rotation;uniform sampler2D tex;',
          'void main(){',
          'vec2 p=vec2(gl_FragCoord.x,resolution.y-gl_FragCoord.y);',
          'float x=(p.x-sphere.x)/sphere.z;float y=(sphere.y-p.y)/sphere.z;',
          'float rr=x*x+y*y;if(rr>1.0){gl_FragColor=vec4(0.0);return;}',
          'float z=sqrt(1.0-rr);',
          'float lat=asin(clamp(z*sin(rotation.y)+y*cos(rotation.y),-1.0,1.0));',
          'float lon=rotation.x+atan(x,z*cos(rotation.y)-y*sin(rotation.y));',
          'float u=fract((lon+3.14159265359)/6.28318530718);',
          'float v=(1.57079632679-lat)/3.14159265359;',
          'vec4 col=texture2D(tex,vec2(u,v));float light=0.72+0.28*z;',
          'float alpha=clamp((1.0-sqrt(rr))*sphere.z+0.5,0.0,1.0);',
          'gl_FragColor=vec4(col.rgb*light,alpha);}'
        ].join('\n');
        function compile(type, src) {
          var s = gl.createShader(type);
          gl.shaderSource(s, src);
          gl.compileShader(s);
          if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
            throw new Error(gl.getShaderInfoLog(s) || 'Shader error');
          }
          return s;
        }
        var prog = gl.createProgram();
        gl.attachShader(prog, compile(gl.VERTEX_SHADER, vs));
        gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, fs));
        gl.linkProgram(prog);
        if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
          throw new Error('Program link failed');
        }
        gl.useProgram(prog);
        var buf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
        var loc = gl.getAttribLocation(prog, 'pos');
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
        ['resolution', 'sphere', 'rotation', 'tex'].forEach(function (k) {
          uniforms[k] = gl.getUniformLocation(prog, k);
        });
        glTex = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, glTex);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, nasaImg);
      } catch (e) {
        gl = null;
      }
    }

    function loadAssets() {
      if (assetsStarted) return;
      assetsStarted = true;
      var base = assetBase || '/modules/custom/gs_web_app/assets/vendor/globe/';
      if (base.charAt(base.length - 1) !== '/') base += '/';

      var img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = function () {
        nasaImg = img;
        initGL();
        scheduleDraw();
      };
      img.src = base + 'nasa-blue-marble.jpg';

      fetch(base + 'land.geojson')
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (geo) {
          if (geo) {
            landGeo = geo;
            scheduleDraw();
          }
        })
        .catch(function () {
          // Globe still renders with NASA texture or sphere fallback.
        });
    }

    function scheduleDraw() {
      if (!visible || rafId) return;
      rafId = requestAnimationFrame(function () {
        rafId = 0;
        draw();
      });
    }

    function draw() {
      if (!visible || !canvas || !ctx) return;
      var w = wrap.clientWidth || 640;
      var h = wrap.clientHeight || 420;
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      var cx = w / 2;
      var cy = h / 2;
      var radius = Math.max(60, Math.min(w, h) * 0.43 * zoom);

      // Subtle atmospheric halo.
      var halo = ctx.createRadialGradient(cx, cy, radius * 0.92, cx, cy, radius * 1.12);
      halo.addColorStop(0, 'rgba(56, 189, 248, 0.22)');
      halo.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(cx, cy, radius * 1.12, 0, Math.PI * 2);
      ctx.fill();

      // Render textured sphere via WebGL if available, else D3 orthographic canvas fallback.
      if (gl && glTex) {
        if (glCanvas.width !== canvas.width || glCanvas.height !== canvas.height) {
          glCanvas.width = canvas.width;
          glCanvas.height = canvas.height;
        }
        gl.viewport(0, 0, glCanvas.width, glCanvas.height);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.uniform2f(uniforms.resolution, glCanvas.width, glCanvas.height);
        gl.uniform3f(uniforms.sphere, cx * dpr, cy * dpr, radius * dpr);
        gl.uniform2f(uniforms.rotation, -rot[0] * Math.PI / 180, -rot[1] * Math.PI / 180);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, glTex);
        gl.uniform1i(uniforms.tex, 0);
        gl.drawArrays(gl.TRIANGLES, 0, 6);
        ctx.drawImage(glCanvas, 0, 0, w, h);
      } else {
        // Ocean sphere.
        var ocean = ctx.createRadialGradient(cx - radius * 0.25, cy - radius * 0.25, radius * 0.1, cx, cy, radius);
        ocean.addColorStop(0, '#1e3a5f');
        ocean.addColorStop(1, '#081426');
        ctx.fillStyle = ocean;
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.fill();
      }

      // D3 orthographic projection for graticule, fallback land, and pins.
      var d3 = window.d3;
      projectedPins = [];
      var pins = getPins() || [];
      if (d3 && typeof d3.geoOrthographic === 'function') {
        var proj = d3.geoOrthographic()
          .scale(radius)
          .translate([cx, cy])
          .rotate(rot)
          .clipAngle(90);
        var path = d3.geoPath(proj, ctx);

        if (!gl && landGeo) {
          ctx.beginPath();
          path(landGeo);
          ctx.fillStyle = '#2d4c3b';
          ctx.fill();
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
          ctx.lineWidth = 0.7;
          ctx.stroke();
        }

        // Light graticule.
        if (typeof d3.geoGraticule10 === 'function') {
          ctx.beginPath();
          path(d3.geoGraticule10());
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
          ctx.lineWidth = 0.6;
          ctx.stroke();
        }

        // Sphere rim.
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.38)';
        ctx.lineWidth = 1.2;
        ctx.stroke();

        // Draw active layer pins on the visible hemisphere.
        var centerLonLat = [-rot[0], -rot[1]];
        var maxDraw = Math.min(pins.length, 3000);
        for (var i = 0; i < maxDraw; i++) {
          var p = pins[i];
          if (!p || !Number.isFinite(p.lat) || !Number.isFinite(p.lon)) continue;
          if (d3.geoDistance([p.lon, p.lat], centerLonLat) > Math.PI / 2 - 0.02) continue;
          var pt = proj([p.lon, p.lat]);
          if (!pt) continue;
          var col = p.color || '#e5b869';
          ctx.beginPath();
          ctx.arc(pt[0], pt[1], maxDraw > 400 ? 3.5 : 5.5, 0, Math.PI * 2);
          ctx.fillStyle = col;
          ctx.fill();
          ctx.strokeStyle = '#090f1c';
          ctx.lineWidth = 1.4;
          ctx.stroke();
          projectedPins.push({ x: pt[0], y: pt[1], pin: p });
        }
      }

      if (statusEl) {
        statusEl.textContent = pins.length.toLocaleString() + (pins.length === 1 ? ' location' : ' locations');
      }
    }

    function findPinAt(x, y) {
      var best = null;
      var bestD = 16;
      for (var i = projectedPins.length - 1; i >= 0; i--) {
        var item = projectedPins[i];
        var d = Math.hypot(item.x - x, item.y - y);
        if (d <= bestD) {
          bestD = d;
          best = item;
        }
      }
      return best;
    }

    function showTip(item) {
      if (!tip) return;
      if (!item) {
        tip.hidden = true;
        return;
      }
      tip.textContent = item.pin.label || 'Location';
      tip.style.left = clamp(item.x + 12, 8, Math.max(8, wrap.clientWidth - 250)) + 'px';
      tip.style.top = clamp(item.y - 34, 8, Math.max(8, wrap.clientHeight - 60)) + 'px';
      tip.hidden = false;
    }

    if (canvas) {
      canvas.addEventListener('pointerdown', function (ev) {
        if (getLocked()) return;
        dragging = true;
        moved = false;
        startX = ev.clientX;
        startY = ev.clientY;
        startRot = rot.slice();
        try { canvas.setPointerCapture(ev.pointerId); } catch (e) {}
      });

      canvas.addEventListener('pointermove', function (ev) {
        var rect = canvas.getBoundingClientRect();
        var x = ev.clientX - rect.left;
        var y = ev.clientY - rect.top;
        if (!dragging || getLocked()) {
          if (!isPhone()) showTip(findPinAt(x, y));
          return;
        }
        var dx = ev.clientX - startX;
        var dy = ev.clientY - startY;
        if (Math.hypot(dx, dy) > 3) moved = true;
        var sens = 0.32 / Math.max(0.6, zoom);
        rot = [
          startRot[0] + dx * sens,
          clamp(startRot[1] - dy * sens, -85, 85),
          0
        ];
        showTip(null);
        scheduleDraw();
      });

      var endDrag = function (ev) {
        if (!dragging) return;
        dragging = false;
        if (!moved && ev) {
          var rect = canvas.getBoundingClientRect();
          var hit = findPinAt(ev.clientX - rect.left, ev.clientY - rect.top);
          if (hit) {
            showTip(hit);
            if (typeof hit.pin.onClick === 'function') hit.pin.onClick();
          } else {
            showTip(null);
          }
        }
      };

      canvas.addEventListener('pointerup', endDrag);
      canvas.addEventListener('pointercancel', endDrag);

      canvas.addEventListener('click', function (ev) {
        if (!getLocked()) return;
        // Pins remain tappable even when map is locked on phones.
        var rect = canvas.getBoundingClientRect();
        var hit = findPinAt(ev.clientX - rect.left, ev.clientY - rect.top);
        if (hit) {
          showTip(hit);
          if (typeof hit.pin.onClick === 'function') hit.pin.onClick();
        } else {
          showTip(null);
        }
      });

      canvas.addEventListener('wheel', function (ev) {
        if (getLocked()) return;
        ev.preventDefault();
        var factor = ev.deltaY < 0 ? 1.15 : 0.87;
        zoom = clamp(zoom * factor, 0.75, 4.5);
        scheduleDraw();
      }, { passive: false });
    }

    wrap.querySelectorAll('[data-gs-globe-zoom]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var action = btn.getAttribute('data-gs-globe-zoom');
        if (action === 'in') zoom = clamp(zoom * 1.25, 0.75, 4.5);
        else if (action === 'out') zoom = clamp(zoom * 0.8, 0.75, 4.5);
        else {
          zoom = 1;
          rot = [-15, -22, 0];
        }
        scheduleDraw();
      });
    });

    return {
      show: function () {
        visible = true;
        wrap.hidden = false;
        loadAssets();
        scheduleDraw();
      },
      hide: function () {
        visible = false;
        wrap.hidden = true;
        showTip(null);
      },
      redraw: function () {
        scheduleDraw();
      },
      getRotation: function () {
        return rot.slice();
      }
    };
  }

  /**
   * Creates and manages the map controls for the active Website View.
   */
  function initController(host) {
    var siteKey = host.getAttribute('data-gs-map-controls') || '';
    var allowGlobe = host.getAttribute('data-gs-allow-globe') === '1' && siteKey !== 'noglobe';
    var defaultShowAttr = host.getAttribute('data-gs-show-map-default');
    var defaultShowMap = defaultShowAttr !== '0';
    var visStorageKey = 'gs-map-hidden:' + siteKey;
    function readInitialHidden() {
      try {
        var saved = window.localStorage ? window.localStorage.getItem(visStorageKey) : null;
        if (saved === '1') return true;
        if (saved === '0') return false;
      } catch (e) {}
      return !defaultShowMap;
    }
    var assetBase = host.getAttribute('data-gs-globe-assets') || '/modules/custom/gs_web_app/assets/vendor/globe/';

    function cloneTpl(name) {
      var t = host.querySelector('template[data-gs-mlg-tpl="' + name + '"]');
      return t && t.content.firstElementChild ? t.content.firstElementChild.cloneNode(true) : null;
    }

    var state = {
      mounted: false,
      mode: '2d',
      panelOpen: false,
      minimized: false,
      fullscreen: false,
      locked: isPhone(),
      mapHidden: readInitialHidden(),
      expanded: new Set(),
      provider: null,
      toolbar: null,
      mapWrap: null,
      modeSeg: null,
      layersBtn: null,
      visBtn: null,
      mapBody: null,
      lockBtn: null,
      cornerLock: null,
      panel: null,
      minPill: null,
      globeWrap: null,
      globeCtrl: null,
      io: null,
      lockShieldBound: false
    };

    function getProvider() {
      var map = window.GSMapLayersProviders || {};
      if (typeof map[siteKey] === 'function') {
        try {
          var p = map[siteKey]();
          if (p) state.provider = p;
        } catch (e) {
          // Wait until site finishes booting.
        }
      }
      return state.provider;
    }

    function findToolbar(provider) {
      if (provider && typeof provider.getToolbar === 'function') {
        var el = provider.getToolbar();
        if (el) return el;
      }
      return document.querySelector('#workspace .map-tools, #map-section .map-tools, #map-panel .map-toolbar .actions, .map-tools');
    }

    function findMapWrap(provider) {
      if (provider && typeof provider.getMapWrap === 'function') {
        var el = provider.getMapWrap();
        if (el) return el;
      }
      return document.querySelector('#map-wrap, #map-section .map-body, #map-stage, .map-wrap');
    }

    function getGroupsData() {
      var p = getProvider();
      if (p && typeof p.getGroups === 'function') {
        try {
          var g = p.getGroups();
          if (Array.isArray(g) && g.length) return g;
        } catch (e) {}
      }
      return [];
    }

    function getPinsData() {
      var p = getProvider();
      if (p && typeof p.getPins === 'function') {
        try {
          var pins = p.getPins();
          if (Array.isArray(pins) && pins.length) return pins;
        } catch (e) {}
      }
      var map = p && typeof p.getMap === 'function' ? p.getMap() : null;
      return extractLeafletPins(map);
    }

    function applyLeafletLock(map, locked) {
      if (!map) return;
      var handlers = ['dragging', 'touchZoom', 'doubleClickZoom', 'scrollWheelZoom', 'boxZoom'];
      handlers.forEach(function (h) {
        if (!map[h]) return;
        try {
          if (locked && typeof map[h].disable === 'function') map[h].disable();
          else if (!locked && h !== 'scrollWheelZoom' && typeof map[h].enable === 'function') map[h].enable();
        } catch (e) {}
      });
    }

    function updateLockUI() {
      var effectiveLock = isPhone() && state.locked;
      if (state.mapWrap) {
        state.mapWrap.classList.toggle('gs-map-locked', effectiveLock);
        state.mapWrap.setAttribute('data-gs-map-locked', effectiveLock ? 'true' : 'false');
      }
      [state.lockBtn, state.cornerLock].forEach(function (btn) {
        if (!btn) return;
        btn.classList.toggle('is-locked', effectiveLock);
        btn.classList.toggle('is-unlocked', !effectiveLock);
        btn.setAttribute('aria-pressed', effectiveLock ? 'true' : 'false');
        btn.setAttribute('aria-label', effectiveLock ? 'Unlock map to pan and zoom' : 'Lock map so page scrolls normally');
        var ico = btn.querySelector('.gs-mlg-lock-ico');
        var txt = btn.querySelector('.gs-mlg-lock-text');
        if (ico) ico.textContent = effectiveLock ? '🔒' : '🔓';
        if (txt) txt.textContent = effectiveLock ? 'Locked' : 'Unlocked';
      });
      var p = getProvider();
      var map = p && typeof p.getMap === 'function' ? p.getMap() : null;
      if (map) {
        applyLeafletLock(map, effectiveLock);
      }
    }

    function findMapBody(mapWrap) {
      if (!mapWrap) return null;
      return mapWrap.closest('.workspace-body, .map-body, #map-body') || mapWrap;
    }

    function applyMapVisibility(persist) {
      var hidden = Boolean(state.mapHidden);
      if (state.mapBody) {
        state.mapBody.classList.toggle('gs-map-body-collapsed', hidden);
        state.mapBody.setAttribute('data-gs-map-collapsed', hidden ? 'true' : 'false');
      }
      if (state.visBtn) {
        state.visBtn.classList.toggle('is-collapsed', hidden);
        state.visBtn.setAttribute('aria-expanded', hidden ? 'false' : 'true');
        state.visBtn.setAttribute('aria-label', hidden ? 'Show map' : 'Hide map');
        state.visBtn.title = hidden ? 'Show map' : 'Hide map';
        var txt = state.visBtn.querySelector('.gs-mlg-vis-text');
        if (txt) txt.textContent = hidden ? 'Show map' : 'Hide map';
      }
      if (hidden && state.panelOpen) {
        setPanelOpen(false);
      }
      if (!hidden) {
        var p = getProvider();
        var map = p && typeof p.getMap === 'function' ? p.getMap() : null;
        if (map && typeof map.invalidateSize === 'function') {
          setTimeout(function () { try { map.invalidateSize({ animate: false }); } catch (e) {} }, 60);
        }
        if (state.mode === '3d' && state.globeCtrl) {
          setTimeout(function () { state.globeCtrl.redraw(); }, 60);
        }
      }
      if (persist) {
        try {
          if (window.localStorage) window.localStorage.setItem(visStorageKey, hidden ? '1' : '0');
        } catch (e) {}
      }
    }

    function setMapHidden(val, persist) {
      state.mapHidden = Boolean(val);
      applyMapVisibility(persist !== false);
    }

    var playScrollTimer = null;
    var pendingPlayScroll = false;

    function scrollToReopenedMap() {
      if (state.mapHidden) {
        pendingPlayScroll = false;
        return;
      }
      if (!state.mapBody || !state.mapBody.isConnected) mount();
      var body = state.mapBody;
      if (!body || !body.isConnected) return;
      var target = body.closest('#workspace, #map-section, #map-panel') || body;
      pendingPlayScroll = false;
      var phone = isPhone() || (window.GSMobileView && typeof window.GSMobileView.phone === 'function' && window.GSMobileView.phone());
      if (phone) {
        // Phone toolbars can take up most of the screen. Bring the map itself
        // into view when scrolling to the section would leave it below the fold.
        var surfaces = body.querySelectorAll('.leaflet-container, #disc, #sims-map, #map-tiles, #leaflet-map, canvas');
        var surface = null;
        for (var i = 0; i < surfaces.length; i++) {
          var rect = surfaces[i].getBoundingClientRect();
          if (rect.width > 100 && rect.height > 100) { surface = surfaces[i]; break; }
        }
        if (!surface) surface = body;
        var margin = parseFloat(window.getComputedStyle(target).scrollMarginTop);
        if (!isFinite(margin)) margin = 110;
        var offset = surface.getBoundingClientRect().top - target.getBoundingClientRect().top;
        if (margin + offset > window.innerHeight * 0.5) {
          var previous = target.style.getPropertyValue('scroll-margin-top');
          var priority = target.style.getPropertyPriority('scroll-margin-top');
          // Keep a small part of the controls above the map visible.
          target.style.setProperty('scroll-margin-top', (Math.max(80, margin) + 48 - offset) + 'px');
          target.scrollIntoView({ behavior: 'smooth', block: 'start' });
          if (previous) target.style.setProperty('scroll-margin-top', previous, priority);
          else target.style.removeProperty('scroll-margin-top');
          return;
        }
      }
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    // Play in 2D always reveals a hidden map. The Drupal default applies only
    // to the first load; this explicit visitor action becomes the saved choice.
    function reopenForPlay(options) {
      if (!state.mapHidden) return false;
      var current = findMapWrap(getProvider());
      if (current) mount();
      setMapHidden(false, true);
      if (isPhone()) {
        if (window.GSMobileView && typeof window.GSMobileView.show === 'function') {
          try { window.GSMobileView.show(); } catch (e) {}
        }
        setLocked(true);
      } else if (window.GSMobileView && window.GSMobileView.phone && window.GSMobileView.phone()) {
        window.GSMobileView.show();
      }
      if (state.mode !== '2d') setMode('2d');
      pendingPlayScroll = true;
      clearTimeout(playScrollTimer);
      if (!(options && options.deferScroll)) {
        // Let the card handler close any detail popup and finish rendering.
        playScrollTimer = setTimeout(scrollToReopenedMap, 80);
      }
      return true;
    }

    function finishPlayScroll() {
      if (!pendingPlayScroll) return;
      clearTimeout(playScrollTimer);
      playScrollTimer = setTimeout(scrollToReopenedMap, 80);
    }

    function setLocked(val) {
      state.locked = Boolean(val);
      updateLockUI();
    }

    function setMode(nextMode) {
      if (nextMode === '3d' && !allowGlobe) return;
      state.mode = nextMode === '3d' ? '3d' : '2d';
      if (state.modeSeg) {
        state.modeSeg.querySelectorAll('[data-gs-mode]').forEach(function (btn) {
          var active = btn.getAttribute('data-gs-mode') === state.mode;
          btn.classList.toggle('is-active', active);
          btn.setAttribute('aria-pressed', active ? 'true' : 'false');
        });
      }
      if (state.globeCtrl) {
        if (state.mode === '3d') state.globeCtrl.show();
        else state.globeCtrl.hide();
      }
      if (state.mapWrap) {
        state.mapWrap.setAttribute('data-gs-map-mode', state.mode);
      }
    }

    function setPanelOpen(open) {
      state.panelOpen = Boolean(open);
      if (state.panelOpen) state.minimized = false;
      if (state.panel) state.panel.hidden = !state.panelOpen;
      if (state.minPill) state.minPill.hidden = !state.minimized;
      if (state.layersBtn) {
        state.layersBtn.setAttribute('aria-expanded', state.panelOpen ? 'true' : 'false');
      }
      if (state.panelOpen) {
        renderList();
        if (!isPhone() && state.panel) {
          var rect = state.panel.getBoundingClientRect();
          if (rect.top < 88) {
            window.scrollBy({ top: rect.top - 104, behavior: 'auto' });
          }
        }
      }
    }

    function minimizePanel() {
      state.panelOpen = false;
      state.minimized = true;
      state.fullscreen = false;
      if (state.panel) {
        state.panel.hidden = true;
        state.panel.classList.remove('is-fullscreen');
      }
      if (state.minPill) state.minPill.hidden = false;
      if (state.layersBtn) state.layersBtn.setAttribute('aria-expanded', 'false');
    }

    function toggleFullscreen() {
      state.fullscreen = !state.fullscreen;
      if (state.panel) {
        state.panel.classList.toggle('is-fullscreen', state.fullscreen);
        var btn = state.panel.querySelector('[data-gs-panel-action="fullscreen"]');
        if (btn) btn.setAttribute('aria-pressed', state.fullscreen ? 'true' : 'false');
      }
    }

    function renderList() {
      var groups = getGroupsData();
      var seenTotal = new Set();
      var seenActive = new Set();
      var activePlaces = 0;

      groups.forEach(function (g) {
        (g.layers || []).forEach(function (l) {
          var lid = String(l.id);
          seenTotal.add(lid);
          if (l.active && !seenActive.has(lid)) {
            seenActive.add(lid);
            if (typeof l.count === 'number' && l.count > 0) activePlaces += l.count;
          }
        });
      });
      var totalLayers = seenTotal.size;
      var activeLayers = seenActive.size;

      if (state.layersBtn) {
        var cEl = state.layersBtn.querySelector('[data-gs-layers-count]');
        if (cEl) cEl.textContent = String(activeLayers);
        state.layersBtn.classList.toggle('has-active', activeLayers > 0);
      }
      if (state.minPill) {
        var mcEl = state.minPill.querySelector('[data-gs-min-count]');
        if (mcEl) mcEl.textContent = String(activeLayers);
      }

      if (state.mode === '3d' && state.globeCtrl) {
        state.globeCtrl.redraw();
      }

      if (!state.panel || state.panel.hidden) return;

      var listEl = state.panel.querySelector('[data-gs-layer-list]');
      var searchInput = state.panel.querySelector('[data-gs-layer-search]');
      var summaryEl = state.panel.querySelector('[data-gs-layer-summary]');
      if (!listEl) return;

      var q = searchInput ? searchInput.value.trim().toLowerCase() : '';
      var prevScroll = listEl.scrollTop;

      if (!groups.length) {
        listEl.innerHTML = '<div class="gs-mlg-empty">Loading layers…</div>';
      } else {
        if (!state.expanded.size && groups.length) {
          state.expanded.add(String(groups[0].id));
        }
        var html = '';
        groups.forEach(function (g) {
          var gid = String(g.id);
          var gname = g.name || gid;
          var layers = (g.layers || []).filter(function (l) {
            if (!q) return true;
            return (String(l.name || '') + ' ' + gname).toLowerCase().indexOf(q) !== -1;
          });
          if (!layers.length) return;
          var open = Boolean(q) || state.expanded.has(gid);
          var onInGroup = layers.filter(function (l) { return l.active; }).length;
          var countLabel = (onInGroup ? onInGroup + ' on · ' : '') + layers.length + (layers.length === 1 ? ' layer' : ' layers');

          html += '<div class="gs-mlg-group" data-gs-group="' + esc(gid) + '">';
          html += '<button type="button" class="gs-mlg-group-head" data-gs-expand="' + esc(gid) + '" aria-expanded="' + (open ? 'true' : 'false') + '">';
          html += '<span class="gs-mlg-group-caret" aria-hidden="true">' + (open ? '▼' : '▶') + '</span>';
          html += '<span class="gs-mlg-group-name">' + esc(gname) + '</span>';
          html += '<span class="gs-mlg-group-count">' + esc(countLabel) + '</span>';
          html += '</button>';
          html += '<div class="gs-mlg-group-body"' + (open ? '' : ' hidden') + '>';
          layers.forEach(function (l) {
            var color = l.color || hashColor(l.id || l.name);
            var placeText = typeof l.count === 'number' && l.count > 0 ? l.count.toLocaleString() : '';
            html += '<label class="gs-mlg-row' + (l.active ? ' is-on' : '') + '" data-gs-layer-row="' + esc(l.id) + '">';
            html += '<input type="checkbox" data-gs-layer-id="' + esc(l.id) + '"' + (l.active ? ' checked' : '') + '>';
            html += '<span class="gs-mlg-swatch" style="background:' + esc(color) + '"></span>';
            html += '<span class="gs-mlg-row-name">' + esc(l.name) + '</span>';
            if (placeText) {
              html += '<span class="gs-mlg-row-count">' + esc(placeText) + '</span>';
            }
            html += '</label>';
          });
          html += '</div></div>';
        });
        listEl.innerHTML = html || '<div class="gs-mlg-empty">No matching layers</div>';
        listEl.scrollTop = prevScroll;
      }

      if (summaryEl) {
        var sum = activeLayers + ' of ' + totalLayers + ' layers on';
        if (activePlaces > 0) sum += ' · ' + activePlaces.toLocaleString() + ' places';
        summaryEl.textContent = sum;
      }
    }

    function bindResizeHandle(panel) {
      var handle = panel.querySelector('[data-gs-panel-resize]');
      if (!handle) return;
      handle.addEventListener('pointerdown', function (ev) {
        if (isPhone() || state.fullscreen) return;
        ev.preventDefault();
        var startW = panel.offsetWidth;
        var startH = panel.offsetHeight;
        var sx = ev.clientX;
        var sy = ev.clientY;
        function onMove(e) {
          panel.style.width = clamp(startW + (e.clientX - sx), 280, Math.min(760, window.innerWidth - 24)) + 'px';
          panel.style.height = clamp(startH + (e.clientY - sy), 260, Math.min(780, window.innerHeight - 40)) + 'px';
        }
        function onUp() {
          window.removeEventListener('pointermove', onMove);
          window.removeEventListener('pointerup', onUp);
        }
        window.addEventListener('pointermove', onMove);
        window.addEventListener('pointerup', onUp);
      });
    }

    function bindLockShield(mapWrap) {
      if (state.lockShieldBound) return;
      state.lockShieldBound = true;
      // Prevent touch-drag pan on custom canvases (#disc, #sims-map) when locked on phones.
      var blockCanvasDrag = function (ev) {
        if (!isPhone() || !state.locked) return;
        var t = ev.target;
        if (t && (t.id === 'disc' || t.id === 'sims-map')) {
          if (ev.type === 'touchmove' || (ev.type === 'pointermove' && ev.buttons)) {
            ev.stopImmediatePropagation();
          }
        }
      };
      mapWrap.addEventListener('touchmove', blockCanvasDrag, true);
      mapWrap.addEventListener('pointermove', blockCanvasDrag, true);
    }

    function bindAutoRelock(mapWrap) {
      if (state.io) {
        state.io.disconnect();
        state.io = null;
      }
      if (typeof IntersectionObserver !== 'function') return;
      state.io = new IntersectionObserver(function (entries) {
        if (!isPhone() || state.locked) return;
        entries.forEach(function (entry) {
          if (!entry.isIntersecting || entry.intersectionRatio < 0.05) {
            setLocked(true);
          }
        });
      }, { threshold: [0, 0.05] });
      state.io.observe(mapWrap);
    }

    function mount() {
      var p = getProvider();
      var toolbar = findToolbar(p);
      var mapWrap = findMapWrap(p);
      if (!toolbar || !mapWrap) return false;
      if (state.mounted && state.toolbar === toolbar && state.mapWrap === mapWrap && toolbar.isConnected && mapWrap.isConnected) {
        renderList();
        updateLockUI();
        return true;
      }

      // Clean any previous elements if re-mounting (e.g. Bible SPA route change).
      [state.modeSeg, state.layersBtn, state.visBtn, state.lockBtn, state.cornerLock, state.panel, state.minPill, state.globeWrap].forEach(function (el) {
        if (el && el.parentNode) el.parentNode.removeChild(el);
      });

      state.toolbar = toolbar;
      state.mapWrap = mapWrap;
      state.mapBody = findMapBody(mapWrap);
      state.mounted = true;

      if (getComputedStyle(mapWrap).position === 'static') {
        mapWrap.style.position = 'relative';
      }

      // Bring phone map back if #985 GSMobileView hid it (guarded).
      if (isPhone() && window.GSMobileView && typeof window.GSMobileView.show === 'function') {
        try { window.GSMobileView.show(); } catch (e) {}
      }

      var anchorFirst = toolbar.firstChild;
      if (allowGlobe) {
        state.modeSeg = cloneTpl('mode-switch');
        if (state.modeSeg) {
          toolbar.insertBefore(state.modeSeg, anchorFirst);
          state.modeSeg.addEventListener('click', function (ev) {
            var btn = ev.target.closest('[data-gs-mode]');
            if (btn) setMode(btn.getAttribute('data-gs-mode'));
          });
        }
      }

      state.layersBtn = cloneTpl('layers-btn');
      if (state.layersBtn) {
        toolbar.insertBefore(state.layersBtn, anchorFirst);
        state.layersBtn.addEventListener('click', function () {
          setPanelOpen(!state.panelOpen);
        });
      }

      state.visBtn = cloneTpl('map-toggle');
      if (state.visBtn) {
        toolbar.insertBefore(state.visBtn, anchorFirst);
        state.visBtn.addEventListener('click', function () {
          setMapHidden(!state.mapHidden, true);
        });
      }

      state.lockBtn = cloneTpl('lock-btn');
      if (state.lockBtn) {
        toolbar.appendChild(state.lockBtn);
        state.lockBtn.addEventListener('click', function () {
          setLocked(!state.locked);
        });
      }

      state.cornerLock = cloneTpl('corner-lock');
      if (state.cornerLock) {
        mapWrap.appendChild(state.cornerLock);
        state.cornerLock.addEventListener('click', function () {
          setLocked(!state.locked);
        });
      }

      state.panel = cloneTpl('panel');
      if (state.panel) {
        document.body.appendChild(state.panel);
        bindResizeHandle(state.panel);

        state.panel.addEventListener('click', function (ev) {
          var act = ev.target.closest('[data-gs-panel-action]');
          if (act) {
            var name = act.getAttribute('data-gs-panel-action');
            if (name === 'close') setPanelOpen(false);
            else if (name === 'minimize') minimizePanel();
            else if (name === 'fullscreen') toggleFullscreen();
            return;
          }
          var clearBtn = ev.target.closest('[data-gs-layers-clear]');
          if (clearBtn) {
            var prov = getProvider();
            if (prov && typeof prov.clearAll === 'function') prov.clearAll();
            setTimeout(renderList, 30);
            return;
          }
          var exp = ev.target.closest('[data-gs-expand]');
          if (exp) {
            var gid = exp.getAttribute('data-gs-expand');
            if (state.expanded.has(gid)) state.expanded.delete(gid);
            else state.expanded.add(gid);
            renderList();
          }
        });

        state.panel.addEventListener('change', function (ev) {
          var cb = ev.target.closest('input[data-gs-layer-id]');
          if (!cb) return;
          var id = cb.getAttribute('data-gs-layer-id');
          var prov = getProvider();
          if (prov && typeof prov.setLayer === 'function') {
            prov.setLayer(id, cb.checked);
          }
          setTimeout(renderList, 30);
        });

        var searchInput = state.panel.querySelector('[data-gs-layer-search]');
        if (searchInput) {
          searchInput.addEventListener('input', renderList);
        }
      }

      state.minPill = cloneTpl('min-pill');
      if (state.minPill) {
        document.body.appendChild(state.minPill);
        state.minPill.addEventListener('click', function () {
          setPanelOpen(true);
        });
      }

      if (allowGlobe) {
        state.globeWrap = cloneTpl('globe');
        if (state.globeWrap) {
          mapWrap.appendChild(state.globeWrap);
          state.globeCtrl = createGlobeController(
            state.globeWrap,
            assetBase,
            function () { return isPhone() && state.locked; },
            getPinsData
          );
        }
      }

      bindLockShield(mapWrap);
      bindAutoRelock(mapWrap);
      state.locked = isPhone();
      updateLockUI();
      setMode(state.mode);
      applyMapVisibility(false);
      renderList();
      return true;
    }

    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' && state.panelOpen) {
        setPanelOpen(false);
      }
    });

    window.addEventListener('resize', function () {
      updateLockUI();
      if (state.mode === '3d' && state.globeCtrl) state.globeCtrl.redraw();
    });

    // Poll briefly during boot until the site's catalog & map are ready.
    var bootTicks = 0;
    var bootTimer = setInterval(function () {
      bootTicks++;
      var ok = mount();
      if (ok && getGroupsData().length > 0) {
        renderList();
        clearInterval(bootTimer);
      } else if (bootTicks > 60) {
        clearInterval(bootTimer);
      }
    }, 250);

    // Watch for dynamic map creation (e.g. Global Bible History SPA route changes).
    if (typeof MutationObserver === 'function') {
      var mo = new MutationObserver(function () {
        if (!state.mounted || !state.toolbar || !state.toolbar.isConnected) {
          mount();
        }
      });
      mo.observe(document.body, { childList: true, subtree: true });
    }


    // Consistent actions on every study and layer card outside the Bible reader.
    var cardStudyDialog = null, cardStudyReturn = null, cardStudySource = null;
    var CARD_SELECTOR = 'article.card, article.layer-card';

    function cardActionLabel(el) {
      return (el.textContent || '').replace(/\s+/g, ' ').trim();
    }
    function cardPlayback(actions) {
      return Array.from(actions.querySelectorAll('button,a')).find(function (b) {
        return /^(Play in 2D|Run in 2D|Hide from 2D map|View in 2D)$/i.test(cardActionLabel(b));
      }) || null;
    }
    function normalizeCardActions() {
      if (siteKey === 'globalbiblehistory') return;
      document.querySelectorAll(CARD_SELECTOR).forEach(function (card) {
        var actions = card.querySelector('.card-actions, .card-footer');
        if (!actions) return;
        var play = cardPlayback(actions);
        var three = Array.from(actions.querySelectorAll('a')).find(function (a) {
          return /^Open in 3D/i.test(cardActionLabel(a));
        }) || null;
        if (siteKey === 'quietearth' && card.getAttribute('data-card') === 'tools' && !play) {
          var groups = getGroupsData(), available = [];
          groups.forEach(function (g) { (g.layers || []).forEach(function (l) { available.push(l); }); });
          var chosen = available.find(function (l) { return String(l.id) === 'quakes'; }) || available[0];
          if (chosen) {
            play = document.createElement('button');
            play.type = 'button';
            play.className = 'btn primary';
            play.setAttribute('data-card-toggle', String(chosen.id));
            play.textContent = 'Play in 2D';
            actions.prepend(play);
            three = document.createElement('a');
            three.className = 'btn';
            three.href = '/app/globe/?' + new URLSearchParams({ on: String(chosen.id), splash: '0', welcome: '0', sidebar: 'collapsed' }).toString();
            three.textContent = 'Open in 3D';
            play.after(three);
          }
        }
        if (!play && !three) return;
        if (play && cardActionLabel(play) === 'Run in 2D') play.textContent = 'Play in 2D';
        if (!allowGlobe) {
          Array.from(actions.querySelectorAll('a')).forEach(function (a) {
            if (/^Open in 3D/i.test(cardActionLabel(a)) || /\/app\/globe\//.test(a.getAttribute('href') || '')) a.remove();
          });
        }
        var existing = Array.from(actions.querySelectorAll('button,a')).find(function (b) {
          return /^Read study/i.test(cardActionLabel(b));
        });
        if (!existing) {
          existing = document.createElement('button');
          existing.type = 'button';
          existing.className = 'btn gs-card-read';
          existing.setAttribute('data-gs-card-read', '');
          existing.textContent = 'Read study';
          actions.prepend(existing);
        }
      });
    }

    function closeCardStudy() {
      if (!cardStudyDialog) return;
      cardStudyDialog.hidden = true;
      if (cardStudyReturn && cardStudyReturn.isConnected) cardStudyReturn.focus({ preventScroll: true });
    }
    function openCardStudy(card, trigger) {
      var native = card.querySelector('[data-ha-open], [data-layer-read], [data-read], [data-open], [data-history]');
      if (native) {
        if (siteKey === 'globalhistory' || siteKey === 'globalwarhistory' || siteKey === 'sdr_mesh') {
          native.click();
          return;
        }
      }
      if (!cardStudyDialog) {
        cardStudyDialog = cloneTpl('card-study');
        if (!cardStudyDialog) return;
        document.body.appendChild(cardStudyDialog);
        cardStudyDialog.addEventListener('click', function (ev) {
          var c = ev.target.closest('[data-gs-study]');
          if (!c) return;
          var action = c.getAttribute('data-gs-study');
          var body = cardStudyDialog.querySelector('.gs-card-study-body');
          if (action === 'close') closeCardStudy();
          else if (action === 'fullscreen') {
            cardStudyDialog.classList.remove('is-minimized');
            body.hidden = false;
            var full = cardStudyDialog.classList.toggle('is-fullscreen');
            c.setAttribute('aria-pressed', String(full));
          } else if (action === 'minimize') {
            var mini = cardStudyDialog.classList.toggle('is-minimized');
            if (mini) cardStudyDialog.classList.remove('is-fullscreen');
            body.hidden = mini;
            c.setAttribute('aria-expanded', String(!mini));
            c.setAttribute('aria-label', mini ? 'Restore study' : 'Minimize');
          } else if (action === 'play' || action === 'globe') {
            var source = cardStudySource;
            closeCardStudy();
            if (!source) return;
            var box = source.querySelector('.card-actions, .card-footer');
            if (!box) return;
            var target = action === 'play' ? cardPlayback(box) : Array.from(box.querySelectorAll('a')).find(function (a) { return /^Open in 3D/i.test(cardActionLabel(a)); });
            if (target) {
              if (action === 'play' && /^Hide from 2D map$/i.test(cardActionLabel(target))) {
                reopenForPlay();
                var wrap = findMapWrap(getProvider());
                if (wrap) wrap.scrollIntoView({ behavior: 'smooth', block: 'start' });
              } else target.click();
            }
          }
        });
        cardStudyDialog.addEventListener('keydown', function (ev) {
          if (ev.key === 'Escape') { ev.stopPropagation(); closeCardStudy(); }
        });
      }
      cardStudySource = card;
      cardStudyReturn = trigger;
      var heading = card.querySelector('h1,h2,h3,h4');
      cardStudyDialog.querySelector('#gs-card-study-title').textContent = heading ? heading.textContent.trim() : 'Study';
      var body = cardStudyDialog.querySelector('.gs-card-study-body');
      body.replaceChildren();
      var image = card.querySelector('img');
      if (image && image.getAttribute('src')) {
        var img = document.createElement('img');
        img.addEventListener('error', function () { img.hidden = true; });
      img.src = image.currentSrc || image.src;
        img.alt = image.alt || '';
        body.appendChild(img);
      }
      card.querySelectorAll('.card-body p, .card-body > div:not(.card-actions):not(.card-heading)').forEach(function (p) {
        if (!p.textContent.trim()) return;
        var copy = document.createElement('p');
        copy.textContent = p.textContent.replace(/\s+/g, ' ').trim();
        body.appendChild(copy);
      });
      var category = card.querySelector('[data-category]');
      if (category) {
        var cid = category.getAttribute('data-category');
        var group = getGroupsData().find(function (g) { return String(g.id) === cid; });
        if (group && group.layers && group.layers.length) {
          var list = document.createElement('ul');
          group.layers.forEach(function (l) {
            var li = document.createElement('li');
            li.textContent = l.name || String(l.id);
            list.appendChild(li);
          });
          body.appendChild(list);
        }
      }
      var globeButton = cardStudyDialog.querySelector('[data-gs-study="globe"]');
      globeButton.hidden = !allowGlobe;
      cardStudyDialog.classList.remove('is-fullscreen', 'is-minimized');
      body.hidden = false;
      cardStudyDialog.querySelector('[data-gs-study="fullscreen"]').setAttribute('aria-pressed', 'false');
      cardStudyDialog.querySelector('[data-gs-study="minimize"]').setAttribute('aria-expanded', 'true');
      cardStudyDialog.querySelector('[data-gs-study="minimize"]').setAttribute('aria-label', 'Minimize');
      var container = document.fullscreenElement || document.body;
      if (container === document.documentElement) container = document.body;
      if (cardStudyDialog.parentNode !== container) container.appendChild(cardStudyDialog);
      cardStudyDialog.hidden = false;
      cardStudyDialog.querySelector('[data-gs-study="close"]').focus({ preventScroll: true });
    }

    if (siteKey !== 'globalbiblehistory') {
      document.addEventListener('click', function (ev) {
        var b = ev.target.closest && ev.target.closest('[data-gs-card-read]');
        if (!b) return;
        var card = b.closest(CARD_SELECTOR);
        if (!card) return;
        ev.preventDefault();
        ev.stopPropagation();
        openCardStudy(card, b);
      }, true);
      var cardFrame = 0;
      var cardObserver = new MutationObserver(function (records) {
        if (cardFrame) return;
        var relevant = records.some(function (r) {
          return r.addedNodes && Array.from(r.addedNodes).some(function (n) {
            return n.nodeType === 1 && (n.matches(CARD_SELECTOR + ', .card-actions, .card-footer') || n.querySelector(CARD_SELECTOR));
          });
        });
        if (!relevant) return;
        cardFrame = requestAnimationFrame(function () {
          cardFrame = 0;
          normalizeCardActions();
        });
      });
      cardObserver.observe(document.body, { childList: true, subtree: true });
      normalizeCardActions();
    }

    window.GSMapControls = {
      mount: mount,
      refresh: function () {
        if (!state.mounted || !state.toolbar || !state.toolbar.isConnected) mount();
        renderList();
        updateLockUI();
      },
      setMode: setMode,
      setLocked: setLocked,
      setMapHidden: setMapHidden,
      reopenForPlay: reopenForPlay,
      finishPlayScroll: finishPlayScroll,
      scrollToReopenedMap: scrollToReopenedMap,
      isMapHidden: function () { return Boolean(state.mapHidden); },
      isLocked: function () { return isPhone() && state.locked; },
      openPanel: function () { setPanelOpen(true); },
      closePanel: function () { setPanelOpen(false); },
      getState: function () {
        return {
          siteKey: siteKey,
          allowGlobe: allowGlobe,
          mode: state.mode,
          panelOpen: state.panelOpen,
          minimized: state.minimized,
          fullscreen: state.fullscreen,
          locked: isPhone() && state.locked,
          mapHidden: Boolean(state.mapHidden),
          showMapOnFirstOpen: defaultShowMap
        };
      }
    };

    mount();
  }

  Drupal.behaviors.gsMapLayersGlobe = {
    attach: function (context) {
      once('gs-map-layers-globe', '[data-gs-map-controls]', context).forEach(initController);
    }
  };
})(Drupal, once);
