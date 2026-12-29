/* Launch Presentation buttons for opened layers, stops, and layer cards.
 * Presentation Mode opens only when one of these buttons is clicked. */
(function () {
  "use strict";
  if (window.GSLaunchPresentation) return;

  const registry = new Map();
  let seq = 0;

  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function catalog() {
    const st = window.GS_APP_DATA_STATE;
    return (st && st.siteCatalog) || (window.drupalSettings && window.drupalSettings.gsWebApp && window.drupalSettings.gsWebApp.catalog) || {};
  }
  function enabled() { return catalog().presentation_mode !== false; }

  function html(spec) {
    if (!spec) return "";
    const key = "lp" + (++seq);
    registry.set(key, spec);
    const title = spec.title ? String(spec.title) : "";
    const label = title ? "Launch Presentation: " + title : "Launch Presentation";
    return '<button type="button" class="gs-launch-presentation" data-gs-present="' + key + '"' +
      (spec.id != null ? ' data-gs-present-id="' + esc(spec.id) + '"' : "") +
      ' aria-label="' + esc(label) + '" title="' + esc(label) + '"' + (enabled() ? "" : " hidden") + ">" +
      '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="13" rx="2"></rect><path d="m10 8 5 2.5-5 2.5z" fill="currentColor" stroke="none"></path><path d="M12 17v4M8 21h8"></path></svg>' +
      '<span>Launch Presentation</span></button>';
  }

  function create(spec) {
    const t = document.createElement("template");
    t.innerHTML = html(spec);
    return t.content.firstElementChild;
  }

  /* Insert a button into a container. If the container already has one with the same
   * slot, replace it so dynamic panels always present their current layer. */
  function attach(container, spec, opts) {
    if (!container || !spec) return null;
    opts = opts || {};
    const slot = opts.slot || "main";
    const existing = Array.from(container.children).find(function (c) {
      return c.classList && c.classList.contains("gs-launch-presentation") && c.getAttribute("data-gs-slot") === slot;
    });
    const b = create(spec);
    b.setAttribute("data-gs-slot", slot);
    if (opts.row) b.classList.add("gs-launch-row");
    if (existing) {
      existing.replaceWith(b);
      return b;
    }
    if (opts.after && opts.after.parentNode === container) opts.after.insertAdjacentElement("afterend", b);
    else if (opts.before && opts.before.parentNode === container) container.insertBefore(b, opts.before);
    else if (opts.first) container.insertBefore(b, container.firstChild);
    else container.appendChild(b);
    return b;
  }

  const watched = new Map();
  function keep(panel, getSpec) {
    if (!panel) return;
    watched.set(panel, getSpec);
    updateKept(panel, getSpec);
    startWatching();
  }
  function updateKept(panel, getSpec) {
    const spec = getSpec();
    const current = Array.from(panel.children).find(function (c) { return c.classList.contains("gs-launch-panel"); });
    if (!spec) { if (current) current.remove(); return; }
    const id = String(spec.id != null ? spec.id : "");
    if (current) {
      const b = current.querySelector("[data-gs-present]");
      if (b && b.getAttribute("data-gs-present-id") === id) return;
      current.remove();
    }
    const row = document.createElement("div");
    row.className = "gs-launch-panel";
    row.appendChild(create(spec));
    const head = Array.from(panel.children).find(function (c) {
      return c.matches(".ng-drag, .sw-drag, .gs-fet-head, .effects-hud-head, .hz-card-head, header");
    });
    if (head) head.insertAdjacentElement("afterend", row);
    else panel.insertBefore(row, panel.firstChild);
  }
  let watching = false, queued = false;
  function startWatching() {
    if (watching) return;
    watching = true;
    new MutationObserver(function (records) {
      if (queued) return;
      let relevant = false;
      for (const r of records) {
        for (const panel of watched.keys()) {
          if (r.target === panel) { relevant = true; break; }
        }
        if (relevant) break;
      }
      if (!relevant) return;
      queued = true;
      queueMicrotask(function () {
        queued = false;
        watched.forEach(function (getSpec, panel) { updateKept(panel, getSpec); });
      });
    }).observe(document.body, { childList: true, subtree: true });
  }

  function localImage(src) {
    if (!src) return "";
    try {
      const u = new URL(src, location.href);
      if (u.protocol === "data:" || u.protocol === "blob:") return src;
      if (u.origin !== location.origin) return "";
      return u.pathname + u.search;
    } catch (e) { return ""; }
  }

  function fromDom(root) {
    if (!root) return {};
    const h = root.querySelector("h1,h2,h3,h4");
    const texts = Array.from(root.querySelectorAll("p")).map(function (p) { return p.textContent.trim(); }).filter(Boolean);
    const im = Array.from(root.querySelectorAll("img")).find(function (i) {
      return !i.classList.contains("leaflet-tile") && localImage(i.getAttribute("src"));
    });
    return {
      title: h ? h.textContent.trim() : (root.getAttribute("aria-label") || ""),
      desc: texts.slice(0, 4).join(" "),
      image: im ? localImage(im.getAttribute("src")) : ""
    };
  }

  function cmsApply(item, id) {
    const c = catalog();
    const ov = c.layer_overrides && typeof c.layer_overrides === "object" ? c.layer_overrides[id] : null;
    if (!ov || typeof ov !== "object") return item;
    const out = Object.assign({}, item);
    if (typeof ov.title === "string" && ov.title.trim()) out.title = ov.title.trim();
    if (typeof ov.summary === "string" && ov.summary.trim()) out.desc = ov.summary.trim();
    return out;
  }

  async function launch(spec, trigger) {
    if (!spec || !enabled()) return;
    const y = window.scrollY;
    if (spec.bible) {
      const R = window.BibleReader;
      if (R && R.studyPresentation && R.studyPresentation.launchLayer) {
        R.studyPresentation.launchLayer(spec.bible, trigger);
      }
      return;
    }
    const P = window.SitePresentation;
    if (!P || typeof P.openLayer !== "function") return;

    let fallback = typeof spec.fallback === "function" ? spec.fallback() : spec.fallback;
    if (fallback && typeof fallback.then === "function") fallback = await fallback;
    if (!fallback && trigger) {
      fallback = fromDom(trigger.closest(".card, article, [role=dialog], section") || trigger.parentElement);
    }
    const ids = (Array.isArray(spec.ids) ? spec.ids : (spec.id != null ? [spec.id] : [])).map(String);
    await P.openLayer({
      ids: ids,
      fallback: fallback || { title: spec.title || "Presentation" },
      itemFirst: !!spec.itemFirst,
      title: spec.title || "",
      trigger: trigger || null,
      scrollY: y,
      applyCms: cmsApply
    });
  }

  // Only an explicit click on a Launch Presentation button opens the presentation.
  window.addEventListener("click", function (e) {
    const t = e.target;
    const b = t && t.closest ? t.closest("button[data-gs-present]") : null;
    if (!b) return;
    e.preventDefault();
    e.stopPropagation();
    e.stopImmediatePropagation();
    const spec = registry.get(b.getAttribute("data-gs-present"));
    if (spec) {
      Promise.resolve(launch(spec, b)).catch(function (err) { console.error(err); });
    }
  }, true);

  function syncEnabled() {
    if (enabled()) return;
    document.querySelectorAll("[data-gs-present]").forEach(function (b) { b.hidden = true; });
  }
  function init() {
    syncEnabled();
    if (window.GS_APP_DATA_SYNC && window.GS_APP_DATA_SYNC.then) window.GS_APP_DATA_SYNC.then(syncEnabled, syncEnabled);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();

  window.GSLaunchPresentation = {
    html: html,
    create: create,
    attach: attach,
    keep: keep,
    launch: launch,
    fromDom: fromDom,
    localImage: localImage
  };
})();
