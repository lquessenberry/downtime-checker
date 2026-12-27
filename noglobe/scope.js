/* Global Status · LAYER SCOPE (bottom-right button)
 *
 * "Entire map" is the default: a layer shows all of its pins, as always. "Radius around
 * me" opens the existing radius panel (nearby.js, 10/25/50/100/250 mi) around the
 * visitor's location, turns on only the layers with pins inside it, and makes layers
 * switched on by hand follow the radius while it is active. Switching back to
 * "Entire map" ends the radius and shows every pin of the layers that are on.
 * The location pin itself (red = approximate, green = exact) is never touched here.
 */
(function (root) {
  const $ = (id) => document.getElementById(id);
  const btn = $("radius-scope");
  const menu = $("scope-menu");
  if (!btn || !menu) return;
  let noteTimer = 0;
  let busy = false;

  const nb = () => root.GsaNearby;
  const active = () => Boolean(nb() && nb().active && nb().active());

  function note(text, ms) {
    const el = $("scope-note");
    if (!el) return;
    clearTimeout(noteTimer);
    el.textContent = text || "";
    el.hidden = !text;
    if (text && ms) noteTimer = setTimeout(() => { el.hidden = true; }, ms);
  }

  function setOpen(open) {
    menu.hidden = !open;
    btn.setAttribute("aria-expanded", open ? "true" : "false");
    if (!open) note("");
  }

  function sync() {
    const on = active();
    const s = on && nb().state ? nb().state : null;
    btn.classList.toggle("is-on", on);
    btn.setAttribute("aria-pressed", on ? "true" : "false");
    const where = on && s && s.place ? String(s.place.name || "").split(",")[0] : "";
    btn.title = on ? `Layer scope: radius ${s ? s.miles : ""} mi${where ? " around " + where : ""}` : "Layer scope: entire map";
    for (const o of menu.querySelectorAll("[data-scope]")) {
      const sel = (o.dataset.scope === "radius") === on;
      o.setAttribute("aria-checked", sel ? "true" : "false");
      o.classList.toggle("is-on", sel && on);
    }
    const sub = $("scope-radius-sub");
    if (sub) {
      sub.textContent = on
        ? `${s ? s.miles : ""} mi around ${where || "you"}. Layers you add stay inside the radius.`
        : "Pick 10 to 250 mi around your location. Layers you add stay inside the radius.";
    }
    const open = $("scope-open-panel");
    if (open) open.hidden = !on;
  }

  async function chooseRadius() {
    if (busy) return;
    if (active()) {
      nb().openPanel();
      setOpen(false);
      return;
    }
    if (!root.GsaSearch || !root.GsaSearch.ensureLocation) { note("Location is not available here."); return; }
    busy = true;
    note("Getting your location… allow location access if asked.");
    try {
      const loc = await root.GsaSearch.ensureLocation();
      if (!loc) {
        note("Could not get your location. Allow location access, or tap MY AREA (APPROX).", 8000);
        return;
      }
      setOpen(false);
      nb().start({ name: loc.name || "My location", lat: loc.lat, lon: loc.lon }, { scope: "me" });
    } finally {
      busy = false;
      sync();
    }
  }

  btn.addEventListener("click", () => {
    sync();
    setOpen(menu.hidden);
  });
  menu.addEventListener("click", (ev) => {
    const o = ev.target.closest("[data-scope]");
    if (o) {
      if (o.dataset.scope === "radius") chooseRadius();
      else {
        if (active() && nb().exit) nb().exit();
        setOpen(false);
        sync();
      }
      return;
    }
    if (ev.target.closest("#scope-open-panel")) {
      if (active()) nb().openPanel();
      setOpen(false);
    }
  });
  document.addEventListener("pointerdown", (ev) => {
    if (menu.hidden) return;
    if (ev.target.closest("#scope-menu, #radius-scope")) return;
    setOpen(false);
  }, true);
  document.addEventListener("keydown", (ev) => {
    if (ev.key === "Escape" && !menu.hidden) { setOpen(false); btn.focus(); }
  });
  root.addEventListener("gsa-radius", sync);
  sync();
  root.GsaScope = { sync, open: () => setOpen(true), close: () => setOpen(false) };
})(window);
