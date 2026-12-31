/*
 * Mobile UI 4/8: noglobe.app comparison rows on phones.
 *
 * The Flat Earth test panels draw their comparison as div rows
 * (.gs-fet-rows > .gs-fet-row) with a heading row of column names. This copies
 * each column heading onto the cells of its row as data-gs-mobile-label, so the
 * phone CSS can show each row as a stacked card. Markup and values are not
 * changed, and nothing happens above 800px beyond the attributes.
 *
 * All classes added here are namespaced gs-mobile-.
 */
(function () {
  "use strict";
  if (window.GSNoglobeMobile) return;
  window.GSNoglobeMobile = true;

  var scheduled = false;

  function text(el) {
    return (el.textContent || "").replace(/\s+/g, " ").trim();
  }

  function label(rows) {
    var head = rows.querySelector(":scope > .gs-fet-row-head");
    if (!head) return;
    var names = Array.prototype.map.call(head.children, text);
    if (names.length < 3) return;
    rows.classList.add("gs-mobile-ng-rows");
    Array.prototype.forEach.call(rows.children, function (row) {
      if (row === head || !row.classList.contains("gs-fet-row")) return;
      Array.prototype.forEach.call(row.children, function (cell, i) {
        if (i === 0 || !names[i]) return;
        if (cell.getAttribute("data-gs-mobile-label") !== names[i]) {
          cell.setAttribute("data-gs-mobile-label", names[i]);
        }
      });
    });
  }

  function scan() {
    scheduled = false;
    Array.prototype.forEach.call(document.querySelectorAll(".gs-fet-rows"), label);
  }

  function schedule() {
    if (scheduled) return;
    scheduled = true;
    window.setTimeout(scan, 60);
  }

  function start() {
    scan();
    new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true, characterData: true });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();
