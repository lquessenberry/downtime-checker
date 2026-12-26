<?php

declare(strict_types=1);

namespace Drupal\gs_digest\Controller;

use Drupal\Component\Utility\Html;
use Drupal\Core\Controller\ControllerBase;
use Drupal\gs_digest\ControlPlaneReader;
use Drupal\gs_digest\DomainRegistry;
use Symfony\Component\DependencyInjection\ContainerInterface;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

/**
 * Domain-aware /news daily digests and cross-linked /wiki reference portal.
 *
 * Public views show clean, reader-facing newsletter and reference copy.
 * Internal editorial notes, PR/commit metadata, and link precision remain on
 * /admin/marketing/digests and API endpoints.
 */
final class DigestController extends ControllerBase {

  public function __construct(private readonly ControlPlaneReader $reader) {}

  public static function create(ContainerInterface $container): static {
    return new static($container->get('gs_digest.reader'));
  }

  public function newsIndex(Request $request): array {
    $hostDomain = DomainRegistry::domainFromHost($request->getHost());
    $isControl = DomainRegistry::isControlPlane() && $hostDomain === NULL;
    if ($hostDomain !== NULL) {
      return $this->renderNewsDomain($hostDomain, FALSE);
    }
    $qDomain = strtolower(trim((string) $request->query->get('domain', '')));
    if ($qDomain !== '' && DomainRegistry::isValidDomain($qDomain)) {
      return $this->renderNewsDomain($qDomain, $isControl);
    }
    return $this->renderNewsOverview($isControl);
  }

  public function newsDomain(string $domain): array {
    if (!DomainRegistry::isValidDomain($domain)) {
      throw new NotFoundHttpException();
    }
    return $this->renderNewsDomain($domain, DomainRegistry::isControlPlane());
  }

  public function newsDomainTitle(string $domain): string {
    $meta = DomainRegistry::info($domain);
    return $meta ? ($meta['label'] . ' News') : 'News';
  }

  public function newsDigest(string $domain, string $date): array {
    if (!DomainRegistry::isValidDomain($domain)) {
      throw new NotFoundHttpException();
    }
    $digest = $this->reader->loadDigest($domain, $date);
    if (!$digest) {
      throw new NotFoundHttpException();
    }
    return $this->renderDigestPage($digest, DomainRegistry::isControlPlane());
  }

  public function newsDigestTitle(string $domain, string $date): string {
    $digest = $this->reader->loadDigest($domain, $date);
    return $digest ? (string) $digest['title'] : 'News digest';
  }

  public function newsDigestBySlug(string $slug): array {
    $digest = $this->reader->loadDigest(NULL, NULL, $slug);
    if (!$digest) {
      throw new NotFoundHttpException();
    }
    return $this->renderDigestPage($digest, DomainRegistry::isControlPlane());
  }

  public function newsDigestSlugTitle(string $slug): string {
    $digest = $this->reader->loadDigest(NULL, NULL, $slug);
    return $digest ? (string) $digest['title'] : 'News digest';
  }

  public function wikiIndex(Request $request): array {
    $hostDomain = DomainRegistry::domainFromHost($request->getHost());
    $isControl = DomainRegistry::isControlPlane() && $hostDomain === NULL;
    $qDomain = strtolower(trim((string) $request->query->get('domain', '')));
    $activeDomain = $hostDomain ?? (DomainRegistry::isValidDomain($qDomain) ? $qDomain : NULL);
    $typeFilter = strtolower(trim((string) $request->query->get('type', '')));
    $search = trim((string) $request->query->get('q', ''));
    return $this->renderWikiIndex($activeDomain, $typeFilter !== '' ? $typeFilter : NULL, $search !== '' ? $search : NULL, $isControl);
  }

  public function wikiDomain(string $domain, Request $request): array {
    if (!DomainRegistry::isValidDomain($domain)) {
      throw new NotFoundHttpException();
    }
    $typeFilter = strtolower(trim((string) $request->query->get('type', '')));
    $search = trim((string) $request->query->get('q', ''));
    return $this->renderWikiIndex($domain, $typeFilter !== '' ? $typeFilter : NULL, $search !== '' ? $search : NULL, DomainRegistry::isControlPlane());
  }

  public function wikiDomainTitle(string $domain): string {
    $meta = DomainRegistry::info($domain);
    return $meta ? ($meta['label'] . ' Wiki') : 'Wiki';
  }

  public function wikiPage(string $slug): array {
    $page = $this->reader->loadWikiPage($slug);
    if (!$page) {
      throw new NotFoundHttpException();
    }
    return $this->renderWikiPage($page, DomainRegistry::isControlPlane());
  }

  public function wikiPageTitle(string $slug): string {
    $page = $this->reader->loadWikiPage($slug);
    return $page ? (string) $page['title'] : 'Wiki';
  }

  private function renderNewsOverview(bool $showTabs): array {
    $counts = $this->reader->digestCountsByDomain();
    $digests = $this->reader->listDigests(NULL, 60);
    $tabs = $showTabs ? $this->renderDomainTabs(NULL, $counts, '/news') : '';
    $cards = '';
    foreach ($digests as $row) {
      $cards .= $this->renderDigestCard($row, TRUE);
    }
    if ($cards === '') {
      $cards = '<div class="gs-digest__empty">No daily digests have been published yet.</div>';
    }
    $html = '<div class="gs-digest">'
      . '<header class="gs-digest__header">'
      . '<p class="gs-digest__eyebrow">Daily Updates · All 9 Apps</p>'
      . '<p class="gs-digest__lede">Daily briefings summarizing new map layers, historical datasets, and interactive features across every app, with direct links to the live maps and reference wiki.</p>'
      . '</header>'
      . $tabs
      . '<div class="gs-digest__list">' . $cards . '</div>'
      . '</div>';
    return $this->renderBuild($html, ['node_list:gs_news_digest']);
  }

  private function renderNewsDomain(string $domain, bool $showTabs): array {
    $meta = DomainRegistry::info($domain);
    $label = $meta['label'] ?? $domain;
    $counts = $this->reader->digestCountsByDomain();
    $digests = $this->reader->listDigests($domain, 120);
    $tabs = $showTabs ? $this->renderDomainTabs($domain, $counts, '/news') : '';
    $cards = '';
    foreach ($digests as $row) {
      $cards .= $this->renderDigestCard($row, FALSE);
    }
    if ($cards === '') {
      $cards = '<div class="gs-digest__empty">No daily digests recorded for ' . Html::escape($label) . ' yet.</div>';
    }
    $html = '<div class="gs-digest">'
      . '<header class="gs-digest__header">'
      . '<p class="gs-digest__eyebrow">' . Html::escape($domain) . ' · Daily Digest</p>'
      . '<p class="gs-digest__lede">' . Html::escape($meta['tagline'] ?? '') . '</p>'
      . '<div class="gs-digest__pills">'
      . '<a class="gs-pill-link gs-pill-link--globe" href="' . Html::escape(DomainRegistry::withDirectMapParams('https://' . $domain . '/globe')) . '" target="_blank" rel="noopener">Open ' . Html::escape($label) . ' ↗</a> '
      . '<a class="gs-pill-link" href="/wiki/domain/' . Html::escape($domain) . '">Browse ' . Html::escape($meta['short'] ?? $label) . ' Wiki →</a>'
      . '</div>'
      . '</header>'
      . $tabs
      . '<div class="gs-digest__list">' . $cards . '</div>'
      . '</div>';
    return $this->renderBuild($html, ['node_list:gs_news_digest']);
  }

  private function renderDigestCard(array $row, bool $showDomain): string {
    $domain = (string) ($row['domain'] ?? 'globalstatus.app');
    $date = (string) ($row['digest_date'] ?? '');
    $dateLabel = DomainRegistry::formatDateLabel($date);
    $count = (int) ($row['update_count'] ?? 1);
    $href = '/news/' . rawurlencode($domain) . '/' . rawurlencode($date);
    $meta = $showDomain ? '<span class="gs-badge gs-badge--domain">' . Html::escape($domain) . '</span>' : '';
    $meta .= '<span>' . Html::escape($dateLabel) . '</span>';
    $meta .= '<span>' . $count . ' ' . ($count === 1 ? 'update' : 'updates') . '</span>';
    $headline = (string) ($row['headline'] ?: $row['title']);
    $deck = (string) ($row['deck'] ?? '');
    return '<a class="gs-digest__card" href="' . Html::escape($href) . '">'
      . '<div class="gs-digest__meta">' . $meta . '</div>'
      . '<h3>' . Html::escape($headline) . '</h3>'
      . ($deck !== '' ? '<p>' . Html::escape($deck) . '</p>' : '')
      . '</a>';
  }

  private function renderDigestPage(array $digest, bool $showTabs): array {
    $domain = (string) ($digest['domain'] ?? 'globalstatus.app');
    $meta = DomainRegistry::info($domain);
    $label = $meta['label'] ?? $domain;
    $date = (string) ($digest['digest_date'] ?? '');
    $dateLabel = DomainRegistry::formatDateLabel($date);

    $entriesHtml = '';
    foreach ($digest['entries'] as $e) {
      $kind = (string) ($e['update_kind'] ?? 'update');
      $kindLabel = ucwords(str_replace('_', ' ', $kind));
      if ($kind === 'content_update') {
        $kindLabel = 'Update';
      }
      elseif ($kind === 'new_layer') {
        $kindLabel = 'New Layer';
      }
      elseif ($kind === 'new_feature') {
        $kindLabel = 'New Feature';
      }
      elseif ($kind === 'data_source') {
        $kindLabel = 'Data Update';
      }
      $pills = '';
      foreach ($e['wiki'] as $w) {
        $pills .= '<a class="gs-pill-link" href="/wiki/' . Html::escape((string) $w['slug']) . '">' . Html::escape((string) $w['title']) . '</a>';
      }
      foreach ($e['globe_links'] as $gl) {
        $uri = DomainRegistry::withDirectMapParams((string) ($gl['uri'] ?? ''));
        if ($uri === '') {
          continue;
        }
        $pills .= '<a class="gs-pill-link gs-pill-link--globe" href="' . Html::escape($uri) . '" target="_blank" rel="noopener">Open on map ↗</a>';
        break;
      }
      $entriesHtml .= '<article class="gs-digest__entry">'
        . '<div class="gs-digest__meta"><span class="gs-badge gs-badge--kind-' . Html::escape($kind) . '">' . Html::escape($kindLabel) . '</span></div>'
        . '<h3>' . Html::escape((string) $e['title']) . '</h3>'
        . '<p>' . nl2br(Html::escape((string) ($e['summary'] ?? ''))) . '</p>'
        . ($pills !== '' ? '<div class="gs-digest__pills">' . $pills . '</div>' : '')
        . '</article>';
    }

    $wikiPills = '';
    foreach ($digest['wiki_entries'] as $w) {
      $wikiPills .= '<a class="gs-pill-link" href="/wiki/' . Html::escape((string) $w['slug']) . '">' . Html::escape((string) $w['title']) . '</a>';
    }

    $navHtml = '<nav class="gs-digest__nav">';
    $navHtml .= !empty($digest['neighbors']['prev'])
      ? '<a href="/news/' . Html::escape($domain) . '/' . Html::escape((string) $digest['neighbors']['prev']['d']) . '">← ' . Html::escape(DomainRegistry::formatDateLabel((string) $digest['neighbors']['prev']['d'])) . '</a>'
      : '<span></span>';
    $navHtml .= '<a href="/news/' . Html::escape($domain) . '">All ' . Html::escape($label) . ' editions</a>';
    $navHtml .= !empty($digest['neighbors']['next'])
      ? '<a href="/news/' . Html::escape($domain) . '/' . Html::escape((string) $digest['neighbors']['next']['d']) . '">' . Html::escape(DomainRegistry::formatDateLabel((string) $digest['neighbors']['next']['d'])) . ' →</a>'
      : '<span></span>';
    $navHtml .= '</nav>';

    $primaryGlobe = DomainRegistry::withDirectMapParams('https://' . $domain . '/globe');
    $html = '<div class="gs-digest">'
      . '<header class="gs-digest__header">'
      . '<p class="gs-digest__eyebrow"><a href="/news/' . Html::escape($domain) . '">' . Html::escape($label) . '</a> · ' . Html::escape($dateLabel) . '</p>'
      . '<p class="gs-digest__lede">' . Html::escape((string) ($digest['deck'] ?? '')) . '</p>'
      . '<div class="gs-digest__pills"><a class="gs-pill-link gs-pill-link--globe" href="' . Html::escape($primaryGlobe) . '" target="_blank" rel="noopener">Open ' . Html::escape($label) . ' map ↗</a></div>'
      . '</header>'
      . '<section class="gs-digest__section"><h2>In This Edition</h2><div class="gs-digest__list">' . $entriesHtml . '</div></section>'
      . ($wikiPills !== '' ? '<section class="gs-digest__section"><h2>Explore in the Wiki</h2><div class="gs-digest__pills">' . $wikiPills . '</div></section>' : '')
      . $navHtml
      . '</div>';
    return $this->renderBuild($html, ['node:' . $digest['nid'], 'node_list:gs_news_digest', 'node_list:gs_wiki_page']);
  }

  private function renderWikiIndex(?string $activeDomain, ?string $typeFilter, ?string $search, bool $showSwitcher): array {
    $counts = $this->reader->wikiCountsByDomain();
    $tabs = $showSwitcher ? $this->renderDomainTabs($activeDomain, $counts, '/wiki/domain', '/wiki') : '';
    $appEntries = $this->reader->listWikiPages($activeDomain, 'app_reference', $search, $typeFilter, 600);
    $pyrate = ($typeFilter === NULL) ? $this->reader->listWikiPages(NULL, 'pyrateradio', $search, NULL, 100) : [];
    $ops = ($showSwitcher && $activeDomain === NULL && $typeFilter === NULL) ? $this->reader->listWikiPages(NULL, 'operations', $search, NULL, 100) : [];
    $baseAction = $activeDomain ? ('/wiki/domain/' . $activeDomain) : '/wiki';
    $typeChips = '<div class="gs-digest__pills" style="margin:.4rem 0 1rem"><a class="gs-digest__tab ' . ($typeFilter === NULL ? 'gs-digest__tab--active' : '') . '" href="' . Html::escape($baseAction) . '">All types</a>';
    foreach (DomainRegistry::ENTRY_TYPES as $slug => $label) {
      $active = $typeFilter === $slug ? 'gs-digest__tab--active' : '';
      $typeChips .= '<a class="gs-digest__tab ' . $active . '" href="' . Html::escape($baseAction . '?type=' . $slug) . '">' . Html::escape($label) . '</a>';
    }
    $typeChips .= '</div>';
    $form = '<form class="gs-digest__filter-form" method="get" action="' . Html::escape($baseAction) . '">'
      . ($typeFilter ? '<input type="hidden" name="type" value="' . Html::escape($typeFilter) . '">' : '')
      . '<input type="search" name="q" value="' . Html::escape((string) ($search ?? '')) . '" placeholder="Search wiki people, places, layers, events...">'
      . '<button type="submit">Filter</button></form>';
    $grouped = [];
    foreach ($appEntries as $row) {
      $g = (string) ($row['entry_type_label'] ?: 'Reference');
      $grouped[$g][] = $row;
    }
    ksort($grouped);
    $appHtml = '';
    if (!$grouped) {
      $appHtml = '<div class="gs-digest__empty">No wiki entries matched this filter.</div>';
    }
    else {
      foreach ($grouped as $groupLabel => $rows) {
        $items = '';
        foreach ($rows as $r) {
          $items .= '<a class="gs-digest__card" href="/wiki/' . Html::escape((string) $r['slug']) . '">'
            . '<div class="gs-digest__meta"><span class="gs-badge gs-badge--type">' . Html::escape($groupLabel) . '</span></div>'
            . '<strong>' . Html::escape((string) $r['title']) . '</strong></a>';
        }
        $appHtml .= '<section class="gs-digest__section"><h2>' . Html::escape($groupLabel) . ' (' . count($rows) . ')</h2><div class="gs-digest__grid">' . $items . '</div></section>';
      }
    }
    $sharedHtml = '';
    if ($pyrate) {
      $items = '';
      foreach ($pyrate as $r) {
        $items .= '<a class="gs-digest__card" href="/wiki/' . Html::escape((string) $r['slug']) . '"><div class="gs-digest__meta"><span class="gs-badge">PyrateRadio</span></div><strong>' . Html::escape((string) $r['title']) . '</strong></a>';
      }
      $sharedHtml .= '<section class="gs-digest__section"><h2>PyrateRadio (analog radio reference)</h2><div class="gs-digest__grid">' . $items . '</div></section>';
    }
    if ($ops) {
      $items = '';
      foreach ($ops as $r) {
        $items .= '<a class="gs-digest__card" href="/wiki/' . Html::escape((string) $r['slug']) . '"><div class="gs-digest__meta"><span class="gs-badge">Operations</span></div><strong>' . Html::escape((string) $r['title']) . '</strong></a>';
      }
      $sharedHtml .= '<section class="gs-digest__section"><h2>Operations (how we run it)</h2><div class="gs-digest__grid">' . $items . '</div></section>';
    }
    $eyebrow = $activeDomain ? ($activeDomain . ' · Reference Wiki') : 'Reference Wiki';
    $html = '<div class="gs-wiki-v2">'
      . '<header class="gs-digest__header">'
      . '<p class="gs-digest__eyebrow">' . Html::escape($eyebrow) . '</p>'
      . '<p class="gs-digest__lede">Reference entries for people, places, organizations, events, and map layers featured across the apps — each linked directly to its map view and daily digest editions.</p>'
      . '</header>'
      . $tabs . $form . $typeChips . $appHtml . $sharedHtml
      . '</div>';
    return $this->renderBuild($html, ['node_list:gs_wiki_page']);
  }

  private function renderWikiPage(array $page, bool $showSwitcher): array {
    $space = (string) ($page['space'] ?? '');
    $bodyHtml = $this->renderMarkdown((string) ($page['body_md'] ?? ''));
    $metaBadges = '';
    if (!empty($page['entry_type_label'])) {
      $metaBadges .= '<span class="gs-badge gs-badge--type">' . Html::escape((string) $page['entry_type_label']) . '</span> ';
    }
    elseif ($space === 'pyrateradio') {
      $metaBadges .= '<span class="gs-badge">PyrateRadio</span> ';
    }
    elseif ($space === 'operations') {
      $metaBadges .= '<span class="gs-badge">Operations</span> ';
    }
    foreach ($page['domains'] as $d) {
      $metaBadges .= '<a class="gs-badge gs-badge--domain" href="/wiki/domain/' . Html::escape((string) $d) . '">' . Html::escape((string) $d) . '</a> ';
    }

    $globeHtml = '';
    if (!empty($page['globe_links'])) {
      $pills = '';
      $seenDomains = [];
      foreach ($page['globe_links'] as $gl) {
        $uri = DomainRegistry::withDirectMapParams((string) ($gl['uri'] ?? ''));
        if ($uri === '') {
          continue;
        }
        $host = parse_url($uri, PHP_URL_HOST) ?: $uri;
        if (isset($seenDomains[$host])) {
          continue;
        }
        $seenDomains[$host] = TRUE;
        $label = (string) ($gl['title'] ?: ('View on ' . $host));
        $pills .= '<a class="gs-pill-link gs-pill-link--globe" href="' . Html::escape($uri) . '" target="_blank" rel="noopener">' . Html::escape($label) . ' ↗</a> ';
      }
      if ($pills !== '') {
        $coords = '';
        if ($page['lat'] !== NULL && $page['lon'] !== NULL) {
          $lat = (float) $page['lat'];
          $lon = (float) $page['lon'];
          $latStr = number_format(abs($lat), 2) . '° ' . ($lat >= 0 ? 'N' : 'S');
          $lonStr = number_format(abs($lon), 2) . '° ' . ($lon >= 0 ? 'E' : 'W');
          $coords = '<p class="gs-digest__precision">' . $latStr . ', ' . $lonStr . '</p>';
        }
        $globeHtml = '<section class="gs-digest__section"><h2>Open on the Map</h2><div class="gs-digest__pills">' . $pills . '</div>' . $coords . '</section>';
      }
    }

    $digestsHtml = '';
    if (!empty($page['news_digests'])) {
      $cards = '';
      foreach ($page['news_digests'] as $d) {
        $href = '/news/' . rawurlencode((string) $d['domain']) . '/' . rawurlencode((string) $d['digest_date']);
        $cards .= '<a class="gs-digest__card" href="' . Html::escape($href) . '">'
          . '<div class="gs-digest__meta"><span class="gs-badge gs-badge--domain">' . Html::escape((string) $d['domain']) . '</span>'
          . '<span>' . Html::escape(DomainRegistry::formatDateLabel((string) $d['digest_date'])) . '</span></div>'
          . '<strong>' . Html::escape((string) $d['title']) . '</strong></a>';
      }
      $digestsHtml = '<section class="gs-digest__section"><h2>Mentioned in Daily Digests</h2><div class="gs-digest__grid">' . $cards . '</div></section>';
    }

    $eyebrow = $space === 'pyrateradio'
      ? 'PyrateRadio Reference'
      : ($space === 'operations' ? 'Operations Wiki' : 'Reference Wiki');
    $html = '<div class="gs-wiki-v2">'
      . '<header class="gs-digest__header">'
      . '<p class="gs-digest__eyebrow"><a href="/wiki">Wiki</a> · ' . Html::escape($eyebrow) . '</p>'
      . '<div class="gs-digest__pills">' . $metaBadges . '</div>'
      . '</header>'
      . '<section class="gs-digest__section">' . $bodyHtml . '</section>'
      . $globeHtml
      . $digestsHtml
      . '</div>';
    return $this->renderBuild($html, ['node:' . $page['nid'], 'node_list:gs_wiki_page', 'node_list:gs_news_digest']);
  }

  private function renderDomainTabs(?string $activeDomain, array $counts, string $prefix, ?string $allHref = NULL): string {
    $allUrl = $allHref ?? $prefix;
    $total = array_sum($counts);
    $html = '<nav class="gs-digest__tabs" aria-label="Filter by app domain">'
      . '<a class="gs-digest__tab ' . ($activeDomain === NULL ? 'gs-digest__tab--active' : '') . '" href="' . Html::escape($allUrl) . '">All <span class="gs-digest__tab-count">' . $total . '</span></a>';
    foreach (DomainRegistry::DOMAINS as $domain => $meta) {
      $c = (int) ($counts[$domain] ?? 0);
      $active = $activeDomain === $domain ? 'gs-digest__tab--active' : '';
      $html .= '<a class="gs-digest__tab ' . $active . '" href="' . Html::escape($prefix . '/' . $domain) . '">'
        . Html::escape($meta['short']) . ' <span class="gs-digest__tab-count">' . $c . '</span></a>';
    }
    return $html . '</nav>';
  }

  private function renderMarkdown(string $md): string {
    if (\Drupal::hasService('gs_support.markdown')) {
      try {
        return (string) \Drupal::service('gs_support.markdown')->toHtml($md);
      }
      catch (\Throwable) {
      }
    }
    $lines = preg_split('/\r?\n/', $md) ?: [];
    $out = '';
    $inList = FALSE;
    foreach ($lines as $line) {
      $t = trim($line);
      if ($t === '') {
        if ($inList) {
          $out .= '</ul>';
          $inList = FALSE;
        }
        continue;
      }
      if (preg_match('/^(#{1,3})\s+(.+)$/', $t, $m)) {
        if ($inList) {
          $out .= '</ul>';
          $inList = FALSE;
        }
        $lvl = min(4, strlen($m[1]) + 1);
        $out .= "<h$lvl>" . $this->inlineMd($m[2]) . "</h$lvl>";
      }
      elseif (preg_match('/^[-*]\s+(.+)$/', $t, $m)) {
        if (!$inList) {
          $out .= '<ul>';
          $inList = TRUE;
        }
        $out .= '<li>' . $this->inlineMd($m[1]) . '</li>';
      }
      else {
        if ($inList) {
          $out .= '</ul>';
          $inList = FALSE;
        }
        $out .= '<p>' . $this->inlineMd($t) . '</p>';
      }
    }
    if ($inList) {
      $out .= '</ul>';
    }
    return $out;
  }

  private function inlineMd(string $s): string {
    $esc = Html::escape($s);
    $esc = preg_replace('/\*\*([^*]+)\*\*/', '<strong>$1</strong>', $esc) ?? $esc;
    $esc = preg_replace('/\x60([^\x60]+)\x60/', '<code>$1</code>', $esc) ?? $esc;
    $esc = preg_replace('/\[([^\]]+)\]\((https?:\/\/[^)\s]+|\/[A-Za-z0-9\/_\-.?#=&]+)\)/', '<a href="$2">$1</a>', $esc) ?? $esc;
    return $esc;
  }

  private function renderBuild(string $html, array $tags): array {
    return [
      '#type' => 'inline_template',
      '#template' => '{{ content|raw }}',
      '#context' => ['content' => $html],
      '#attached' => [
        'library' => ['gs_digest/digest'],
        'http_header' => [['X-Robots-Tag', 'noindex']],
      ],
      '#cache' => [
        'tags' => $tags,
        'contexts' => ['url.site', 'url.query_args', 'user.permissions'],
        'max-age' => 300,
      ],
    ];
  }

}
