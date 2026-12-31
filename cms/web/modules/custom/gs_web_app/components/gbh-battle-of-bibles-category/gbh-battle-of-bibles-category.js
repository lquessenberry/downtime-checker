(function () {
  'use strict';

  var B = window.GsBattleOfBibles;
  if (!B) return;

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function imageUrl(src) {
    var v = document.body && document.body.dataset.version;
    return v == null || src.indexOf('?') !== -1 ? src : src + '?v=' + encodeURIComponent(v);
  }

  function homeHtml(catalog) {
    var c = catalog && Array.isArray(catalog.categories) && catalog.categories.find(function (x) {
      return x.id === B.homeCategory;
    });
    if (!c || !c.thumb) return '';
    var count = c.layers.length;
    return '<a class="category-card pictured-card gbh-bob-category" href="#cat=' + encodeURIComponent(c.id) + '">'
      + '<img class="feature-img card-thumb" src="' + esc(imageUrl(c.thumb)) + '" alt="' + esc(c.label) + '" loading="lazy" decoding="async">'
      + '<h3>' + esc(c.label) + '</h3>'
      + '<p>Manuscripts · Translations · Verse comparisons</p>'
      + '<span>' + count + (count === 1 ? ' layer' : ' layers') + ' →</span>'
      + '</a>';
  }

  function coverPicture() {
    var s = (window.drupalSettings && window.drupalSettings.gsBattleOfBibles) || {};
    if (!s.thumb) return [];
    return [{
      src: s.thumb,
      title: s.title || 'The Battle of the Bibles',
      ref: 'Bible manuscripts and translations',
      caption: s.subtitle || 'How the Bible was copied, preserved and translated, and why different translations sometimes read differently.',
      credit: '',
      bob: true
    }];
  }

  function pictures() {
    var cover = coverPicture();
    return B.loadData().then(function (data) {
      var out = cover.slice();
      var seen = {};
      out.forEach(function (p) { seen[p.src] = true; });
      (data.cards || []).forEach(function (card) {
        if (!card.picture || seen[card.picture]) return;
        seen[card.picture] = true;
        out.push({
          src: card.picture,
          title: card.title,
          ref: data.title || 'The Battle of the Bibles',
          caption: card.desc || '',
          credit: '',
          bob: true
        });
      });
      return out;
    }).catch(function () { return cover; });
  }

  function addGalleryLinks(container, items) {
    if (!container) return;
    var linked = {};
    items.forEach(function (p) { if (p.bob) linked[p.src.split('?')[0]] = true; });
    Array.prototype.forEach.call(container.querySelectorAll('figure'), function (fig) {
      var im = fig.querySelector('img');
      var caption = fig.querySelector('figcaption');
      if (!im || !caption || !linked[(im.getAttribute('src') || '').split('?')[0]]) return;
      if (caption.querySelector('.gbh-bob-picture-link')) return;
      var a = document.createElement('a');
      a.className = 'gbh-bob-picture-link';
      a.href = '#layer=bch-battle-of-bibles&cat=' + encodeURIComponent(B.homeCategory);
      a.textContent = 'Open The Battle of the Bibles →';
      caption.appendChild(a);
    });
  }

  window.GsBattleOfBiblesCategory = {
    homeHtml: homeHtml,
    pictures: pictures,
    addGalleryLinks: addGalleryLinks
  };
})();
