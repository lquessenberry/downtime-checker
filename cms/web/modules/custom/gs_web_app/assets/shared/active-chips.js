/* Active-layer chips shown just above the 2D map on the Website View.
 * Each site calls GSActiveChips.update({anchor, items:[{id,name}], off(id), clear()}).
 * items are the layers currently drawn on the 2D map. Chips wrap on phones. */
(function () {
  "use strict";
  function ensure(anchor) {
    var host = typeof anchor === "string" ? document.querySelector(anchor) : anchor;
    if (!host) return null;
    var box = host.previousElementSibling;
    if (box && box.classList && box.classList.contains("gs-active-chips")) return box;
    box = document.createElement("div");
    box.className = "gs-active-chips";
    box.setAttribute("role", "list");
    box.setAttribute("aria-label", "Layers on the 2D map");
    box.hidden = true;
    host.parentNode.insertBefore(box, host);
    return box;
  }
  function update(opts) {
    var box = ensure(opts.anchor);
    if (!box) return;
    var items = (opts.items || []).filter(Boolean);
    box.replaceChildren();
    box.hidden = !items.length;
    if (!items.length) return;
    var label = document.createElement("span");
    label.className = "gs-active-chips-label";
    label.textContent = "On the map:";
    box.appendChild(label);
    items.forEach(function (it) {
      var chip = document.createElement("span");
      chip.className = "gs-active-chip";
      chip.setAttribute("role", "listitem");
      var name = document.createElement("span");
      name.className = "gs-active-chip-name";
      name.textContent = it.name;
      var x = document.createElement("button");
      x.type = "button";
      x.className = "gs-active-chip-x";
      x.setAttribute("aria-label", "Turn off " + it.name);
      x.title = "Turn off " + it.name;
      x.textContent = "\u00d7";
      x.addEventListener("click", function () { if (opts.off) opts.off(it.id); });
      chip.appendChild(name);
      chip.appendChild(x);
      box.appendChild(chip);
    });
    if (items.length >= 2 && opts.clear) {
      var clear = document.createElement("button");
      clear.type = "button";
      clear.className = "gs-active-chips-clear";
      clear.textContent = "Clear all";
      clear.addEventListener("click", function () { opts.clear(); });
      box.appendChild(clear);
    }
  }
  function updateAndSync(opts) {
    update(opts);
    if (window.GSMapControls && typeof window.GSMapControls.refresh === "function") {
      window.GSMapControls.refresh();
    }
  }
  window.GSActiveChips = { update: updateAndSync };
})();
