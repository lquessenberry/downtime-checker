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
    $hero = $this->fallbackShot($domain, 'wiki');
    $html = '<article class="wiki-index" data-gs-section="wiki-index">';
    $html .= $this->hero($domain, 'wiki', $title, $lede, '', '', $eyebrow);
    $html .= $this->searchForm($index);
    $html .= $this->chipNav('Filter by entry type', $index['type_chips'] ?? []);

    $groups = $index['groups'] ?? [];
    if ($groups) {
      foreach ($groups as $group) {
        $label = (string) ($group['label'] ?? 'Reference');
        $items = $group['items'] ?? [];
        $section = $this->sectionFor($label, '');
        $html .= '<section class="wiki-group wiki-group--' . $this->e($section) . '"><h2>' . $this->e($label) . ' (' . count($items) . ')</h2><ul class="wiki-list wiki-cards">';
        foreach ($items as $item) {
          $itemTitle = (string) ($item['title'] ?? '');
          $card = $this->cardShot($domain, $section, $itemTitle, (string) ($item['screenshot_url'] ?? ''), (string) ($item['screenshot_alt'] ?? ''));
          $html .= $this->listingCard((string) ($item['url'] ?? '#'), $itemTitle, $card);
        }
        $html .= '</ul></section>';
      }
    }
    else {
      $html .= '<p class="wiki-empty">No reference entries matched this filter.</p>';
    }

    $pyrate = $index['pyrate'] ?? [];
    if ($pyrate) {
      $html .= '<section class="wiki-group wiki-group--wiki"><h2>PyrateRadio (analog radio reference)</h2><ul class="wiki-list wiki-cards">';
      foreach ($pyrate as $item) {
        $itemTitle = (string) ($item['title'] ?? '');
        $card = $this->cardShot($domain, 'wiki', $itemTitle, (string) ($item['screenshot_url'] ?? ''), (string) ($item['screenshot_alt'] ?? ''));
        $html .= $this->listingCard((string) ($item['url'] ?? '#'), $itemTitle, $card);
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

    $html .= $this->trialCta();
    $html .= $this->jsonLd($title, $lede, $hero['webp'], $hero['alt'], '/wiki');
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
    $pageTitle = (string) ($page['title'] ?? '');
    $heroShot = '';
    $heroAlt = '';
    foreach ($page['map_references'] ?? [] as $ref) {
      if (!empty($ref['screenshot_url'])) {
        $heroShot = (string) $ref['screenshot_url'];
        $heroAlt = (string) ($ref['screenshot_alt'] ?? $title);
        break;
      }
    }
    if ($section === 'simulation' && !$this->shotMatchesSubject($heroShot, $heroAlt, 'simulation')) {
      $heroShot = '';
      $heroAlt = '';
    }
    if ($section === 'person' && !$this->shotMatchesSubject($heroShot, $heroAlt, 'person')) {
      $heroShot = '';
      $heroAlt = '';
    }
    $fallback = $this->fallbackShot($domain, $section, $pageTitle);
    $eyebrow = '<a href="' . $wikiIndex . '">Wiki</a>' . ($space !== '' ? ' · ' . $space : '');
    $html = '<article class="wiki-article" data-gs-section="' . $this->e($section) . '">';
    $html .= $this->hero($domain, $section, $title, '', $heroShot, $heroAlt, $eyebrow, $pageTitle);
    if ($heroShot === '' && !empty($fallback['credit'])) {
      $html .= '<p class="wiki-credit">' . $this->e((string) $fallback['credit']) . '</p>';
    }
    $html .= '<p class="wiki-pills">';
    if (!empty($page['entry_type_label'])) {
      $html .= '<span class="wiki-badge">' . $this->e((string) $page['entry_type_label']) . '</span>';
    }
    foreach ($page['domains'] ?? [] as $domainLink) {
      $html .= '<a class="wiki-badge" href="' . $this->e((string) ($domainLink['url'] ?? '#')) . '">' . $this->e((string) ($domainLink['label'] ?? '')) . '</a>';
    }
    $html .= '</p>';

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
          $html .= '<img src="' . $this->e((string) $ref['screenshot_url']) . '" alt="' . $this->e($this->woprAlt((string) ($ref['screenshot_alt'] ?? ''), $domain)) . '" loading="lazy" decoding="async" width="1280" height="720">';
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

    $html .= $this->trialCta();
    $og = $heroShot !== '' ? $heroShot : $fallback['webp'];
    $ogAlt = $heroAlt !== '' ? $this->woprAlt($heroAlt, $domain) : $fallback['alt'];
    if ($og === '') {
      $wikiShot = $this->fallbackShot($domain, 'wiki');
      $og = $wikiShot['webp'];
      $ogAlt = $fallback['alt'];
    }
    $html .= $this->jsonLd(html_entity_decode(strip_tags($title), ENT_QUOTES | ENT_HTML5, 'UTF-8'), (string) ($page['framing_note'] ?? ''), $og, $ogAlt, '');
    $html .= '<nav class="wiki-foot" aria-label="Wiki"><a href="' . $wikiIndex . '">All wiki pages</a> <a href="' . $newsIndex . '">Daily news digests</a></nav>';
    $html .= '</article>';
    return $html;
  }

  /**
   * @return array{webp:string,avif:string,alt:string,crop:string,position:string}
   */
  public function fallbackShot(string $domain, string $section, string $title = ''): array {
    $map = $this->shotMap();
    $base = (string) ($map['base'] ?? '/modules/custom/gs_dam/assets/beauty/');
    $sections = is_array($map['sections'] ?? NULL) ? $map['sections'] : [];
    $domains = is_array($map['domains'] ?? NULL) ? $map['domains'] : [];
    $sims = is_array($map['simulations'] ?? NULL) ? $map['simulations'] : [];
    $people = is_array($map['people'] ?? NULL) ? $map['people'] : [];
    $row = $sections[$section] ?? $sections['wiki'] ?? [];
    if ($section === 'wiki' || $section === 'wiki-index') {
      $domainRule = $domains[$domain] ?? NULL;
      if (is_array($domainRule)) {
        $row = $domainRule;
      }
    }
    if ($section === 'simulation') {
      $kind = $this->simulationKind($title);
      if (isset($sims[$kind]) && is_array($sims[$kind])) {
        $row = $sims[$kind];
      }
    }
    if ($section === 'person' && isset($people[$domain]) && is_array($people[$domain])) {
      $row = $people[$domain];
    }
    if ($section === 'person') {
      $art = $this->personArt($title);
      if ($art !== []) {
        $row = $art;
      }
    }
    $file = (string) ($row['file'] ?? '');
    $stem = (string) ($row['stem'] ?? '');
    $webp = str_starts_with($file, '/') ? $file : ($file !== '' ? $base . $file : ($stem !== '' ? $base . $stem . '-wide.webp' : ''));
    return [
      'webp' => $webp,
      'avif' => '',
      'alt' => (string) ($row['alt'] ?? 'Global Status globe over the Atlantic, yellow and pink flight paths arcing between North America, Europe, and Africa'),
      'crop' => (string) ($row['crop'] ?? 'map'),
      'position' => (string) ($row['position'] ?? 'center 42%'),
      'credit' => (string) ($row['credit'] ?? ''),
    ];
  }

  private function simulationKind(string $title): string {
    $hay = strtolower($title);
    return match (TRUE) {
      str_contains($hay, 'hurricane') || str_contains($hay, 'storm') => 'hurricane',
      str_contains($hay, 'volcano') || str_contains($hay, 'vesuvius') => 'volcano',
      str_contains($hay, 'wildfire') || str_contains($hay, 'fire') => 'wildfire',
      default => 'earthquake',
    };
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

  /**
   * Listing cards prefer the entity's stored wiki screenshot, then a DAM asset
   * whose subject matches the title.
   *
   * @return array{webp:string,alt:string,crop:string,position:string}
   */
  public function cardShot(string $domain, string $section, string $title, string $screenshot = '', string $screenshotAlt = ''): array {
    if ($screenshot !== '') {
      return [
        'webp' => $screenshot,
        'avif' => '',
        'alt' => $this->woprAlt($screenshotAlt !== '' ? $screenshotAlt : ($title . ' on ' . $domain), $domain),
        'crop' => 'map',
        'position' => 'center 42%',
        'credit' => '',
      ];
    }
    $matched = $this->matchingDamShot($domain, $section, $title);
    if ($matched !== []) {
      return $matched;
    }
    return [
      'webp' => '',
      'avif' => '',
      'alt' => $title,
      'crop' => 'people-fallback',
      'position' => 'center',
      'credit' => '',
      'hue' => (string) (hexdec(substr(sha1(strtolower($title)), 0, 2)) % 360),
    ];
  }

  /**
   * @return array<string, string>
   */
  private function personArt(string $title): array {
    $hay = strtolower($title);
    $arts = $this->shotMap()['people_art'] ?? [];
    if (!is_array($arts)) {
      return [];
    }
    foreach ($arts as $needle => $row) {
      if (is_string($needle) && $needle !== '' && preg_match('/\b' . preg_quote($needle, '/') . '\b/', $hay) && is_array($row)) {
        return $row;
      }
    }
    return [];
  }

  /**
   * @return array{webp:string,avif:string,alt:string,crop:string,position:string,credit:string}|array{}
   */
  private function matchingDamShot(string $domain, string $section, string $title): array {
    $hay = strtolower($title);
    $rules = [
      'earthquake|seismic|quake' => 'simulation:earthquake',
      'hurricane|cyclone|typhoon' => 'simulation:hurricane',
      'volcano|eyjafjall' => 'simulation:volcano',
      'wildfire|fire' => 'simulation:wildfire',
      'ship|maritime|vessel|naval' => 'layer',
      'air traffic|aircraft|flight|ads-b|adsb' => 'wiki',
      'radio|sdr|am |fm ' => 'help',
      'population|census' => 'place',
      'battle|front|war' => 'domain:globalwarhistory.app',
      'bigfoot|sighting|cryptid|almasty|almas' => 'domain:globalbigfootsightings.app',
      'paul|exodus|bible|jerusalem' => 'domain:globalbiblehistory.app',
    ];
    foreach ($rules as $pattern => $target) {
      if (!preg_match('/' . $pattern . '/i', $hay)) {
        continue;
      }
      if (str_starts_with($target, 'simulation:')) {
        return $this->fallbackShot($domain, 'simulation', substr($target, 11));
      }
      if (str_starts_with($target, 'domain:')) {
        return $this->fallbackShot(substr($target, 7), 'wiki', $title);
      }
      return $this->fallbackShot($domain, $target, $title);
    }
    if ($section === 'person') {
      $art = $this->personArt($title);
      if ($art !== []) {
        return $this->fallbackShot($domain, 'person', $title);
      }
    }
    return [];
  }

  /**
   * @param array{webp:string,alt:string,hue?:string} $card
   */
  private function listingCard(string $url, string $title, array $card): string {
    $html = '<li><a class="wiki-card" href="' . $this->e($url) . '">';
    if (($card['webp'] ?? '') === '') {
      $hue = preg_match('/^\d+$/', (string) ($card['hue'] ?? '')) ? (string) $card['hue'] : (string) (hexdec(substr(sha1(strtolower($title)), 0, 2)) % 360);
      $html .= '<span class="wiki-card__people" style="--card-hue:' . $this->e($hue) . '" aria-hidden="true"></span>';
    }
    else {
      $html .= '<img src="' . $this->e($card['webp']) . '" alt="' . $this->e($card['alt']) . '" loading="lazy" decoding="async" width="640" height="360">';
    }
    $html .= '<span>' . $this->e($title) . '</span></a></li>';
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
   * Full-width hero. Uses a map screenshot when it matches the subject,
   * otherwise a baked landing beauty shot. Demo video stays behind a click.
   */
  private function hero(string $domain, string $section, string $title, string $lede = '', string $shot = '', string $shotAlt = '', string $eyebrow = '', string $pageTitle = ''): string {
    $fallback = $this->fallbackShot($domain, $section, $pageTitle !== '' ? $pageTitle : html_entity_decode(strip_tags($title), ENT_QUOTES | ENT_HTML5, 'UTF-8'));
    $src = $shot !== '' ? $shot : $fallback['webp'];
    $alt = $shotAlt !== '' ? $this->woprAlt($shotAlt, $domain) : $fallback['alt'];
    $crop = $shot !== '' ? 'map' : $fallback['crop'];
    $html = '<div class="gs-hero gs-pattern--' . $this->e($section) . '" data-crop="' . $this->e($crop) . '" style="--gs-hero-pos:' . $this->e($fallback['position']) . '">';
    if ($src === '' && $crop === 'people-fallback') {
      $html .= '<div class="gs-hero__people" aria-hidden="true"></div>';
    }
    if ($src !== '') {
      $html .= '<picture>';
      if ($shot === '' && $fallback['avif'] !== '') {
        $html .= '<source type="image/avif" srcset="' . $this->e($fallback['avif']) . '">';
      }
      $html .= '<img src="' . $this->e($src) . '" alt="' . $this->e($alt) . '" width="1600" height="900" fetchpriority="high" decoding="async">';
      $html .= '</picture>';
    }
    $html .= '<div class="gs-hero__shade" aria-hidden="true"></div>';
    $html .= '<div class="gs-hero__copy">';
    if ($eyebrow !== '') {
      $html .= '<p class="wiki-eyebrow">' . $eyebrow . '</p>';
    }
    $html .= '<h1>' . $title . '</h1>';
    if ($lede !== '') {
      $html .= '<p class="wiki-lede">' . $lede . '</p>';
    }
    $html .= '</div></div>';
    return $html;
  }

  private function shotMatchesSubject(string $shot, string $alt, string $section): bool {
    if ($shot === '') {
      return FALSE;
    }
    $hay = strtolower($shot . ' ' . $alt);
    if ($section === 'simulation') {
      return (bool) preg_match('/quake|earthquake|seismic|hurricane|volcano|wildfire|globalsims|simulator|intensity-rings/', $hay);
    }
    if ($section === 'person') {
      return (bool) preg_match('/will casey|bible history|painting|illustration/', $hay);
    }
    return TRUE;
  }

  private function woprAlt(string $alt, string $domain): string {
    $alt = trim($alt);
    $alt = preg_replace('/^(image of|screenshot of)\s+/i', '', $alt) ?? $alt;
    if ($alt === '') {
      return 'Live map on ' . $domain . ', terrain and active layers in view';
    }
    return $alt;
  }

  private function trialCta(): string {
    return '<aside class="wiki-cta"><p>Or start a 14-day trial. No card on this step.</p>'
      . '<p><a class="wiki-cta__btn" href="/start">Start the trial →</a></p>'
      . '<p class="wiki-cta__links"><a href="/news">Daily news digests</a> · <a href="/wiki">Wiki</a> · <a href="/globe">Launch the globe</a></p></aside>';
  }

  private function jsonLd(string $title, string $description, string $image, string $alt, string $url): string {
    $imageObject = [
      '@type' => 'ImageObject',
      'url' => $image,
      'caption' => $alt,
    ];
    $data = [
      '@context' => 'https://schema.org',
      '@type' => 'WebPage',
      'name' => $title,
      'description' => $description !== '' ? $description : $title,
      'image' => $imageObject,
      'primaryImageOfPage' => $imageObject,
    ];
    if ($url !== '') {
      $data['url'] = $url;
    }
    return '<script type="application/ld+json">' . json_encode($data, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_HEX_TAG | JSON_HEX_AMP) . '</script>';
  }

  /**
   * @return array<string, mixed>
   */
  private function shotMap(): array {
    $path = dirname(__DIR__, 2) . '/gs_dam/shots.json';
    if (!is_file($path)) {
      return [];
    }
    $decoded = json_decode((string) file_get_contents($path), TRUE);
    return is_array($decoded) ? $decoded : [];
  }

  private function e(string $value): string {
    return htmlspecialchars($value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
  }

}
