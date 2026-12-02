/**
 * Third-party licence acknowledgement gate.
 *
 * Reads the CMS acknowledgement export (via GsCms). If the file is missing,
 * the globe is not blocked. When the set_version changes, the visitor is
 * asked again. Acceptance is stored only in localStorage (gs.licenceAckVersion).
 */
(function (root) {
  "use strict";
  var KEY = "gs.licenceAckVersion";
  var doc = root.document;

  function acceptedVersion() {
    try {
      var v = root.localStorage.getItem(KEY) || "";
      return /^[a-f0-9]{8,64}$/.test(v) ? v : "";
    } catch (e) {
      return "";
    }
  }

  function accept(version) {
    if (!version || !/^[a-f0-9]{8,64}$/.test(version)) return false;
    try { root.localStorage.setItem(KEY, version); } catch (e) { return false; }
    return true;
  }

  function escapeText(s) {
    return String(s || "").replace(/[&<>"']/g, function (c) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c];
    });
  }

  function setOpen(el, open) {
    if (!el) return;
    el.hidden = !open;
    el.setAttribute("aria-hidden", open ? "false" : "true");
  }

  // Product-landing heroes frame the globe with ?embed=1. The acknowledgement
  // gate stays on the full app. The hero cannot dismiss a modal inside the frame.
  function embedMode() {
    try {
      return /(?:^|[?&])embed=1(?:&|$)/.test(String(root.location && root.location.search || ""));
    } catch (e) {
      return false;
    }
  }

  function apply(store) {
    var el = doc && doc.getElementById("licence-ack");
    if (embedMode()) {
      setOpen(el, false);
      return { shown: false, reason: "embed" };
    }
    var ack = (store && store.acknowledgement)
      || (root.GsCms && typeof root.GsCms.acknowledgement === "function" ? root.GsCms.acknowledgement() : null);
    if (!ack || !ack.set_version || !ack.items || !ack.items.length) {
      setOpen(el, false);
      return { shown: false, reason: "missing" };
    }
    if (acceptedVersion() === ack.set_version) {
      setOpen(el, false);
      return { shown: false, reason: "accepted", version: ack.set_version };
    }
    if (!el) return { shown: false, reason: "no-dom", version: ack.set_version };

    var title = el.querySelector("#licence-ack-title");
    var intro = el.querySelector("[data-licence-intro]");
    var list = el.querySelector("[data-licence-list]");
    var box = el.querySelector("[data-licence-accept]");
    var btn = el.querySelector("[data-licence-submit]");
    if (title) title.textContent = ack.title || "Third-party licences";
    if (intro) intro.textContent = ack.intro || "";
    if (list) {
      var rows = ack.items.map(function (it) {
        var href = it.terms_url || it.url || "";
        var lic = escapeText(it.licence_label);
        if (href) lic = '<a href="' + escapeText(href) + '" rel="noreferrer" target="_blank">' + lic + "</a>";
        return "<tr><td>" + escapeText(it.source) + "</td><td>" + lic + "</td><td>" + escapeText(it.attribution) + "</td></tr>";
      });
      list.innerHTML = "<table><thead><tr><th>Source</th><th>Licence</th><th>Attribution</th></tr></thead><tbody>"
        + rows.join("") + "</tbody></table>";
    }
    if (box) box.checked = false;
    if (btn) {
      btn.disabled = true;
      btn.onclick = function () {
        if (!box || !box.checked) return;
        if (accept(ack.set_version)) setOpen(el, false);
      };
    }
    if (box) {
      box.onchange = function () { if (btn) btn.disabled = !box.checked; };
    }
    setOpen(el, true);
    return { shown: true, version: ack.set_version };
  }

  function boot() {
    apply();
    if (doc && doc.addEventListener) {
      doc.addEventListener("gs-cms-updated", function (e) { apply(e && e.detail); });
    }
    if (root.GsCms && typeof root.GsCms.refresh === "function") {
      try { root.GsCms.refresh().then(function (s) { apply(s); }); } catch (e) { /* ignore */ }
    }
  }

  root.GsLicenceAck = { KEY: KEY, acceptedVersion: acceptedVersion, accept: accept, apply: apply };

  if (!doc) return;
  if (doc.readyState === "loading") doc.addEventListener("DOMContentLoaded", boot);
  else boot();
})(typeof window !== "undefined" ? window : globalThis);
