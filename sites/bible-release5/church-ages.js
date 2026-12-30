/* Global Bible History — shared Seven Churches comparison. globalbiblehistory.app ONLY. */
(function (root) {
  "use strict";
  function esc(s) {
    return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  var labels = ["1st-Century Historical", "Church Ages (Progressive Decline)", "Side by Side"];
  function find(data, name) {
    var n = String(name || "").replace(/^\d+\.\s*/, "").replace("Pergamos", "Pergamum").toLowerCase();
    return ((data && data.ages) || []).filter(function (a) { return a.id === n; })[0] || null;
  }
  function switcher(view) {
    return '<div class="bru-views gca-views" role="group" aria-label="Interpretation view">' +
      ["first", "historicist", "both"].map(function (v, i) {
        return '<button type="button" class="bru-view bru-' + v + ' gca-view' + (view === v ? " is-active" : "") +
          '" data-gca-view="' + v + '" aria-pressed="' + (view === v) + '">' + esc(labels[i]) + '</button>';
      }).join("") + '</div>';
  }
  function ref(r) {
    return '<button type="button" class="br5-ref-btn gca-ref" data-gca-ref="' + esc(r) + '" data-ref="' + esc(r) + '">' + esc(r) + '</button>';
  }
  function gallery(items, extra) {
    if (!items || !items.length) return "";
    return '<div class="gca-gallery' + (extra ? " " + extra : "") + (items.length > 1 ? " gca-multi" : "") + '">' + items.map(function (im) {
      return '<figure><img src="' + esc(im.src) + '" alt="' + esc(im.caption) + '" width="' + esc(im.width) + '" height="' + esc(im.height) +
        '" loading="lazy" decoding="async"><figcaption>' + esc(im.caption) + '</figcaption></figure>';
    }).join("") + '</div>';
  }
  function credits(items) {
    items = (items || []).filter(function (v) { return v.credit; });
    if (!items.length) return "";
    return '<details class="gca-credits"><summary>Image credits</summary>' + items.map(function (v) {
      return '<div>' + esc(v.caption) + ': ' + esc(v.credit) + '</div>';
    }).join("") + '</details>';
  }
  function pattern(data) {
    var g = data.pattern;
    return '<section class="gca-pattern"><div class="gca-heading">' + esc(g.title) + '</div><p>' + esc(g.intro) + '</p>' +
      '<div class="gca-pattern-grid">' + g.groups.map(function (x) {
        return '<div class="gca-group gca-' + esc(x.kind) + '"><b>' + esc(x.title) + '</b><div>' + esc(x.text) + '</div></div>';
      }).join("") + '</div>' +
      '<div class="gca-focus-title">' + esc(g.focusIntro) + '</div><div class="gca-focus-list">' +
      data.ages.map(function (a) { return '<span><b>' + esc(a.name) + ':</b> ' + esc(a.focus) + '</span>'; }).join("") +
      '</div></section>';
  }
  function kind(a) {
    return a.verdict === "Only praise" ? "praise" : a.verdict === "Mixed review" ? "mixed" : "rebuke";
  }
  function assessment(a) {
    if (!a) return "";
    return '<div class="gca-assessment gca-' + kind(a) + '"><b>' + esc(a.verdict) + '</b> · Spiritual focus: <b>' + esc(a.focus) + '</b><div>' + esc(a.note) + '</div></div>';
  }
  function decline(data) {
    var pts = data.ages.map(function (a, i) { return (50 + i * 100) + "," + (112 - a.level); }).join(" ");
    return '<section class="gca-decline" aria-label="Progressive Decline and Remnant">' +
      '<div class="gca-heading">Progressive Decline &amp; Remnant</div>' +
      '<div class="gca-direction"><span>Pentecost fire</span><span>↓ Overall spiritual decline</span><span>Lukewarm self-sufficiency</span></div>' +
      '<div class="gca-chart"><svg viewBox="0 0 700 120" preserveAspectRatio="none" aria-hidden="true">' +
      '<defs><linearGradient id="gca-gradient-' + (++uid) + '" x1="0" x2="1"><stop offset="0" stop-color="#fb923c"/><stop offset="1" stop-color="#ef4444"/></linearGradient></defs>' +
      '<polygon points="50,120 ' + pts + ' 650,120" fill="rgba(148,163,184,.12)"/>' +
      '<polyline points="' + pts + '" fill="none" stroke="url(#gca-gradient-' + uid + ')" stroke-width="3" vector-effect="non-scaling-stroke"/>' +
      data.ages.map(function (a, i) {
        return '<circle cx="' + (50 + i * 100) + '" cy="' + (112 - a.level) + '" r="5" fill="' + (a.faithful ? "#4ade80" : "#fdba74") + '"/>';
      }).join("") + '</svg></div>' +
      '<div class="gca-steps">' + data.ages.map(function (a, i) {
        return '<button type="button" class="gca-step' + (a.faithful ? " is-faithful" : "") + '" data-gca-jump="' + esc(a.id) + '">' +
          '<b>' + (i + 1) + '. ' + esc(a.name) + '</b><span>' + esc(a.stage) + '</span><small>' + esc(a.dates) + '</small>' +
          (a.faithful ? '<em>' + (a.id === "smyrna" ? "Faithful martyrs" : "Faithful revival") + '</em>' : '') + '</button>';
      }).join("") + '</div>' +
      '<div class="gca-legend"><span class="gca-dot"></span> Green highlights faithful believers and revivals. A faithful remnant endured throughout every era. Dates are approximate.</div>' +
      '<p class="gca-overlap">' + esc(data.overlap) + '</p></section>';
  }
  var uid = 0;
  function age(a, index) {
    if (!a) return "";
    return '<section class="gca-card gca-age' + (a.faithful ? " is-faithful" : "") + '">' +
      '<div class="gca-kicker gca-purple">Church Age' + (index != null ? " " + (index + 1) : "") + ' · ' + esc(a.dates) + '</div>' +
      '<div class="gca-title">' + esc(a.name) + ' — ' + esc(a.title) + '</div>' +
      '<div class="gca-quote">' + ref(a.ref) + '<div>“' + esc(a.quote) + '”</div></div>' +
      '<p>' + esc(a.text) + '</p>' +
      (a.prosperity ? '<div class="gca-prosperity"><b>The Prosperity Gospel</b><p>' + esc(a.prosperity) + '</p></div>' : '') +
      (a.cure ? '<div class="gca-cure"><b>Christ’s three-part cure</b> ' + ref("Revelation 3:18") + '<ol>' +
        a.cure.map(function (c) { return '<li><b>' + esc(c.title) + ':</b> ' + esc(c.text) + '</li>'; }).join("") + '</ol></div>' : '') +
      (a.knock ? '<div class="gca-quote">' + ref("Revelation 3:20") + '<div>“' + esc(a.knock) + '”</div></div>' : '') +
      '<div class="gca-parallel"><b>Connection to the original church</b><div>' + esc(a.parallel) + '</div></div>' +
      '<div class="gca-remnant">' + esc(a.remnant) + '</div>' +
      gallery(a.visuals) + credits(a.visuals) +
      '<div class="gca-read">' + ref(a.letter || "") + '</div>' +
      '</section>';
  }
  var letters = {
    ephesus:"Revelation 2:1-7", smyrna:"Revelation 2:8-11", pergamum:"Revelation 2:12-17",
    thyatira:"Revelation 2:18-29", sardis:"Revelation 3:1-6", philadelphia:"Revelation 3:7-13", laodicea:"Revelation 3:14-22"
  };
  function ageCard(a, index) {
    if (!a) return "";
    var copy = Object.assign({}, a, { letter: letters[a.id] });
    return age(copy, index);
  }
  function historical(c, a) {
    var name = a ? a.name : c.name;
    var detail = c.detail || c.context || "";
    var visuals = c.cityVisuals || [];
    return '<section class="gca-card gca-historical"><div class="gca-kicker gca-orange">1st-Century Historical · ' + esc(c.ref) + '</div>' +
      '<div class="gca-title">' + esc(name) + '</div>' +
      (c.meaning ? '<div class="gca-small">Meaning: <i>' + esc(c.meaning) + '</i></div>' : '') +
      assessment(a) + '<p>' + esc(detail) + '</p>' +
      (c.commend ? '<div class="gca-letter"><div><b>Commendation:</b> ' + esc(c.commend) + '</div><div><b>Warning / Reproof:</b> ' + esc(c.warn) + '</div><div><b>Call to Action:</b> ' + esc(c.call) + '</div><div><b>Promise:</b> ' + esc(c.promise) + '</div></div>' : '') +
      '<div class="gca-matches">' + (c.cityHistory || []).map(function (h) {
        return '<div><b>' + esc(h.title) + '</b> ' + ref(h.ref) + '<div>' + esc(h.history) + '</div></div>';
      }).join("") + '</div>' +
      gallery(visuals) + credits(visuals) +
      '<div class="gca-read">' + ref(c.ref) + '</div></section>';
  }
  function pair(c, a, index) {
    return '<div class="gca-pair-wrap" data-gca-church="' + esc(a.id) + '"><div class="gca-pair-title">' + (index + 1) + '. ' + esc(a.name) + '</div>' +
      '<div class="gca-pair">' + historical(c, a) + ageCard(a, index) + '</div></div>';
  }
  function jump(scope, id) {
    var nodes = scope.querySelectorAll("[data-gca-church]");
    for (var i = 0; i < nodes.length; i++) {
      if (nodes[i].getAttribute("data-gca-church") === id) {
        nodes[i].scrollIntoView({ behavior: "smooth", block: "start" });
        return;
      }
    }
  }
  function restoreFocus(scope, view) {
    var b = scope.querySelector('[data-gca-view="' + view + '"]');
    if (b) { try { b.focus({ preventScroll: true }); } catch (_) {} }
  }
  root.GsaChurchAges = {
    find:find, switcher:switcher, ref:ref, pattern:pattern, assessment:assessment,
    decline:decline, age:ageCard, pair:pair, jump:jump, restoreFocus:restoreFocus
  };
})(window);
