/* Global Status · Nuke Simulator weapon picker.
   Black .hz-item cards plus a hidden #effects-weapon select so
   effects-radius.js yield math stays unchanged. */
(function (root) {
  "use strict";

  var VERSION = "20261204b1";
  var DATA_URL = "/sims/nuke-weapons.json?v=" + VERSION;
  var items = [];
  var accidents = [];
  var selected = "";
  var menuOpen = false;
  var loaded = false;
  var loadError = "";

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

  // Country, year, and yield already stored on the card. Pending cards have no country or year.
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
    var tabs = $("nuke-tabs");
    var list = $("nuke-list");
    var detail = $("nuke-detail");
    var facts = $("nuke-facts");
    var history = $("nuke-history");
    var err = $("nuke-picker-error");
    if (err) {
      err.hidden = !loadError;
      err.textContent = loadError;
    }
    var menu = $("nuke-drop-menu");
    var dropBtn = $("nuke-drop-btn");
    var dropLabel = $("nuke-drop-label");
    var picked = selectedItem();
    if (dropLabel) {
      if (picked) dropLabel.innerHTML = optionLabelHtml(picked);
      else dropLabel.textContent = "Choose weapon";
    }
    if (dropBtn) dropBtn.setAttribute("aria-expanded", menuOpen && !loadError ? "true" : "false");
    if (menu) menu.hidden = !menuOpen || Boolean(loadError);
    if (!list) return;
    if (loadError) {
      if (tabs) tabs.innerHTML = "";
      list.innerHTML = "";
      if (detail) detail.hidden = true;
      return;
    }
    if (tabs) tabs.hidden = true;
    if (!items.length) {
      list.innerHTML = '<p class="hz-empty">No weapons in this list.</p>';
    } else {
      list.innerHTML = items.map(function (item) {
        var on = item.id === selected;
        return '<button type="button" class="hz-item' + (on ? " on" : "") +
          '" data-nuke-item="' + esc(item.id) + '" aria-pressed="' + on + '">' +
          optionLabelHtml(item) + "</button>";
      }).join("");
    }
    if (menuOpen && menu) {
      var onCard = list.querySelector(".hz-item.on");
      if (onCard) {
        var menuRect = menu.getBoundingClientRect();
        var cardRect = onCard.getBoundingClientRect();
        if (cardRect.top < menuRect.top) menu.scrollTop -= menuRect.top - cardRect.top;
        else if (cardRect.bottom > menuRect.bottom) menu.scrollTop += cardRect.bottom - menuRect.bottom;
      }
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
    if (!$("nuke-drop")) {
      var drop = document.createElement("div");
      drop.className = "hz-drop";
      drop.id = "nuke-drop";
      drop.innerHTML =
        '<button type="button" class="hz-drop-btn" id="nuke-drop-btn" aria-expanded="false" aria-controls="nuke-drop-menu">' +
        '<span id="nuke-drop-label" class="hz-drop-label">Choose weapon</span><span class="hz-drop-caret" aria-hidden="true"></span></button>' +
        '<div class="hz-drop-menu" id="nuke-drop-menu" hidden>' +
        '<div class="hz-list" id="nuke-list"></div></div>';
      if (select) root.insertBefore(drop, select);
      else root.appendChild(drop);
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
    menuOpen = false;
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
    root.addEventListener("click", function (event) {
      if (event.target.closest("#nuke-drop-btn")) {
        menuOpen = !menuOpen;
        render();
        return;
      }
      var itemBtn = event.target.closest("[data-nuke-item]");
      if (itemBtn) choose(itemBtn.getAttribute("data-nuke-item"));
    });
    document.addEventListener("click", function (event) {
      var drop = $("nuke-drop");
      if (!drop || !menuOpen) return;
      if (event.target && (drop.contains(event.target) || !event.target.isConnected)) return;
      menuOpen = false;
      render();
    });
    var select = $("effects-weapon");
    var yieldEl = $("effects-yield");
    var unitEl = $("effects-unit");
    if (select) select.addEventListener("change", syncFromForm);
    if (yieldEl) yieldEl.addEventListener("input", syncFromForm);
    if (unitEl) unitEl.addEventListener("change", syncFromForm);
    var presets = $("effects-presets");
    if (presets) presets.addEventListener("click", function () {
      setTimeout(syncFromForm, 0);
    });
  }

  function start() {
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
    selected: function () { return selected; }
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})(typeof window !== "undefined" ? window : globalThis);
