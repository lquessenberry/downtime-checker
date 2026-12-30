/**
 * @file
 * gs_admin mobile-first form and list enhancements. Everything here is
 * progressive: without JavaScript the server markup still works as a plain,
 * single-column form.
 *
 * - Sheets: a small <dialog> bottom-sheet helper (native focus trap, Escape).
 * - Exposed filters: one search field + a "Filters" button that opens a sheet,
 *   with a removable chip for each active filter.
 * - Bulk operations: hidden until a row is selected, then a bottom action bar
 *   with a live count, an action picker sheet and Apply.
 * - Tabs: fade edges while the strip overflows; the active tab is scrolled in.
 * - Forms: long help texts collapse behind a "?" toggle on small screens;
 *   errors (server-side and HTML5) open their section and scroll into view;
 *   sectioned forms get a jump nav; tabledrag rows get Move up/down buttons.
 */
((Drupal, once) => {
  // Drupal.t() HTML-escapes @ placeholders. For text that goes into
  // textContent, decode once so "SIMULATORS & GAMES" does not read
  // "SIMULATORS &amp; GAMES" (a textarea decodes entities without running markup).
  const plainT = (str, args) => {
    const t = document.createElement('textarea');
    t.innerHTML = Drupal.t(str, args);
    return t.value;
  };

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const behavior = () => (reduceMotion.matches ? 'auto' : 'smooth');
  let uid = 0;
  const nextId = (p) => `${p}-${(uid += 1)}`;

  Drupal.gsAdmin = Drupal.gsAdmin || {};

  // Full-page saves give no feedback while the next page is still loading.
  Drupal.behaviors.gsAdminSaveProgress = {
    attach(context) {
      once('gs-save-progress', 'form.node-form, form.gs-admin-form, #block-gs-admin-content form', context).forEach((form) => {
        form.addEventListener('submit', () => {
          if (form.dataset.gsSaving === '1') {
            return;
          }
          form.dataset.gsSaving = '1';
          const note = document.createElement('p');
          note.className = 'gs-save-progress';
          note.setAttribute('role', 'status');
          note.textContent = plainT('Saving…');
          form.appendChild(note);
          form.querySelectorAll('[type="submit"]').forEach((button) => {
            button.setAttribute('aria-busy', 'true');
          });
        });
      });
    },
  };

  // ------------------------------------------------------------- sheets

  /**
   * Builds a bottom sheet: { dialog, body, foot, open(opener), close() }.
   * It stays where it is inserted, so inside a form its controls still submit.
   */
  function createSheet(title, { className = '' } = {}) {
    const dialog = document.createElement('dialog');
    const titleId = nextId('gs-sheet-title');
    dialog.className = `gs-sheet ${className}`.trim();
    dialog.setAttribute('aria-labelledby', titleId);
    dialog.innerHTML = `
      <div class="gs-sheet__panel">
        <div class="gs-sheet__head">
          <h2 class="gs-sheet__title" id="${titleId}"></h2>
          <button type="button" class="gs-icon-btn gs-sheet__close"><span aria-hidden="true">&times;</span><span class="visually-hidden">${Drupal.t('Close')}</span></button>
        </div>
        <div class="gs-sheet__body"></div>
        <div class="gs-sheet__foot"></div>
      </div>`;
    dialog.querySelector('.gs-sheet__title').textContent = title;
    let opener = null;
    const api = {
      dialog,
      body: dialog.querySelector('.gs-sheet__body'),
      foot: dialog.querySelector('.gs-sheet__foot'),
      open(from) {
        opener = from || document.activeElement;
        if (!dialog.open) {
          dialog.showModal();
        }
        document.documentElement.classList.add('gs-sheet-open');
        if (opener && opener.setAttribute) {
          opener.setAttribute('aria-expanded', 'true');
        }
        const first = dialog.querySelector('.gs-sheet__body :is(input:checked, input, select, textarea, button, [href]):not([disabled])');
        (first || dialog.querySelector('.gs-sheet__close')).focus();
      },
      close() {
        if (dialog.open) {
          dialog.close();
        }
      },
    };
    dialog.querySelector('.gs-sheet__close').addEventListener('click', () => api.close());
    // A tap on the dimmed backdrop (the dialog box itself, outside the panel) closes.
    dialog.addEventListener('click', (e) => {
      if (e.target === dialog) {
        api.close();
      }
    });
    dialog.addEventListener('close', () => {
      document.documentElement.classList.remove('gs-sheet-open');
      if (opener && opener.setAttribute) {
        opener.setAttribute('aria-expanded', 'false');
      }
      if (opener && document.contains(opener) && opener.offsetParent !== null) {
        opener.focus();
      }
    });
    return api;
  }
  Drupal.gsAdmin.createSheet = createSheet;

  // ---------------------------------------------------- exposed filters

  function controlLabel(item) {
    const label = item.querySelector(':scope > label, :scope > legend');
    return (label ? label.textContent : '').replace(/\*/g, '').trim();
  }

  /** Human value of an active filter control, or '' when it is at its default. */
  function activeValue(control) {
    if (control.matches('select')) {
      if (control.multiple) {
        return Array.from(control.selectedOptions).map((o) => o.textContent.trim()).join(', ');
      }
      const v = control.value;
      if (v === '' || v === 'All' || control.selectedIndex <= 0) {
        return '';
      }
      return control.options[control.selectedIndex].textContent.trim();
    }
    if (control.matches('input[type="checkbox"], input[type="radio"]')) {
      if (!control.checked || control.value === 'All') {
        return '';
      }
      return control.labels && control.labels[0] ? control.labels[0].textContent.trim() : Drupal.t('On');
    }
    return control.value.trim();
  }

  function resetControl(control) {
    if (control.matches('select')) {
      if (control.multiple) {
        Array.from(control.options).forEach((o) => {
          o.selected = false;
        });
        return;
      }
      const all = Array.from(control.options).findIndex((o) => o.value === 'All' || o.value === '');
      control.selectedIndex = all > -1 ? all : 0;
    } else if (control.matches('input[type="checkbox"], input[type="radio"]')) {
      control.checked = false;
    } else {
      control.value = '';
    }
  }

  Drupal.behaviors.gsAdminFilters = {
    attach(context) {
      once('gs-filters', '.gs-content form.views-exposed-form', context).forEach((form) => {
        const items = Array.from(form.querySelectorAll(':scope > .form-item, :scope > fieldset, :scope > .form-wrapper:not(.form-actions)'));
        const search = items.find((i) => i.querySelector('input[type="search"], input[type="text"]'));
        const others = items.filter((i) => i !== search);
        const actions = form.querySelector(':scope > .form-actions');
        const submit = actions && actions.querySelector('input[type="submit"], button[type="submit"]');
        form.classList.add('gs-filters');
        if (search) {
          search.classList.add('gs-filters__search');
          search.querySelector('input').addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && !e.isComposing) {
              e.preventDefault();
              form.requestSubmit(submit || undefined);
            }
          });
        }
        if (!others.length) {
          form.classList.add('gs-filters--search-only');
          return;
        }

        const bar = document.createElement('div');
        bar.className = 'gs-filters__bar';
        form.insertBefore(bar, form.firstChild);
        if (search) {
          bar.appendChild(search);
        }
        const toggle = document.createElement('button');
        toggle.type = 'button';
        toggle.className = 'gs-btn gs-filters__toggle';
        toggle.setAttribute('aria-haspopup', 'dialog');
        toggle.setAttribute('aria-expanded', 'false');
        bar.appendChild(toggle);

        const sheet = createSheet(Drupal.t('Filters'), { className: 'gs-sheet--filters' });
        others.forEach((i) => sheet.body.appendChild(i));
        if (actions) {
          sheet.foot.appendChild(actions);
        }
        form.appendChild(sheet.dialog);
        toggle.addEventListener('click', () => sheet.open(toggle));

        // Chips for active filters (from the values the page was rendered with).
        const chips = document.createElement('ul');
        chips.className = 'gs-chips';
        chips.setAttribute('aria-label', Drupal.t('Active filters'));
        let active = 0;
        others.forEach((item) => {
          item.querySelectorAll('select, input:not([type="hidden"]):not([type="submit"])').forEach((control) => {
            const value = activeValue(control);
            if (!value) {
              return;
            }
            active += 1;
            const label = controlLabel(item);
            const text = label ? `${label}: ${value}` : value;
            const li = document.createElement('li');
            const chip = document.createElement('button');
            chip.type = 'button';
            chip.className = 'gs-chip';
            chip.innerHTML = '<span class="gs-chip__text"></span><span class="gs-chip__x" aria-hidden="true">&times;</span>';
            chip.querySelector('.gs-chip__text').textContent = text;
            chip.setAttribute('aria-label', Drupal.t('Remove filter @filter', { '@filter': text }));
            chip.addEventListener('click', () => {
              resetControl(control);
              form.requestSubmit(submit || undefined);
            });
            li.appendChild(chip);
            chips.appendChild(li);
          });
        });
        toggle.innerHTML = `<svg class="gs-filters__icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M3 5h18l-7 8v6l-4-2v-4z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg><span>${Drupal.t('Filters')}</span>${active ? `<span class="gs-badge">${active}<span class="visually-hidden"> ${Drupal.t('active')}</span></span>` : ''}`;
        if (active) {
          bar.insertAdjacentElement('afterend', chips);
        }
      });
    },
  };

  // ---------------------------------------------------------- bulk bar

  Drupal.behaviors.gsAdminBulk = {
    attach(context) {
      once('gs-bulk', '.views-form form', context).forEach((form) => {
        const header = form.querySelector('[data-drupal-selector="edit-header"]');
        const select = header && header.querySelector('select[name="action"]');
        const apply = header && header.querySelector('input[type="submit"], button[type="submit"]');
        if (!select || !apply) {
          return;
        }
        form.classList.add('gs-bulk-form');
        header.classList.add('gs-bulkbar');
        header.setAttribute('role', 'region');
        header.setAttribute('aria-label', Drupal.t('Bulk actions'));
        const selectItem = select.closest('.form-item');
        if (selectItem) {
          selectItem.classList.add('gs-bulkbar__select');
        }
        apply.classList.add('button--primary');

        const count = document.createElement('p');
        count.className = 'gs-bulkbar__count';
        header.insertBefore(count, header.firstChild);

        // Action picker sheet: radios that belong to no form; they set the select.
        const pick = document.createElement('button');
        pick.type = 'button';
        pick.className = 'gs-btn gs-bulkbar__pick';
        pick.setAttribute('aria-haspopup', 'dialog');
        pick.setAttribute('aria-expanded', 'false');
        const pickLabel = () => {
          const opt = select.options[select.selectedIndex];
          pick.textContent = select.value ? opt.textContent.trim() : Drupal.t('Choose action');
          pick.classList.toggle('is-danger', /delete/i.test(select.value));
        };
        const sheet = createSheet(Drupal.t('Choose an action'), { className: 'gs-sheet--actions' });
        const group = document.createElement('fieldset');
        group.className = 'gs-picklist';
        group.innerHTML = `<legend class="visually-hidden">${Drupal.t('Action')}</legend>`;
        const radioName = nextId('gs-bulk-pick');
        Array.from(select.options).forEach((opt) => {
          if (!opt.value) {
            return;
          }
          const id = nextId('gs-bulk-opt');
          const row = document.createElement('div');
          row.className = 'gs-picklist__item';
          if (/delete/i.test(opt.value)) {
            row.classList.add('is-danger');
          }
          row.innerHTML = `<input type="radio" form="gs-no-form" name="${radioName}" id="${id}"><label for="${id}"></label>`;
          const radio = row.querySelector('input');
          radio.value = opt.value;
          row.querySelector('label').textContent = opt.textContent.trim();
          // Commit on click (tap/Space/Enter), not on arrow-key moves.
          radio.addEventListener('click', () => {
            select.value = opt.value;
            select.dispatchEvent(new Event('change', { bubbles: true }));
            pickLabel();
            sheet.close();
          });
          group.appendChild(row);
        });
        // Destructive actions go last, set apart by a divider.
        group.querySelectorAll('.gs-picklist__item.is-danger').forEach((r) => group.appendChild(r));
        sheet.body.appendChild(group);
        header.appendChild(sheet.dialog);
        pick.addEventListener('click', () => {
          group.querySelectorAll('input').forEach((r) => {
            r.checked = r.value === select.value;
          });
          sheet.open(pick);
        });
        (selectItem || select).insertAdjacentElement('afterend', pick);
        select.addEventListener('change', pickLabel);

        const clear = document.createElement('button');
        clear.type = 'button';
        clear.className = 'gs-btn gs-btn--ghost gs-bulkbar__clear';
        clear.textContent = Drupal.t('Clear');
        header.appendChild(clear);

        const boxes = () => Array.from(form.querySelectorAll('tbody input[type="checkbox"]'));
        let last = 0;
        const update = () => {
          const n = boxes().filter((b) => b.checked).length;
          header.hidden = n === 0;
          form.classList.toggle('has-selection', n > 0);
          document.documentElement.classList.toggle('gs-has-bulkbar', n > 0);
          count.textContent = Drupal.formatPlural(n, '1 selected', '@count selected');
          if (n !== last) {
            Drupal.announce(n ? Drupal.formatPlural(n, '1 item selected', '@count items selected') : Drupal.t('Selection cleared'));
            last = n;
          }
          pickLabel();
        };
        clear.addEventListener('click', () => {
          boxes().forEach((b) => {
            if (b.checked) {
              b.click();
            }
          });
          const all = form.querySelector('thead input[type="checkbox"]');
          if (all) {
            all.checked = false;
          }
          update();
          const first = form.querySelector('tbody input[type="checkbox"]');
          if (first) {
            first.focus();
          }
        });
        // tableselect's select-all flips boxes without change events, so recount after any click.
        form.addEventListener('change', () => requestAnimationFrame(update));
        form.addEventListener('click', () => requestAnimationFrame(update));

        // In card layout, once something is selected a tap on a card toggles it.
        form.addEventListener('click', (e) => {
          const row = e.target instanceof Element && e.target.closest('tbody tr');
          if (!row || e.defaultPrevented || !form.classList.contains('has-selection') || getComputedStyle(row).display !== 'block') {
            return;
          }
          if (e.target.closest('a, button, input, select, label, textarea, .gs-row-actions')) {
            return;
          }
          const box = row.querySelector(':scope > td input[type="checkbox"]');
          if (box) {
            box.click();
          }
        });
        update();
      });
    },
  };

  // --------------------------------------------------------------- tabs

  Drupal.behaviors.gsAdminTabs = {
    attach(context) {
      once('gs-tabs-scroll', '.gs-tabs', context).forEach((tabs) => {
        const list = tabs.querySelector('.gs-tabs__list');
        if (!list) {
          return;
        }
        const sync = () => {
          const max = list.scrollWidth - list.clientWidth;
          const x = Math.abs(list.scrollLeft);
          const start = x > 2;
          const end = x < max - 2;
          if (max <= 2) {
            tabs.removeAttribute('data-overflow');
          } else {
            tabs.setAttribute('data-overflow', start && end ? 'both' : start ? 'start' : 'end');
          }
        };
        const active = list.querySelector('[aria-current="page"], .is-active > a');
        if (active) {
          // Scroll only the strip (never the page) so the active tab is visible.
          const a = active.getBoundingClientRect();
          const l = list.getBoundingClientRect();
          if (a.right > l.right - 32 || a.left < l.left) {
            list.scrollLeft += a.left - l.left - (l.width - a.width) / 2;
          }
        }
        sync();
        list.addEventListener('scroll', sync, { passive: true });
        if (window.ResizeObserver) {
          new ResizeObserver(sync).observe(list);
        }
      });
    },
  };

  // -------------------------------------------------------------- forms

  // Field help. Catalog help (gs_core editor-help.yml) is "short text" plus a
  // <span class="gs-more"> with details and an example: the short text always
  // shows and the rest sits behind a "More" button. Long core descriptions
  // with no such split keep the "?" toggle on phones.
  const HELP_MIN = 160;

  Drupal.behaviors.gsAdminFieldMore = {
    attach(context) {
      once('gs-more', '.gs-content form .gs-more', context).forEach((more) => {
        if (more.closest('.ui-dialog')) {
          return;
        }
        const item = more.closest('.form-item, fieldset, .field--widget-entity-reference-autocomplete, .js-form-wrapper');
        const label = item && item.querySelector('label, legend, h4.label');
        more.id = more.id || nextId('gs-more');
        more.hidden = true;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'gs-more-toggle';
        btn.setAttribute('aria-expanded', 'false');
        btn.setAttribute('aria-controls', more.id);
        btn.innerHTML = '<span class="gs-more-toggle__text"></span><span class="visually-hidden"></span>';
        btn.firstChild.textContent = Drupal.t('More');
        btn.lastChild.textContent = label ? ' ' + plainT('about @field', { '@field': label.textContent.replace(/\*/g, '').trim() }) : '';
        btn.addEventListener('click', () => {
          const open = btn.getAttribute('aria-expanded') !== 'true';
          btn.setAttribute('aria-expanded', String(open));
          btn.firstChild.textContent = open ? Drupal.t('Less') : Drupal.t('More');
          more.hidden = !open;
        });
        more.insertAdjacentElement('beforebegin', btn);
      });
    },
  };

  Drupal.behaviors.gsAdminFormHelp = {
    attach(context) {
      once('gs-fieldhelp', '.gs-content form :is(.form-item, fieldset) > .description', context).forEach((desc) => {
        const item = desc.parentElement;
        if (item.closest('.views-exposed-form, .gs-bulkbar, .gs-table, .ui-dialog') || desc.textContent.trim().length < HELP_MIN || desc.querySelector('.gs-more')) {
          return;
        }
        const label = item.querySelector(':scope > label, :scope > legend');
        if (!label) {
          return;
        }
        desc.id = desc.id || nextId('gs-fieldhelp');
        desc.classList.add('gs-fieldhelp');
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'gs-fieldhelp-toggle';
        btn.setAttribute('aria-expanded', 'false');
        btn.setAttribute('aria-controls', desc.id);
        btn.innerHTML = '<span aria-hidden="true">?</span><span class="visually-hidden"></span>';
        btn.querySelector('.visually-hidden').textContent = plainT('Help for @field', { '@field': label.textContent.replace(/\*/g, '').trim() });
        btn.addEventListener('click', () => {
          const open = btn.getAttribute('aria-expanded') !== 'true';
          btn.setAttribute('aria-expanded', String(open));
          desc.classList.toggle('is-open', open);
        });
        item.classList.add('gs-has-help');
        label.insertAdjacentElement('afterend', btn);
      });
    },
  };

  function openAncestors(el) {
    for (let d = el.closest('details'); d; d = d.parentElement && d.parentElement.closest('details')) {
      if (!d.open) {
        d.open = true;
      }
      // Vertical tab panes: let core switch to that tab.
      if (d.classList.contains('vertical-tabs__pane') && window.jQuery) {
        const tab = window.jQuery(d).data('verticalTab');
        if (tab && !d.checkVisibility?.()) {
          tab.focus();
        }
      }
    }
  }

  Drupal.behaviors.gsAdminFormErrors = {
    attach(context) {
      once('gs-form-errors', 'html', context).forEach(() => {
        // HTML5 validation: open collapsed sections so the browser can focus the field.
        document.addEventListener(
          'invalid',
          (e) => {
            if (e.target instanceof Element) {
              openAncestors(e.target);
              const item = e.target.closest('.form-item');
              if (item) {
                item.classList.add('gs-invalid');
              }
            }
          },
          true,
        );
        document.addEventListener('input', (e) => {
          if (e.target instanceof Element && e.target.checkValidity && e.target.checkValidity()) {
            const item = e.target.closest('.form-item');
            if (item) {
              item.classList.remove('gs-invalid');
            }
          }
        });
        // Server-side errors (inline_form_errors): bring the first one into view.
        const firstError = document.querySelector('.gs-content form :is(.form-item--error, .form-item--error-message, input.error, select.error, textarea.error, [aria-invalid="true"])');
        if (firstError) {
          const item = firstError.closest('.form-item, fieldset') || firstError;
          const field = item.querySelector('input:not([type="hidden"]), select, textarea') || firstError;
          openAncestors(item);
          requestAnimationFrame(() => {
            item.scrollIntoView({ block: 'center', behavior: 'auto' });
            if (field.focus) {
              field.focus({ preventScroll: true });
            }
          });
        }
      });
    },
  };

  // Jump nav for forms split into sections (gs_admin form_alter adds
  // data-gs-section to the Layer, Data source, Pin and Simulator forms).
  Drupal.behaviors.gsAdminFormSteps = {
    attach(context) {
      once('gs-form-steps', '.gs-content form', context).forEach((form) => {
        const sections = Array.from(form.querySelectorAll('details[data-gs-section]'));
        if (sections.length < 2) {
          return;
        }
        const nav = document.createElement('nav');
        nav.className = 'gs-steps';
        nav.setAttribute('aria-label', Drupal.t('Form sections'));
        const ol = document.createElement('ol');
        ol.className = 'gs-steps__list';
        const links = sections.map((d, i) => {
          d.id = d.id || nextId('gs-section');
          const li = document.createElement('li');
          const a = document.createElement('a');
          a.href = `#${d.id}`;
          a.className = 'gs-steps__link';
          const summary = d.querySelector(':scope > summary');
          const title = summary ? summary.textContent.trim() : `${i + 1}`;
          a.innerHTML = `<span class="gs-steps__n" aria-hidden="true">${i + 1}</span><span class="gs-steps__t"></span>`;
          a.querySelector('.gs-steps__t').textContent = title;
          if (d.querySelector('.form-item--error, .error')) {
            a.classList.add('has-error');
          }
          a.addEventListener('click', (e) => {
            e.preventDefault();
            d.open = true;
            d.scrollIntoView({ block: 'start', behavior: behavior() });
            if (summary) {
              summary.focus({ preventScroll: true });
            }
          });
          li.appendChild(a);
          ol.appendChild(li);
          return a;
        });
        nav.appendChild(ol);
        const host = form.querySelector('.gs-entity-form__main') || form;
        host.insertBefore(nav, host.firstChild);
        if (window.IntersectionObserver) {
          const io = new IntersectionObserver(
            (entries) => {
              entries.forEach((en) => {
                if (en.isIntersecting) {
                  const i = sections.indexOf(en.target);
                  links.forEach((a, j) => (j === i ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
                }
              });
            },
            { rootMargin: '-35% 0px -60% 0px' },
          );
          sections.forEach((d) => io.observe(d));
        }
      });
    },
  };

  // Tabledrag: explicit Move up / Move down buttons (a single-pointer,
  // non-drag alternative, WCAG 2.5.7). They drive core's own keyboard code.
  Drupal.behaviors.gsAdminTabledragButtons = {
    attach(context) {
      // Run after core's tabledrag behavior has added the handles.
      window.setTimeout(() => {
        once('gs-move-btns', 'table tr.draggable', context).forEach((row) => {
          const handle = row.querySelector('a.tabledrag-handle');
          if (!handle || !window.jQuery) {
            return;
          }
          const $ = window.jQuery;
          const named = row.querySelector('td a:not(.tabledrag-handle), td label');
          const cells = Array.from(row.querySelectorAll('td')).filter((td) => !td.contains(handle) && td.textContent.trim());
          const label = ((named || cells[0] || row).textContent || '').trim().replace(/\s+/g, ' ').slice(0, 60) || Drupal.t('row');
          const wrap = document.createElement('span');
          wrap.className = 'gs-move';
          [
            ['up', 38, '\u2191', plainT('Move @item up', { '@item': label })],
            ['down', 40, '\u2193', plainT('Move @item down', { '@item': label })],
          ].forEach(([dir, code, glyph, text]) => {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = `gs-move__btn gs-move__btn--${dir}`;
            b.innerHTML = `<span aria-hidden="true">${glyph}</span><span class="visually-hidden"></span>`;
            b.querySelector('.visually-hidden').textContent = text;
            b.addEventListener('click', () => {
              $(handle).trigger('focus');
              $(handle).trigger($.Event('keydown', { keyCode: code, which: code }));
              // Moving focus back blurs the handle, which makes core commit the
              // new order (weights and the "changes not saved" warning).
              b.focus();
            });
            wrap.appendChild(b);
          });
          handle.insertAdjacentElement('afterend', wrap);
        });
      }, 0);
    },
  };
})(Drupal, once);
