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
    if (!isset(DomainRegistry::ENTRY_TYPES[$typeFilter])) {
      $typeFilter = NULL;
    }
    $search = trim((string) $request->query->get('q', ''));
    return $this->renderWikiIndex($activeDomain, $typeFilter, $search !== '' ? $search : NULL, $isControl);
  }

  public function wikiDomain(string $domain, Request $request): array {
    if (!DomainRegistry::isValidDomain($domain)) {
      throw new NotFoundHttpException();
    }
    $typeFilter = strtolower(trim((string) $request->query->get('type', '')));
    if (!isset(DomainRegistry::ENTRY_TYPES[$typeFilter])) {
      $typeFilter = NULL;
    }
    $search = trim((string) $request->query->get('q', ''));
    return $this->renderWikiIndex($domain, $typeFilter, $search !== '' ? $search : NULL, DomainRegistry::isControlPlane());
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
    return $page ? (string) $page['title'] : 'Wiki page';
  }

  private function renderNewsOverview(bool $showSwitcher): array {
    $counts = $this->reader->digestCountsByDomain();
    $recent = $this->reader->listDigests(NULL, 60);
    $tabs = $showSwitcher ? $this->renderDomainTabs(NULL, $counts, '/news') : '';
    $cards = '';
    foreach ($recent as $d) { $cards .= $this->digestCardHtml($d); }
    if ($cards === '') { $cards = '<div class="gs-digest__empty">No daily digests have been ingested yet.</div>'; }
    $domainGrid = '';
    foreach (DomainRegistry::DOMAINS as $dom => $meta) {
      $c = $counts[$dom] ?? 0;
      $mode = $meta['map_mode'] === 'flat_map' ? 'Flat map' : '3D Globe';
      $domainGrid .= sprintf('<a class="gs-digest__card" href="/news/%s"><div class="gs-digest__meta"><span class="gs-badge gs-badge--domain">%s</span><span>%s</span></div><strong>%s</strong><div class="gs-digest__meta"><span>%d daily digest%s</span></div></a>', Html::escape($dom), Html::escape($dom), Html::escape($mode), Html::escape($meta['label']), $c, $c === 1 ? '' : 's');
    }
    $html = '<div class="gs-digest"><header class="gs-digest__header"><p class="gs-digest__eyebrow">Daily Digests &middot; Staging Backlog (No Email Sent)</p><h1 class="gs-digest__title">App News &amp; Daily Digests</h1><p class="gs-digest__lede">One cohesive daily briefing per domain (America/Chicago calendar day), combining each day&rsquo;s updates into fielded Drupal entities cross-linked to <code>/wiki</code> and verified map deep links.</p></header>' . $tabs . '<section class="gs-digest__section"><h2>All 9 App Domains</h2><div class="gs-digest__grid">' . $domainGrid . '</div></section><section class="gs-digest__section"><h2>Recent Daily Digests</h2><div class="gs-digest__grid">' . $cards . '</div></section></div>';
    return $this->renderBuild($html, ['node_list:gs_news_digest', 'node_list:gs_digest_entry']);
  }

  private function renderNewsDomain(string $domain, bool $showSwitcher): array {
    $meta = DomainRegistry::info($domain);
    $counts = $this->reader->digestCountsByDomain();
    $digests = $this->reader->listDigests($domain, 200);
    $tabs = $showSwitcher ? $this->renderDomainTabs($domain, $counts, '/news') : '';
    $baseLink = DomainRegistry::buildGlobeLink($domain);
    $cards = '';
    foreach ($digests as $d) { $cards .= $this->digestCardHtml($d); }
    if ($cards === '') { $cards = '<div class="gs-digest__empty">No daily digests recorded for ' . Html::escape($meta['label'] ?? $domain) . ' yet. Days with no updates do not generate empty digests.</div>'; }
    $wikiLink = $showSwitcher ? ('/wiki/domain/' . $domain) : '/wiki';
    $mapAction = sprintf('<a class="gs-pill-link gs-pill-link--globe" href="%s" target="_blank" rel="noopener">Open %s%s &nearr;</a>', Html::escape($baseLink['url']), Html::escape($meta['label'] ?? $domain), $meta['map_mode'] === 'flat_map' ? ' (flat map)' : '');
    if ($baseLink['staging_url'] !== NULL) { $mapAction .= sprintf(' <a class="gs-pill-link gs-pill-link--stage" href="%s">Open staging /globe &rarr;</a>', Html::escape($baseLink['staging_url'])); }
    $html = '<div class="gs-digest"><header class="gs-digest__header"><p class="gs-digest__eyebrow">' . Html::escape($domain) . ' &middot; Daily Digest Backlog</p><h1 class="gs-digest__title">' . Html::escape($meta['label'] ?? $domain) . ' News</h1><p class="gs-digest__lede">' . Html::escape($meta['tagline'] ?? '') . ' Showing ' . count($digests) . ' daily digest' . (count($digests) === 1 ? '' : 's') . ' (days without updates are omitted).</p><div class="gs-digest__pills">' . $mapAction . ' <a class="gs-pill-link" href="' . Html::escape($wikiLink) . '">' . Html::escape($meta['short'] ?? $domain) . ' Wiki &rarr;</a></div></header>' . $tabs . '<div class="gs-digest__grid">' . $cards . '</div></div>';
    return $this->renderBuild($html, ['node_list:gs_news_digest', 'node_list:gs_digest_entry']);
  }

  private function renderDigestPage(array $digest, bool $showSwitcher): array {
    $domain = (string) $digest['domain'];
    $date = (string) $digest['digest_date'];
    $meta = DomainRegistry::info($domain);
    $label = $meta['label'] ?? $domain;
    $dateLabel = DomainRegistry::formatDateLabel($date);
    $entriesHtml = '';
    foreach ($digest['entries'] as $e) {
      $kind = (string) ($e['kind'] ?? 'content_update');
      $kindLabel = ucwords(str_replace('_', ' ', $kind));
      $metaRow = '<span class="gs-badge gs-badge--kind-' . Html::escape($kind) . '">' . Html::escape($kindLabel) . '</span>';
      if (!empty($e['pr'])) { $metaRow .= ' <span>PR #' . (int) $e['pr'] . '</span>'; }
      if (!empty($e['sha'])) { $metaRow .= ' <code>' . Html::escape(substr((string) $e['sha'], 0, 8)) . '</code>'; }
      if (!empty($e['source_uri'])) { $metaRow .= ' <a href="' . Html::escape((string) $e['source_uri']) . '" target="_blank" rel="noopener">Source &nearr;</a>'; }
      if (!empty($e['locked'])) { $metaRow .= ' <span class="gs-badge gs-badge--locked">Locked</span>'; }
      $noteHtml = !empty($e['framing_note']) ? '<div class="gs-digest__note"><strong>Editorial framing:</strong> ' . Html::escape((string) $e['framing_note']) . '</div>' : '';
      $pills = '';
      foreach ($e['wiki_entries'] as $w) {
        $tBadge = !empty($w['entry_type_label']) ? (' &middot; ' . Html::escape((string) $w['entry_type_label'])) : '';
        $pills .= '<a class="gs-pill-link" href="/wiki/' . Html::escape((string) $w['slug']) . '">' . Html::escape((string) $w['title']) . '<span style="opacity:.65;font-size:.72rem">' . $tBadge . '</span></a>';
      }
      foreach ($e['globe_links'] as $gl) {
        $uri = (string) ($gl['uri'] ?? '');
        if ($uri === '') { continue; }
        $pills .= '<a class="gs-pill-link gs-pill-link--globe" href="' . Html::escape($uri) . '" target="_blank" rel="noopener">' . Html::escape((string) ($gl['title'] ?: 'Open on map')) . ' &nearr;</a>';
        if (str_contains($uri, '://globalstatus.app/')) {
          $q = parse_url($uri, PHP_URL_QUERY);
          $stagePath = '/globe' . ($q ? ('?' . $q) : '');
          $pills .= '<a class="gs-pill-link gs-pill-link--stage" href="' . Html::escape($stagePath) . '">Staging /globe &rarr;</a>';
        }
      }
      $entriesHtml .= '<article class="gs-digest__entry"><div class="gs-digest__meta">' . $metaRow . '</div><h3>' . Html::escape((string) $e['title']) . '</h3><p>' . nl2br(Html::escape((string) ($e['summary'] ?? ''))) . '</p>' . $noteHtml . ($pills !== '' ? '<div class="gs-digest__pills">' . $pills . '</div>' : '') . '</article>';
    }
    $wikiPills = '';
    foreach ($digest['wiki_entries'] as $w) { $wikiPills .= '<a class="gs-pill-link" href="/wiki/' . Html::escape((string) $w['slug']) . '">' . Html::escape((string) $w['title']) . '</a>'; }
    $layerPills = '';
    foreach ($digest['layers'] as $l) { $layerPills .= '<span class="gs-badge">' . Html::escape((string) $l['title']) . '</span>'; }
    foreach ($digest['pins'] as $p) { $layerPills .= '<span class="gs-badge">Pin: ' . Html::escape((string) $p['title']) . '</span>'; }
    $editorialHtml = !empty($digest['editorial_notes']) ? '<div class="gs-digest__note"><strong>Editorial notes:</strong> ' . nl2br(Html::escape((string) $digest['editorial_notes'])) . '</div>' : '';
    $draftNote = !empty($digest['content_items']) ? '<div class="gs-digest__kv-item"><span class="gs-digest__kv-label">Related draft(s)</span>' . count($digest['content_items']) . ' unpublished review item(s)</div>' : '';
    $stateLabel = ($digest['pub_state'] ?? '') === 'staging_backlog' ? 'Staging backlog (no email sent)' : ucfirst((string) ($digest['pub_state'] ?? 'draft'));
    $navHtml = '<nav class="gs-digest__nav">';
    $navHtml .= !empty($digest['neighbors']['prev']) ? '<a href="/news/' . Html::escape($domain) . '/' . Html::escape((string) $digest['neighbors']['prev']['d']) . '">&larr; ' . Html::escape(DomainRegistry::formatDateLabel((string) $digest['neighbors']['prev']['d'])) . '</a>' : '<span></span>';
    $navHtml .= '<a href="/news/' . Html::escape($domain) . '">All ' . Html::escape($label) . ' digests</a>';
    $navHtml .= !empty($digest['neighbors']['next']) ? '<a href="/news/' . Html::escape($domain) . '/' . Html::escape((string) $digest['neighbors']['next']['d']) . '">' . Html::escape(DomainRegistry::formatDateLabel((string) $digest['neighbors']['next']['d'])) . ' &rarr;</a>' : '<span></span>';
    $navHtml .= '</nav>';
    $html = '<div class="gs-digest"><header class="gs-digest__header"><p class="gs-digest__eyebrow"><a href="/news/' . Html::escape($domain) . '">' . Html::escape($domain) . '</a> &middot; ' . Html::escape($dateLabel) . ' (CT)</p><h1 class="gs-digest__title">' . Html::escape((string) $digest['title']) . '</h1><p class="gs-digest__lede">' . Html::escape((string) ($digest['deck'] ?? '')) . '</p></header>'
      . '<div class="gs-digest__kv"><div class="gs-digest__kv-item"><span class="gs-digest__kv-label">Domain</span>' . Html::escape($label) . '</div><div class="gs-digest__kv-item"><span class="gs-digest__kv-label">Updates bundled</span>' . count($digest['entries']) . '</div><div class="gs-digest__kv-item"><span class="gs-digest__kv-label">Wiki entries</span>' . count($digest['wiki_entries']) . '</div><div class="gs-digest__kv-item"><span class="gs-digest__kv-label">Status</span><span class="gs-badge gs-badge--state">' . Html::escape($stateLabel) . '</span></div>' . $draftNote . '</div>'
      . $editorialHtml
      . '<section class="gs-digest__section"><h2>What Changed Today</h2><div class="gs-digest__list">' . $entriesHtml . '</div></section>'
      . ($wikiPills !== '' ? '<section class="gs-digest__section"><h2>Referenced Wiki Entries</h2><div class="gs-digest__pills">' . $wikiPills . '</div></section>' : '')
      . ($layerPills !== '' ? '<section class="gs-digest__section"><h2>Matched CMS Layers &amp; Pins</h2><div class="gs-digest__pills">' . $layerPills . '</div></section>' : '')
      . $navHtml . '</div>';
    return $this->renderBuild($html, ['node:' . $digest['nid'], 'node_list:gs_news_digest', 'node_list:gs_wiki_page']);
  }

  private function renderWikiIndex(?string $activeDomain, ?string $typeFilter, ?string $search, bool $showSwitcher): array {
    $wCounts = $this->reader->wikiCountsByDomain();
    $appEntries = $this->reader->listWikiPages($activeDomain, 'app_reference', $search, $typeFilter, 500);
    $showShared = $activeDomain === NULL || in_array($activeDomain, ['globalstatus.app', 'quietearth.app'], TRUE);
    $pyrate = $showShared && !$typeFilter ? $this->reader->listWikiPages(NULL, 'pyrateradio', $search, NULL, 100) : [];
    $ops = $showShared && !$typeFilter && $this->currentUser()->hasPermission('access administration pages') ? $this->reader->listWikiPages(NULL, 'operations', $search, NULL, 100) : [];
    $tabs = $showSwitcher ? $this->renderDomainTabs($activeDomain, $wCounts, '/wiki/domain', '/wiki') : '';
    $baseAction = $activeDomain && $showSwitcher ? ('/wiki/domain/' . $activeDomain) : '/wiki';
    $typeChips = '<div class="gs-digest__pills" style="margin:.4rem 0 1rem"><a class="gs-digest__tab ' . ($typeFilter === NULL ? 'gs-digest__tab--active' : '') . '" href="' . Html::escape($baseAction) . '">All types</a>';
    foreach (DomainRegistry::ENTRY_TYPES as $slug => $label) {
      $active = $typeFilter === $slug ? 'gs-digest__tab--active' : '';
      $typeChips .= '<a class="gs-digest__tab ' . $active . '" href="' . Html::escape($baseAction . '?type=' . $slug) . '">' . Html::escape($label) . '</a>';
    }
    $typeChips .= '</div>';
    $form = '<form class="gs-digest__filter-form" method="get" action="' . Html::escape($baseAction) . '">' . ($typeFilter ? '<input type="hidden" name="type" value="' . Html::escape($typeFilter) . '">' : '') . '<input type="search" name="q" value="' . Html::escape((string) ($search ?? '')) . '" placeholder="Search wiki people, places, layers, actions..."><button type="submit">Filter</button></form>';
    $grouped = [];
    foreach ($appEntries as $row) { $g = (string) ($row['entry_type_label'] ?: 'Reference'); $grouped[$g][] = $row; }
    ksort($grouped);
    $appHtml = '';
    if (!$grouped) {
      $appHtml = '<div class="gs-digest__empty">No app-reference wiki entries matched this filter.</div>';
    } else {
      foreach ($grouped as $groupLabel => $rows) {
        $items = '';
        foreach ($rows as $r) {
          $items .= '<a class="gs-digest__card" href="/wiki/' . Html::escape((string) $r['slug']) . '"><div class="gs-digest__meta"><span class="gs-badge gs-badge--type">' . Html::escape($groupLabel) . '</span>' . (!empty($r['locked']) ? '<span class="gs-badge gs-badge--locked">Locked</span>' : '') . '</div><strong>' . Html::escape((string) $r['title']) . '</strong></a>';
        }
        $appHtml .= '<section class="gs-digest__section"><h2>' . Html::escape($groupLabel) . ' (' . count($rows) . ')</h2><div class="gs-digest__grid">' . $items . '</div></section>';
      }
    }
    $sharedHtml = '';
    if ($pyrate) {
      $items = '';
      foreach ($pyrate as $r) { $items .= '<a class="gs-digest__card" href="/wiki/' . Html::escape((string) $r['slug']) . '"><div class="gs-digest__meta"><span class="gs-badge">PyrateRadio</span></div><strong>' . Html::escape((string) $r['title']) . '</strong></a>'; }
      $sharedHtml .= '<section class="gs-digest__section"><h2>PyrateRadio (analog radio reference)</h2><div class="gs-digest__grid">' . $items . '</div></section>';
    }
    if ($ops) {
      $items = '';
      foreach ($ops as $r) { $items .= '<a class="gs-digest__card" href="/wiki/' . Html::escape((string) $r['slug']) . '"><div class="gs-digest__meta"><span class="gs-badge">Operations</span></div><strong>' . Html::escape((string) $r['title']) . '</strong></a>'; }
      $sharedHtml .= '<section class="gs-digest__section"><h2>Operations (how we run it)</h2><div class="gs-digest__grid">' . $items . '</div></section>';
    }
    $title = $activeDomain ? ((DomainRegistry::info($activeDomain)['label'] ?? $activeDomain) . ' Wiki') : 'Wiki';
    $eyebrow = $activeDomain ? ($activeDomain . ' · Reference Wiki') : 'Reference Wiki · Cross-linked to /news & /globe';
    $html = '<div class="gs-wiki-v2"><header class="gs-digest__header"><p class="gs-digest__eyebrow">' . Html::escape($eyebrow) . '</p><h1 class="gs-digest__title">' . Html::escape($title) . '</h1><p class="gs-digest__lede">Fielded wiki entries for people, organizations, objects, concepts, actions, events, and places referenced across app updates — plus the PyrateRadio analog radio reference.</p></header>' . $tabs . $form . $typeChips . $appHtml . $sharedHtml . '</div>';
    return $this->renderBuild($html, ['node_list:gs_wiki_page']);
  }

  private function renderWikiPage(array $page, bool $showSwitcher): array {
    $space = (string) ($page['space'] ?? '');
    $bodyHtml = $this->renderMarkdown((string) ($page['body_md'] ?? ''));
    $metaBadges = '';
    if (!empty($page['entry_type_label'])) { $metaBadges .= '<span class="gs-badge gs-badge--type">' . Html::escape((string) $page['entry_type_label']) . '</span> '; }
    elseif ($space === 'pyrateradio') { $metaBadges .= '<span class="gs-badge">PyrateRadio</span> '; }
    elseif ($space === 'operations') { $metaBadges .= '<span class="gs-badge">Operations</span> '; }
    foreach ($page['domains'] as $d) { $metaBadges .= '<a class="gs-badge gs-badge--domain" href="/wiki/domain/' . Html::escape($d) . '">' . Html::escape($d) . '</a> '; }
    if (!empty($page['locked'])) { $metaBadges .= '<span class="gs-badge gs-badge--locked">Editorially locked</span>'; }
    $globeHtml = '';
    foreach ($page['globe_links'] as $gl) {
      $uri = (string) ($gl['uri'] ?? '');
      if ($uri === '') { continue; }
      $globeHtml .= '<a class="gs-pill-link gs-pill-link--globe" href="' . Html::escape($uri) . '" target="_blank" rel="noopener">' . Html::escape((string) ($gl['title'] ?: 'Open on map')) . ' &nearr;</a> ';
      if (str_contains($uri, '://globalstatus.app/')) {
        $q = parse_url($uri, PHP_URL_QUERY);
        $stagePath = '/globe' . ($q ? ('?' . $q) : '');
        $globeHtml .= '<a class="gs-pill-link gs-pill-link--stage" href="' . Html::escape($stagePath) . '">Staging /globe &rarr;</a> ';
      }
    }
    $precisionHtml = !empty($page['link_precision']) ? '<p class="gs-digest__precision">Deep-link precision: ' . Html::escape(DomainRegistry::precisionLabel((string) $page['link_precision'])) . '</p>' : '';
    $framingHtml = !empty($page['framing_note']) ? '<div class="gs-digest__note"><strong>Editorial framing:</strong> ' . Html::escape((string) $page['framing_note']) . '</div>' : '';
    $digestHtml = '';
    foreach ($page['news_digests'] as $d) {
      $digestHtml .= '<a class="gs-digest__card" href="/news/' . Html::escape((string) $d['domain']) . '/' . Html::escape((string) $d['digest_date']) . '"><div class="gs-digest__meta"><span class="gs-badge gs-badge--domain">' . Html::escape((string) $d['domain']) . '</span><span>' . Html::escape(DomainRegistry::formatDateLabel((string) $d['digest_date'])) . '</span></div><strong>' . Html::escape((string) $d['title']) . '</strong></a>';
    }
    $refsHtml = '';
    foreach ($page['layers'] as $l) { $refsHtml .= '<span class="gs-badge">Layer: ' . Html::escape((string) $l['title']) . '</span> '; }
    foreach ($page['pins'] as $p) { $refsHtml .= '<span class="gs-badge">Pin: ' . Html::escape((string) $p['title']) . '</span> '; }
    $commitsHtml = '';
    if (!empty($page['source_commits'])) {
      $commitsHtml = '<section class="gs-digest__section"><h2>Source Updates</h2><div class="gs-digest__pills">';
      foreach ($page['source_commits'] as $c) { $commitsHtml .= '<code class="gs-badge">' . Html::escape((string) $c) . '</code>'; }
      $commitsHtml .= '</div></section>';
    }
    $sourceLink = !empty($page['source_uri']) ? '<p class="gs-digest__precision">Original source: <a href="' . Html::escape((string) $page['source_uri']) . '" target="_blank" rel="noopener">' . Html::escape((string) $page['source_uri']) . '</a></p>' : '';
    $coordsHtml = ($page['lat'] !== NULL && $page['lon'] !== NULL) ? '<p class="gs-digest__precision">Coordinates: ' . number_format((float) $page['lat'], 4) . ', ' . number_format((float) $page['lon'], 4) . '</p>' : '';
    $spaceLabel = $space === 'app_reference' ? 'App reference' : ($space === 'pyrateradio' ? 'PyrateRadio' : 'Operations');
    $html = '<div class="gs-wiki-v2"><header class="gs-digest__header"><p class="gs-digest__eyebrow"><a href="/wiki">Wiki</a> &middot; ' . Html::escape($spaceLabel) . '</p><h1 class="gs-digest__title">' . Html::escape((string) $page['title']) . '</h1><div class="gs-digest__pills">' . $metaBadges . '</div></header>'
      . $framingHtml
      . ($globeHtml !== '' ? '<section class="gs-digest__section"><h2>Open on the Map</h2><div class="gs-digest__pills">' . $globeHtml . '</div>' . $precisionHtml . $coordsHtml . '</section>' : '')
      . '<section class="gs-digest__section">' . $bodyHtml . $sourceLink . '</section>'
      . ($refsHtml !== '' ? '<section class="gs-digest__section"><h2>Linked CMS Layers &amp; Pins</h2><div class="gs-digest__pills">' . $refsHtml . '</div></section>' : '')
      . ($digestHtml !== '' ? '<section class="gs-digest__section"><h2>Referenced in News Digests</h2><div class="gs-digest__grid">' . $digestHtml . '</div></section>' : '')
      . $commitsHtml
      . '<nav class="gs-digest__nav"><a href="/wiki">&larr; All wiki pages</a><a href="/news">Daily news digests &rarr;</a></nav></div>';
    return $this->renderBuild($html, ['node:' . $page['nid'], 'node_list:gs_wiki_page', 'node_list:gs_news_digest']);
  }

  private function digestCardHtml(array $d): string {
    $dateLabel = DomainRegistry::formatDateLabel((string) ($d['digest_date'] ?? ''));
    $n = (int) ($d['update_count'] ?? 1);
    return sprintf('<a class="gs-digest__card" href="/news/%s/%s"><div class="gs-digest__meta"><span class="gs-badge gs-badge--domain">%s</span><span>%s</span>%s</div><strong>%s</strong><p style="margin:0;color:#4b5563;font-size:.88rem">%s</p><div class="gs-digest__meta"><span>%d update%s</span></div></a>', Html::escape((string) $d['domain']), Html::escape((string) $d['digest_date']), Html::escape((string) $d['domain']), Html::escape($dateLabel), !empty($d['locked']) ? '<span class="gs-badge gs-badge--locked">Locked</span>' : '', Html::escape((string) $d['title']), Html::escape(mb_substr((string) ($d['deck'] ?? ''), 0, 180)), $n, $n === 1 ? '' : 's');
  }

  private function renderDomainTabs(?string $active, array $counts, string $prefix, ?string $allHref = NULL): string {
    $allUrl = $allHref ?? $prefix;
    $total = array_sum($counts);
    $html = '<nav class="gs-digest__tabs" aria-label="Filter by app domain">';
    $html .= sprintf('<a class="gs-digest__tab %s" href="%s">All <span class="gs-digest__tab-count">%d</span></a>', $active === NULL ? 'gs-digest__tab--active' : '', Html::escape($allUrl), $total);
    foreach (DomainRegistry::DOMAINS as $dom => $meta) {
      $c = $counts[$dom] ?? 0;
      $html .= sprintf('<a class="gs-digest__tab %s" href="%s/%s">%s <span class="gs-digest__tab-count">%d</span></a>', $active === $dom ? 'gs-digest__tab--active' : '', Html::escape($prefix), Html::escape($dom), Html::escape($meta['short']), $c);
    }
    return $html . '</nav>';
  }

  private function renderMarkdown(string $md): string {
    if (\Drupal::hasService('gs_support.markdown')) {
      try { return (string) \Drupal::service('gs_support.markdown')->toHtml($md); } catch (\Throwable) {}
    }
    $lines = preg_split('/\r?\n/', $md) ?: [];
    $out = ''; $inList = FALSE;
    foreach ($lines as $line) {
      $t = trim($line);
      if ($t === '') { if ($inList) { $out .= '</ul>'; $inList = FALSE; } continue; }
      if (preg_match('/^(#{1,3})\s+(.+)$/', $t, $m)) { if ($inList) { $out .= '</ul>'; $inList = FALSE; } $lvl = min(4, strlen($m[1]) + 1); $out .= "<h$lvl>" . $this->inlineMd($m[2]) . "</h$lvl>"; }
      elseif (preg_match('/^[-*]\s+(.+)$/', $t, $m)) { if (!$inList) { $out .= '<ul>'; $inList = TRUE; } $out .= '<li>' . $this->inlineMd($m[1]) . '</li>'; }
      else { if ($inList) { $out .= '</ul>'; $inList = FALSE; } $out .= '<p>' . $this->inlineMd($t) . '</p>'; }
    }
    if ($inList) { $out .= '</ul>'; }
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
    return ['#type' => 'inline_template', '#template' => '{{ content|raw }}', '#context' => ['content' => $html], '#attached' => ['library' => ['gs_digest/digest'], 'http_header' => [['X-Robots-Tag', 'noindex']]], '#cache' => ['tags' => $tags, 'contexts' => ['url.site', 'url.query_args', 'user.permissions'], 'max-age' => 300]];
  }

}
