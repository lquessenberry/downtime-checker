/**
 * @file
 * gs_preview: the app in a frame next to the edit form (or on its own page).
 *
 * - Loads the app as <appUrl>?preview=1#gs-preview=<token>. The token sits in
 *   the fragment, so it is never sent to a server or written to a log, and
 *   the app removes it from its address bar at once.
 * - Live: as the editor types, the edited item's values go to the frame with
 *   postMessage (debounced, target origin = the app origin only). The app
 *   applies what it can without reloading and says what waits for a reload.
 * - Saved: the app frame polls the CMS save counter and re-reads the draft
 *   catalog when anything is saved.
 * - Messages from the frame are accepted only from the app origin and only
 *   from this pane's frame or the tab it opened.
 */
(function (Drupal, drupalSettings, once) {
  'use strict';

  var DEVICES = {
    desktop: { w: 1280, h: 800 },
    tablet: { w: 820, h: 1180 },
    phone: { w: 390, h: 844 },
  };
  var STORE = 'gs-preview-pane';
  var DEBOUNCE_MS = 250;
  // Only these values leave the form, and only to the app frame.
  var FIELDS = {
    'title[0][value]': 'title',
    'name[0][value]': 'title',
    'field_machine_name[0][value]': 'machine_name',
    'field_color[0][value]': 'color',
    'field_swatch[0][value]': 'swatch',
    'field_description[0][value]': 'description',
    'description[0][value]': 'description',
    'field_weight[0][value]': 'weight',
    'weight[0][value]': 'weight',
    'field_subgroup[0][value]': 'subgroup',
    'field_credit[0][value]': 'credit',
    'field_legend[0][value]': 'legend',
    'field_caveat[0][value]': 'caveat',
    'field_ui_text[0][value]': 'ui_text',
    'field_enabled[value]': 'enabled',
    'status[value]': 'published',
  };

  function prefs() {
    try { return JSON.parse(window.localStorage.getItem(STORE) || '{}') || {}; } catch (e) { return {}; }
  }
  function savePrefs(p) {
    try { window.localStorage.setItem(STORE, JSON.stringify(p)); } catch (e) { /* private mode */ }
  }

  function fieldValues(form) {
    var out = {};
    if (!form) return out;
    Object.keys(FIELDS).forEach(function (name) {
      var el = form.elements.namedItem(name);
      if (!el || typeof el.length === 'number' && !el.tagName) el = el && el[0];
      if (!el || !el.tagName) return;
      var v;
      if (el.type === 'checkbox') v = !!el.checked;
      else if (el.type === 'number') v = el.value === '' ? null : Number(el.value);
      else v = String(el.value || '');
      if (typeof v === 'string' && v.length > 4000) v = v.slice(0, 4000);
      out[FIELDS[name]] = v;
    });
    return out;
  }

  function Pane(root, settings) {
    this.root = root;
    this.s = settings;
    this.mode = root.getAttribute('data-gs-preview-mode') || 'form';
    this.frame = root.querySelector('[data-gs-preview-frame]');
    this.device = root.querySelector('[data-gs-preview-device]');
    this.stage = root.querySelector('[data-gs-preview-stage]');
    this.status = root.querySelector('[data-gs-preview-status]');
    this.live = root.querySelector('[data-gs-preview-live]');
    this.drafts = root.querySelector('[data-gs-preview-drafts]');
    this.form = this.mode === 'form' ? root.closest('form') : null;
    // Pages that are not a Drupal form (the Next.js panels, WOR-34) wrap the
    // pane in [data-gs-preview-host] and send values as a
    // "gs-preview:values" DOM event instead of form fields.
    this.host = this.form || (this.mode === 'form' ? root.closest('[data-gs-preview-host]') : null);
    this.ext = null;
    this.toggles = this.host ? this.host.querySelectorAll('[data-gs-preview-toggle]') : [];
    this.popup = null;
    this.ready = false;
    this.token = settings.token;
    this.expires = settings.expires;
    this.timer = 0;
    this.lastApplied = null;
    this.bind();
  }

  Pane.prototype.say = function (msg, kind) {
    if (!this.status) return;
    this.status.textContent = msg;
    this.status.setAttribute('data-kind', kind || 'info');
  };

  Pane.prototype.url = function (withToken) {
    // welcome=0: skip the first-visit layer picker so the globe shows at once.
    var u = this.s.appUrl + '?preview=1&welcome=0' + (this.drafts && !this.drafts.checked ? '&drafts=0' : '');
    return withToken ? u + '#gs-preview=' + encodeURIComponent(this.token) : u;
  };

  Pane.prototype.load = function () {
    this.ready = false;
    this.say(Drupal.t('Loading the app…'));
    // A fresh query value forces a real load (a new fragment alone would not).
    this.loads = (this.loads || 0) + 1;
    this.frame.src = this.url(false) + '&load=' + this.loads + '#gs-preview=' + encodeURIComponent(this.token);
    this.root.setAttribute('data-loaded', 'true');
  };

  Pane.prototype.isOpen = function () {
    return this.mode === 'page' || !this.root.hidden;
  };

  Pane.prototype.open = function (focus) {
    if (this.mode !== 'form') return;
    this.root.hidden = false;
    document.documentElement.classList.add('gs-preview-open');
    Array.prototype.forEach.call(this.toggles, function (t) { t.setAttribute('aria-expanded', 'true'); });
    var p = prefs(); p.open = true; savePrefs(p);
    if (!this.root.hasAttribute('data-loaded')) this.load();
    this.fit();
    if (focus) {
      var first = this.root.querySelector('[data-gs-device][aria-pressed="true"]');
      if (first) first.focus();
    }
  };

  Pane.prototype.close = function () {
    if (this.mode !== 'form') return;
    this.root.hidden = true;
    document.documentElement.classList.remove('gs-preview-open');
    Array.prototype.forEach.call(this.toggles, function (t) { t.setAttribute('aria-expanded', 'false'); });
    var p = prefs(); p.open = false; savePrefs(p);
  };

  Pane.prototype.setDevice = function (name) {
    if (!DEVICES[name]) name = 'desktop';
    this.device.setAttribute('data-device', name);
    Array.prototype.forEach.call(this.root.querySelectorAll('[data-gs-device]'), function (b) {
      b.setAttribute('aria-pressed', b.getAttribute('data-gs-device') === name ? 'true' : 'false');
    });
    var p = prefs(); p.device = name; savePrefs(p);
    this.fit();
  };

  // Device frames render at their real size and are scaled to fit the stage.
  // Desktop fills the stage when the stage is at least desktop-wide.
  Pane.prototype.fit = function () {
    if (!this.isOpen()) return;
    var name = this.device.getAttribute('data-device') || 'desktop';
    var d = DEVICES[name];
    var sw = this.stage.clientWidth, sh = this.stage.clientHeight;
    if (!sw || !sh) return;
    var w = d.w, h = d.h;
    if (name === 'desktop' && sw >= 1000) { w = sw; h = sh; }
    var scale = Math.min(1, sw / w, name === 'desktop' ? 1 : sh / h);
    if (name === 'desktop' && sw < 1000) h = Math.round(sh / scale);
    this.device.style.width = w + 'px';
    this.device.style.height = h + 'px';
    this.device.style.transform = scale < 1 ? 'scale(' + scale.toFixed(4) + ')' : '';
    this.device.setAttribute('data-scale', scale.toFixed(2));
  };

  Pane.prototype.targets = function () {
    var t = [];
    if (this.frame && this.frame.contentWindow) t.push(this.frame.contentWindow);
    if (this.popup && !this.popup.closed) t.push(this.popup);
    return t;
  };

  Pane.prototype.post = function (msg) {
    var origin = this.s.appOrigin;
    msg.v = 1;
    this.targets().forEach(function (w) {
      try { w.postMessage(msg, origin); } catch (e) { /* frame navigating */ }
    });
  };

  Pane.prototype.entityMessage = function (type) {
    return {
      type: type,
      entity: this.s.entity || null,
      values: (!this.live || this.live.checked) ? (this.form ? fieldValues(this.form) : (this.ext || {})) : {},
    };
  };

  Pane.prototype.sendValues = function () {
    if ((!this.form && !this.ext) || (this.live && !this.live.checked)) return;
    this.post(this.entityMessage('gs-preview:patch'));
  };

  Pane.prototype.refreshToken = function () {
    var self = this;
    return fetch(Drupal.url('session/token'), { credentials: 'same-origin' })
      .then(function (r) { return r.text(); })
      .then(function (csrf) {
        return fetch(self.s.tokenUrl, { method: 'POST', credentials: 'same-origin', headers: { 'X-CSRF-Token': csrf } });
      })
      .then(function (r) {
        if (!r.ok) throw new Error('token ' + r.status);
        return r.json();
      })
      .then(function (t) {
        self.token = t.token;
        self.expires = t.expires;
        self.post({ type: 'gs-preview:token', token: t.token, expires: t.expires });
        self.schedule();
        return t;
      })
      .catch(function () {
        self.say(Drupal.t('Could not renew the preview. Reload this page to keep previewing.'), 'error');
      });
  };

  // Renew two minutes before expiry (or at half-life for short tokens).
  Pane.prototype.schedule = function () {
    clearTimeout(this.timer);
    var left = this.expires * 1000 - Date.now();
    var lead = Math.min(120000, Math.max(5000, left / 2));
    var self = this;
    this.timer = setTimeout(function () { self.refreshToken(); }, Math.max(1000, left - lead));
  };

  Pane.prototype.onMessage = function (e) {
    if (e.origin !== this.s.appOrigin) return;
    var fromFrame = this.frame && e.source === this.frame.contentWindow;
    var fromPopup = this.popup && e.source === this.popup;
    if (!fromFrame && !fromPopup) return;
    var m = e.data;
    if (!m || typeof m !== 'object' || m.v !== 1 || typeof m.type !== 'string') return;
    switch (m.type) {
      case 'gs-preview:ready':
        this.ready = true;
        // Always replace what an earlier form left in the frame.
        var reset = this.entityMessage('gs-preview:reset');
        reset.pollMs = this.s.pollMs;
        this.post(reset);
        this.say(Drupal.t('Connected. Changes you save appear in a few seconds.'), 'ok');
        break;
      case 'gs-preview:applied':
        this.lastApplied = m;
        this.root.setAttribute('data-preview-rev', String(m.rev || ''));
        this.say(this.describe(m), m.reloading ? 'info' : 'ok');
        break;
      case 'gs-preview:expired':
        this.say(Drupal.t('Renewing the preview…'));
        this.refreshToken();
        break;
      case 'gs-preview:error':
        this.say(Drupal.t('The app could not read the preview: @why', { '@why': String(m.error || 'unknown').slice(0, 80) }), 'error');
        break;
    }
  };

  Pane.prototype.describe = function (m) {
    var parts = [];
    var time = new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', second: '2-digit' });
    if (m.reloading) return Drupal.t('Saved changes need a fresh app load. Reloading…');
    if (m.live && m.live.length) parts.push(Drupal.t('Live: @f.', { '@f': m.live.join(', ') }));
    if (m.deferred && m.deferred.length) parts.push(Drupal.t('After Save or Reload: @f.', { '@f': m.deferred.join(', ') }));
    if (m.unwired) parts.push(Drupal.t('The app does not read this item live yet; it shows after Save.'));
    if (!parts.length) parts.push(Drupal.t('Up to date with saved data.'));
    return parts.join(' ') + ' ' + Drupal.t('(@t)', { '@t': time });
  };

  Pane.prototype.bind = function () {
    var self = this;
    var p = prefs();
    this.setDevice(p.device || 'desktop');
    if (this.mode === 'form') {
      var w = Number(p.width);
      if (w >= 320) document.documentElement.style.setProperty('--gs-preview-w', w + 'px');
    }

    window.addEventListener('message', function (e) { self.onMessage(e); });

    this.root.addEventListener('click', function (e) {
      var t = e.target.closest('button, a');
      if (!t || !self.root.contains(t)) return;
      if (t.hasAttribute('data-gs-device')) self.setDevice(t.getAttribute('data-gs-device'));
      else if (t.hasAttribute('data-gs-preview-reload')) self.load();
      else if (t.hasAttribute('data-gs-preview-close')) {
        self.close();
        if (self.toggles[0]) self.toggles[0].focus();
      }
      else if (t.hasAttribute('data-gs-preview-open')) {
        e.preventDefault();
        // Keep the opener so live values reach the new tab too.
        self.popup = window.open(self.url(true), '_blank');
      }
    });
    if (this.drafts) this.drafts.addEventListener('change', function () { self.load(); });
    if (this.live) this.live.addEventListener('change', function () { self.post(self.entityMessage('gs-preview:reset')); });

    Array.prototype.forEach.call(this.toggles, function (t) {
      t.addEventListener('click', function () { if (self.root.hidden) self.open(true); else self.close(); });
    });

    if (this.form) {
      var tm = 0;
      var onEdit = function () {
        clearTimeout(tm);
        tm = setTimeout(function () { self.sendValues(); }, DEBOUNCE_MS);
      };
      this.form.addEventListener('input', onEdit);
      this.form.addEventListener('change', onEdit);
    }
    else if (this.host) {
      document.addEventListener('gs-preview:values', function (e) {
        var d = e.detail && e.detail.values;
        if (!d || typeof d !== 'object') return;
        self.ext = d;
        clearTimeout(self.extTimer);
        self.extTimer = setTimeout(function () { self.sendValues(); }, DEBOUNCE_MS);
      });
    }

    document.addEventListener('keydown', function (e) {
      if (self.mode !== 'form' || !e.altKey || e.ctrlKey || e.metaKey) return;
      if ((e.key || '').toLowerCase() === 'p' || e.code === 'KeyP') {
        e.preventDefault();
        if (self.root.hidden) self.open(true); else self.close();
      }
    });

    // Drag (or arrow keys on) the handle to resize the side pane.
    var handle = this.root.querySelector('[data-gs-preview-handle]');
    if (handle) {
      var setW = function (px) {
        var max = Math.max(360, window.innerWidth * 0.72);
        px = Math.round(Math.min(max, Math.max(320, px)));
        document.documentElement.style.setProperty('--gs-preview-w', px + 'px');
        var q = prefs(); q.width = px; savePrefs(q);
        self.fit();
      };
      handle.addEventListener('pointerdown', function (e) {
        handle.setPointerCapture(e.pointerId);
        self.root.classList.add('is-resizing');
        var move = function (ev) { setW(window.innerWidth - ev.clientX); };
        var up = function () {
          self.root.classList.remove('is-resizing');
          handle.removeEventListener('pointermove', move);
          handle.removeEventListener('pointerup', up);
        };
        handle.addEventListener('pointermove', move);
        handle.addEventListener('pointerup', up);
      });
      handle.addEventListener('keydown', function (e) {
        var cur = self.root.getBoundingClientRect().width;
        if (e.key === 'ArrowLeft') { e.preventDefault(); setW(cur + 40); }
        if (e.key === 'ArrowRight') { e.preventDefault(); setW(cur - 40); }
      });
    }

    if (typeof ResizeObserver === 'function') new ResizeObserver(function () { self.fit(); }).observe(this.stage);
    else window.addEventListener('resize', function () { self.fit(); });

    this.schedule();
    // The page view is always open; forms reopen if the editor left it open,
    // but only as a side pane: on narrow screens the pane is a full-screen
    // sheet, so it waits for the button instead of covering the form.
    var q = new URLSearchParams(window.location.search);
    var wide = !window.matchMedia || window.matchMedia('(min-width: 64rem)').matches;
    if (this.mode === 'page') this.load();
    else if ((p.open && wide) || q.get('preview') === '1') this.open(false);
  };

  Drupal.behaviors.gsPreviewPane = {
    attach: function (context) {
      var settings = drupalSettings.gsPreview;
      if (!settings || !settings.appUrl) return;
      once('gs-preview', '[data-gs-preview]', context).forEach(function (el) {
        el.gsPreview = new Pane(el, settings);
      });
    },
  };
})(Drupal, drupalSettings, once);
