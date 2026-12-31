/* Mobile UI 3/8: globalsims simulator forms on phones.
 *
 * On phones (800px and below) each simulator panel (.effects-hud) is arranged
 * as the mobile-sim-stepper component: 1 Location (intro, presets, historical
 * events, where to tap), 2 Parameters (sliders and options, Run simulation),
 * 3 Results (timeline, counter, full results). The original nodes are moved,
 * not copied, so every control keeps its own behaviour. Simulation code and
 * formulas are not touched. Above 800px the original order is restored.
 *
 * All classes added here are namespaced gs-mobile-.
 */
(function () {
  "use strict";
  if (window.GSSimsMobileForms) return;

  var MOBILE = "(max-width: 800px)";
  var HUD_IDS = ["effects-hud", "hz-hud", "tn-hud", "as-hud", "eq-hud", "vo-hud", "hu-hud", "wf-hud", "db-hud", "fl-hud"];
  var STEP_NAMES = ["Location", "Parameters", "Results"];
  var scheduled = false;
  var applying = false;
  var states = typeof WeakMap === "function" ? new WeakMap() : null;

  function isMobile() {
    return window.matchMedia(MOBILE).matches;
  }

  function isChrome(node) {
    if (node.nodeType !== 1) return true;
    var c = node.classList;
    return c.contains("effects-hud-head") || c.contains("gs-launch-panel") || c.contains("sw-resize") ||
      c.contains("gspw-controls") || c.contains("sw-controls") || node.hasAttribute("data-gs-mobile-sim-stepper");
  }

  function isLocation(node) {
    if (node.nodeType !== 1) return false;
    var id = node.id || "";
    var c = node.classList;
    if (/-(prepick|histpick|chistpick|drop|drop-host|drop-title|bio-host|bio-title|preset-note)$/.test(id)) return true;
    if (id === "nuke-picker-root" || c.contains("nh-wrap")) return true;
    if (c.contains("effects-lede")) return true;
    if (node.tagName === "P" && /-label$/.test(c[0] || "") === false && Array.prototype.some.call(c, function (k) { return /-label$/.test(k); })) {
      var next = node.nextElementSibling;
      return !!next && isLocation(next);
    }
    if (node.tagName === "LABEL" && node.querySelector("#vo-find")) return true;
    if (id === "vo-hits") return true;
    return false;
  }

  function isRun(node) {
    return node.nodeType === 1 && (node.classList.contains("sim-run") || node.id === "effects-calc");
  }

  function isResults(node) {
    if (node.nodeType !== 1) return false;
    var c = node.classList;
    var id = node.id || "";
    return c.contains("sim-tl") || c.contains("hz-counter") || c.contains("hz-actions") || c.contains("hz-linkbtn") ||
      c.contains("hz-disc") || id === "effects-presets" || id === "effects-note" || id === "nuke-detail";
  }

  function sheetMarkup(hud) {
    var sid = "gs-mobile-" + (hud.id || "sim") + "-sheet";
    var d = document.createElement("div");
    d.className = "gs-mobile-sheet gs-mobile-sim-sheet";
    d.setAttribute("data-gs-mobile-sheet", "");
    d.setAttribute("data-gs-mobile-sim-sheet", "");
    d.setAttribute("data-gs-mobile-open", "false");
    d.setAttribute("data-gs-mobile-sheet-id", sid);
    var title = hud.querySelector(".effects-hud-head h2");
    var name = title ? title.textContent.replace(/\s+/g, " ").trim() : "Simulator";
    d.innerHTML = '<button type="button" class="gs-mobile-sheet__toggle" data-gs-mobile-sheet-toggle aria-expanded="false" aria-controls="' + sid + '-panel">' +
      '<span class="gs-mobile-sheet__grip" aria-hidden="true"></span>' +
      '<span class="gs-mobile-sheet__title" id="' + sid + '-label"></span>' +
      '<span class="gs-mobile-sheet__chevron" aria-hidden="true"></span></button>' +
      '<div class="gs-mobile-sheet__panel" id="' + sid + '-panel" role="region" aria-labelledby="' + sid + '-label" data-gs-mobile-sheet-panel>' +
      '<div class="gs-mobile-sheet__body" data-gs-mobile-sheet-body></div>' +
      '<div class="gs-mobile-sheet__actions" data-gs-mobile-sheet-actions></div></div>';
    d.querySelector(".gs-mobile-sheet__title").textContent = name + " controls";
    return d;
  }

  function stepperMarkup(hudId) {
    var d = document.createElement("div");
    d.className = "gs-mobile-stepper gs-mobile-sim-steps";
    d.setAttribute("data-gs-mobile-stepper", "");
    d.setAttribute("data-gs-mobile-sim-stepper", "");
    d.setAttribute("data-gs-mobile-step", "1");
    d.setAttribute("role", "group");
    d.setAttribute("aria-label", "Simulation steps");
    var html = '<ol class="gs-mobile-stepper__list" data-gs-mobile-stepper-list>';
    STEP_NAMES.forEach(function (name, i) {
      html += '<li class="gs-mobile-stepper__item"><button type="button" class="gs-mobile-stepper__step" data-gs-mobile-stepper-goto="' + (i + 1) + '"' +
        (i === 0 ? ' aria-current="step"' : "") + '><span class="gs-mobile-stepper__num" aria-hidden="true">' + (i + 1) +
        '</span><span class="gs-mobile-stepper__name">' + name + "</span></button></li>";
    });
    html += '</ol><p class="gs-mobile-stepper__status gs-mobile-vh" aria-live="polite" data-gs-mobile-stepper-status></p>';
    ["location", "parameters", "results"].forEach(function (key, i) {
      var pid = "gs-mobile-" + hudId + "-step-" + (i + 1);
      html += '<section class="gs-mobile-stepper__panel" data-gs-mobile-stepper-panel="' + (i + 1) + '" id="' + pid + '" aria-labelledby="' + pid + '-heading" tabindex="-1">' +
        '<h3 class="gs-mobile-stepper__heading" id="' + pid + '-heading">' + STEP_NAMES[i] + "</h3>" +
        '<div class="gs-mobile-sim-steps__slot" data-gs-mobile-sim-slot="' + (i + 1) + '"></div></section>';
    });
    html += '<div class="gs-mobile-stepper__nav" data-gs-mobile-stepper-nav>' +
      '<button type="button" class="gs-mobile-btn gs-mobile-stepper__back" data-gs-mobile-stepper-back>Back</button>' +
      '<button type="button" class="gs-mobile-btn gs-mobile-btn--primary gs-mobile-stepper__next" data-gs-mobile-stepper-next>Next</button>' +
      "</div>";
    d.innerHTML = html;
    return d;
  }

  // Classify one node into step 1, 2 or 3. Containers whose children belong to
  // different steps are split (their children are classified instead).
  function place(node, slots, step) {
    if (node.nodeType !== 1) return;
    if (isChrome(node)) return;
    var id = node.id || "";
    if (node.classList.contains("sim-common-inputs") || id === "tn-body" || id === "hz-detail") {
      Array.prototype.slice.call(node.children).forEach(function (child) { place(child, slots, step); });
      return;
    }
    if (id === "effects-calc") {
      Array.prototype.slice.call(node.children).forEach(function (child) {
        if (child.querySelector && child.querySelector("#effects-go")) slots[1].appendChild(child);
        else if (isLocation(child)) slots[0].appendChild(child);
        else slots[1].appendChild(child);
      });
      return;
    }
    if (node.classList.contains("sim-run")) {
      // The place hint belongs with Location; the Run button stays in Parameters.
      var hint = node.querySelector(":scope > .hz-place");
      if (hint) slots[0].appendChild(hint);
      slots[1].appendChild(node);
      return;
    }
    if (id === "hz-stages" || id === "hz-legend" || node.classList.contains("hz-hist-row") || id === "hz-pins") {
      slots[2].appendChild(node);
      return;
    }
    if (node.classList.contains("hz-actions") && node.querySelector("#hz-about")) {
      slots[1].appendChild(node);
      return;
    }
    if (id === "hz-facts") {
      slots[1].appendChild(node);
      return;
    }
    if (isResults(node)) {
      slots[2].appendChild(node);
      return;
    }
    if (isLocation(node)) {
      slots[0].appendChild(node);
      return;
    }
    slots[step || 1].appendChild(node);
  }

  function fold(hud) {
    if (hud.querySelector(":scope > [data-gs-mobile-sim-sheet]")) return;
    var stepper = stepperMarkup(hud.id || "sim");
    var stepsRoot = stepper;
    var slots = [1, 2, 3].map(function (n) { return stepper.querySelector('[data-gs-mobile-sim-slot="' + n + '"]'); });
    var record = [];
    var kids = Array.prototype.slice.call(hud.childNodes);
    kids.forEach(function (node) {
      if (node.nodeType === 1 && node.classList.contains("sim-common-inputs")) {
        // keep container in place order via marker
      }
    });
    // Record original positions with comment markers so unfold restores order.
    kids.forEach(function (node) {
      if (node.nodeType !== 1 || isChrome(node)) return;
      var marker = document.createComment("gs-mobile-sim");
      hud.insertBefore(marker, node);
      record.push({ marker: marker, node: node, container: null });
      if (node.classList.contains("sim-common-inputs") || node.id === "tn-body" || node.id === "hz-detail" || node.id === "effects-calc") {
        Array.prototype.slice.call(node.childNodes).forEach(function (child) {
          if (child.nodeType !== 1) return;
          var m2 = document.createComment("gs-mobile-sim");
          node.insertBefore(m2, child);
          record.push({ marker: m2, node: child, container: node });
          if (child.classList.contains("sim-run")) {
            var hint = child.querySelector(":scope > .hz-place");
            if (hint) {
              var m3 = document.createComment("gs-mobile-sim");
              child.insertBefore(m3, hint);
              record.push({ marker: m3, node: hint, container: child });
            }
          }
        });
      }
      if (node.classList.contains("sim-run")) {
        var hint2 = node.querySelector(":scope > .hz-place");
        if (hint2) {
          var m4 = document.createComment("gs-mobile-sim");
          node.insertBefore(m4, hint2);
          record.push({ marker: m4, node: hint2, container: node });
        }
      }
    });

    var sheet = sheetMarkup(hud);
    sheet.querySelector("[data-gs-mobile-sheet-body]").appendChild(stepper);
    stepper = sheet;
    var anchor = hud.querySelector(":scope > .gs-launch-panel") || hud.querySelector(":scope > .effects-hud-head");
    if (anchor && anchor.nextSibling) hud.insertBefore(stepper, anchor.nextSibling);
    else if (anchor) hud.appendChild(stepper);
    else hud.insertBefore(stepper, hud.firstChild);

    kids.forEach(function (node) { place(node, slots, 1); });

    hud.classList.add("gs-mobile-sim-on");
    if (states) states.set(hud, { stepper: stepper, record: record, step: 1 });

    if (window.Drupal && Drupal.attachBehaviors) {
      Drupal.attachBehaviors(document, window.drupalSettings);
    }
    var api = stepsRoot.gsMobileUiSimStepper;
    var saved = hud.getAttribute("data-gs-mobile-sim-saved-step");
    if (api && saved) api.go(parseInt(saved, 10) || 1);
    stepsRoot.addEventListener("gs-mobile-step-change", function (e) {
      hud.setAttribute("data-gs-mobile-sim-saved-step", String(e.detail.step));
      hud.scrollTop = 0;
    });
  }

  function unfold(hud) {
    var st = states && states.get(hud);
    hud.classList.remove("gs-mobile-sim-on");
    if (!st) return;
    // Restore deepest nodes first (hints), then children, then top-level nodes.
    st.record.slice().reverse().forEach(function (r) {
      if (r.marker.parentNode) {
        r.marker.parentNode.insertBefore(r.node, r.marker.nextSibling);
      }
    });
    st.record.forEach(function (r) { if (r.marker.parentNode) r.marker.parentNode.removeChild(r.marker); });
    if (st.stepper.parentNode) st.stepper.parentNode.removeChild(st.stepper);
    states.delete(hud);
  }

  function apply() {
    scheduled = false;
    applying = true;
    try {
      HUD_IDS.forEach(function (id) {
        var hud = document.getElementById(id);
        if (!hud) return;
        if (isMobile()) fold(hud);
        else unfold(hud);
        var sh = hud.querySelector(":scope > [data-gs-mobile-sim-sheet]");
        if (sh) {
          var vis = isMobile() && !hud.hidden && hud.getBoundingClientRect().height > 0;
          sh.classList.toggle("gs-mobile-sim-sheet--idle", !vis);
        }
      });
    } finally {
      setTimeout(function () { applying = false; }, 0);
    }
  }

  function schedule() {
    if (scheduled) return;
    scheduled = true;
    window.requestAnimationFrame(apply);
  }

  // After Run simulation, show the Results step.
  document.addEventListener("click", function (e) {
    if (!isMobile() || !e.target || !e.target.closest) return;
    var go = e.target.closest(".sim-go, #effects-go");
    if (!go) return;
    var stepper = go.closest("[data-gs-mobile-sim-stepper]") || (go.closest(".effects-hud") && go.closest(".effects-hud").querySelector("[data-gs-mobile-sim-stepper]"));
    if (!stepper) return;
    setTimeout(function () {
      if (stepper.gsMobileUiSimStepper) stepper.gsMobileUiSimStepper.go(3);
    }, 50);
  });

  var observer = new MutationObserver(function (list) {
    if (applying) return;
    for (var i = 0; i < list.length; i++) {
      var t = list[i].target;
      if (t.nodeType === 1 && t.closest && t.closest("[data-gs-mobile-sim-stepper]")) continue;
      schedule();
      return;
    }
  });
  observer.observe(document.documentElement, { childList: true, subtree: true });

  var mq = window.matchMedia(MOBILE);
  if (mq.addEventListener) mq.addEventListener("change", schedule);
  else if (mq.addListener) mq.addListener(schedule);

  window.GSSimsMobileForms = { apply: apply };
  schedule();
})();
