(function () {
  'use strict';

    function text(v) {
    return String(v == null ? '' : v).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  }

  // Group a flat catalog without losing items whose category is new or missing.
  function group(defs, items) {
    var groups = [], index = new Map();
    (defs || []).forEach(function (d) {
      var id = String(d.id);
      if (index.has(id)) return;
      var g = {id:id, label:text(d.label || id), sections:[{label:text(d.label || id), open:d.open, href:d.href, hideLabel:true, items:[]}]};
      if (d.open || d.href) g.sections[0].overview = true;
      index.set(id, g);
      groups.push(g);
    });
    (items || []).forEach(function (it) {
      var id = String(it.group == null || it.group === '' ? 'uncategorized' : it.group);
      if (!index.has(id)) {
        var label = text(it.groupLabel || id.replace(/[-_]+/g, ' ').replace(/^./, function (c) { return c.toUpperCase(); }));
        var g = {id:id, label:label, sections:[{label:label, hideLabel:true, items:[]}]};
        index.set(id, g);
        groups.push(g);
      }
      index.get(id).sections[0].items.push(it);
    });
    return groups.filter(function (g) { return g.sections[0].items.length; });
  }

  function bible(catalog) {
    if (!catalog || !Array.isArray(catalog.categories) || !catalog.layers) return null;
    var layers = catalog.layers;
    var cats = catalog.categories;
    var known = {
      'bible-timeline':'time',
      'biblical-footsteps':'time',
      'bible-prophecy':'prophecy',
      'bible-parables':'parables',
      'bible-events':'people',
      'bible-migrations':'people',
      'bible-geography':'atlas',
      'bible-archaeology':'archaeology',
      'bible-era-7':'archaeology',
      'bible-study-tools':'study'
    };
    var defs = [
      ['time','Time Periods'],
      ['prophecy','Prophecy'],
      ['parables','Parables'],
      ['miracles','Miracles'],
      ['journeys','Journeys'],
      ['people','People & Events'],
      ['atlas','Bible Atlas'],
      ['archaeology','Archaeology & Church History'],
      ['study','Study tools'],
      ['battle','The Battle of the Bibles']
    ];
    var topics = new Map();
    defs.forEach(function (d) { topics.set(d[0], {id:d[0], label:d[1], map:new Map(), sections:[]}); });

    function categoryTopic(c) {
      if (!c) return null;
      var id = String(c.id);
      if (/battle[- ]of[- ](?:the[- ])?bibles/i.test(id.replace(/_/g,'-') + ' ' + (c.label || '').replace(/-/g,' '))) return 'battle';
      if (Object.prototype.hasOwnProperty.call(known, id)) return known[id];
      if (/^bible-era-\d+$/.test(id)) return 'time';
      return null;
    }

    cats.forEach(function (c) {
      var t = categoryTopic(c);
      if (!t) {
        var k = 'category:' + c.id;
        topics.set(k, {id:k, label:text(c.label || c.name || c.id), map:new Map(), sections:[]});
      }
      else if (t === 'battle') topics.get('battle').label = text(c.label || c.name || c.id);
    });

    function item(id, c) {
      var l = layers[id];
      var actual = c ? c.id : null;
      return {
        id:id,
        label:text(l.name || l.title || id),
        href:'#layer=' + encodeURIComponent(id) + (actual && actual !== l.category ? '&cat=' + encodeURIComponent(actual) : '')
      };
    }
    function isTimeline(l, c) {
      return (c && c.id === 'bible-timeline') || /timeline/i.test(String(l.kind || '')) || /\btimeline\b/i.test(String(l.name || ''));
    }
    function classify(l, c) {
      if (l.id === 'bp-isaac-son-of-promise') return ['people'];
      if (l.id === 'bp-god-bible-vs-allah') return ['time'];
      if (l.id === 'bp-ishmael-twelve-princes') return ['people', 'journeys'];
      var name = text(l.name || l.title || l.id);
      var t = categoryTopic(c);
      if (t === 'battle' || /battle[- ]of[- ](?:the[- ])?bibles/i.test(String(l.id).replace(/-/g,'-') + ' ' + name)) {
        return ['battle'];
      }
      // New catalog categories, including separate doctrinal studies, keep their own dropdown.
      if (c && !t) return ['category:' + c.id];
      if (t === 'prophecy' || t === 'parables') return [t];
      if (c && c.id === 'bible-timeline') return ['time'];

      var parable = /\bparables?\b/i.test(name);
      var miracle = /\bmiracles?\b/i.test(name);
      if (parable && miracle) return ['parables','miracles'];
      if (parable) return ['parables'];
      if (miracle) return ['miracles'];

      if (/^(territories|world kingdoms):/i.test(name) && t) return [t];
      if (!/\bkings\s*(?:&|and)\s*prophets\b/i.test(name) &&
          (/prophec|messianic|\bprophets?\b|\brevelation\b|(?:seven|7) churches|daniel['’]s kingdoms|\bvisions?\s*(?:&|and)\s*dreams\b/i.test(name) ||
           /^bible-prophec/i.test(String(l.kind || '')))) {
        return ['prophecy'];
      }
      if (/\bjourneys?\b|\broute\b|\bflight\s*(?:&|and)\s*return\b|\bfleeing\b|\bmigrations?\b/i.test(name)) {
        return ['journeys'];
      }
      if (t === 'study' && /\bbattles?\b|\bmilitary campaigns\b/i.test(name)) return ['people'];
      if (t) return [t];
      return ['category:' + String(l.category || 'uncategorized')];
    }

    function add(key, c, it) {
      if (!topics.has(key)) {
        var name = String(c ? (c.label || c.id) : key.replace(/^category:/, '')).replace(/[-_]+/g,' ');
        topics.set(key,{id:key,label:name.charAt(0).toUpperCase()+name.slice(1),map:new Map(),sections:[]});
      }
      var topic = topics.get(key);
      var sectionKey, label, href = null;
      if (key === 'time' && c) {
        sectionKey = c.id;
        label = text(c.label || c.id);
        href = '#cat=' + encodeURIComponent(c.id);
      }
      else {
        sectionKey = 'all';
        label = topic.label;
      }
      if (!topic.map.has(sectionKey)) {
        var s = {label:label, href:href, hideLabel:key !== 'time', items:[]};
        topic.map.set(sectionKey,s);
        topic.sections.push(s);
      }
      topic.map.get(sectionKey).items.push(it);
    }

    var seen = new Set();
    var chronology = [];
    // Preserve the reader's chronological ordering of eras for Time Periods.
    var ordered = cats.slice();
    ordered.sort(function (a,b) {
      var ai = chrono(a.id), bi = chrono(b.id);
      return ai - bi;
    });
    function chrono(id) {
      if (id === 'bible-timeline') return -2;
      if (id === 'biblical-footsteps') return 5.5;
      var m = /^bible-era-(\d+)$/.exec(String(id));
      if (m) return Number(m[1]);
      return 1000;
    }
    // Only reorder time categories; keep the catalog order of everything else.
    var timeCats = ordered.filter(function (c) { return chrono(c.id) !== 1000; });
    var ti = 0;
    ordered = cats.map(function (c) { return chrono(c.id) !== 1000 ? timeCats[ti++] : c; });

    ordered.forEach(function (c) {
      (c.layers || []).forEach(function (id) {
        if (seen.has(id) || !layers[id]) return;
        seen.add(id);
        chronology.push({id:id,c:c});
      });
    });
    Object.keys(layers).forEach(function (id) {
      if (seen.has(id) || !layers[id]) return;
      seen.add(id);
      var l = layers[id];
      var c = cats.find(function (x) { return x.id === l.category; }) || null;
      chronology.push({id:id,c:c});
    });

    var timelines = [];
    chronology.forEach(function (entry) {
      var l = Object.assign({id:entry.id},layers[entry.id]);
      var it = item(entry.id,entry.c);
      var targets = classify(l,entry.c);
      targets.forEach(function (t) { add(t,entry.c,it); });
      var separate = targets.some(function (t) { return t.indexOf('category:') === 0 || t === 'battle'; });
      if (!separate && isTimeline(l,entry.c)) timelines.push(it);
    });

    var result = [];
    if (timelines.length) result.push({id:'timeline',label:'Timeline',core:true,sections:[{label:'Timeline',hideLabel:true,items:timelines}]});
    var study = topics.get('study');
    if (study.sections.length) result.push({id:'study',label:'Study tools',core:true,sections:study.sections});

    topics.forEach(function (t,key) {
      if (key === 'study' || !t.sections.length) return;
      // Link a topic to its matching catalog category when there is one.
      if (key !== 'time') {
        var c = cats.find(function (x) {
          if (key.indexOf('category:') === 0) return key === 'category:' + x.id;
          return (key === 'prophecy' && x.id === 'bible-prophecy') ||
            (key === 'parables' && x.id === 'bible-parables') ||
            (key === 'atlas' && x.id === 'bible-geography') ||
            (key === 'battle' && categoryTopic(x) === 'battle');
        });
        if (c) {
          t.sections[0].href = '#cat=' + encodeURIComponent(c.id);
          t.sections[0].label = 'Browse ' + text(c.label || t.label);
          t.sections[0].hideLabel = false;
        }
      }
      result.push({id:key,label:t.label,sections:t.sections});
    });
    return result;
  }

  window.GSCategoryNav = {group:group,bible:bible,text:text};

  if (typeof document === 'undefined') return;

  function hashOf(a) {
    try { return new URL(a.getAttribute('href'),location.href).hash; }
    catch (e) { return ''; }
  }
  function isNews(a) {
    try {
      var u = new URL(a.getAttribute('href'),location.href);
      return text(a.textContent) === 'News' && /^\/news(?:\/|$)/.test(u.pathname);
    }
    catch (e) { return false; }
  }

  function start() {
    var header = document.querySelector('header.gsb-header');
    var root = document.querySelector('[data-gs-category-nav]');
    if (!header || !root || root.dataset.gsnReady) return;
    var links = header.querySelector('nav.links');
    var drawer = header.querySelector('[data-gsb-menu-drawer]');
    var drawerToggle = header.querySelector('[data-gsb-menu-toggle]');
    if (!links) return;
    root.dataset.gsnReady = '1';
    var site = root.getAttribute('data-gs-category-nav');
    var mobileQuery = window.matchMedia('(max-width: 1020px)');
    var row = links.parentElement;
    var controls = [];
    var more = null;
    var signature = '';
    var uid = 0;
    var timer = null;
    var resizeTimer = null;

    function clone(name) {
      return root.querySelector('template[data-gsn-template="' + name + '"]').content.firstElementChild.cloneNode(true);
    }

    function redundant(a) {
      var label = text(a.textContent);
      var hash = a.getAttribute('href') ? hashOf(a) : '';
      if (a.tagName === 'A' && isNews(a)) return true;
      if (hash === '#layers') return true;
      var general = {
        globalstatus:['Live layers'],
        noglobe:['The tests','19 tests'],
        quietearth:['The catalog','460 layers'],
        sdr_mesh:['The 44 layers','44 layers'],
        globalsims:['The simulators'],
        globalhistory:['The 90 layers','90 layers'],
        globalbiblehistory:['Timeline','Study tools'],
        globalwarhistory:['Campaigns'],
        globalbigfootsightings:['The sightings']
      };
      if ((general[site] || []).includes(label)) return !hash || hash === '#layers' || hash === '#timeline' || hash === '#study';
      return label === 'News' && !hash || /^The \d+ layers$/i.test(label);
    }

    function cleanHeader() {
      [links,drawer].forEach(function (container) {
        if (!container) return;
        Array.from(container.childNodes).forEach(function (n) {
          if (n.nodeType === 1 && n.tagName === 'A') {
            if (redundant(n)) n.remove();
          }
          else if (n.nodeType === 3 && text(n.textContent)) {
            var label = text(n.textContent);
            var fake = document.createElement('a');
            fake.textContent = label;
            if (redundant(fake)) n.remove();
            else {
              // External preview links may already have been reduced to text.
              var fragments = {
                'Message board':'board', 'Questions':'faq', 'Tools and sims':'tools',
                'Radio and mesh':'radio', 'Recovery':'recovery', 'Darker tools':'dark',
                'Mesh relay':'mesh', 'What they model':'runs', 'The span':'span', 'The record':'record'
              };
              if (fragments[label]) {
                var link = clone('link');
                link.className = 'gsn-plain';
                link.textContent = label;
                var preview = new URLSearchParams(location.search).get('brand_preview');
                link.setAttribute('href',location.pathname + (preview ? '?brand_preview=' + encodeURIComponent(preview) : '') + '#' + fragments[label]);
                container.replaceChild(link,n);
              }
            }
            }
        });
      });
    }
    function mobile() { return mobileQuery.matches && !!drawer; }
    function isOpen(d) { return d.button.getAttribute('aria-expanded') === 'true'; }

    function setOpen(d, open, mode) {
      if (open) populate(d);
      d.button.setAttribute('aria-expanded',open ? 'true' : 'false');
      d.panel.hidden = !open;
      d.mode = open ? (mode || 'click') : '';
      if (open) position(d);
      if (!open) {
        controls.forEach(function (child) {
          if (child !== d && d.panel.contains(child.el)) {
            child.button.setAttribute('aria-expanded','false');
            child.panel.hidden = true;
            child.mode = '';
          }
        });
      }
    }
    function closeAll() {
      clearTimeout(timer);
      controls.forEach(function (d) {
        d.button.setAttribute('aria-expanded','false');
        d.panel.hidden = true;
        d.mode = '';
      });
    }
    function closeDrawer(focus) {
      if (!drawer) return;
      drawer.classList.remove('is-open');
      if (drawerToggle) {
        drawerToggle.setAttribute('aria-expanded','false');
        if (focus) drawerToggle.focus();
      }
    }
    function anyOpen() { return controls.some(isOpen); }

    function clearPosition(p) {
      p.style.left = '';
      p.style.top = '';
      p.style.width = '';
      p.style.maxHeight = '';
    }
    function position(d) {
      var p = d.panel;
      if (mobile() || (more && d !== more && more.panel.contains(d.el))) {
        clearPosition(p);
        return;
      }
      var count = d.group ? countItems(d.group) : 0;
      var sections = d.group ? d.group.sections.length : 0;
      var width = 360;
      if (d === more) width = 520;
      else if (count > 40 || sections > 4) width = 1120;
      else if (count > 16 || sections > 2) width = 940;
      else if (count > 7 || sections > 1) width = 680;
      width = Math.min(width,document.documentElement.clientWidth - 24);
      var rr = root.getBoundingClientRect();
      var br = d.button.getBoundingClientRect();
      var hr = header.getBoundingClientRect();
      var left = Math.max(12,Math.min(br.left,document.documentElement.clientWidth - width - 12));
      p.style.width = width + 'px';
      p.style.left = (left - rr.left) + 'px';
      p.style.top = (hr.bottom - rr.top + 2) + 'px';
      p.style.maxHeight = Math.max(160,window.innerHeight - hr.bottom - 14) + 'px';
    }
    function countItems(g) {
      var ids = new Set();
      g.sections.forEach(function (s) { s.items.forEach(function (i) { ids.add(String(i.id)); }); });
      return ids.size;
    }

    function makeItem(i) {
      var el = clone(i.href ? 'link' : 'button');
      el.textContent = text(i.label);
      el.setAttribute('data-gsn-item',String(i.id));
      if (i.href) el.setAttribute('href',i.href);
      el.addEventListener('click',function (e) {
        if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        closeAll();
        closeDrawer(false);
        if (i.open) {
          e.preventDefault();
          i.open();
        }
        else if (i.href && i.href === location.hash) {
          var main = document.getElementById('main');
          if (main) main.scrollIntoView({block:'start'});
        }
      });
      return el;
    }

    function populate(d) {
      if (d.populated || !d.group) return;
      d.populated = true;
      var g = d.group;
      if (g.overview) {
        var overview = makeItem({id:'overview:' + g.id,label:'Browse all in ' + text(g.label),open:g.overview});
        overview.removeAttribute('data-gsn-item');
        overview.classList.add('gsn-overview');
        d.content.before(overview);
      }
      var count = countItems(g);
      d.title.textContent = text(g.label) + ' · ' + count + (count === 1 ? ' item' : ' items');
      d.content.classList.toggle('gsn-multi',g.sections.length > 1);
      g.sections.forEach(function (s) {
        if (!s.items.length) return;
        var sec = clone('section');
        var head = sec.querySelector('.gsn-section-head');
        if (!s.hideLabel && (s.href || s.open)) {
          var h = makeItem({id:'category:' + g.id + ':' + s.label,label:s.label,href:s.href,open:s.open});
          h.removeAttribute('data-gsn-item');
          h.classList.add('gsn-heading');
          head.appendChild(h);
        }
        else if (!s.hideLabel) head.textContent = text(s.label);
        else head.hidden = true;
        var list = sec.querySelector('.gsn-list');
        if (s.items.length > 24) sec.classList.add('gsn-section-large');
        s.items.forEach(function (i) {
          var li = document.createElement('li');
          li.appendChild(makeItem(i));
          list.appendChild(li);
        });
        d.content.appendChild(sec);
      });
      if (count > 20) {
        d.filter.hidden = false;
        d.filter.placeholder = 'Filter ' + text(g.label);
        d.filter.setAttribute('aria-label','Filter ' + text(g.label));
      }
    }

    function topLevel(d) {
      return more && d !== more && more.panel.contains(d.el) ? more : d;
    }

    function openOnly(d, mode) {
      clearTimeout(timer);
      var parent = topLevel(d);
      if (parent === d) {
        controls.forEach(function (x) {
          if (x !== d && isOpen(x)) setOpen(x,false);
        });
      }
      else {
        controls.forEach(function (x) {
          if (x !== d && x !== parent && isOpen(x)) setOpen(x,false);
        });
      }
      setOpen(d,true,mode);
    }

    function dropdown(label,id) {
      var el = clone('dropdown');
      var d = {
        el:el,
        button:el.querySelector('.gsn-toggle'),
        panel:el.querySelector('.gsn-panel'),
        title:el.querySelector('.gsn-panel-title'),
        filter:el.querySelector('.gsn-filter'),
        content:el.querySelector('.gsn-content'),
        empty:el.querySelector('.gsn-empty'),
        mode:'',
        populated:false,
        group:null
      };
      d.button.querySelector('.gsn-label').textContent = text(label);
      d.panel.id = 'gsn-panel-' + (++uid);
      d.button.setAttribute('aria-controls',d.panel.id);
      el.setAttribute('data-gsn-group',String(id));
      controls.push(d);

      d.button.addEventListener('click',function (e) {
        if (refresh()) {
          var replacement = controls.find(function (x) { return x.el.getAttribute('data-gsn-group') === String(id); });
          if (replacement) {
            if (more && more.panel.contains(replacement.el)) setOpen(more,true,'click');
            if (more && more.panel.contains(replacement.el)) setOpen(replacement,true,'click');
            else openOnly(replacement,'click');
          }
          return;
        }
        var keyboard = e.detail === 0;
        if (isOpen(d)) {
          if (d.mode === 'hover' && !keyboard) {
            d.mode = 'click';
            return;
          }
          setOpen(d,false);
        }
        else openOnly(d,'click');
      });
      d.button.addEventListener('keydown',function (e) {
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          if (!isOpen(d)) openOnly(d,'click');
          var first = Array.from(d.panel.querySelectorAll('input:not([hidden]),a,button')).find(function (x) { return x.getClientRects().length; });
          if (first) first.focus();
        }
      });
      el.addEventListener('pointerenter',function (e) {
        if (e.pointerType !== 'mouse' || mobile()) return;
        clearTimeout(timer);
        if (d !== more && more && more.panel.contains(d.el)) {
          // Nested categories remain click-controlled accordions.
          return;
        }
        if (!isOpen(d)) {
          // Avoid replacing the hovered element while rebuilding changed data.
          if (changed()) { refresh(); return; }
          openOnly(d,'hover');
        }
      });
      el.addEventListener('pointerleave',function (e) {
        if (e.pointerType !== 'mouse' || mobile()) return;
        if (d !== more && more && more.panel.contains(d.el)) return;
        clearTimeout(timer);
        timer = setTimeout(function () {
          if (isOpen(d) && d.mode === 'hover' && !d.el.contains(document.activeElement)) setOpen(d,false);
        },220);
      });
      d.filter.addEventListener('input',function () {
        var q = d.filter.value.trim().toLowerCase();
        var shown = 0;
        d.content.querySelectorAll('.gsn-section').forEach(function (s) {
          var n = 0;
          s.querySelectorAll('li').forEach(function (li) {
            var match = !q || li.textContent.toLowerCase().indexOf(q) !== -1;
            li.hidden = !match;
            if (match) n++;
          });
          s.hidden = !n;
          shown += n;
        });
        d.empty.hidden = shown !== 0;
        d.mode = 'click';
      });
      return d;
    }

    function cms() {
      var st = window.GS_APP_DATA_STATE;
      return (st && st.siteCatalog) || (window.GS_WEB_APP && window.GS_WEB_APP.catalog) || {};
    }

    function read() {
      var providers = window.GSCategoryNavProviders || {};
      var p = providers[site];
      if (!p) return null;
      var groups;
      try { groups = p(); }
      catch (e) {
        console.error('Category navigation:',e);
        return null;
      }
      if (!groups || !groups.length) return null;
      var c = cms();
      var hidden = new Set(Array.isArray(c.hidden_layers) ? c.hidden_layers : []);
      var overrides = c.layer_overrides && typeof c.layer_overrides === 'object' ? c.layer_overrides : {};
      return groups.map(function (g) {
        return Object.assign({},g,{sections:g.sections.map(function (s) {
          return Object.assign({},s,{items:s.items.filter(function (i) {
            var o = overrides[i.id];
            return !hidden.has(i.id) && !(o && typeof o === 'object' && o.hidden === true);
          }).map(function (i) {
            var o = overrides[i.id];
            return o && typeof o.title === 'string' && o.title.trim() ? Object.assign({},i,{label:o.title.trim()}) : i;
          })});
        }).filter(function (s) { return s.items.length; })});
      }).filter(function (g) { return g.sections.length; });
    }
    function sig(groups) {
      return groups ? JSON.stringify(groups.map(function (g) {
        return [g.id,g.label,!!g.core,g.sections.map(function (s) {
          return [s.label,s.href || '',s.items.map(function (i) { return [i.id,i.label,i.href || '']; })];
        })];
      })) : '';
    }
    function changed() {
      var next = read();
      return !!next && sig(next) !== signature;
    }

    var plains = [];
    function refresh(force) {
      var groups = read();
      if (!groups) return false;
      var next = sig(groups);
      if (!force && next === signature) {
                controls.forEach(function (d) {
          if (!d.group) return;
          var g = groups.find(function (x) { return String(x.id) === String(d.group.id); });
          if (g && !d.populated) d.group = g;
        });
        return false;
      }
      closeAll();
      signature = next;
      controls = [];
      root.querySelectorAll(':scope > .gsn-dropdown').forEach(function (el) { el.remove(); });
      more = null;

      groups.forEach(function (g) {
        var d = dropdown(g.label,g.id);
        d.group = g;
        root.appendChild(d.el);
      });
      more = dropdown('More','__more');
      more.el.classList.add('gsn-more');
      more.el.hidden = true;
      more.title.hidden = true;
      more.populated = true;
      root.appendChild(more.el);
      plains.forEach(function (a) { root.appendChild(a); });
      root.hidden = false;
      header.classList.add('gsn-active');
      layout();
      return true;
    }


    function widthOf(el) {
      return el.getBoundingClientRect().width;
    }

    function layout() {
      if (!controls.length) return;
      var mode = mobile() ? 'mobile' : 'desktop';
      closeAll();

      // Return every category to the main bar before measuring.
      if (more) {
        Array.from(more.content.children).forEach(function (el) { root.insertBefore(el,more.el); });
        more.el.hidden = true;
      }
      if (mode === 'mobile') {
        if (root.parentElement !== drawer) drawer.insertBefore(root,drawer.firstChild);
        root.classList.add('gsn-mobile');
        header.classList.remove('gsn-two-row');
        return;
      }
      if (root.parentElement !== links) links.appendChild(root);
      root.classList.remove('gsn-mobile');

      var categories = controls.filter(function (d) { return d !== more; });
      var overflow = [];
      categories.forEach(function (d) {
        if (window.innerWidth <= 1440) overflow.push(d);
      });
      overflow.forEach(function (d) { more.content.appendChild(d.el); });
      more.el.hidden = !overflow.length;

      var cs = window.getComputedStyle(row);
      var inner = row.clientWidth - parseFloat(cs.paddingLeft || 0) - parseFloat(cs.paddingRight || 0);
      var brand = row.querySelector(':scope > .brand');
      var actions = row.querySelector(':scope > .nav-actions');
      var gap = parseFloat(cs.columnGap || 0) || 0;
      var single = inner - (brand ? widthOf(brand) : 0) - (actions ? widthOf(actions) : 0) - 2 * gap;
      var rs = window.getComputedStyle(root);
      var itemGap = parseFloat(rs.columnGap || 0) || 0;

      function total() {
        var visible = Array.from(root.children).filter(function (el) { return el.tagName !== 'TEMPLATE' && !el.hidden; });
        return visible.reduce(function (sum,el) { return sum + widthOf(el); },0) + Math.max(0,visible.length - 1) * itemGap;
      }
      if (total() <= single) {
        header.classList.remove('gsn-two-row');
        return;
      }
      header.classList.add('gsn-two-row');
      if (total() <= inner) return;

      // Move topics from the end into More until the row fits.
      var topics = categories.filter(function (d) { return d.el.parentElement === root && !d.group.core; });
      while (topics.length && total() > inner) {
        var d = topics.pop();
        more.content.insertBefore(d.el,more.content.firstChild);
        more.el.hidden = false;
      }
      // Preserve original order inside More.
      controls.forEach(function (d) {
        if (d !== more && d.el.parentElement === more.content) more.content.appendChild(d.el);
      });
    }

    // Move the remaining plain header links (such as Wiki) beside the dropdowns.
    cleanHeader();
    Array.from(links.children).forEach(function (el) {
      if (el !== root) {
        el.classList.add('gsn-plain');
        plains.push(el);
      }
    });

    // Until the catalog arrives, keep other links visible.
    links.appendChild(root);
    header.classList.add('gsn-loading');

    document.addEventListener('click',function (e) {
      var t = e.target;
      if (!(t instanceof Element)) return;
      if (!t.isConnected) return;
      var inside = root.contains(t);
      if (!inside) {
        closeAll();
        if (drawer && drawer.classList.contains('is-open') && !drawer.contains(t) && !(drawerToggle && drawerToggle.contains(t))) closeDrawer(false);
        return;
      }
      // Clicking empty space in the navigation bar also closes open menus.
      if (!t.closest('.gsn-dropdown')) closeAll();
    });
    document.addEventListener('keydown',function (e) {
      if (e.key !== 'Escape') return;
      var opened = controls.filter(isOpen);
      if (opened.length) {
        var target = opened[opened.length - 1];
        var active = document.activeElement;
        var containing = opened.filter(function (d) { return d.el.contains(active); });
        if (containing.length) target = containing[containing.length - 1];
        else if (more && opened.indexOf(more) !== -1) {
          var nested = opened.filter(function (d) { return d !== more && more.panel.contains(d.el); });
          target = nested.length ? nested[nested.length - 1] : more;
        }
        setOpen(target,false);
        target.button.focus();
        e.stopPropagation();
      }
      else if (drawer && drawer.classList.contains('is-open')) {
        closeDrawer(true);
        e.stopPropagation();
      }
    },true);
    var pointerInside = false;
    document.addEventListener('pointerdown',function (e) {
      pointerInside = e.target instanceof Node && root.contains(e.target);
    },true);
    function endPointer() {
      if (!pointerInside) return;
      // Let the click handler choose which category to open before clearing this.
      window.setTimeout(function () { pointerInside = false; },0);
    }
    document.addEventListener('pointerup',endPointer,true);
    document.addEventListener('pointercancel',endPointer,true);
    root.addEventListener('focusout',function (e) {
      var next = e.relatedTarget;
      if (!next) return;
      // Closing on pointer focus would move the category underneath the pointer
      // before the click completes. The click handler performs the switch.
      if (pointerInside && root.contains(next)) return;
      // Touch focuses the next accordion category after pointerup. Preserve
      // the current layout until that category's click switches the content.
      if (next.matches && next.matches('.gsn-toggle')) {
        var nested = next.parentElement;
        var siblings = (more && more.content === nested.parentElement && more.content === d.el.parentElement) ||
          (root.classList.contains('gsn-mobile') && nested.parentElement === root && d.el.parentElement === root);
        if (siblings) return;
      }
      controls.forEach(function (d) {
        if (isOpen(d) && !d.el.contains(next)) setOpen(d,false);
      });
    });
    window.addEventListener('hashchange',function () {
      closeAll();
      refresh();
    });
    document.addEventListener('gs:catalog-change',function () { scheduleRefresh(); });

    var refreshQueued = false;
    function scheduleRefresh() {
      if (refreshQueued) return;
      refreshQueued = true;
      window.setTimeout(function () {
        refreshQueued = false;
        // Do not rebuild a menu while the reader is using it; check again on next interaction.
        if (!anyOpen()) refresh();
      },0);
    }

    window.addEventListener('scroll',function (e) {
      if (!anyOpen() || mobile()) return;
      if (e.target instanceof Element && e.target.closest('.gsn-panel')) return;
      controls.forEach(function (d) { if (isOpen(d)) position(d); });
    },{passive:true});
    window.addEventListener('resize',function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () {
        if (!mobile()) closeDrawer(false);
        layout();
      },120);
    });
    if (mobileQuery.addEventListener) mobileQuery.addEventListener('change',function () { layout(); });

    var attempts = 0;
    function poll() {
      attempts++;
      if (refresh() || signature) {
        header.classList.remove('gsn-loading');
        return;
      }
      if (attempts < 150) window.setTimeout(poll,200);
      else {
        header.classList.remove('gsn-loading');
        // Keep plain links reachable if the catalog could not load.
        root.hidden = false;
        plains.forEach(function (a) { root.appendChild(a); });
        header.classList.add('gsn-active');
      }
    }
    poll();

    // CMS synchronization and country filters can change the available items.
    var checks = 0;
    window.setInterval(function () {
      if (document.hidden || anyOpen()) return;
      checks++;
      if (document.body.dataset.ready === 'true' || signature || checks < 20) refresh();
    },5000);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (signature && !anyOpen()) layout(); });

    window.GSCategoryNav.refresh = refresh;
    window.GSCategoryNav.getGroups = read;

  }

  document.addEventListener('DOMContentLoaded',start);
  if (document.readyState !== 'loading') start();
})();
