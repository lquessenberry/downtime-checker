/**
 * @file
 * gs_admin_ux touch gestures for the gs_admin theme, on plain Pointer Events.
 *
 * One dispatcher owns every touch so gestures never fight each other:
 * - Edge swipe from the left opens the nav drawer; swiping it left closes it.
 * - Horizontal swipe on the page moves to the previous / next primary tab.
 * - Horizontal swipe on a list card reveals its row actions.
 * - Pulling down at the top of a list page refreshes it.
 * - Long-pressing a list card toggles its bulk-select checkbox.
 *
 * Every gesture has a non-gesture twin (WCAG 2.5.1): the menu button, the
 * visible tabs, the per-row "Actions" button, the Refresh button, and the
 * card's own checkbox.
 * Mouse input is ignored. Form fields, editors, tabledrag, dialogs, the media
 * library, contextual links and horizontally scrollable areas are left alone.
 */
((Drupal, once, gs) => {
  if (!gs || !window.PointerEvent) {
    return;
  }

  // Cards are a container-query layout (gs_admin tables.css), so ask the row
  // how it is laid out instead of the viewport.
  const isCard = (row) => !!row && getComputedStyle(row).display === 'block';
  const LONG_PRESS_MS = 500;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const isRtl = () => document.documentElement.dir === 'rtl';

  // Never touched: editors, drag handles, dialogs, media library, etc.
  const IGNORE = [
    'textarea',
    '[contenteditable]:not([contenteditable="false"])',
    '.ck',
    '.ck-editor',
    '.tabledrag-handle',
    'tr.drag',
    '.ui-dialog',
    '.ui-widget-overlay',
    '.media-library-wrapper',
    '.media-library-widget',
    '.js-media-library-item',
    '.ui-autocomplete',
    '[data-gs-no-gesture]',
    'video',
    'audio',
  ].join(',');

  // Form controls keep horizontal drags (text selection, sliders), but an
  // edge swipe or a pull may start on them: touch adjustment often snaps a
  // finger near the edge or the top onto the closest control.
  const SOFT_IGNORE = ['input', 'select', 'option', '.contextual', '.dropbutton-wrapper.open'].join(',');

  let state = null;
  let suppressClickUntil = 0;

  const drawer = () => Drupal.gsAdmin && Drupal.gsAdmin.drawer;

  /**
   * True when the element (or an ancestor below main) scrolls sideways, so
   * horizontal moves belong to that scroller, not to us.
   */
  function inHorizontalScroller(el, stop) {
    for (let n = el; n && n !== stop && n !== document.body; n = n.parentElement) {
      if (n.scrollWidth > n.clientWidth + 1) {
        const ox = getComputedStyle(n).overflowX;
        if (ox === 'auto' || ox === 'scroll') {
          return true;
        }
      }
    }
    return false;
  }

  function primaryTabs() {
    const links = Array.from(document.querySelectorAll('[data-gs-tabs="primary"] a[href]'));
    const active = links.findIndex((a) => a.getAttribute('aria-current') === 'page' || a.closest('.is-active'));
    return { links, active };
  }

  function pullZone() {
    return document.querySelector('.gs-pull-zone');
  }

  function atTop() {
    return (window.scrollY || document.documentElement.scrollTop) <= 0;
  }

  // ---------------------------------------------------------------- hints

  let hint = null;
  function showHint(text, side) {
    if (!hint) {
      hint = document.createElement('div');
      hint.className = 'gs-swipe-hint';
      hint.setAttribute('aria-hidden', 'true');
      document.body.appendChild(hint);
    }
    hint.textContent = text;
    hint.dataset.side = side;
    hint.classList.add('is-visible');
  }
  function hideHint() {
    hint?.classList.remove('is-visible');
  }

  let pullEl = null;
  function pullIndicator() {
    if (!pullEl) {
      pullEl = document.createElement('div');
      pullEl.className = 'gs-pull';
      pullEl.setAttribute('aria-hidden', 'true');
      pullEl.innerHTML = '<span class="gs-pull__icon"></span><span class="gs-pull__text"></span>';
      document.body.appendChild(pullEl);
    }
    return pullEl;
  }

  // ------------------------------------------------------------- refresh

  /**
   * Refreshes the list: an AJAX view refreshes in place, anything else reloads.
   */
  function refresh() {
    const event = new CustomEvent('gs:refresh', { cancelable: true, bubbles: true });
    if (!document.dispatchEvent(event)) {
      return;
    }
    Drupal.announce(Drupal.t('Refreshing list'));
    const view = document.querySelector('.gs-content [class*="js-view-dom-id-"]');
    const domId = view && (view.className.match(/js-view-dom-id-(\S+)/) || [])[1];
    if (domId && Drupal.views && Drupal.views.instances && Drupal.views.instances[`views_dom_id:${domId}`] && window.jQuery) {
      window.jQuery(view).trigger('RefreshView');
      window.setTimeout(resetPull, 600);
      return;
    }
    window.location.reload();
  }

  function resetPull() {
    if (pullEl) {
      pullEl.classList.remove('is-ready', 'is-refreshing', 'is-pulling');
      pullEl.style.removeProperty('--gs-pull');
    }
  }

  // ---------------------------------------------------------- swipe rows

  function closeRows(except) {
    document.querySelectorAll('tr.gs-swipe-row.is-revealed').forEach((row) => {
      if (row !== except) {
        setRow(row, false);
      }
    });
  }

  function setRow(row, open) {
    row.classList.toggle('is-revealed', open);
    row.style.removeProperty('--gs-swipe-x');
    const btn = row.querySelector('.gs-row-actions__toggle');
    btn?.setAttribute('aria-expanded', open ? 'true' : 'false');
  }

  function trayWidth(row) {
    const tray = row.querySelector('.gs-row-actions');
    const w = tray ? tray.getBoundingClientRect().width : 0;
    return w || 160;
  }

  // ------------------------------------------------------------ pointers

  function onDown(event) {
    if (event.pointerType === 'mouse' || !event.isPrimary || state) {
      return;
    }
    const t = event.target;
    if (!(t instanceof Element) || t.closest(IGNORE)) {
      return;
    }
    const d = drawer();
    const modal = d && d.isModal();
    const drawerOpen = d && d.isOpen();
    const root = t.closest('[data-gs-gesture-root]');
    let row = t.closest('tr.gs-swipe-row');
    if (row && !isCard(row)) {
      row = null;
    }
    if (row && (row.classList.contains('draggable') || row.closest('table')?.querySelector('.tabledrag-handle'))) {
      row = null;
    }
    const edge = modal && !drawerOpen && gs.isEdgeStart(event.clientX, window.innerWidth, {}, isRtl());
    const inDrawer = modal && drawerOpen && (d.el.contains(t) || t.closest('[data-gs-drawer-backdrop]'));
    if (!edge && !inDrawer && !row && !root) {
      return;
    }
    state = {
      id: event.pointerId,
      x0: event.clientX,
      y0: event.clientY,
      t0: event.timeStamp,
      lastX: event.clientX,
      lastT: event.timeStamp,
      vx: 0,
      axis: null,
      mode: null,
      edge,
      inDrawer,
      row,
      root,
      target: t,
      soft: !!t.closest(SOFT_IGNORE),
    };
    // Long-press selects a card (not on its checkbox, buttons or open tray).
    if (row && !t.closest('input, select, button, label, .gs-row-actions')) {
      const s = state;
      s.pressTimer = window.setTimeout(() => longPress(s), LONG_PRESS_MS);
    }
  }

  function clearPress(s) {
    if (s && s.pressTimer) {
      window.clearTimeout(s.pressTimer);
      s.pressTimer = null;
    }
  }

  /** Toggles the card's bulk-select checkbox after a still, long press. */
  function longPress(s) {
    s.pressTimer = null;
    if (state !== s || s.axis || s.mode) {
      return;
    }
    const box = s.row.querySelector(':scope > td input[type="checkbox"]');
    if (!box || box.disabled) {
      return;
    }
    s.mode = 'press';
    box.click();
    if (navigator.vibrate) {
      try {
        navigator.vibrate(12);
      } catch (e) {
        // Vibration is optional.
      }
    }
  }

  function engage(dx, dy) {
    const s = state;
    const d = drawer();
    if (s.axis === 'x') {
      const rtl = isRtl();
      const opening = rtl ? dx < 0 : dx > 0;
      if (s.edge && opening) {
        s.mode = 'drawer';
        s.fromOpen = false;
        s.width = d.el.getBoundingClientRect().width;
        d.el.classList.add('is-dragging');
        return;
      }
      if (s.inDrawer && !opening) {
        s.mode = 'drawer';
        s.fromOpen = true;
        s.width = d.el.getBoundingClientRect().width;
        d.el.classList.add('is-dragging');
        return;
      }
      if (s.row && !s.soft) {
        s.mode = 'row';
        s.trayW = trayWidth(s.row);
        s.start = s.row.classList.contains('is-revealed') ? -s.trayW : 0;
        s.row.style.setProperty('--gs-tray-w', `${s.trayW}px`);
        s.row.classList.add('is-dragging');
        closeRows(s.row);
        return;
      }
      if (s.root && !s.soft && !inHorizontalScroller(s.target, s.root)) {
        const tabs = primaryTabs();
        if (tabs.links.length > 1 && tabs.active > -1) {
          s.mode = 'tabs';
          s.tabs = tabs;
          return;
        }
      }
    } else if (s.axis === 'y') {
      if (dy > 0 && s.root && pullZone() && atTop()) {
        s.mode = 'pull';
        pullIndicator().classList.add('is-pulling');
        return;
      }
    }
    // Not ours: forget this pointer and let the browser handle it.
    state = null;
  }

  function onMove(event) {
    const s = state;
    if (!s || event.pointerId !== s.id) {
      return;
    }
    const dx = event.clientX - s.x0;
    const dy = event.clientY - s.y0;
    const dt = event.timeStamp - s.lastT;
    if (dt > 0) {
      s.vx = (event.clientX - s.lastX) / dt;
      s.lastX = event.clientX;
      s.lastT = event.timeStamp;
    }
    if (s.mode === 'press') {
      return;
    }
    if (!s.axis) {
      const axis = gs.lockAxis(dx, dy);
      if (!axis) {
        return;
      }
      if (axis === 'none') {
        state = null;
        return;
      }
      s.axis = axis;
      clearPress(s);
      engage(dx, dy);
      if (!state) {
        return;
      }
    }
    switch (s.mode) {
      case 'drawer': {
        s.offset = gs.drawerOffset(dx, s.width, s.fromOpen, isRtl());
        drawer().el.style.setProperty('--gs-drawer-x', `${s.offset}px`);
        break;
      }
      case 'row': {
        s.offset = gs.revealOffset(dx, s.trayW, s.start);
        s.row.style.setProperty('--gs-swipe-x', `${s.offset}px`);
        break;
      }
      case 'tabs': {
        const dir = dx < 0 ? 'left' : 'right';
        const next = gs.adjacentIndex(s.tabs.links.length, s.tabs.active, dir, isRtl());
        const content = document.querySelector('.gs-content');
        if (content && !reduceMotion.matches) {
          content.style.transform = `translateX(${Math.round(dx * 0.25)}px)`;
        }
        if (next > -1 && Math.abs(dx) > gs.DEFAULTS.flickMin) {
          showHint(s.tabs.links[next].textContent.trim(), dx < 0 ? 'end' : 'start');
        } else {
          hideHint();
        }
        break;
      }
      case 'pull': {
        if (!atTop()) {
          cancel();
          return;
        }
        const dist = gs.pullDistance(dy);
        const el = pullIndicator();
        el.style.setProperty('--gs-pull', `${dist}px`);
        const ready = gs.pullReady(dist);
        el.classList.toggle('is-ready', ready);
        el.querySelector('.gs-pull__text').textContent = ready ? Drupal.t('Release to refresh') : Drupal.t('Pull to refresh');
        break;
      }
      default:
    }
  }

  function finish(event, cancelled) {
    const s = state;
    if (!s || event.pointerId !== s.id) {
      return;
    }
    state = null;
    clearPress(s);
    if (!s.mode) {
      return;
    }
    // A committed gesture must not also click whatever was under the finger.
    suppressClickUntil = event.timeStamp + 450;
    const dx = event.clientX - s.x0;
    const dy = event.clientY - s.y0;
    const dt = event.timeStamp - s.t0;

    if (s.mode === 'press') {
      return;
    }
    if (s.mode === 'drawer') {
      const d = drawer();
      d.el.classList.remove('is-dragging');
      const open = !cancelled && gs.settleDrawer(s.offset ?? (s.fromOpen ? 0 : -s.width), s.width, s.vx, isRtl());
      if (open) {
        d.open();
      } else {
        d.close({ focus: s.fromOpen });
      }
      return;
    }
    if (s.mode === 'row') {
      s.row.classList.remove('is-dragging');
      setRow(s.row, !cancelled && gs.settleReveal(s.offset ?? s.start, s.trayW, s.vx));
      return;
    }
    if (s.mode === 'tabs') {
      const content = document.querySelector('.gs-content');
      if (content) {
        content.style.transform = '';
      }
      hideHint();
      if (cancelled) {
        return;
      }
      const dir = gs.classifySwipe({ dx, dy, dt });
      const next = gs.adjacentIndex(s.tabs.links.length, s.tabs.active, dir, isRtl());
      if (next > -1) {
        const link = s.tabs.links[next];
        Drupal.announce(Drupal.t('Opening @tab', { '@tab': link.textContent.trim() }));
        document.documentElement.classList.add('gs-navigating');
        window.location.assign(link.href);
      }
      return;
    }
    if (s.mode === 'pull') {
      const el = pullIndicator();
      if (!cancelled && el.classList.contains('is-ready')) {
        el.classList.add('is-refreshing');
        el.querySelector('.gs-pull__text').textContent = Drupal.t('Refreshing…');
        refresh();
      } else {
        resetPull();
      }
    }
  }

  function cancel() {
    if (state) {
      finish({ pointerId: state.id, clientX: state.x0, clientY: state.y0, timeStamp: performance.now() }, true);
    }
  }

  Drupal.behaviors.gsAdminGestures = {
    attach(context) {
      once('gs-gestures', 'html', context).forEach(() => {
        document.addEventListener('pointerdown', onDown, { passive: true });
        document.addEventListener('pointermove', onMove, { passive: true });
        document.addEventListener('pointerup', (e) => finish(e, false), { passive: true });
        document.addEventListener('pointercancel', (e) => finish(e, true), { passive: true });
        // A long press on a card selects it; keep the link callout menu away.
        document.addEventListener('contextmenu', (e) => {
          const row = e.target instanceof Element && e.target.closest('tr.gs-swipe-row');
          if (row && isCard(row) && !e.target.closest('input, textarea, select')) {
            e.preventDefault();
          }
        });
        document.addEventListener(
          'click',
          (e) => {
            if (e.timeStamp < suppressClickUntil) {
              e.preventDefault();
              e.stopPropagation();
            }
          },
          true,
        );
        // Enable row/tray transitions once the initial layout has painted.
        requestAnimationFrame(() => requestAnimationFrame(() => document.documentElement.classList.add('gs-swipe-ready')));
        // Pull-to-refresh only needs pan-up blocked while the page is at the top.
        const syncTop = () => document.documentElement.classList.toggle('gs-at-top', atTop());
        syncTop();
        window.addEventListener('scroll', syncTop, { passive: true });
        document.addEventListener('keydown', (e) => {
          if (e.key === 'Escape') {
            const row = document.querySelector('tr.gs-swipe-row.is-revealed');
            if (row) {
              setRow(row, false);
              row.querySelector('.gs-row-actions__toggle')?.focus();
            }
          }
        });
      });

      // List pages get the pull zone and a visible Refresh button.
      once('gs-pull-zone', '.gs-main', context).forEach((main) => {
        const list = main.querySelector('.gs-content .gs-view, .gs-content table.gs-table');
        if (!list || main.querySelector('.gs-entity-form')) {
          return;
        }
        main.classList.add('gs-pull-zone');
        const head = main.querySelector('.gs-pagehead');
        if (head && !head.querySelector('.gs-refresh')) {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'gs-icon-btn gs-refresh';
          btn.innerHTML = `<span class="gs-refresh__icon" aria-hidden="true">&#x21bb;</span><span class="visually-hidden">${Drupal.t('Refresh list')}</span>`;
          btn.addEventListener('click', refresh);
          head.insertBefore(btn, head.querySelector('.gs-tabs'));
        }
      });

      // Card rows with operations become swipe rows with an Actions button.
      once('gs-swipe-row', 'table.gs-table > tbody > tr', context).forEach((row, i) => {
        let tray = row.querySelector(':scope > td.gs-row-actions');
        if (!tray) {
          const cells = Array.from(row.children).filter((c) => c.querySelector('.dropbutton-wrapper, .dropbutton'));
          tray = cells.pop();
          tray?.classList.add('gs-row-actions');
        }
        if (!tray || row.classList.contains('draggable') || row.closest('table').querySelector('.tabledrag-handle')) {
          return;
        }
        row.classList.add('gs-swipe-row');
        tray.id = tray.id || `gs-row-actions-${Date.now().toString(36)}-${i}`;
        const first = row.querySelector(':scope > td.views-field-title, :scope > td.views-field-name') || row.querySelector(':scope > td:not(.gs-row-actions)');
        if (!first) {
          return;
        }
        const label = first.textContent.trim().replace(/\s+/g, ' ').slice(0, 80);
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'gs-icon-btn gs-row-actions__toggle';
        btn.setAttribute('aria-expanded', 'false');
        btn.setAttribute('aria-controls', tray.id);
        btn.innerHTML = `<span aria-hidden="true">&#x22EF;</span><span class="visually-hidden">${Drupal.t('Actions for @item', { '@item': label })}</span>`;
        btn.addEventListener('click', () => {
          const open = !row.classList.contains('is-revealed');
          closeRows(row);
          setRow(row, open);
          if (open) {
            row.style.setProperty('--gs-tray-w', `${trayWidth(row)}px`);
            tray.querySelector('a, button')?.focus();
          }
        });
        first.style.position = 'relative';
        first.appendChild(btn);
        row.addEventListener('focusout', (e) => {
          if (!row.contains(e.relatedTarget)) {
            setRow(row, false);
          }
        });
      });
    },
  };
})(Drupal, once, window.gsGesture);
