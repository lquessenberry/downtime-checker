/* Bible Scene Pictures (GS-302) — globalbiblehistory.app only.
 * Reusable framed 16:9 illustration cards for Bible history popups, with Title,
 * Scripture / Historical Reference, Caption and an Enlarge button that opens a
 * full-screen lightbox (Escape, backdrop or × closes it).
 *   window.GsaBibleScenePicHtml({ src, title, ref, caption, alt })
 *   window.GsaBibleSceneGalleryHtml([item, item, ...], { title })
 * Images are served locally from /bible-pictures/img/. Zero outbound links. */
(function (root) {
  "use strict";
  var BASE = "/bible-pictures/img/";

  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function srcOf(src) {
    src = String(src || "");
    if (src.charAt(0) === "/") return src;
    return BASE + src;
  }

  function picHtml(o) {
    o = o || {};
    var src = srcOf(o.src);
    var title = o.title || "";
    var ref = o.ref || "";
    var caption = o.caption || "";
    return '<figure class="bsp-card" data-bsp-src="' + esc(src) + '" data-bsp-title="' + esc(title) + '" data-bsp-ref="' + esc(ref) + '" data-bsp-caption="' + esc(caption) + '">' +
      '<button type="button" class="bsp-imgbtn" data-bsp-enlarge="1" title="Enlarge: ' + esc(title) + '" aria-label="Enlarge: ' + esc(title) + '">' +
        '<img class="bsp-img" src="' + esc(src) + '" alt="' + esc(o.alt || title) + '" loading="lazy" decoding="async" width="1280" height="720" />' +
      '</button>' +
      '<figcaption class="bsp-cap">' +
        (title ? '<div class="bsp-title">' + esc(title) + '</div>' : "") +
        (ref ? '<div class="bsp-ref">&#128220; ' + esc(ref) + '</div>' : "") +
        (caption ? '<div class="bsp-text">' + esc(caption) + '</div>' : "") +
        '<button type="button" class="bsp-enlarge" data-bsp-enlarge="1">&#9974; Enlarge</button>' +
      '</figcaption>' +
    '</figure>';
  }

  function galleryHtml(items, opts) {
    items = items || [];
    opts = opts || {};
    return '<div class="bsp-gallery' + (items.length === 2 ? " bsp-gallery-2" : "") + '">' +
      (opts.title ? '<div class="bsp-gallery-title">' + esc(opts.title) + '</div>' : "") +
      '<div class="bsp-gallery-grid">' + items.map(picHtml).join("") + '</div>' +
    '</div>';
  }

  function closeLightbox() {
    var z = document.getElementById("bsp-lightbox");
    if (z && z.parentNode) z.parentNode.removeChild(z);
    document.documentElement.classList.remove("bsp-lb-open");
  }

  function openLightbox(card) {
    if (!card) return;
    closeLightbox();
    var src = card.getAttribute("data-bsp-src") || "";
    var title = card.getAttribute("data-bsp-title") || "";
    var ref = card.getAttribute("data-bsp-ref") || "";
    var caption = card.getAttribute("data-bsp-caption") || "";
    var z = document.createElement("div");
    z.id = "bsp-lightbox";
    z.setAttribute("role", "dialog");
    z.setAttribute("aria-modal", "true");
    z.setAttribute("aria-label", (title || "Bible scene picture") + ", enlarged");
    z.innerHTML = '<div class="bsp-lb-bar"><span class="bsp-lb-title">' + esc(title) + '</span>' +
        '<button type="button" class="bsp-lb-close" data-bsp-close="1" title="Close" aria-label="Close">&times;</button></div>' +
      '<div class="bsp-lb-body" data-bsp-backdrop="1">' +
        '<img class="bsp-lb-img" src="' + esc(src) + '" alt="' + esc(title) + '" />' +
        '<div class="bsp-lb-cap">' +
          (ref ? '<div class="bsp-ref">&#128220; ' + esc(ref) + '</div>' : "") +
          (caption ? '<div class="bsp-text">' + esc(caption) + '</div>' : "") +
        '</div>' +
      '</div>';
    document.body.appendChild(z);
    document.documentElement.classList.add("bsp-lb-open");
    var c = z.querySelector(".bsp-lb-close");
    if (c) { try { c.focus({ preventScroll: true }); } catch (_) { c.focus(); } }
  }

  document.addEventListener("click", function (ev) {
    var t = ev.target;
    if (!t || !t.closest) return;
    var lb = document.getElementById("bsp-lightbox");
    if (lb && lb.contains(t)) {
      if (t.closest("[data-bsp-close]") || t.hasAttribute("data-bsp-backdrop")) {
        ev.preventDefault();
        ev.stopPropagation();
        closeLightbox();
      }
      return;
    }
    var b = t.closest("[data-bsp-enlarge]");
    if (!b) return;
    var card = b.closest(".bsp-card");
    if (!card) return;
    ev.preventDefault();
    ev.stopPropagation();
    openLightbox(card);
  }, true);

  document.addEventListener("keydown", function (ev) {
    if (ev.key === "Escape" && document.getElementById("bsp-lightbox")) {
      ev.preventDefault();
      ev.stopPropagation();
      closeLightbox();
    }
  }, true);

  root.GsaBibleScenePicHtml = picHtml;
  root.GsaBibleSceneGalleryHtml = galleryHtml;
  root.GsaBibleScenePicClose = closeLightbox;
})(typeof window !== "undefined" ? window : this);
