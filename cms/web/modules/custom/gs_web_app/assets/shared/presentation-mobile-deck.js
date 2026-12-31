/* Mobile UI 2/8: shared Presentation Mode mobile deck.
 *
 * On phones (800px and below) the Presentation Mode picker stops stacking every
 * category row. The category rows are folded into the mobile-presentation-deck
 * component: a category picker, one card at a time with swipe, Previous/Next
 * and a progress bar. The cards are the original .sp-card elements, moved (not
 * copied), so selecting, Present and Show more keep working through the
 * presentation engine's own click handling. Above 800px nothing is changed;
 * if the window grows past 800px the original rows are put back.
 *
 * All classes added here are namespaced gs-mobile-.
 */
(function () {
  "use strict";
  if (window.GSPresentationMobileDeck) return;

  var MOBILE = "(max-width: 800px)";
  var memory = { cat: "", index: 0, search: null };
  var applying = false;
  var scheduled = false;

  function isMobile() {
    return window.matchMedia(MOBILE).matches;
  }

  function deckMarkup() {
    var d = document.createElement("div");
    d.className = "gs-mobile-deck gs-mobile-pres-deck";
    d.setAttribute("data-gs-mobile-deck", "");
    d.setAttribute("role", "region");
    d.setAttribute("aria-roledescription", "carousel");
    d.setAttribute("aria-label", "Presentation cards");
    d.innerHTML =
      '<div class="gs-mobile-deck__picker" data-gs-mobile-deck-picker>' +
        '<label class="gs-mobile-deck__picker-label" for="gs-mobile-pres-category">Category</label>' +
        '<select class="gs-mobile-deck__select" id="gs-mobile-pres-category" data-gs-mobile-deck-select>' +
          '<option value="">All categories</option>' +
        "</select>" +
        '<div class="gs-mobile-deck__categories" data-gs-mobile-deck-categories hidden></div>' +
      "</div>" +
      '<div class="gs-mobile-pres-deck__actions" data-gs-mobile-pres-actions></div>' +
      '<div class="gs-mobile-deck__track" data-gs-mobile-deck-track tabindex="0" aria-live="polite"></div>' +
      '<div class="gs-mobile-deck__controls" data-gs-mobile-deck-controls>' +
        '<button type="button" class="gs-mobile-btn gs-mobile-deck__prev" data-gs-mobile-deck-prev aria-label="Previous card"><span aria-hidden="true">&#8249;</span></button>' +
        '<div class="gs-mobile-deck__progress" role="progressbar" aria-label="Deck progress" aria-valuemin="1" aria-valuemax="1" aria-valuenow="1" data-gs-mobile-deck-progress>' +
          '<span class="gs-mobile-deck__progress-fill" data-gs-mobile-deck-progress-fill></span>' +
        "</div>" +
        '<span class="gs-mobile-deck__count" data-gs-mobile-deck-count aria-hidden="true"></span>' +
        '<button type="button" class="gs-mobile-btn gs-mobile-deck__next" data-gs-mobile-deck-next aria-label="Next card"><span aria-hidden="true">&#8250;</span></button>' +
      "</div>";
    return d;
  }

  function currentSearch(overlay) {
    var s = overlay.querySelector("[data-sp-search]");
    return s ? s.value : "";
  }

  function fold(overlay) {
    var rowsWrap = overlay.querySelector("[data-sp-rows]");
    if (!rowsWrap || overlay.querySelector("[data-gs-mobile-pres-deck]")) return;
    var rows = Array.prototype.slice.call(rowsWrap.querySelectorAll(":scope > .sp-row"));
    if (!rows.length) return;

    var search = currentSearch(overlay);
    if (memory.search !== search) {
      memory.cat = "";
      memory.index = 0;
      memory.search = search;
    }

    var deck = deckMarkup();
    deck.setAttribute("data-gs-mobile-pres-deck", "");
    var track = deck.querySelector("[data-gs-mobile-deck-track]");
    var cats = deck.querySelector("[data-gs-mobile-deck-categories]");
    var actions = deck.querySelector("[data-gs-mobile-pres-actions]");

    rows.forEach(function (row) {
      var cat = row.getAttribute("data-sp-row") || "";
      var head = row.querySelector(".sp-row-head h3");
      var label = head ? (head.childNodes[0] ? String(head.childNodes[0].textContent || "").trim() : "") : cat;
      var opt = document.createElement("span");
      opt.setAttribute("data-gs-mobile-category", cat);
      opt.textContent = label || cat;
      cats.appendChild(opt);

      var selectBtn = row.querySelector('[data-sp="select-cat"]');
      if (selectBtn) {
        selectBtn.classList.add("gs-mobile-pres-deck__select-cat");
        selectBtn.setAttribute("data-gs-mobile-pres-cat", cat);
        actions.appendChild(selectBtn);
      }
      Array.prototype.slice.call(row.querySelectorAll(".sp-track > *")).forEach(function (card) {
        card.setAttribute("data-gs-mobile-category", cat);
        card.setAttribute("data-gs-mobile-category-label", label || cat);
        track.appendChild(card);
      });
      row.classList.add("gs-mobile-pres-deck__folded-row");
    });

    rowsWrap.appendChild(deck);
    overlay.classList.add("gs-mobile-pres-deck-on");

    // Attach from the document: a detached-context attach did not initialise
    // the deck component here. once() keeps already-initialised decks untouched.
    if (window.Drupal && Drupal.attachBehaviors) {
      Drupal.attachBehaviors(document, window.drupalSettings);
    }
    if (!deck.gsMobileUiPresentationDeck && window.Drupal && Drupal.behaviors && Drupal.behaviors.gsMobileUiPresentationDeck) {
      Drupal.behaviors.gsMobileUiPresentationDeck.attach(document, window.drupalSettings);
    }
    var api = deck.gsMobileUiPresentationDeck;
    if (api) {
      deck.addEventListener("gs-mobile-deck-change", function (e) {
        memory.cat = e.detail.category || "";
        memory.index = e.detail.index || 0;
        syncActions(deck);
      });
      if (memory.cat && deck.querySelector('[data-gs-mobile-deck-select] option[value="' + cssEscape(memory.cat) + '"]')) {
        api.category(memory.cat);
      }
      if (memory.index) api.go(memory.index);
      syncActions(deck);
    }
  }

  function cssEscape(v) {
    return window.CSS && CSS.escape ? CSS.escape(v) : String(v).replace(/["\\]/g, "\\$&");
  }

  function syncActions(deck) {
    var select = deck.querySelector("[data-gs-mobile-deck-select]");
    var cat = select ? select.value : "";
    var shown = 0;
    deck.querySelectorAll("[data-gs-mobile-pres-cat]").forEach(function (b) {
      var on = !!cat && b.getAttribute("data-gs-mobile-pres-cat") === cat;
      b.hidden = !on;
      if (on) shown++;
    });
    var actions = deck.querySelector("[data-gs-mobile-pres-actions]");
    if (actions) actions.hidden = shown === 0;
  }

  function unfold(overlay) {
    var deck = overlay.querySelector("[data-gs-mobile-pres-deck]");
    overlay.classList.remove("gs-mobile-pres-deck-on");
    if (!deck) return;
    var rowsWrap = deck.parentNode;
    Array.prototype.slice.call(rowsWrap.querySelectorAll(":scope > .sp-row")).forEach(function (row) {
      var cat = row.getAttribute("data-sp-row") || "";
      var track = row.querySelector(".sp-track");
      var actions = row.querySelector(".sp-row-actions");
      var btn = deck.querySelector('[data-gs-mobile-pres-cat="' + cssEscape(cat) + '"]');
      if (btn && actions) {
        btn.hidden = false;
        btn.classList.remove("gs-mobile-pres-deck__select-cat");
        actions.insertBefore(btn, actions.firstChild);
      }
      if (track) {
        deck.querySelectorAll('[data-gs-mobile-deck-track] > [data-gs-mobile-category="' + cssEscape(cat) + '"]').forEach(function (card) {
          var more = track.querySelector('[data-sp="row-more"]');
          if (card.getAttribute("data-sp") === "row-more" || !more) track.appendChild(card);
          else track.insertBefore(card, more);
        });
      }
      row.classList.remove("gs-mobile-pres-deck__folded-row");
    });
    deck.remove();
  }

  function apply() {
    scheduled = false;
    var overlay = document.querySelector(".sp-overlay");
    if (!overlay) return;
    applying = true;
    try {
      if (isMobile()) fold(overlay);
      else unfold(overlay);
    } finally {
      setTimeout(function () { applying = false; }, 0);
    }
  }

  function schedule() {
    if (scheduled) return;
    scheduled = true;
    window.requestAnimationFrame(apply);
  }

  var observer = new MutationObserver(function () {
    if (applying) return;
    schedule();
  });
  observer.observe(document.documentElement, { childList: true, subtree: true });

  var mq = window.matchMedia(MOBILE);
  if (mq.addEventListener) mq.addEventListener("change", schedule);
  else if (mq.addListener) mq.addListener(schedule);

  // Keep the chosen category in step when the deck's own select changes.
  document.addEventListener("change", function (e) {
    if (e.target && e.target.matches && e.target.matches("[data-gs-mobile-pres-deck] [data-gs-mobile-deck-select]")) {
      var deck = e.target.closest("[data-gs-mobile-pres-deck]");
      if (deck) setTimeout(function () { syncActions(deck); }, 0);
    }
  });

  window.GSPresentationMobileDeck = { apply: apply };
  schedule();
})();
