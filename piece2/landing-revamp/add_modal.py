#!/usr/bin/env python3
"""
Upgrades all 9 v4 full-bleed hero landing pages with:
1. Accessible interactive Demo Modal (#demo-modal) containing Video + Slideshow tabs,
   Prev/Next buttons, thumbnail strip, keyboard arrows, mobile swipe, Escape/backdrop close,
   focus trap & restore, pause/reset on close, and direct Open Live App button.
2. Zero autoplay outside the modal (video only lives inside #demo-modal).
3. Transparent header brand logo (zero dark rectangular box behind logo/wordmark).
Idempotent: restores cleanly if re-run.
"""
import html, json, pathlib, re

LANDINGS = pathlib.Path(__file__).resolve().parent / "landings"
VIDEO_BASE = "https://globalstatus.app/data/landing-media"

EXTRA_CSS = r"""
/* Header logo transparent + Modal Demo Viewer v5 */
.brand { background: transparent !important; border: 0 !important; box-shadow: none !important; padding: 0 !important; }
.mark { background: transparent !important; }
.nav { background: linear-gradient(180deg, rgba(5,7,13,0.48) 0%, rgba(5,7,13,0) 100%) !important; }
.hero .hero-ctas button.btn,
.hero .hero-ctas button.btn.ghost {
  display: inline-flex !important; justify-content: center !important; align-items: center !important;
  width: auto !important; flex: 0 0 auto !important; min-width: 0 !important;
  padding: .82rem 1.4rem; border-radius: var(--radius-btn); font: inherit; font-weight: 650; font-size: .98rem;
  cursor: pointer; background: rgba(5,7,13,0.62); border: 1px solid rgba(255,255,255,0.28); color: #fff;
  backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px);
}
.hero .hero-ctas button.btn.ghost:hover { border-color: var(--accent-line); background: rgba(15,23,42,0.8); }

#app-media .media-demo-launcher {
  position: relative; display: block; width: 100%; padding: 0; border: 0; background: #05070d;
  cursor: pointer; overflow: hidden; aspect-ratio: 16 / 9;
}
#app-media .media-demo-launcher img { display: block; width: 100%; height: 100%; object-fit: cover; filter: brightness(.86); transition: transform .25s ease, filter .25s ease; }
#app-media .media-demo-launcher:hover img, #app-media .media-demo-launcher:focus-visible img { transform: scale(1.02); filter: brightness(.96); }
#app-media .media-demo-play {
  position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: .65rem;
  background: radial-gradient(circle at center, rgba(5,7,13,.34) 0%, rgba(5,7,13,.60) 100%); color: #fff;
}
#app-media .media-play-circle {
  width: 4.5rem; height: 4.5rem; border-radius: 999px; background: var(--accent); border: 2px solid rgba(255,255,255,.88);
  display: flex; align-items: center; justify-content: center; font-size: 1.55rem; padding-left: .2rem;
  box-shadow: 0 12px 32px rgba(0,0,0,.55); transition: transform .18s ease;
}
#app-media .media-demo-launcher:hover .media-play-circle { transform: scale(1.08); }
#app-media .media-play-label {
  font-size: .95rem; font-weight: 650; padding: .34rem .9rem; border-radius: 999px;
  background: rgba(5,7,13,.74); border: 1px solid rgba(255,255,255,.24); backdrop-filter: blur(8px);
}
#app-media .media-card-img-btn {
  appearance: none; display: block; width: 100%; padding: 0; border: 0; background: #070b14;
  cursor: pointer; overflow: hidden; aspect-ratio: 16 / 9;
}
#app-media .media-card-img-btn img { display: block; width: 100%; height: 100%; object-fit: cover; transition: transform .22s ease; }
#app-media .media-card-img-btn:hover img { transform: scale(1.03); }
#app-media .media-card-actions { display: flex; align-items: center; justify-content: space-between; gap: .6rem; padding: 0 1rem .95rem; margin-top: auto; }
#app-media .media-link-btn, .demo-link-btn {
  appearance: none; background: transparent; border: 0; padding: 0; color: var(--accent-line);
  font: inherit; font-size: .88rem; font-weight: 600; cursor: pointer; text-decoration: none; white-space: nowrap;
}
#app-media .media-link-btn:hover, .demo-link-btn:hover { text-decoration: underline; }

.demo-modal[hidden] { display: none !important; }
.demo-modal { position: fixed; inset: 0; z-index: 9999; display: flex; align-items: center; justify-content: center; padding: clamp(.6rem, 2.5vw, 1.8rem); }
.demo-modal-backdrop { position: absolute; inset: 0; background: rgba(3,6,12,.86); backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px); }
.demo-modal-dialog {
  position: relative; z-index: 1; width: min(68rem, 100%); max-height: 94vh; max-height: 94dvh;
  display: flex; flex-direction: column; background: #0b1120; border: 1px solid rgba(255,255,255,.18);
  border-radius: 18px; overflow: hidden; box-shadow: 0 28px 80px rgba(0,0,0,.72), 0 0 42px var(--glow); color: var(--text);
}
.demo-modal-head { display: flex; align-items: center; justify-content: space-between; gap: .8rem; padding: .85rem 1.15rem; border-bottom: 1px solid var(--line); background: rgba(15,23,42,.9); flex-wrap: wrap; }
.demo-modal-title-wrap { display: flex; align-items: center; gap: .85rem; min-width: 0; flex-wrap: wrap; }
.demo-modal-title { margin: 0; font-size: 1.05rem; font-weight: 650; font-family: system-ui, -apple-system, sans-serif; }
.demo-tabs { display: inline-flex; padding: .2rem; border-radius: 999px; background: rgba(255,255,255,.06); border: 1px solid var(--line); }
.demo-tab { appearance: none; background: transparent; border: 0; color: var(--muted); font: inherit; font-size: .86rem; font-weight: 600; padding: .36rem .88rem; border-radius: 999px; cursor: pointer; }
.demo-tab[aria-selected="true"] { background: var(--accent); color: #fff; }
.demo-modal-actions { display: flex; align-items: center; gap: .55rem; }
.demo-modal-open { display: inline-flex; align-items: center; gap: .35rem; padding: .42rem .9rem; border-radius: 999px; background: var(--accent); border: 1px solid var(--accent-line); color: #fff; text-decoration: none; font-size: .86rem; font-weight: 650; white-space: nowrap; }
.demo-modal-close { appearance: none; width: 2.2rem; height: 2.2rem; border-radius: 999px; border: 1px solid var(--line); background: rgba(255,255,255,.06); color: #fff; font-size: 1.35rem; line-height: 1; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; }
.demo-modal-close:hover { border-color: var(--accent-line); background: rgba(255,255,255,.14); }
.demo-modal-body { padding: 1rem 1.15rem 1.1rem; overflow-y: auto; flex: 1; min-height: 0; }
.demo-panel[hidden] { display: none !important; }
.demo-modal-video { display: block; width: 100%; height: auto; aspect-ratio: 16 / 9; max-height: 62vh; background: #03050a; border-radius: 12px; border: 1px solid var(--line); object-fit: contain; }
.demo-modal-cap { margin: .75rem 0 0; font-size: .92rem; color: var(--muted); display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: .5rem 1rem; }
.demo-modal-cap strong { color: var(--text); }
.demo-stage { position: relative; border-radius: 12px; overflow: hidden; border: 1px solid var(--line); background: #03050a; touch-action: pan-y; }
.demo-stage img { display: block; width: 100%; height: auto; aspect-ratio: 16 / 9; max-height: 54vh; object-fit: contain; background: #03050a; user-select: none; }
.demo-nav { position: absolute; top: 50%; transform: translateY(-50%); appearance: none; width: 2.6rem; height: 2.6rem; border-radius: 999px; border: 1px solid rgba(255,255,255,.28); background: rgba(5,7,13,.72); color: #fff; font-size: 1.35rem; line-height: 1; cursor: pointer; display: flex; align-items: center; justify-content: center; }
.demo-nav:hover { border-color: var(--accent-line); background: rgba(15,23,42,.92); }
.demo-nav.prev { left: .75rem; }
.demo-nav.next { right: .75rem; }
.demo-thumbs { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: .55rem; margin-top: .8rem; }
.demo-thumb { appearance: none; padding: 0; border: 2px solid transparent; border-radius: 8px; overflow: hidden; background: #03050a; cursor: pointer; opacity: .68; transition: opacity .15s ease, border-color .15s ease; }
.demo-thumb[aria-current="true"] { border-color: var(--accent-line); opacity: 1; }
.demo-thumb:hover { opacity: 1; }
.demo-thumb img { display: block; width: 100%; height: auto; aspect-ratio: 16 / 9; object-fit: cover; }
.demo-slide-counter { font-size: .82rem; color: var(--muted); white-space: nowrap; }
@media (max-width: 720px) {
  .demo-modal-head { padding: .7rem .8rem; align-items: flex-start; flex-wrap: nowrap; }
  .demo-modal-actions { flex-shrink: 0; }
  .demo-modal-body { padding: .75rem .8rem .9rem; }
  .demo-modal-open { display: none; }
  .demo-nav { width: 2.15rem; height: 2.15rem; font-size: 1.1rem; }
  .demo-thumbs { gap: .38rem; }
}
/* /Modal Demo Viewer v5 */
"""

MODAL_JS = """
  <script>
  (function () {
    var modal = document.getElementById('demo-modal');
    if (!modal) return;
    var vid = document.getElementById('demo-modal-video');
    var tabV = document.getElementById('demo-tab-video');
    var tabS = document.getElementById('demo-tab-slides');
    var panV = document.getElementById('demo-panel-video');
    var panS = document.getElementById('demo-panel-slides');
    var img = document.getElementById('demo-slide-img');
    var ttl = document.getElementById('demo-slide-title');
    var cap = document.getElementById('demo-slide-caption');
    var ctr = document.getElementById('demo-slide-counter');
    var slink = document.getElementById('demo-slide-link');
    var closeBtn = document.getElementById('demo-modal-close');
    var stage = document.getElementById('demo-stage');
    var thumbs = Array.prototype.slice.call(modal.querySelectorAll('[data-slide-thumb]'));
    var slides = JSON.parse(document.getElementById('demo-slides-data').textContent || '[]');
    var idx = 0, lastFocus = null, prevOverflow = '', touchX = null;
    var rm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function stopVideo() { if (vid) { try { vid.pause(); } catch (e) {} } }
    function setSlide(n) {
      if (!slides.length) return;
      idx = (n + slides.length) % slides.length;
      var s = slides[idx];
      img.src = s.src; img.alt = s.alt; ttl.textContent = s.title; cap.textContent = s.caption;
      ctr.textContent = (idx + 1) + ' / ' + slides.length;
      if (slink) slink.href = s.href;
      thumbs.forEach(function (t, i) { t.setAttribute('aria-current', i === idx ? 'true' : 'false'); });
    }
    function setTab(mode) {
      var isSlide = mode === 'slideshow';
      tabV.setAttribute('aria-selected', isSlide ? 'false' : 'true');
      tabS.setAttribute('aria-selected', isSlide ? 'true' : 'false');
      panV.hidden = isSlide; panS.hidden = !isSlide;
      if (isSlide) { stopVideo(); }
      else if (vid && !rm && !modal.hidden) { var p = vid.play(); if (p && p.catch) p.catch(function () {}); }
    }
    function openModal(mode, slideIndex) {
      lastFocus = document.activeElement;
      prevOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      setSlide(typeof slideIndex === 'number' && !isNaN(slideIndex) ? slideIndex : idx);
      modal.hidden = false;
      setTab(mode === 'slideshow' ? 'slideshow' : 'video');
      closeBtn.focus();
    }
    function closeModal() {
      stopVideo();
      if (vid) { try { vid.currentTime = 0; } catch (e) {} }
      modal.hidden = true;
      document.body.style.overflow = prevOverflow;
      if (lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus();
    }
    function trapFocus(e) {
      if (e.key !== 'Tab') return;
      var nodes = Array.prototype.slice.call(modal.querySelectorAll('a[href], button:not([disabled]), video[controls], [tabindex]:not([tabindex="-1"])')).filter(function (el) { return el.offsetParent !== null; });
      if (!nodes.length) return;
      var first = nodes[0], last = nodes[nodes.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
    document.addEventListener('click', function (e) {
      var trg = e.target.closest('[data-open-demo]');
      if (trg) { e.preventDefault(); var si = trg.getAttribute('data-slide-index'); openModal(trg.getAttribute('data-open-demo'), si !== null ? parseInt(si, 10) : 0); return; }
      if (e.target.closest('[data-demo-close]')) { closeModal(); return; }
      var dir = e.target.closest('[data-slide-dir]');
      if (dir) { setSlide(idx + parseInt(dir.getAttribute('data-slide-dir'), 10)); return; }
      var th = e.target.closest('[data-slide-thumb]');
      if (th) { setSlide(parseInt(th.getAttribute('data-slide-thumb'), 10)); return; }
    });
    tabV.addEventListener('click', function () { setTab('video'); });
    tabS.addEventListener('click', function () { setTab('slideshow'); });
    document.addEventListener('keydown', function (e) {
      if (modal.hidden) return;
      if (e.key === 'Escape') { e.preventDefault(); closeModal(); return; }
      if (!panS.hidden) {
        if (e.key === 'ArrowRight') { e.preventDefault(); setSlide(idx + 1); return; }
        if (e.key === 'ArrowLeft') { e.preventDefault(); setSlide(idx - 1); return; }
      }
      trapFocus(e);
    });
    if (stage) {
      stage.addEventListener('touchstart', function (e) { touchX = e.changedTouches[0].clientX; }, { passive: true });
      stage.addEventListener('touchend', function (e) {
        if (touchX === null) return;
        var dx = e.changedTouches[0].clientX - touchX; touchX = null;
        if (Math.abs(dx) > 42) setSlide(idx + (dx < 0 ? 1 : -1));
      }, { passive: true });
    }
    setSlide(0);
  })();
  </script>
"""

DOMS = [
    "globalstatus.app", "noglobe.app", "quietearth.app", "sdr-mesh.app",
    "globalsims.app", "globalhistory.app", "globalbiblehistory.app",
    "globalwarhistory.app", "globalbigfootsightings.app",
]

for dom in DOMS:
    p = LANDINGS / dom / "brand-home.html"
    s = p.read_text()

    # Strip any previous v5 modal patch so script is idempotent
    s = re.sub(r"\s*/\* Header logo transparent \+ Modal Demo Viewer v5 \*/.*?/\* /Modal Demo Viewer v5 \*/\s*", "\n", s, flags=re.S)
    s = re.sub(r'\s*<div id="demo-modal".*?</script>\s*</div>\s*', "\n", s, flags=re.S)
    s = re.sub(r"\s*<!-- app-media-script -->.*?<!-- /app-media-script -->\s*", "\n", s, flags=re.S)

    # Extract hero slide metadata + gallery cards already in the page
    hm = re.search(r'<img class="plate" src="(landing-media/hero-app\.webp)" alt="([^"]*)"', s)
    assert hm, f"{dom}: hero plate missing"
    hcap_m = re.search(r'<p class="hero-caption">(.*?)</p>', s, re.S)
    hcap = html.unescape(hcap_m.group(1).strip()) if hcap_m else ""
    v_m = re.search(r'<video[^>]*src="([^"]*)"[^>]*aria-label="([^"]*)"[^>]*></video>', s)
    if v_m:
        vurl, vlabel = v_m.group(1), html.unescape(v_m.group(2))
    else:
        vurl, vlabel = f"{VIDEO_BASE}/{dom}/demo.mp4", f"Real browser recording of {dom}"
    vcap_m = re.search(r'<p class="media-video-caption"><strong>Recorded in the app:</strong>\s*(.*?)</p>', s, re.S)
    vcap = vcap_m.group(1).strip() if vcap_m else f"Real browser footage recorded on {dom}."

    # Extract the 3 gallery figure cards
    gal_items = []
    for fm in re.finditer(r'<figure class="media-card">\s*<a href="([^"]*)">\s*<div class="media-card-img"><img src="([^"]*)" alt="([^"]*)"[^>]*></div>\s*<figcaption><strong>(.*?)</strong>(.*?)</figcaption>\s*</a>\s*</figure>', s, re.S):
        gal_items.append((fm.group(2), html.unescape(fm.group(3)), html.unescape(fm.group(4)), html.unescape(fm.group(5)), html.unescape(fm.group(6) if False else fm.group(1))))

    if not gal_items:
        # Already upgraded once? Extract from buttons
        for fm in re.finditer(r'<figure class="media-card">.*?<img src="([^"]*)" alt="([^"]*)"[^>]*>.*?<figcaption><strong>(.*?)</strong>(.*?)</figcaption>.*?<a class="media-link-btn" href="([^"]*)"', s, re.S):
            gal_items.append((fm.group(1), html.unescape(fm.group(2)), html.unescape(fm.group(3)), html.unescape(fm.group(4)), html.unescape(fm.group(5))))

    assert len(gal_items) == 3, f"{dom}: expected 3 gallery items, got {len(gal_items)}"

    slides = [
        {"src": hm.group(1), "alt": html.unescape(hm.group(2)), "title": dom, "caption": hcap, "href": "/app/?splash=0&welcome=0"}
    ]
    for src_u, alt, title, cap, href in gal_items:
        slides.append({"src": src_u, "alt": alt, "title": title, "caption": cap, "href": href})

    # 1. Replace hero secondary anchor <a class="btn ghost" href="#app-media">Watch demo clip</a> with button opening modal
    s = re.sub(
        r'<a class="btn ghost" href="#app-media">([^<]*)</a>',
        r'<button class="btn ghost" type="button" data-open-demo="video">\1</button>',
        s, count=1
    )

    # 2. Replace #app-media <video ...> card with non-autoplaying poster launcher + Video/Slideshow triggers!
    new_vcard = (
        '<button class="media-demo-launcher" type="button" data-open-demo="video" '
        f'aria-label="Open demo modal to watch {html.escape(vlabel, quote=True)}">\n'
        f'            <img src="landing-media/demo-poster.webp" alt="{html.escape(vlabel, quote=True)}" width="960" height="540" loading="lazy" decoding="async">\n'
        '            <span class="media-demo-play" aria-hidden="true">\n'
        '              <span class="media-play-circle">▶</span>\n'
        '              <span class="media-play-label">Watch demo video &amp; slideshow</span>\n'
        '            </span>\n'
        '          </button>'
    )
    s = re.sub(r'<video id="app-demo-video"[^>]*></video>', new_vcard, s, count=1)

    # Replace old Pause/Play toggle button in .media-controls with Video demo + Slideshow (4) modal buttons!
    s = re.sub(
        r'<button id="app-demo-toggle"[^>]*>[^<]*</button>',
        '<button class="media-btn" type="button" data-open-demo="video">Video demo</button>\n              <button class="media-btn" type="button" data-open-demo="slideshow" data-slide-index="0">Slideshow (4)</button>',
        s, count=1
    )

    # 3. Replace gallery cards so clicking image opens Slideshow modal at that slide, plus direct "Open layer →" link!
    new_cards = []
    for i, (src_u, alt, title, cap, href) in enumerate(gal_items):
        si = i + 1
        new_cards.append(
            '        <figure class="media-card">\n'
            f'          <button class="media-card-img-btn" type="button" data-open-demo="slideshow" data-slide-index="{si}" aria-label="View {html.escape(title, quote=True)} in slideshow">\n'
            f'            <img src="{src_u}" alt="{html.escape(alt, quote=True)}" width="960" height="540" loading="lazy" decoding="async">\n'
            '          </button>\n'
            f'          <figcaption><strong>{html.escape(title)}</strong>{html.escape(cap)}</figcaption>\n'
            '          <div class="media-card-actions">\n'
            f'            <button class="media-link-btn" type="button" data-open-demo="slideshow" data-slide-index="{si}">View slide →</button>\n'
            f'            <a class="media-link-btn" href="{html.escape(href, quote=True)}">Open layer →</a>\n'
            '          </div>\n'
            '        </figure>'
        )
    s = re.sub(r'<div class="media-gallery">.*?\n        </div>', '<div class="media-gallery">\n' + "\n".join(new_cards) + '\n        </div>', s, count=1, flags=re.S)

    # 4. Append EXTRA_CSS right before </style>
    s, nc = re.subn(r"</style>", lambda _: EXTRA_CSS + "\n</style>", s, count=1)
    assert nc == 1

    # 5. Build & insert accessible #demo-modal + script right before </body>
    thumbs_html = "\n".join(
        f'            <button class="demo-thumb" type="button" data-slide-thumb="{i}" aria-current="{"true" if i==0 else "false"}" aria-label="Slide {i+1}: {html.escape(sl["title"], quote=True)}"><img src="{sl["src"]}" alt="" width="240" height="135" loading="lazy"></button>'
        for i, sl in enumerate(slides)
    )
    slides_json = json.dumps(slides, ensure_ascii=False).replace("</", "<\\/")
    modal_html = (
        '  <div id="demo-modal" class="demo-modal" role="dialog" aria-modal="true" aria-labelledby="demo-modal-title" hidden>\n'
        '    <div class="demo-modal-backdrop" data-demo-close></div>\n'
        '    <div class="demo-modal-dialog">\n'
        '      <div class="demo-modal-head">\n'
        '        <div class="demo-modal-title-wrap">\n'
        f'          <h2 id="demo-modal-title" class="demo-modal-title">{html.escape(dom)} Demo</h2>\n'
        '          <div class="demo-tabs" role="tablist" aria-label="Demo view">\n'
        '            <button id="demo-tab-video" class="demo-tab" type="button" role="tab" aria-selected="true" aria-controls="demo-panel-video">Video</button>\n'
        '            <button id="demo-tab-slides" class="demo-tab" type="button" role="tab" aria-selected="false" aria-controls="demo-panel-slides">Slideshow (4)</button>\n'
        '          </div>\n'
        '        </div>\n'
        '        <div class="demo-modal-actions">\n'
        '          <a class="demo-modal-open" href="/app/?splash=0&amp;welcome=0">Open live app →</a>\n'
        '          <button id="demo-modal-close" class="demo-modal-close" type="button" data-demo-close aria-label="Close demo">×</button>\n'
        '        </div>\n'
        '      </div>\n'
        '      <div class="demo-modal-body">\n'
        '        <div id="demo-panel-video" class="demo-panel" role="tabpanel" aria-labelledby="demo-tab-video">\n'
        f'          <video id="demo-modal-video" class="demo-modal-video" src="{html.escape(vurl, quote=True)}" poster="landing-media/demo-poster.webp" width="960" height="540" controls muted loop playsinline preload="none" aria-label="{html.escape(vlabel, quote=True)}"></video>\n'
        f'          <div class="demo-modal-cap"><span><strong>Recorded in the app:</strong> {vcap}</span><a class="demo-link-btn" href="/app/?splash=0&amp;welcome=0">Open live app →</a></div>\n'
        '        </div>\n'
        '        <div id="demo-panel-slides" class="demo-panel" role="tabpanel" aria-labelledby="demo-tab-slides" hidden>\n'
        '          <div id="demo-stage" class="demo-stage">\n'
        f'            <img id="demo-slide-img" src="{slides[0]["src"]}" alt="{html.escape(slides[0]["alt"], quote=True)}" width="1152" height="648">\n'
        '            <button class="demo-nav prev" type="button" data-slide-dir="-1" aria-label="Previous slide">‹</button>\n'
        '            <button class="demo-nav next" type="button" data-slide-dir="1" aria-label="Next slide">›</button>\n'
        '          </div>\n'
        '          <div class="demo-modal-cap">\n'
        '            <span><strong id="demo-slide-title"></strong> — <span id="demo-slide-caption"></span></span>\n'
        '            <span style="display:flex;align-items:center;gap:.85rem"><span id="demo-slide-counter" class="demo-slide-counter">1 / 4</span><a id="demo-slide-link" class="demo-link-btn" href="/app/?splash=0&amp;welcome=0">Open view →</a></span>\n'
        '          </div>\n'
        '          <div class="demo-thumbs" aria-label="Slide thumbnails">\n'
        + thumbs_html
        + '\n          </div>\n'
        '        </div>\n'
        '      </div>\n'
        '    </div>\n'
        f'    <script type="application/json" id="demo-slides-data">{slides_json}</script>\n'
        '  </div>\n'
    )
    s = s.replace("</body>", modal_html + "  <!-- app-media-script -->" + MODAL_JS + "  <!-- /app-media-script -->\n</body>", 1)

    o = len(re.findall(r"<script\b", s, re.I))
    c = len(re.findall(r"</script>", s, re.I))
    assert o == c == 4, f"{dom}: scripts {o}/{c}"
    assert "osint" not in s.lower() and "nukemap" not in s.lower()
    p.write_text(s)
    print(f"modal ok {dom:28s} ({len(s)} bytes, slides={len(slides)}, scripts={o}/{c})")
