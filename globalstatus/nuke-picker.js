/* Global Status · Nuke Simulator weapon picker.
   Black .hz-item cards plus a hidden #effects-weapon select so
   effects-radius.js yield math stays unchanged. */
(function (root) {
  "use strict";

  var VERSION = "20261203b1"; // data version for nuke-weapons.json
  var DATA_URL = "/sims/nuke-weapons.json?v=" + VERSION;
  var items = [];
  var accidents = [];
  var selected = "";
  var loaded = false;
  var loadError = "";
  var drop = null;
  var unitDrop = null;
  var burstDrop = null;
  function syncSelects() {
    if (unitDrop && unitDrop.sync) unitDrop.sync();
    if (burstDrop && burstDrop.sync) burstDrop.sync();
  }

  function $(id) {
    return document.getElementById(id);
  }

  function esc(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function isPending(item) {
    return !item || item.details_pending;
  }

  // Delivery method shown at the end of every weapon's dropdown description line.
  // Weapons with a delivery animation (nuke-history.js WEAPON_DELIVERY) use that animation's
  // system; every other weapon uses its real historical delivery method or test setup.
  var DELIVERY_METHOD = {
    "davy-crockett": "Recoilless rifle",
    "crude-terrorist": "Truck / covert",
    "b61-mod3": "F-16",
    "nk-2006": "Underground test",
    "nk-2009": "Underground test",
    "nk-2013": "Underground test",
    "improvised-heu": "Truck / covert",
    "little-boy": "B-29",
    "gadget": "Test tower",
    "fat-man": "B-29",
    "pakistan": "F-16",
    "india": "Mirage 2000",
    "w76": "SLBM",
    "nk-2017": "Underground test",
    "w80": "B-52",
    "w87": "ICBM",
    "tn8081": "Mirage 2000",
    "b61-mod7": "B-2",
    "w78": "ICBM",
    "w88": "SLBM",
    "ivy-king": "B-36",
    "topol": "ICBM",
    "w59": "ICBM",
    "b83": "B-2",
    "r12": "MRBM",
    "df4": "ICBM",
    "w39": "Bomber / missile",
    "df5": "ICBM",
    "w53": "ICBM",
    "ivy-mike": "Surface test",
    "castle-bravo": "Surface test",
    "tsar-tested": "Tu-95",
    "tsar-designed": "Tu-95"
  };
  function deliveryMethod(item) {
    if (!item) return "";
    return Object.prototype.hasOwnProperty.call(DELIVERY_METHOD, item.id) ? DELIVERY_METHOD[item.id] : "";
  }

  // Country, year, and yield already stored on the card, then the delivery method.
  // Pending cards have no country or year.
  function optionMeta(item) {
    if (!item) return "";
    var parts = [];
    if (!isPending(item)) {
      var country = item.discovering_country || item.origin_country || "";
      var year = item.discovery_year != null ? item.discovery_year : item.year;
      if (country) parts.push(String(country));
      if (year != null && year !== "") parts.push(String(year));
    }
    if (item.yield_label) parts.push(String(item.yield_label));
    var delivery = deliveryMethod(item);
    if (delivery) parts.push(delivery);
    return parts.join(" · ");
  }

  function optionLabelHtml(item) {
    var meta = optionMeta(item);
    return "<strong>" + esc(item.name) + "</strong>" + (meta ? "<em>" + esc(meta) + "</em>" : "");
  }

  function selectedItem() {
    var i;
    for (i = 0; i < items.length; i++) {
      if (items[i].id === selected) return items[i];
    }
    return null;
  }

  function factRow(label, value) {
    if (value == null || value === "") return "";
    return "<div><dt>" + esc(label) + "</dt><dd>" + esc(value) + "</dd></div>";
  }

  function historyHtml(item) {
    var rows = item.history || [];
    if (!rows.length) return "";
    return rows.map(function (row) {
      var head = (row.years ? row.years + " · " : "") + (row.name || "");
      if (row.place) head += " (" + row.place + ")";
      return '<div class="nuke-hist-row">' +
        '<p class="nuke-hist-head">' + esc(head) + "</p>" +
        (row.summary ? '<p class="nuke-hist-sum">' + esc(row.summary) + "</p>" : "") +
        "</div>";
    }).join("");
  }

  function accidentsHtml() {
    if (!accidents.length) return "";
    var rows = accidents.map(function (row) {
      var head = (row.years ? row.years + " · " : "") + (row.name || "");
      if (row.place) head += " (" + row.place + ")";
      var source = row.source || {};
      var line = source.title || "";
      if (source.publisher) line += (line ? " · " : "") + source.publisher;
      return '<div class="nuke-hist-row">' +
        '<p class="nuke-hist-head">' + esc(head) + "</p>" +
        (row.summary ? '<p class="nuke-hist-sum">' + esc(row.summary) + "</p>" : "") +
        (line ? '<p class="nuke-hist-sum">' + esc(line) + "</p>" : "") +
        "</div>";
    }).join("");
    return '<details class="nuke-accidents"><summary>Broken Arrow and lost weapons</summary>' +
      rows + "</details>";
  }

  function sourcesHtml(item) {
    var rows = item.sources || [];
    if (!rows.length) return "";
    return "<ul id=\"nuke-sources\">" + rows.map(function (row) {
      var line = row.title || "";
      if (row.publisher) line += (line ? " · " : "") + row.publisher;
      return "<li>" + esc(line) + "</li>";
    }).join("") + "</ul>";
  }

  function detailHtml(item) {
    if (!item) return "";
    if (isPending(item)) {
      return factRow("Yield", item.yield_label) + factRow("Details", "Details coming");
    }
    var statusText = item.status_label || "";
    var html = "";
    html += factRow("Discovering Country", item.discovering_country || item.origin_country);
    html += factRow("Discovery Year", item.discovery_year != null ? String(item.discovery_year) : "");
    html += factRow("Status", statusText);
    html += factRow("Yield", item.yield_label);
    html += factRow("Details", item.details);
    return html;
  }

  function render() {
    var detail = $("nuke-detail");
    var facts = $("nuke-facts");
    var history = $("nuke-history");
    var err = $("nuke-picker-error");
    if (err) {
      err.hidden = !loadError;
      err.textContent = loadError;
    }
    var picked = selectedItem();
    if (drop) {
      drop.render({
        disabled: Boolean(loadError),
        items: loadError ? [] : items.map(function (item) { return { id: item.id, name: item.name, sub: optionMeta(item) }; }),
        selected: selected,
        label: picked ? { name: picked.name, sub: optionMeta(picked) } : null,
        empty: "No weapons in this list."
      });
    }
    if (loadError) {
      if (detail) detail.hidden = true;
      return;
    }
    var item = selectedItem();
    if (!detail || !facts) return;
    if (!item) {
      detail.hidden = true;
      facts.innerHTML = "";
      if (history) history.innerHTML = "";
      return;
    }
    detail.hidden = false;
    facts.innerHTML = detailHtml(item);
    if (history) {
      var body = isPending(item) ? "" : (historyHtml(item) + sourcesHtml(item));
      history.innerHTML = body + accidentsHtml();
    }
  }

  function ensureMount() {
    var select = $("effects-weapon");
    var root = $("nuke-picker-root") || (select && select.parentNode);
    if (!root) return null;
    if (!drop && window.GsaSimUI) {
      drop = window.GsaSimUI.dropdown({
        host: root,
        before: select && select.parentNode === root ? select : null,
        prefix: "nuke",
        placeholder: "Choose weapon",
        label: "Weapon",
        onChoose: function (id) { choose(id); }
      });
    }
    // Unit and Burst use the same picker. Their selects stay as the form values.
    if (window.GsaSimUI && !unitDrop) {
      unitDrop = window.GsaSimUI.enhanceSelect($("effects-unit"), {
        prefix: "nuke-unit", label: "Unit",
        describe: function (o) { return { "0.001": "Tons of TNT", "1": "Thousands of tons of TNT", "1000": "Millions of tons of TNT" }[o.value] || ""; }
      });
      burstDrop = window.GsaSimUI.enhanceSelect($("effects-burst"), {
        prefix: "nuke-burst", label: "Burst",
        describe: function (o) { return o.value === "air" ? "Height set for the widest 5 psi ring" : "Burst at ground level, with a crater"; }
      });
    }
    if (!$("nuke-detail")) {
      var detail = document.createElement("div");
      detail.className = "hz-detail";
      detail.id = "nuke-detail";
      detail.hidden = true;
      detail.innerHTML = '<dl class="hz-facts" id="nuke-facts"></dl><div id="nuke-history"></div>';
      var hud = $("effects-hud");
      if (hud) hud.appendChild(detail);
      else root.appendChild(detail);
    } else if ($("effects-hud") && $("nuke-detail").parentNode !== $("effects-hud")) {
      $("effects-hud").appendChild($("nuke-detail"));
    }
    if (!$("nuke-picker-error")) {
      var err = document.createElement("p");
      err.id = "nuke-picker-error";
      err.className = "hz-empty";
      err.hidden = true;
      var dropEl = $("nuke-drop");
      if (dropEl && dropEl.parentNode === root) root.insertBefore(err, dropEl.nextSibling);
      else root.appendChild(err);
    }
    if (select) {
      select.classList.add("nuke-select-hidden");
      select.setAttribute("aria-hidden", "true");
      select.tabIndex = -1;
    }
    return root;
  }

  function ensureSelectOptions() {
    var select = $("effects-weapon");
    if (!select || !items.length) return;
    var have = {};
    Array.prototype.forEach.call(select.options, function (opt) {
      if (opt.value) have[opt.value] = true;
    });
    items.forEach(function (item) {
      if (have[item.id]) return;
      var opt = document.createElement("option");
      opt.value = item.id;
      opt.setAttribute("data-amount", String(item.yield_amount));
      opt.setAttribute("data-unit", String(item.yield_unit));
      opt.textContent = item.name + " (" + item.yield_label + ")";
      select.appendChild(opt);
    });
  }

  function choose(id) {
    var select = $("effects-weapon");
    selected = id || "";
    if (select && select.value !== selected) {
      select.value = selected;
      select.dispatchEvent(new Event("change", { bubbles: true }));
    }
    render();
  }

  function syncFromForm() {
    var select = $("effects-weapon");
    var yieldEl = $("effects-yield");
    var unitEl = $("effects-unit");
    if (!select) return;
    if (select.value) {
      var opt = select.options[select.selectedIndex];
      if (opt && yieldEl && unitEl) {
        if (opt.getAttribute("data-amount") !== yieldEl.value.trim() ||
            opt.getAttribute("data-unit") !== unitEl.value) {
          selected = "";
          select.value = "";
          render();
          return;
        }
      }
      selected = select.value;
    } else {
      selected = "";
    }
    render();
  }

  function bind() {
    var root = ensureMount();
    if (!root || root.getAttribute("data-nuke-picker-bound")) return;
    root.setAttribute("data-nuke-picker-bound", "1");
    var select = $("effects-weapon");
    var yieldEl = $("effects-yield");
    var unitEl = $("effects-unit");
    if (select) select.addEventListener("change", function () { syncFromForm(); setTimeout(syncSelects, 0); });
    if (yieldEl) yieldEl.addEventListener("input", syncFromForm);
    if (unitEl) unitEl.addEventListener("change", syncFromForm);
    var presets = $("effects-presets");
    if (presets) presets.addEventListener("click", function () {
      setTimeout(function () { syncFromForm(); syncSelects(); }, 0);
    });
  }

  function start() {
    if (root.SITE_LAYERS && root.SITE_LAYERS.groups && !root.SITE_LAYERS.groups.simulators) return;
    bind();
    fetch(DATA_URL, { cache: "no-cache" }).then(function (res) {
      if (!res.ok) throw new Error("Could not load weapon list");
      return res.json();
    }).then(function (data) {
      items = (data && data.items) || [];
      accidents = (data && data.accidents) || [];
      loaded = true;
      loadError = items.length ? "" : "Weapon details could not be loaded. You can still type a yield and press Launch Nuke.";
      ensureSelectOptions();
      selected = ($("effects-weapon") && $("effects-weapon").value) || "";
      render();
    }).catch(function () {
      loaded = false;
      loadError = "Weapon details could not be loaded. You can still type a yield and press Launch Nuke.";
      render();
    });
  }

  root.GsaNukePicker = {
    version: VERSION,
    start: start,
    items: function () { return items.slice(); },
    deliveryMethod: deliveryMethod,
    selected: function () { return selected; }
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})(typeof window !== "undefined" ? window : globalThis);
