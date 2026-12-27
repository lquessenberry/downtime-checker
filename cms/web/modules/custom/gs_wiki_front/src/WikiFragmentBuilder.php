<?php

declare(strict_types=1);

namespace Drupal\gs_wiki_front;

/**
 * Builds clean semantic HTML fragments for wiki listing and article pages.
 *
 * Independent of Drupal's theme system so the Astro front can wrap one H1
 * and a small set of landmarks. No Cesium, ads, or tracking markup.
 */
final class WikiFragmentBuilder {

  /**
   * @param array<string, mixed> $index
   */
  public function indexHtml(array $index): string {
    $title = $this->e((string) ($index['title'] ?? 'Wiki'));
    $eyebrow = $this->e((string) ($index['eyebrow'] ?? 'Reference Wiki'));
    $lede = $this->e((string) ($index['lede'] ?? 'Reference entries for people, organizations, places, events, and map layers, plus the PyrateRadio analog radio reference.'));
    $domain = (string) ($index['search_domain'] ?? 'globalstatus.app');
    $html = '<article class="wiki-index" data-gs-section="wiki-index">';
    $html .= $this->hero($domain, 'wiki', $title, $lede);
    $html .= '<header><p class="wiki-eyebrow">' . $eyebrow . '</p>';
    $html .= '<h1>' . $title . '</h1>';
    $html .= '<p class="wiki-lede">' . $lede . '</p></header>';

    $html .= $this->searchForm($index);
    $html .= $this->chipNav('Filter by entry type', $index['type_chips'] ?? []);

    $groups = $index['groups'] ?? [];
    if ($groups) {
      foreach ($groups as $group) {
        $label = (string) ($group['label'] ?? 'Reference');
        $items = $group['items'] ?? [];
        $html .= '<section class="wiki-group"><h2>' . $this->e($label) . ' (' . count($items) . ')</h2><ul class="wiki-list">';
        foreach ($items as $item) {
          $html .= '<li><a href="' . $this->e((string) ($item['url'] ?? '#')) . '">' . $this->e((string) ($item['title'] ?? '')) . '</a></li>';
        }
        $html .= '</ul></section>';
      }
    }
    else {
      $html .= '<p class="wiki-empty">No reference entries matched this filter.</p>';
    }

    $pyrate = $index['pyrate'] ?? [];
    if ($pyrate) {
      $html .= '<section class="wiki-group"><h2>PyrateRadio (analog radio reference)</h2><ul class="wiki-list">';
      foreach ($pyrate as $item) {
        $html .= '<li><a href="' . $this->e((string) ($item['url'] ?? '#')) . '">' . $this->e((string) ($item['title'] ?? '')) . '</a></li>';
      }
      $html .= '</ul></section>';
    }

    $ops = $index['ops'] ?? [];
    if ($ops) {
      $html .= '<section class="wiki-group"><h2>Operations (how we run it)</h2><ul class="wiki-list">';
      foreach ($ops as $item) {
        $html .= '<li><a href="' . $this->e((string) ($item['url'] ?? '#')) . '">' . $this->e((string) ($item['title'] ?? '')) . '</a></li>';
      }
      $html .= '</ul></section>';
    }

    $html .= '</article>';
    return $html;
  }

  /**
   * @param array<string, mixed> $page
   */
  public function pageHtml(array $page): string {
    $title = $this->e((string) ($page['title'] ?? 'Wiki page'));
    $wikiIndex = $this->e((string) ($page['wiki_index_url'] ?? '/wiki'));
    $newsIndex = $this->e((string) ($page['news_index_url'] ?? '/news'));
    $space = $this->e((string) ($page['space_label'] ?? ''));
    $section = $this->sectionFor((string) ($page['entry_type_label'] ?? ''), (string) ($page['space_label'] ?? ''));
    $domain = (string) ($page['domain'] ?? 'globalstatus.app');
    $heroShot = '';
    $heroAlt = $title;
    foreach ($page['map_references'] ?? [] as $ref) {
      if (!empty($ref['screenshot_url'])) {
        $heroShot = (string) $ref['screenshot_url'];
        $heroAlt = (string) ($ref['screenshot_alt'] ?? $title);
        break;
      }
    }
    $html = '<article class="wiki-article" data-gs-section="' . $this->e($section) . '">';
    $html .= $this->hero($domain, $section, $title, '', $heroShot, $heroAlt);
    $html .= '<header><p class="wiki-eyebrow"><a href="' . $wikiIndex . '">Wiki</a>';
    if ($space !== '') {
      $html .= ' · ' . $space;
    }
    $html .= '</p><h1>' . $title . '</h1>';
    $html .= '<p class="wiki-pills">';
    if (!empty($page['entry_type_label'])) {
      $html .= '<span class="wiki-badge">' . $this->e((string) $page['entry_type_label']) . '</span>';
    }
    foreach ($page['domains'] ?? [] as $domain) {
      $html .= '<a class="wiki-badge" href="' . $this->e((string) ($domain['url'] ?? '#')) . '">' . $this->e((string) ($domain['label'] ?? '')) . '</a>';
    }
    $html .= '</p></header>';

    if (!empty($page['framing_note'])) {
      $html .= '<p class="wiki-note">' . $this->e((string) $page['framing_note']) . '</p>';
    }

    $html .= '<div class="wiki-body">' . (string) ($page['body_html'] ?? '') . '</div>';

    $refs = $page['map_references'] ?? [];
    $links = $page['globe_links'] ?? [];
    if ($refs) {
      $html .= '<section class="wiki-map"><h2>Open on the Map</h2><div class="wiki-refs">';
      foreach ($refs as $ref) {
        $href = $this->e((string) ($ref['globe_url'] ?? '#'));
        $html .= '<figure class="wiki-ref">';
        $html .= '<a href="' . $href . '">';
        if (!empty($ref['screenshot_url'])) {
          $html .= '<img src="' . $this->e((string) $ref['screenshot_url']) . '" alt="' . $this->e((string) ($ref['screenshot_alt'] ?? '')) . '" loading="lazy" decoding="async" width="1280" height="720">';
        }
        else {
          $html .= '<span class="wiki-ref-pending">Map preview pending</span>';
        }
        $html .= '<figcaption><span class="wiki-badge">' . $this->e((string) ($ref['app_domain'] ?? '')) . '</span> ';
        $html .= '<strong>' . $this->e((string) ($ref['link_title'] ?? 'Open on the map')) . '</strong></figcaption>';
        $html .= '</a></figure>';
      }
      $html .= '</div>';
      if (!empty($page['coords'])) {
        $html .= '<p class="wiki-coords">' . $this->e((string) $page['coords']) . '</p>';
      }
      $html .= '</section>';
    }
    elseif ($links) {
      $html .= '<section class="wiki-map"><h2>Open on the Map</h2><ul class="wiki-list">';
      foreach ($links as $link) {
        $html .= '<li><a href="' . $this->e((string) ($link['uri'] ?? '#')) . '">' . $this->e((string) ($link['title'] ?? 'Open on map')) . '</a></li>';
      }
      $html .= '</ul>';
      if (!empty($page['coords'])) {
        $html .= '<p class="wiki-coords">' . $this->e((string) $page['coords']) . '</p>';
      }
      $html .= '</section>';
    }

    $digests = $page['news_digests'] ?? [];
    if ($digests) {
      $html .= '<section class="wiki-digests"><h2>Mentioned in Daily Digests</h2><ul class="wiki-list">';
      foreach ($digests as $digest) {
        $html .= '<li><a href="' . $this->e((string) ($digest['url'] ?? '#')) . '">' . $this->e((string) ($digest['title'] ?? '')) . '</a>';
        $meta = trim((string) ($digest['domain'] ?? '') . ' ' . (string) ($digest['date_label'] ?? ''));
        if ($meta !== '') {
          $html .= ' <span class="wiki-meta">' . $this->e($meta) . '</span>';
        }
        $html .= '</li>';
      }
      $html .= '</ul></section>';
    }

    $html .= '<nav class="wiki-foot" aria-label="Wiki"><a href="' . $wikiIndex . '">All wiki pages</a> <a href="' . $newsIndex . '">Daily news digests</a></nav>';
    $html .= '</article>';
    return $html;
  }

  /**
   * @param array<string, mixed> $index
   */
  private function searchForm(array $index): string {
    $action = $this->e((string) ($index['form_action'] ?? '/wiki'));
    $domain = $this->e((string) ($index['search_domain'] ?? 'globalstatus.app'));
    $html = '<form class="wiki-search" method="get" action="' . $action . '" data-wiki-search data-search-domain="' . $domain . '">';
    $html .= '<label for="wiki-search-q">Search the wiki</label>';
    $html .= '<input id="wiki-search-q" type="search" name="q" value="' . $this->e((string) ($index['search'] ?? '')) . '" placeholder="Search wiki pages">';
    if (!empty($index['type_filter'])) {
      $html .= '<input type="hidden" name="type" value="' . $this->e((string) $index['type_filter']) . '">';
    }
    if (!empty($index['preview_domain'])) {
      $html .= '<input type="hidden" name="brand_preview" value="' . $this->e((string) $index['preview_domain']) . '">';
    }
    $html .= '<button type="submit">Search</button>';
    $html .= '<p class="wiki-search-status" data-wiki-search-status hidden></p>';
    $html .= '<div class="wiki-search-results" data-wiki-search-results hidden></div>';
    $html .= '</form>';
    return $html;
  }

  /**
   * @param list<array<string, mixed>> $chips
   */
  private function chipNav(string $label, array $chips): string {
    if (!$chips) {
      return '';
    }
    $html = '<nav class="wiki-chips" aria-label="' . $this->e($label) . '"><ul>';
    foreach ($chips as $chip) {
      $current = !empty($chip['active']) ? ' aria-current="page"' : '';
      $html .= '<li><a href="' . $this->e((string) ($chip['url'] ?? '#')) . '"' . $current . '>' . $this->e((string) ($chip['label'] ?? '')) . '</a></li>';
    }
    $html .= '</ul></nav>';
    return $html;
  }

  private function sectionFor(string $entryType, string $space): string {
    $type = strtolower($entryType);
    return match (TRUE) {
      str_contains($type, 'person') => 'person',
      str_contains($type, 'place') => 'place',
      str_contains($type, 'layer') || str_contains($type, 'feature') => 'layer',
      str_contains($type, 'event') || str_contains(strtolower($space), 'sim') => 'simulation',
      str_contains(strtolower($space), 'news') => 'news',
      default => 'wiki',
    };
  }

  /**
   * Full-width hero. Uses a map screenshot when present, otherwise a baked
   * landing beauty shot. Demo video stays behind a click-to-open control.
   */
  private function hero(string $domain, string $section, string $title, string $lede = '', string $shot = '', string $shotAlt = ''): string {
    $fallback = $this->fallbackShot($domain, $section);
    $src = $shot !== '' ? $shot : $fallback['webp'];
    $alt = $shotAlt !== '' ? $shotAlt : $fallback['alt'];
    $html = '<div class="gs-hero gs-pattern--' . $this->e($section) . '">';
    if ($src !== '') {
      $html .= '<picture>';
      if ($shot === '' && $fallback['avif'] !== '') {
        $html .= '<source type="image/avif" srcset="' . $this->e($fallback['avif']) . '">';
      }
      $html .= '<img src="' . $this->e($src) . '" alt="' . $this->e($alt) . '" width="1600" height="900" fetchpriority="high" decoding="async">';
      $html .= '</picture>';
    }
    $html .= '<div class="gs-hero__shade" aria-hidden="true"></div>';
    $html .= '</div>';
    return $html;
  }

  /**
   * @return array{webp:string,avif:string,alt:string}
   */
  private function fallbackShot(string $domain, string $section): array {
    $base = '/modules/custom/gs_marketing/assets/landing/';
    $map = [
      'globalstatus.app' => 'global-status-globe',
      'noglobe.app' => 'live-map-us',
      'quietearth.app' => 'nuclear-hiroshima',
      'sdr-mesh.app' => 'skies-aircraft',
      'globalsims.app' => 'hazards-quakes',
      'globalhistory.app' => 'skies-conflicts',
      'globalbiblehistory.app' => 'space-earth',
      'globalwarhistory.app' => 'skies-conflicts',
      'globalbigfootsightings.app' => 'live-map-us',
    ];
    if ($section === 'simulation') {
      $stem = 'hazards-quakes';
    }
    elseif ($section === 'place') {
      $stem = 'live-map-us';
    }
    elseif ($section === 'person') {
      $stem = 'live-map-people';
    }
    elseif ($section === 'layer') {
      $stem = 'global-status-radar';
    }
    else {
      $stem = $map[$domain] ?? 'global-status-globe';
    }
    $webp = $base . $stem . '-wide.webp';
    $avif = $base . $stem . '-wide.avif';
    $alt = $section === 'simulation'
      ? 'Interactive simulation view from the live map apps'
      : 'Live map beauty shot';
    if ($domain === 'quietearth.app' || str_contains($stem, 'hiroshima')) {
      $alt = 'Memorial historical view';
    }
    return ['webp' => $webp, 'avif' => $avif, 'alt' => $alt];
  }

  private function e(string $value): string {
    return htmlspecialchars($value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
  }

}
