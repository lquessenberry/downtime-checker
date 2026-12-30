/* Signal History & How It Works — Popup Window, Full-Screen Image Viewer, & Presentation Mode Renderer. */
(function (root) {
  "use strict";

  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function assetUrl(rel) {
    var v = (document.body && document.body.dataset && document.body.dataset.version) || "2026-12-28";
    var raw = "/sdrmesh-web/" + String(rel || "").replace(/^\/+/, "") + "?v=" + encodeURIComponent(v);
    return typeof root.GS_REWRITE_ASSET_URL === "function" ? root.GS_REWRITE_ASSET_URL(raw) : raw;
  }

  function allOrder() {
    var C = root.SdrCatalog;
    var out = [];
    if (C && Array.isArray(C.layers)) {
      C.layers.forEach(function (l) {
        out.push({ id: l.id, title: l.title, group: l.group, desc: l.desc, isTool: false });
      });
    }
    if (C && Array.isArray(C.tools)) {
      C.tools.forEach(function (t) {
        out.push({ id: "tool-" + t.id, title: t.title, group: "tools", desc: t.desc, isTool: true });
      });
    }
    return out;
  }

  function normalizeId(rawId) {
    var D = root.SdrSignalHistoryData || {};
    if (!rawId) return null;
    if (D[rawId]) return rawId;
    if (D["tool-" + rawId]) return "tool-" + rawId;
    var C = root.SdrCatalog;
    if (C && typeof C.resolve === "function") {
      var resolved = C.resolve(rawId);
      if (resolved && D[resolved.id]) return resolved.id;
    }
    return null;
  }

  function getEntry(rawId) {
    var id = normalizeId(rawId);
    if (!id) return null;
    var D = root.SdrSignalHistoryData || {};
    var rec = D[id];
    if (!rec) return null;
    var meta = allOrder().find(function (x) { return x.id === id; }) || { id: id, title: id, group: "", desc: "", isTool: id.indexOf("tool-") === 0 };
    var C = root.SdrCatalog;
    var groupLabel = "Signal & Tool";
    if (C && Array.isArray(C.groups)) {
      var g = C.groups.find(function (pair) { return pair[0] === meta.group; });
      if (g) groupLabel = g[1];
    }
    return {
      id: id,
      title: meta.title,
      desc: meta.desc,
      group: meta.group,
      groupLabel: groupLabel,
      isTool: meta.isTool,
      subtitle: rec.subtitle,
      eraSpan: rec.eraSpan,
      diagramUrl: assetUrl("img/history/" + rec.diagram),
      diagramCaption: rec.diagramCaption,
      photoUrl: assetUrl("img/" + rec.photo),
      photoCaption: rec.photoCaption,
      earlyOrigins: rec.earlyOrigins,
      timeline: rec.timeline || [],
      howItWorks: rec.howItWorks || {}
    };
  }

  function hostEl() {
    return document.fullscreenElement || document.body;
  }

  /* ==================== CLICK-TO-ENLARGE IMAGE LIGHTBOX ==================== */
  var lightboxEl = null;

  function closeLightbox() {
    if (lightboxEl && lightboxEl.parentNode) lightboxEl.parentNode.removeChild(lightboxEl);
    lightboxEl = null;
  }

  function openLightbox(src, caption) {
    closeLightbox();
    var el = document.createElement("div");
    el.className = "sh-lightbox";
    el.setAttribute("role", "dialog");
    el.setAttribute("aria-modal", "true");
    el.setAttribute("aria-label", caption || "Enlarged signal diagram");
    el.innerHTML =
      '<button type="button" class="sh-lightbox-close" aria-label="Close image viewer">×</button>' +
      '<img class="sh-lightbox-img" src="' + esc(src) + '" alt="' + esc(caption || "Signal diagram") + '">' +
      (caption ? '<p class="sh-lightbox-cap">' + esc(caption) + "</p>" : "");
    el.addEventListener("click", function (ev) {
      if (ev.target === el || (ev.target.closest && ev.target.closest(".sh-lightbox-close"))) {
        closeLightbox();
      }
    });
    hostEl().appendChild(el);
    lightboxEl = el;
  }

  /* ==================== RESIZABLE / DRAGGABLE / MINIMIZABLE / FULL-SCREEN WINDOW ==================== */
  var winEl = null;
  var currentId = null;

  function clampWindow(el) {
    if (!el || el.classList.contains("is-fullscreen") || el.classList.contains("is-minimized")) return;
    var vw = window.innerWidth;
    var vh = window.innerHeight;
    var rect = el.getBoundingClientRect();
    var w = Math.min(rect.width, vw - 16);
    var h = Math.min(rect.height, vh - 16);
    var l = Math.max(8, Math.min(rect.left, vw - w - 8));
    var t = Math.max(8, Math.min(rect.top, vh - h - 8));
    el.style.width = Math.round(w) + "px";
    el.style.height = Math.round(h) + "px";
    el.style.left = Math.round(l) + "px";
    el.style.top = Math.round(t) + "px";
  }

  function wireDragAndResize(el) {
    var head = el.querySelector(".sh-head");
    if (head) {
      head.addEventListener("pointerdown", function (ev) {
        if (ev.target && ev.target.closest && ev.target.closest("button")) return;
        if (el.classList.contains("is-fullscreen") || el.classList.contains("is-minimized")) return;
        var rect = el.getBoundingClientRect();
        var sx = ev.clientX, sy = ev.clientY, sl = rect.left, st = rect.top;
        head.setPointerCapture(ev.pointerId);
        function move(m) {
          var vw = window.innerWidth, vh = window.innerHeight;
          var nl = Math.max(8, Math.min(sl + (m.clientX - sx), vw - rect.width - 8));
          var nt = Math.max(8, Math.min(st + (m.clientY - sy), vh - 60));
          el.style.left = Math.round(nl) + "px";
          el.style.top = Math.round(nt) + "px";
        }
        function up() {
          head.removeEventListener("pointermove", move);
          head.removeEventListener("pointerup", up);
          head.removeEventListener("pointercancel", up);
        }
        head.addEventListener("pointermove", move);
        head.addEventListener("pointerup", up);
        head.addEventListener("pointercancel", up);
      });
    }

    function addResize(selector, mode) {
      var handle = el.querySelector(selector);
      if (!handle) return;
      handle.addEventListener("pointerdown", function (ev) {
        if (el.classList.contains("is-fullscreen") || el.classList.contains("is-minimized")) return;
        ev.preventDefault();
        var rect = el.getBoundingClientRect();
        var sx = ev.clientX, sy = ev.clientY, sw = rect.width, sh = rect.height;
        handle.setPointerCapture(ev.pointerId);
        function move(m) {
          var vw = window.innerWidth, vh = window.innerHeight;
          if (mode === "se" || mode === "e") {
            var nw = Math.max(310, Math.min(vw - rect.left - 8, sw + (m.clientX - sx)));
            el.style.width = Math.round(nw) + "px";
          }
          if (mode === "se" || mode === "s") {
            var nh = Math.max(240, Math.min(vh - rect.top - 8, sh + (m.clientY - sy)));
            el.style.height = Math.round(nh) + "px";
          }
        }
        function up() {
          handle.removeEventListener("pointermove", move);
          handle.removeEventListener("pointerup", up);
          handle.removeEventListener("pointercancel", up);
        }
        handle.addEventListener("pointermove", move);
        handle.addEventListener("pointerup", up);
        handle.addEventListener("pointercancel", up);
      });
    }
    addResize(".sh-resize", "se");
    addResize(".sh-resize-e", "e");
    addResize(".sh-resize-s", "s");
  }

  function renderTimelineHtml(timeline) {
    return '<ol class="sh-timeline">' +
      timeline.map(function (row) {
        return "<li>" +
          '<div class="sh-tl-head"><span class="sh-tl-year">' + esc(row[0]) + '</span><span class="sh-tl-title">' + esc(row[1]) + "</span></div>" +
          '<div class="sh-tl-detail">' + esc(row[2]) + "</div>" +
          "</li>";
      }).join("") +
      "</ol>";
  }

  function renderPopupContent(entry) {
    var order = allOrder();
    var idx = order.findIndex(function (x) { return x.id === entry.id; });
    var hw = entry.howItWorks || {};
    var specs = [
      ["Frequency Band", hw.band, false],
      ["Modulation", hw.modulation, false],
      ["Channel Bandwidth", hw.bandwidth, false],
      ["Propagation & Range", hw.range, false],
      ["Encoding & Decoding", hw.encoding, true],
      ["Waterfall & Spectrum Signature", hw.waterfall, true]
    ];

    return (
      '<div class="sh-head">' +
        '<div class="sh-head-text">' +
          '<span class="sh-head-eyebrow">Signal History &amp; How It Works</span>' +
          "<h3>" + esc(entry.title) + "</h3>" +
        "</div>" +
        '<div class="sh-head-actions">' +
          '<button type="button" class="sh-win-btn" data-sh-act="min" title="Minimize" aria-label="Minimize window">–</button>' +
          '<button type="button" class="sh-win-btn" data-sh-act="full" title="Full screen" aria-label="Toggle full screen">⛶</button>' +
          '<button type="button" class="sh-win-btn" data-sh-act="close" title="Close" aria-label="Close window">×</button>' +
        "</div>" +
      "</div>" +
      '<div class="sh-body">' +
        '<div class="sh-hero-meta">' +
          '<span class="sh-pill sh-pill-accent">' + esc(entry.eraSpan) + "</span>" +
          '<span class="sh-pill">' + esc(entry.groupLabel) + "</span>" +
          '<span class="sh-pill">' + (entry.isTool ? "Interactive Tool" : "RF / Mesh Layer") + "</span>" +
        "</div>" +
        '<p class="sh-subtitle">' + esc(entry.subtitle) + "</p>" +
        '<div class="sh-media-grid">' +
          '<figure class="sh-figure" data-sh-zoom="' + esc(entry.diagramUrl) + '" data-sh-cap="' + esc(entry.diagramCaption) + '">' +
            '<div class="sh-figure-frame"><img src="' + esc(entry.diagramUrl) + '" alt="' + esc(entry.diagramCaption) + '" loading="eager"><span class="sh-zoom-tag">Click to enlarge</span></div>' +
            "<figcaption>" + esc(entry.diagramCaption) + "</figcaption>" +
          "</figure>" +
          '<figure class="sh-figure" data-sh-zoom="' + esc(entry.photoUrl) + '" data-sh-cap="' + esc(entry.photoCaption) + '">' +
            '<div class="sh-figure-frame"><img src="' + esc(entry.photoUrl) + '" alt="' + esc(entry.photoCaption) + '" loading="lazy"><span class="sh-zoom-tag">Click to enlarge</span></div>' +
            "<figcaption>" + esc(entry.photoCaption) + "</figcaption>" +
          "</figure>" +
        "</div>" +
        '<section class="sh-section"><h4>Early Versions &amp; Origins</h4><p>' + esc(entry.earlyOrigins) + "</p></section>" +
        '<section class="sh-section"><h4>Historical Progression Timeline</h4>' + renderTimelineHtml(entry.timeline) + "</section>" +
        '<section class="sh-section"><h4>How the Signal Works</h4>' +
          '<div class="sh-specs">' +
            specs.map(function (s) {
              return '<div class="sh-spec' + (s[2] ? " sh-spec-wide" : "") + '"><span class="sh-spec-k">' + esc(s[0]) + '</span><span class="sh-spec-v">' + esc(s[1] || "") + "</span></div>";
            }).join("") +
          "</div>" +
          '<div class="sh-summary-box">' + esc(hw.summary || "") + "</div>" +
        "</section>" +
      "</div>" +
      '<div class="sh-foot">' +
        '<span class="sh-foot-count">Item ' + (idx >= 0 ? (idx + 1) + " of " + order.length : "") + " · Drag title bar to move · Drag corner to resize</span>" +
        '<div class="sh-foot-nav">' +
          '<button type="button" class="sh-foot-btn" data-sh-act="prev">← Previous</button>' +
          '<button type="button" class="sh-foot-btn" data-sh-act="next">Next →</button>' +
        "</div>" +
      "</div>" +
      '<div class="sh-resize" aria-hidden="true"></div>' +
      '<div class="sh-resize-e" aria-hidden="true"></div>' +
      '<div class="sh-resize-s" aria-hidden="true"></div>'
    );
  }

  function closeWindow() {
    if (winEl && winEl.parentNode) winEl.parentNode.removeChild(winEl);
    winEl = null;
    currentId = null;
  }

  function openWindow(rawId) {
    var entry = getEntry(rawId);
    if (!entry) return;
    currentId = entry.id;

    var wasFull = winEl && winEl.classList.contains("is-fullscreen");
    if (winEl && !wasFull && window.GS_SYNC_WINDOW_STATE) { winEl.classList.remove("is-minimized"); window.GS_SYNC_WINDOW_STATE(winEl); }
    var prevStyle = winEl ? {
      left: winEl.style.left,
      top: winEl.style.top,
      width: winEl.style.width,
      height: winEl.style.height
    } : null;

    if (!winEl) {
      winEl = document.createElement("aside");
      winEl.className = "sh-win";
      winEl.setAttribute("role", "dialog");
      winEl.setAttribute("aria-label", "Signal History and How It Works");
      hostEl().appendChild(winEl);
      var vw = window.innerWidth, vh = window.innerHeight;
      var w = Math.min(860, vw - 28);
      var h = Math.min(760, vh - 36);
      winEl.style.width = Math.round(w) + "px";
      winEl.style.height = Math.round(h) + "px";
      winEl.style.left = Math.round(Math.max(12, (vw - w) / 2)) + "px";
      winEl.style.top = Math.round(Math.max(16, (vh - h) / 2)) + "px";
    } else {
      if (winEl.parentNode !== hostEl()) hostEl().appendChild(winEl);
      winEl.classList.remove("is-minimized");
      if (wasFull) winEl.classList.add("is-fullscreen");
      else if (prevStyle && prevStyle.left) {
        winEl.style.left = prevStyle.left;
        winEl.style.top = prevStyle.top;
        winEl.style.width = prevStyle.width;
        winEl.style.height = prevStyle.height;
      }
    }

    winEl.innerHTML = renderPopupContent(entry);
    if (window.GSLaunchPresentation) {
      var presentRow = document.createElement("div");
      presentRow.className = "gs-launch-panel";
      presentRow.appendChild(window.GSLaunchPresentation.create({
        id: rawId, title: entry.title || entry.name || "",
        fallback: { title: entry.title || entry.name || "Signal History", desc: entry.summary || entry.desc || "" }
      }));
      var historyBody = winEl.querySelector(".sh-body");
      if (historyBody) historyBody.insertBefore(presentRow, historyBody.firstChild);
      else winEl.appendChild(presentRow);
    }
    wireDragAndResize(winEl);
    var body = winEl.querySelector(".sh-body");
    if (body) body.scrollTop = 0;
  }

  function stepWindow(delta) {
    var order = allOrder();
    if (!order.length || !currentId) return;
    var idx = order.findIndex(function (x) { return x.id === currentId; });
    if (idx < 0) idx = 0;
    var next = order[(idx + delta + order.length) % order.length];
    if (next) openWindow(next.id);
  }

  /* ==================== PRESENTATION MODE RIGHT-PANE RENDERER ==================== */
  function renderPresentationHtml(rawId) {
    var entry = getEntry(rawId);
    if (!entry) return "";
    var hw = entry.howItWorks || {};
    var specs = [
      ["Frequency Band", hw.band],
      ["Modulation", hw.modulation],
      ["Channel Bandwidth", hw.bandwidth],
      ["Propagation & Range", hw.range],
      ["Encoding & Decoding", hw.encoding],
      ["Waterfall Signature", hw.waterfall]
    ];

    return (
      '<div class="sh-pres-block">' +
        '<div class="sh-pres-card">' +
          '<h4><span>Early Versions &amp; Origins</span><span class="sh-pres-era">' + esc(entry.eraSpan) + "</span></h4>" +
          "<p>" + esc(entry.earlyOrigins) + "</p>" +
        "</div>" +
        '<div class="sh-pres-card">' +
          '<h4><span>Signal Diagram</span></h4>' +
          '<div class="sh-pres-media">' +
            '<figure class="sh-figure" data-sh-zoom="' + esc(entry.diagramUrl) + '" data-sh-cap="' + esc(entry.diagramCaption) + '">' +
              '<div class="sh-figure-frame"><img src="' + esc(entry.diagramUrl) + '" alt="' + esc(entry.diagramCaption) + '" loading="lazy"><span class="sh-zoom-tag">Click to enlarge</span></div>' +
              "<figcaption>" + esc(entry.diagramCaption) + "</figcaption>" +
            "</figure>" +
          "</div>" +
        "</div>" +
        '<div class="sh-pres-card">' +
          '<h4><span>Historical Progression</span></h4>' +
          renderTimelineHtml(entry.timeline) +
        "</div>" +
        '<div class="sh-pres-card">' +
          '<h4><span>How the Signal Works</span></h4>' +
          '<div class="sh-pres-specs">' +
            specs.map(function (s) {
              return '<div class="sh-spec"><span class="sh-spec-k">' + esc(s[0]) + '</span><span class="sh-spec-v">' + esc(s[1] || "") + "</span></div>";
            }).join("") +
          "</div>" +
          '<div class="sh-summary-box">' + esc(hw.summary || "") + "</div>" +
        "</div>" +
        '<button type="button" class="sh-pres-popout" data-history="' + esc(entry.id) + '">Open Full Signal History Window</button>' +
      "</div>"
    );
  }

  /* ==================== GLOBAL DELEGATED EVENTS ==================== */
  document.addEventListener("click", function (ev) {
    var t = ev.target;
    if (!t || !t.closest) return;

    var zoom = t.closest("[data-sh-zoom]");
    if (zoom) {
      ev.preventDefault();
      openLightbox(zoom.getAttribute("data-sh-zoom"), zoom.getAttribute("data-sh-cap") || "");
      return;
    }

    var histBtn = t.closest("[data-history]");
    if (histBtn) {
      ev.preventDefault();
      openWindow(histBtn.getAttribute("data-history"));
      return;
    }

    var actBtn = t.closest("[data-sh-act]");
    if (actBtn && winEl) {
      var act = actBtn.getAttribute("data-sh-act");
      if (act === "close") closeWindow();
      else if (act === "min") {
        winEl.classList.remove("is-fullscreen");
        winEl.classList.toggle("is-minimized");
      } else if (act === "full") {
        winEl.classList.remove("is-minimized");
        winEl.classList.toggle("is-fullscreen");
      } else if (act === "prev") {
        stepWindow(-1);
      } else if (act === "next") {
        stepWindow(1);
      }
    }
  });

  document.addEventListener("keydown", function (ev) {
    if (ev.key === "Escape") {
      if (lightboxEl) {
        closeLightbox();
      } else if (winEl) {
        closeWindow();
      }
    }
  });

  window.addEventListener("resize", function () {
    clampWindow(winEl);
  });

  root.SdrSignalHistory = {
    get: getEntry,
    open: openWindow,
    close: closeWindow,
    openLightbox: openLightbox,
    renderPresentationHtml: renderPresentationHtml
  };
})(window);
