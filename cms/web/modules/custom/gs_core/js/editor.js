/**
 * @file
 * Reference summary cards and contextual fills on Global Status edit forms.
 *
 * Under each marked reference field (data-gs-ref) a small card shows what the
 * chosen item is: its icon, license, credit or plan. When the editor picks a
 * new value, fields that follow from it and are still empty are filled in
 * (a provider's license and terms, a source's credit, a group's icon set and
 * minimum plan), with a note saying where the value came from. Nothing that
 * already has a value is ever changed. Without JavaScript the same values are
 * filled in on save (gs_core EditorContext::derive()).
 */
((Drupal, once) => {
  const ID = /\((\d+)\)\s*$/;

  function targetId(input) {
    if (input.tagName === 'SELECT') {
      return /^[1-9]\d*$/.test(input.value) ? input.value : null;
    }
    const m = ID.exec(input.value || '');
    return m ? m[1] : null;
  }

  function cardFor(input) {
    const item = input.closest('.form-item') || input.parentElement;
    let card = item.nextElementSibling;
    if (!card || !card.matches('[data-gs-refcard]')) {
      card = document.createElement('div');
      card.className = 'gs-refcard';
      card.setAttribute('data-gs-refcard', '');
      card.setAttribute('aria-live', 'polite');
      item.insertAdjacentElement('afterend', card);
    }
    return card;
  }

  function render(card, data) {
    card.replaceChildren();
    card.classList.toggle('is-retired', !!data.retired);
    if (data.icon) {
      const img = document.createElement('img');
      img.src = data.icon;
      img.alt = '';
      img.width = 24;
      img.height = 24;
      img.className = 'gs-refcard__icon';
      card.append(img);
    }
    const body = document.createElement('div');
    body.className = 'gs-refcard__body';
    const title = document.createElement('a');
    title.href = data.edit;
    title.target = '_blank';
    title.rel = 'noopener';
    title.className = 'gs-refcard__title';
    title.textContent = data.label;
    body.append(title);
    if (data.status) {
      const pill = document.createElement('span');
      pill.className = 'gs-refcard__status';
      pill.textContent = data.status;
      body.append(' ', pill);
    }
    if (data.lines && data.lines.length) {
      const dl = document.createElement('dl');
      dl.className = 'gs-refcard__lines';
      data.lines.forEach((l) => {
        const dt = document.createElement('dt');
        dt.textContent = l.label;
        const dd = document.createElement('dd');
        dd.textContent = l.value;
        dl.append(dt, dd);
      });
      body.append(dl);
    }
    card.append(body);
    card.hidden = false;
  }

  function fill(form, fills, from) {
    Object.entries(fills || {}).forEach(([field, value]) => {
      const text = form.querySelector(`[name="${field}[0][value]"]`);
      const auto = form.querySelector(`[name="${field}[0][target_id]"]`);
      const select = form.querySelector(`select[name="${field}"]`);
      let el = null;
      if (select && (select.value === '_none' || select.value === '') && value && value.id) {
        select.value = String(value.id);
        el = select.value === String(value.id) ? select : null;
      }
      else if (auto && !auto.value.trim() && value && value.id) {
        auto.value = `${value.label} (${value.id})`;
        el = auto;
      }
      else if (text && !text.value.trim() && typeof value === 'string') {
        text.value = value;
        el = text;
      }
      if (!el) {
        return;
      }
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
      const item = el.closest('.form-item') || el.parentElement;
      let note = item.querySelector('.gs-filled-note');
      if (!note) {
        note = document.createElement('p');
        note.className = 'gs-filled-note';
        note.setAttribute('role', 'status');
        item.append(note);
      }
      // Drupal.t() escapes @from; decode once because this goes into textContent.
      const dec = document.createElement('textarea');
      dec.innerHTML = Drupal.t('Filled in from @from. Change it if this item differs.', { '@from': from });
      note.textContent = dec.value;
    });
  }

  Drupal.behaviors.gsCoreReferenceCards = {
    attach(context) {
      once('gs-ref', '[data-gs-ref]', context).forEach((wrap) => {
        const form = wrap.closest('form');
        const host = form && form.getAttribute('data-gs-host');
        const type = wrap.getAttribute('data-gs-ref-type') || 'node';
        const inputs = () => wrap.querySelectorAll('input.form-autocomplete, select:not([name$="[_weight]"])');
        const seen = new WeakMap();
        const update = (input, userChange) => {
          const id = targetId(input);
          const card = cardFor(input);
          if (!id) {
            card.hidden = true;
            seen.delete(input);
            return;
          }
          if (seen.get(input) === id) {
            return;
          }
          seen.set(input, id);
          fetch(`${Drupal.url(`admin/gs/ref/${type}/${id}`)}?host=${encodeURIComponent(host || '')}`, {
            credentials: 'same-origin',
            headers: { Accept: 'application/json' },
          })
            .then((r) => (r.ok ? r.json() : null))
            .then((data) => {
              if (!data || seen.get(input) !== id) {
                return;
              }
              render(card, data);
              if (userChange) {
                fill(form, data.fill, data.label);
              }
            })
            .catch(() => {});
        };
        const bind = () => inputs().forEach((input) => {
          if (input.dataset.gsRefBound) {
            return;
          }
          input.dataset.gsRefBound = '1';
          input.addEventListener('change', () => update(input, true));
          if (window.jQuery) {
            window.jQuery(input).on('autocompleteclose', () => update(input, true));
          }
          update(input, false);
        });
        bind();
        // "Add another item" re-renders the widget; pick up new inputs.
        new MutationObserver(bind).observe(wrap, { childList: true, subtree: true });
      });
    },
  };
})(Drupal, once);
