/**
 * @file
 * gs_admin shell: navigation drawer / rail, menu disclosures, color scheme
 * toggle, dismissible messages and card-safe table semantics.
 *
 * No dependencies beyond core/drupal + core/once. Gestures live in the
 * optional gs_admin_ux module and drive the drawer through Drupal.gsAdmin.
 */
((Drupal, once) => {
  const root = document.documentElement;
  const drawerQuery = window.matchMedia('(max-width: 63.99rem)');
  const SCHEMES = ['system', 'dark', 'light'];

  const store = {
    get(key) {
      try {
        return window.localStorage.getItem(key);
      } catch (e) {
        return null;
      }
    },
    set(key, value) {
      try {
        if (value === null) {
          window.localStorage.removeItem(key);
        } else {
          window.localStorage.setItem(key, value);
        }
      } catch (e) {
        // Private mode: the choice just will not persist.
      }
    },
  };

  /**
   * Drawer controller. Modal (inert background, focus moves in, Esc closes)
   * only below 64rem; on desktop the nav is a normal landmark column.
   */
  const drawer = {
    el: null,
    toggle: null,
    backdrop: null,
    main: null,
    isModal() {
      return drawerQuery.matches;
    },
    isOpen() {
      return !!this.el && this.el.classList.contains('is-open');
    },
    sync() {
      if (!this.el) {
        return;
      }
      const open = this.isOpen();
      const modal = this.isModal();
      this.el.inert = modal && !open;
      if (this.main) {
        this.main.inert = modal && open;
      }
      document.querySelector('.gs-topbar')?.toggleAttribute('inert', modal && open);
      this.backdrop.hidden = !(modal && open);
      this.toggle.setAttribute('aria-expanded', modal && open ? 'true' : 'false');
      root.classList.toggle('gs-drawer-open', modal && open);
    },
    open(opts = {}) {
      if (!this.el) {
        return;
      }
      this.el.classList.add('is-open');
      this.el.style.removeProperty('--gs-drawer-x');
      this.sync();
      if (opts.focus !== false) {
        const target = this.el.querySelector('[aria-current="page"]') || this.el.querySelector('a, button');
        target?.focus({ preventScroll: true });
      }
    },
    close(opts = {}) {
      if (!this.el) {
        return;
      }
      const wasOpen = this.isOpen();
      this.el.classList.remove('is-open', 'is-dragging');
      this.el.style.removeProperty('--gs-drawer-x');
      this.sync();
      if (wasOpen && opts.focus !== false && this.isModal()) {
        this.toggle.focus({ preventScroll: true });
      }
    },
  };

  /**
   * The server marks the current item from the admin menu's active trail.
   * Routes outside that tree (views-overridden lists, node forms) get the
   * closest section by path instead, without claiming aria-current="page".
   */
  function markCurrentSection(nav) {
    if (!nav || nav.querySelector('.gs-menu__link[aria-current="page"]')) {
      return;
    }
    let path = window.location.pathname.replace(/\/+$/, '');
    if (/^\/(node|media|taxonomy)\//.test(path)) {
      path = '/admin/content';
    }
    let best = null;
    let bestLen = 0;
    nav.querySelectorAll('.gs-menu__link[href]').forEach((a) => {
      const href = new URL(a.href, window.location.href).pathname.replace(/\/+$/, '');
      if (href === '/admin' && path !== '/admin') {
        return;
      }
      if ((path === href || path.startsWith(`${href}/`)) && href.length > bestLen) {
        best = a;
        bestLen = href.length;
      }
    });
    if (!best) {
      return;
    }
    const exact = new URL(best.href, window.location.href).pathname.replace(/\/+$/, '') === window.location.pathname.replace(/\/+$/, '');
    if (exact) {
      best.setAttribute('aria-current', 'page');
    } else {
      best.classList.add('is-current-section');
    }
    // Open the groups that contain it.
    for (let list = best.closest('ul[hidden]'); list; list = list.parentElement.closest('ul[hidden]')) {
      list.hidden = false;
      nav.querySelector(`[aria-controls="${list.id}"]`)?.setAttribute('aria-expanded', 'true');
    }
  }

  Drupal.gsAdmin = Drupal.gsAdmin || {};
  Drupal.gsAdmin.drawer = drawer;
  Drupal.gsAdmin.store = store;

  Drupal.behaviors.gsAdminShell = {
    attach(context) {
      once('gs-shell', 'body', context).forEach(() => {
        drawer.el = document.querySelector('[data-gs-drawer]');
        drawer.toggle = document.querySelector('[data-gs-drawer-toggle]');
        drawer.backdrop = document.querySelector('[data-gs-drawer-backdrop]');
        drawer.main = document.querySelector('.gs-main');
        if (!drawer.el || !drawer.toggle) {
          return;
        }
        drawer.sync();
        drawer.toggle.addEventListener('click', () => (drawer.isOpen() ? drawer.close() : drawer.open()));
        drawer.backdrop.addEventListener('click', () => drawer.close());
        document.querySelector('[data-gs-drawer-close]')?.addEventListener('click', () => drawer.close());
        markCurrentSection(drawer.el);
        document.addEventListener('keydown', (event) => {
          if (event.key === 'Escape' && drawer.isOpen() && drawer.isModal()) {
            event.preventDefault();
            drawer.close();
          }
        });
        drawerQuery.addEventListener('change', () => {
          drawer.el.classList.remove('is-open');
          drawer.sync();
        });

        // Desktop rail.
        const rail = document.querySelector('[data-gs-nav-rail]');
        if (rail) {
          const label = rail.querySelector('.gs-nav__rail-label');
          const paint = () => {
            const on = root.classList.contains('gs-nav-is-rail');
            rail.setAttribute('aria-pressed', on ? 'true' : 'false');
            label.textContent = on ? Drupal.t('Expand navigation') : Drupal.t('Collapse navigation');
          };
          paint();
          rail.addEventListener('click', () => {
            root.classList.toggle('gs-nav-is-rail');
            store.set('gsAdmin.navRail', root.classList.contains('gs-nav-is-rail') ? '1' : null);
            paint();
          });
        }

        // Color scheme: system -> dark -> light.
        const schemeBtn = document.querySelector('[data-gs-scheme-toggle]');
        if (schemeBtn) {
          const label = schemeBtn.querySelector('[data-gs-scheme-label]');
          const names = {
            system: Drupal.t('Following system setting'),
            dark: Drupal.t('Dark'),
            light: Drupal.t('Light'),
          };
          const current = () => root.getAttribute('data-gs-scheme') || 'system';
          const paint = () => {
            label.textContent = names[current()];
            schemeBtn.setAttribute('title', `${Drupal.t('Color scheme')}: ${names[current()]}`);
          };
          paint();
          schemeBtn.addEventListener('click', () => {
            const next = SCHEMES[(SCHEMES.indexOf(current()) + 1) % SCHEMES.length];
            if (next === 'system') {
              root.removeAttribute('data-gs-scheme');
              store.set('gsAdmin.scheme', null);
            } else {
              root.setAttribute('data-gs-scheme', next);
              store.set('gsAdmin.scheme', next);
            }
            paint();
            Drupal.announce(`${Drupal.t('Color scheme')}: ${names[next]}`);
          });
        }

        // Account menu: close on outside click and Escape.
        const user = document.querySelector('.gs-user');
        if (user) {
          document.addEventListener('click', (event) => {
            if (user.open && !user.contains(event.target)) {
              user.open = false;
            }
          });
          user.addEventListener('keydown', (event) => {
            if (event.key === 'Escape' && user.open) {
              user.open = false;
              user.querySelector('summary').focus();
            }
          });
        }
      });

      // Menu disclosures.
      once('gs-menu-toggle', '.gs-menu__toggle', context).forEach((btn) => {
        btn.addEventListener('click', () => {
          const list = document.getElementById(btn.getAttribute('aria-controls'));
          const open = btn.getAttribute('aria-expanded') !== 'true';
          btn.setAttribute('aria-expanded', open ? 'true' : 'false');
          if (list) {
            list.hidden = !open;
          }
        });
      });

      // Dismissible messages (status/warning only; errors stay until fixed).
      once('gs-msg', '.gs-msg:not(.gs-msg--error)', context).forEach((msg) => {
        Drupal.gsAdmin.addDismiss(msg);
      });

      // Explicit table roles so card layout (display:block) keeps semantics.
      once('gs-table-roles', 'table.gs-table', context).forEach((table) => {
        table.setAttribute('role', 'table');
        table.querySelectorAll(':scope > thead, :scope > tbody, :scope > tfoot').forEach((g) => g.setAttribute('role', 'rowgroup'));
        table.querySelectorAll(':scope > * > tr').forEach((tr) => tr.setAttribute('role', 'row'));
        table.querySelectorAll(':scope > thead > tr > th').forEach((th) => th.setAttribute('role', 'columnheader'));
        table.querySelectorAll(':scope > tbody > tr > td, :scope > tfoot > tr > td').forEach((td) => td.setAttribute('role', 'cell'));
        table.querySelectorAll(':scope > tbody > tr > th').forEach((th) => th.setAttribute('role', 'rowheader'));
      });
    },
  };

  /**
   * Marks table wrappers that overflow so they scroll and can be focused.
   */
  const overflowWatch = 'ResizeObserver' in window
    ? new ResizeObserver((entries) => {
      entries.forEach(({ target }) => {
        const table = target.querySelector(':scope > table');
        const cardMode = table && getComputedStyle(table).display === 'block';
        const over = !!table && !cardMode && table.scrollWidth > target.clientWidth + 1;
        target.classList.toggle('gs-table-scroll--x', over);
        if (over) {
          target.setAttribute('tabindex', '0');
          target.setAttribute('role', 'region');
          const caption = table.querySelector('caption');
          target.setAttribute('aria-label', caption ? caption.textContent.trim() : Drupal.t('Scrollable table'));
        } else {
          target.removeAttribute('tabindex');
          target.removeAttribute('role');
          target.removeAttribute('aria-label');
        }
      });
    })
    : null;

  Drupal.behaviors.gsAdminTables = {
    attach(context) {
      if (!overflowWatch) {
        return;
      }
      once('gs-table-overflow', '.gs-table-scroll', context).forEach((wrap) => overflowWatch.observe(wrap));
    },
  };

  Drupal.gsAdmin.addDismiss = (msg) => {
    if (msg.querySelector('.gs-msg__dismiss')) {
      return;
    }
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'gs-icon-btn gs-msg__dismiss';
    btn.innerHTML = `<span aria-hidden="true">&times;</span><span class="visually-hidden">${Drupal.t('Dismiss message')}</span>`;
    btn.addEventListener('click', () => {
      msg.remove();
      // Keep focus in the page instead of dropping it to <body>.
      document.querySelector('#main-content')?.focus({ preventScroll: true });
    });
    msg.appendChild(btn);
  };

  /**
   * Messages created from JS (Drupal.Message) use the same markup as Twig.
   */
  Drupal.theme.message = ({ text }, { type, id }) => {
    const wrapper = document.createElement('div');
    const safeType = ['status', 'warning', 'error'].includes(type) ? type : 'status';
    wrapper.className = `gs-msg gs-msg--${safeType}`;
    wrapper.setAttribute('role', safeType === 'error' ? 'alert' : 'status');
    wrapper.setAttribute('data-drupal-message-id', id);
    wrapper.setAttribute('data-drupal-message-type', safeType);
    const body = document.createElement('div');
    body.className = 'gs-msg__body';
    body.innerHTML = text;
    const spacer = document.createElement('span');
    spacer.setAttribute('aria-hidden', 'true');
    wrapper.append(spacer, body);
    if (safeType !== 'error') {
      Drupal.gsAdmin.addDismiss(wrapper);
    }
    return wrapper;
  };
})(Drupal, once);
