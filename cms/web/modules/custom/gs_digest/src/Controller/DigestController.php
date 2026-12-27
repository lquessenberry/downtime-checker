<?php

declare(strict_types=1);

namespace Drupal\gs_digest\Controller;

use Drupal\Component\Utility\Html;
use Drupal\Core\Controller\ControllerBase;
use Drupal\Core\Render\Markup;
use Drupal\gs_digest\ControlPlaneReader;
use Drupal\gs_digest\DomainRegistry;
use Drupal\gs_privacy\Privacy;
use Symfony\Component\DependencyInjection\ContainerInterface;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpKernel\Exception\AccessDeniedHttpException;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

/**
 * Domain-aware /news daily digests and cross-linked /wiki reference portal.
 *
 * Returns structured #theme render arrays so the active domain's Twig theme
 * controls all presentation.
 */
final class DigestController extends ControllerBase {

  public function __construct(private readonly ControlPlaneReader $reader) {}

  public static function create(ContainerInterface $container): static {
    return new static($container->get('gs_digest.reader'));
  }

  private function previewParam(Request $request): string {
    $q = strtolower(trim((string) $request->query->get('brand_preview', '')));
    $host = strtolower(trim($request->getHost()));
    if ($q !== '' && in_array($host, ['globalstatus-cms-stage.fly.dev', 'localhost', '127.0.0.1'], TRUE) && DomainRegistry::isValidDomain($q)) {
      return $q;
    }
    return '';
  }

  private function withPreview(string $url, string $preview): string {
    if ($preview === '' || str_starts_with($url, 'http://') || str_starts_with($url, 'https://')) {
      return $url;
    }
    return $url . (str_contains($url, '?') ? '&' : '?') . 'brand_preview=' . rawurlencode($preview);
  }

  private function brandLabel(string $domain, array $meta): string {
    if ($domain === 'quietearth.app') {
      return 'QuietEarth';
    }
    return (string) ($meta['label'] ?? $domain);
  }

  public function newsIndex(Request $request): array {
    $hostDomain = DomainRegistry::domainFromHost($request->getHost());
    $preview = $this->previewParam($request);
    $isControl = DomainRegistry::isControlPlane() && $hostDomain === NULL;
    if ($hostDomain !== NULL) {
      return $this->renderNewsDomain($hostDomain, FALSE, '');
    }
    $qDomain = strtolower(trim((string) $request->query->get('domain', '')));
    if ($qDomain !== '' && DomainRegistry::isValidDomain($qDomain)) {
      return $this->renderNewsDomain($qDomain, $isControl, $preview);
    }
    return $this->renderNewsOverview($isControl, $preview);
  }

  public function newsDomain(string $domain, Request $request): array {
    if (!DomainRegistry::isValidDomain($domain)) {
      throw new NotFoundHttpException();
    }
    return $this->renderNewsDomain($domain, DomainRegistry::isControlPlane(), $this->previewParam($request));
  }

  public function newsDomainTitle(string $domain): string {
    $meta = DomainRegistry::info($domain);
    return $meta ? ($this->brandLabel($domain, $meta) . ' News') : 'News';
  }

  public function newsDigest(string $domain, string $date, Request $request): array {
    if (!DomainRegistry::isValidDomain($domain)) {
      throw new NotFoundHttpException();
    }
    $digest = $this->reader->loadDigest($domain, $date);
    if (!$digest) {
      throw new NotFoundHttpException();
    }
    return $this->renderDigestPage($digest, $this->previewParam($request));
  }

  public function newsDigestTitle(string $domain, string $date): string {
    $digest = $this->reader->loadDigest($domain, $date);
    return $digest ? (string) $digest['title'] : 'News digest';
  }

  public function newsDigestBySlug(string $slug, Request $request): array {
    $digest = $this->reader->loadDigest(NULL, NULL, $slug);
    if (!$digest) {
      throw new NotFoundHttpException();
    }
    return $this->renderDigestPage($digest, $this->previewParam($request));
  }

  public function newsDigestSlugTitle(string $slug): string {
    $digest = $this->reader->loadDigest(NULL, NULL, $slug);
    return $digest ? (string) $digest['title'] : 'News digest';
  }

  public function wikiIndex(Request $request): array {
    $hostDomain = DomainRegistry::domainFromHost($request->getHost());
    $preview = $this->previewParam($request);
    $isControl = DomainRegistry::isControlPlane() && $hostDomain === NULL;
    $qDomain = strtolower(trim((string) $request->query->get('domain', '')));
    $activeDomain = $hostDomain ?? (DomainRegistry::isValidDomain($qDomain) ? $qDomain : NULL);
    $typeFilter = strtolower(trim((string) $request->query->get('type', '')));
    if (!isset(DomainRegistry::ENTRY_TYPES[$typeFilter])) {
      $typeFilter = NULL;
    }
    $search = trim((string) $request->query->get('q', ''));
    return $this->renderWikiIndex($activeDomain, $typeFilter, $search !== '' ? $search : NULL, $isControl, $preview);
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
    return $this->renderWikiIndex($domain, $typeFilter, $search !== '' ? $search : NULL, DomainRegistry::isControlPlane(), $this->previewParam($request));
  }

  public function wikiDomainTitle(string $domain): string {
    $meta = DomainRegistry::info($domain);
    return $meta ? ($this->brandLabel($domain, $meta) . ' Wiki') : 'Wiki';
  }

  public function wikiPage(string $slug, Request $request): array {
    $page = $this->reader->loadWikiPage($slug);
    if (!$page) {
      throw new NotFoundHttpException();
    }
    if (!Privacy::canViewWiki((int) $page['nid'], isset($page['audience']) ? (string) $page['audience'] : NULL)) {
      throw new AccessDeniedHttpException();
    }
    return $this->renderWikiPage($page, $this->previewParam($request));
  }

  public function wikiPageTitle(string $slug): string {
    $page = $this->reader->loadWikiPage($slug);
    if (!$page || !Privacy::canViewWiki((int) $page['nid'], isset($page['audience']) ? (string) $page['audience'] : NULL)) {
      return 'Wiki page';
    }
    return (string) $page['title'];
  }

  private function renderNewsOverview(bool $showSwitcher, string $preview): array {
    $counts = $this->reader->digestCountsByDomain();
    $recent = $this->reader->listDigests(NULL, 60);
    $domains = [];
    foreach (DomainRegistry::DOMAINS as $dom => $meta) {
      $domains[] = [
        'domain' => $dom,
        'label' => $this->brandLabel($dom, $meta),
        'map_mode_label' => $meta['map_mode'] === 'flat_map' ? 'Flat map' : '3D Globe',
        'count' => (int) ($counts[$dom] ?? 0),
        'url' => $this->withPreview('/news/' . $dom, $showSwitcher ? $dom : $preview),
      ];
    }
    return $this->themedBuild([
      '#theme' => 'gs_digest_news_overview',
      '#show_switcher' => $showSwitcher,
      '#tabs' => $showSwitcher ? $this->buildTabs(NULL, $counts, '/news', NULL, $preview) : [],
      '#domains' => $domains,
      '#digests' => array_map(fn ($d) => $this->digestCardData($d, $preview), $recent),
    ], ['node_list:gs_news_digest', 'node_list:gs_digest_entry']);
  }

  private function renderNewsDomain(string $domain, bool $showSwitcher, string $preview): array {
    $meta = DomainRegistry::info($domain) ?? [];
    $label = $this->brandLabel($domain, $meta);
    $counts = $this->reader->digestCountsByDomain();
    $digests = $this->reader->listDigests($domain, 200);
    $baseLink = DomainRegistry::buildGlobeLink($domain);
    $wikiLink = $this->withPreview($showSwitcher ? ('/wiki/domain/' . $domain) : '/wiki', $preview);
    return $this->themedBuild([
      '#theme' => 'gs_digest_news_domain',
      '#domain' => $domain,
      '#label' => $label,
      '#short_label' => (string) ($meta['short'] ?? $label),
      '#tagline' => (string) ($meta['tagline'] ?? ''),
      '#map_url' => (string) ($baseLink['url'] ?? ''),
      '#map_label' => 'Open ' . $label . (($meta['map_mode'] ?? '') === 'flat_map' ? ' (flat map)' : ''),
      '#staging_globe_url' => (string) ($baseLink['staging_url'] ?? ''),
      '#wiki_url' => $wikiLink,
      '#show_switcher' => $showSwitcher,
      '#tabs' => $showSwitcher ? $this->buildTabs($domain, $counts, '/news', NULL, $preview) : [],
      '#digests' => array_map(fn ($d) => $this->digestCardData($d, $preview), $digests),
    ], ['node_list:gs_news_digest', 'node_list:gs_digest_entry']);
  }

  private function renderDigestPage(array $digest, string $preview): array {
    $domain = (string) $digest['domain'];
    $date = (string) $digest['digest_date'];
    $meta = DomainRegistry::info($domain) ?? [];
    $label = $this->brandLabel($domain, $meta);
    $entries = [];
    foreach ($digest['entries'] as $e) {
      $kind = (string) ($e['kind'] ?? 'content_update');
      $wikiLinks = [];
      foreach ($e['wiki_entries'] as $w) {
        $wikiLinks[] = [
          'title' => (string) $w['title'],
          'url' => $this->withPreview('/wiki/' . $w['slug'], $preview),
          'entry_type_label' => (string) ($w['entry_type_label'] ?? ''),
        ];
      }
      $globeLinks = [];
      foreach ($e['globe_links'] as $gl) {
        $uri = DomainRegistry::withDirectMapParams((string) ($gl['uri'] ?? ''));
        if ($uri === '') {
          continue;
        }
        $wrapped = DomainRegistry::wrapMapUrl($uri, '', $domain, $preview);
        $globeLinks[] = [
          'title' => (string) ($gl['title'] ?: 'Open on map'),
          'uri' => $wrapped,
          'stage_url' => '',
        ];
      }
      $entries[] = [
        'kind' => $kind,
        'kind_label' => ucwords(str_replace('_', ' ', $kind)),
        'pr' => !empty($e['pr']) ? (int) $e['pr'] : 0,
        'sha' => !empty($e['sha']) ? substr((string) $e['sha'], 0, 8) : '',
        'source_uri' => (string) ($e['source_uri'] ?? ''),
        'locked' => !empty($e['locked']),
        'title' => (string) ($e['title'] ?? ''),
        'summary' => (string) ($e['summary'] ?? ''),
        'framing_note' => (string) ($e['framing_note'] ?? ''),
        'wiki_entries' => $wikiLinks,
        'globe_links' => $globeLinks,
      ];
    }
    $wikiEntries = [];
    foreach ($digest['wiki_entries'] as $w) {
      $wikiEntries[] = ['title' => (string) $w['title'], 'url' => $this->withPreview('/wiki/' . $w['slug'], $preview)];
    }
    $refs = [];
    foreach ($digest['layers'] as $l) {
      $refs[] = (string) $l['title'];
    }
    foreach ($digest['pins'] as $p) {
      $refs[] = 'Pin: ' . (string) $p['title'];
    }
    $stateLabel = ($digest['pub_state'] ?? '') === 'staging_backlog' ? 'Staging backlog (no email sent)' : ucfirst((string) ($digest['pub_state'] ?? 'draft'));
    $prev = $digest['neighbors']['prev'] ?? NULL;
    $next = $digest['neighbors']['next'] ?? NULL;
    return $this->themedBuild([
      '#theme' => 'gs_digest_news_page',
      '#domain' => $domain,
      '#label' => $label,
      '#date_label' => DomainRegistry::formatDateLabel($date),
      '#title' => (string) $digest['title'],
      '#deck' => (string) ($digest['deck'] ?? ''),
      '#state_label' => $stateLabel,
      '#draft_count' => !empty($digest['content_items']) ? count($digest['content_items']) : 0,
      '#editorial_notes' => (string) ($digest['editorial_notes'] ?? ''),
      '#entries' => $entries,
      '#wiki_entries' => $wikiEntries,
      '#refs' => $refs,
      '#domain_news_url' => $this->withPreview('/news/' . $domain, $preview),
      '#prev_url' => $prev ? $this->withPreview('/news/' . $domain . '/' . $prev['d'], $preview) : '',
      '#prev_label' => $prev ? DomainRegistry::formatDateLabel((string) $prev['d']) : '',
      '#next_url' => $next ? $this->withPreview('/news/' . $domain . '/' . $next['d'], $preview) : '',
      '#next_label' => $next ? DomainRegistry::formatDateLabel((string) $next['d']) : '',
    ], ['node:' . $digest['nid'], 'node_list:gs_news_digest', 'node_list:gs_wiki_page']);
  }

  private function renderWikiIndex(?string $activeDomain, ?string $typeFilter, ?string $search, bool $showSwitcher, string $preview): array {
    $wCounts = $this->reader->wikiCountsByDomain();
    $appEntries = $this->reader->listWikiPages($activeDomain, 'app_reference', $search, $typeFilter, 500);
    $showShared = $activeDomain === NULL || in_array($activeDomain, ['globalstatus.app', 'quietearth.app'], TRUE);
    $pyrateRows = $showShared && !$typeFilter ? $this->reader->listWikiPages(NULL, 'pyrateradio', $search, NULL, 100) : [];
    $opsRows = $showShared && !$typeFilter && $this->currentUser()->hasPermission('access administration pages') ? $this->reader->listWikiPages(NULL, 'operations', $search, NULL, 100) : [];
    $baseAction = $activeDomain ? ('/wiki/domain/' . $activeDomain) : '/wiki';
    $typeChips = [[
      'label' => 'All types',
      'url' => $this->withPreview($baseAction, $preview),
      'active' => $typeFilter === NULL,
    ]];
    foreach (DomainRegistry::ENTRY_TYPES as $slug => $label) {
      $typeChips[] = [
        'label' => $label,
        'url' => $this->withPreview($baseAction . '?type=' . $slug, $preview),
        'active' => $typeFilter === $slug,
      ];
    }
    $appEntries = array_values(array_filter($appEntries, static fn(array $row): bool => Privacy::canViewWiki((int) ($row['nid'] ?? 0), isset($row['audience']) ? (string) $row['audience'] : NULL)));
    $pyrateRows = array_values(array_filter($pyrateRows, static fn(array $row): bool => Privacy::canViewWiki((int) ($row['nid'] ?? 0), isset($row['audience']) ? (string) $row['audience'] : NULL)));
    $opsRows = array_values(array_filter($opsRows, static fn(array $row): bool => Privacy::canViewWiki((int) ($row['nid'] ?? 0), isset($row['audience']) ? (string) $row['audience'] : NULL)));
    $grouped = [];
    foreach ($appEntries as $row) {
      $g = (string) ($row['entry_type_label'] ?: 'Reference');
      $grouped[$g][] = [
        'title' => (string) $row['title'],
        'url' => $this->withPreview('/wiki/' . $row['slug'], $preview),
        'locked' => !empty($row['locked']),
      ];
    }
    ksort($grouped);
    $groups = [];
    foreach ($grouped as $gLabel => $items) {
      $groups[] = ['label' => $gLabel, 'items' => $items];
    }
    $pyrate = array_map(fn ($r) => ['title' => (string) $r['title'], 'url' => $this->withPreview('/wiki/' . $r['slug'], $preview)], $pyrateRows);
    $ops = array_map(fn ($r) => ['title' => (string) $r['title'], 'url' => $this->withPreview('/wiki/' . $r['slug'], $preview)], $opsRows);
    $meta = $activeDomain ? (DomainRegistry::info($activeDomain) ?? []) : [];
    $title = $activeDomain ? ($this->brandLabel($activeDomain, $meta) . ' Wiki') : 'Wiki';
    $eyebrow = $activeDomain ? ($activeDomain . ' · Reference Wiki') : 'Reference Wiki · Cross-linked to /news & /globe';
    return $this->themedBuild([
      '#theme' => 'gs_digest_wiki_index',
      '#eyebrow' => $eyebrow,
      '#title' => $title,
      '#show_switcher' => $showSwitcher,
      '#tabs' => $showSwitcher ? $this->buildTabs($activeDomain, $wCounts, '/wiki/domain', '/wiki', $preview) : [],
      '#form_action' => $baseAction,
      '#type_filter' => (string) ($typeFilter ?? ''),
      '#preview_domain' => $preview,
      '#search' => (string) ($search ?? ''),
      '#type_chips' => $typeChips,
      '#groups' => $groups,
      '#pyrate' => $pyrate,
      '#ops' => $ops,
    ], ['node_list:gs_wiki_page']);
  }

  private function renderWikiPage(array $page, string $preview): array {
    $space = (string) ($page['space'] ?? '');
    $domains = [];
    foreach ($page['domains'] as $d) {
      $domains[] = ['label' => $d, 'url' => $this->withPreview('/wiki/domain/' . $d, $preview)];
    }
    $wikiSlug = (string) ($page['slug'] ?? '');
    $globeLinks = [];
    $glIdx = 0;
    foreach ($page['globe_links'] as $gl) {
      $uri = DomainRegistry::withDirectMapParams((string) ($gl['uri'] ?? ''));
      if ($uri === '') {
        $glIdx++;
        continue;
      }
      $wrapped = $wikiSlug !== ''
        ? DomainRegistry::wrapWikiUrl($wikiSlug, 'link', $glIdx, $uri, $preview)
        : DomainRegistry::wrapMapUrl($uri, '', '', $preview);
      $globeLinks[] = [
        'title' => (string) ($gl['title'] ?: 'Open on map'),
        'uri' => $wrapped,
        'stage_url' => '',
      ];
      $glIdx++;
    }
    $mapReferences = [];
    $mrIdx = 0;
    foreach (($page['map_references'] ?? []) as $mr) {
      $gUrl = DomainRegistry::withDirectMapParams((string) ($mr['globe_url'] ?? ''));
      if ($gUrl === '') {
        $mrIdx++;
        continue;
      }
      $dom = (string) ($mr['app_domain'] ?? '');
      $wrapped = $wikiSlug !== ''
        ? DomainRegistry::wrapWikiUrl($wikiSlug, 'ref', $mrIdx, $gUrl, $preview)
        : DomainRegistry::wrapMapUrl($gUrl, '', $dom, $preview);
      $mapReferences[] = [
        'globe_url' => $wrapped,
        'stage_url' => '',
        'app_domain' => $dom,
        'link_title' => (string) ($mr['link_title'] ?: ($mr['globe_title'] ?: ('Open on ' . $dom))),
        'screenshot_url' => (string) ($mr['screenshot_url'] ?? ''),
        'screenshot_alt' => (string) ($mr['screenshot_alt'] ?: ($page['title'] . ' on ' . $dom)),
        'capture_status' => (string) ($mr['capture_status'] ?? 'pending'),
        'capture_mode' => (string) ($mr['capture_mode'] ?? 'url'),
      ];
      $mrIdx++;
    }
    $refs = [];
    foreach ($page['layers'] as $l) {
      $refs[] = 'Layer: ' . (string) $l['title'];
    }
    foreach ($page['pins'] as $p) {
      $refs[] = 'Pin: ' . (string) $p['title'];
    }
    $digests = [];
    foreach ($page['news_digests'] as $d) {
      $digests[] = [
        'domain' => (string) $d['domain'],
        'date_label' => DomainRegistry::formatDateLabel((string) $d['digest_date']),
        'title' => (string) $d['title'],
        'url' => $this->withPreview('/news/' . $d['domain'] . '/' . $d['digest_date'], $preview),
      ];
    }
    $coords = ($page['lat'] !== NULL && $page['lon'] !== NULL)
      ? (number_format((float) $page['lat'], 4) . ', ' . number_format((float) $page['lon'], 4))
      : '';
    $spaceLabel = $space === 'app_reference' ? 'App reference' : ($space === 'pyrateradio' ? 'PyrateRadio' : 'Operations');
    return $this->themedBuild([
      '#theme' => 'gs_digest_wiki_page',
      '#title' => (string) $page['title'],
      '#space_label' => $spaceLabel,
      '#entry_type_label' => (string) ($page['entry_type_label'] ?? ''),
      '#domains' => $domains,
      '#locked' => !empty($page['locked']),
      '#framing_note' => (string) ($page['framing_note'] ?? ''),
      '#globe_links' => $globeLinks,
      '#map_references' => $mapReferences,
      '#precision_label' => !empty($page['link_precision']) ? DomainRegistry::precisionLabel((string) $page['link_precision']) : '',
      '#coords' => $coords,
      '#body_html' => Markup::create($this->renderMarkdown((string) ($page['body_md'] ?? ''))),
      '#source_uri' => (string) ($page['source_uri'] ?? ''),
      '#refs' => $refs,
      '#news_digests' => $digests,
      '#source_commits' => array_map('strval', $page['source_commits'] ?? []),
      '#wiki_index_url' => $this->withPreview('/wiki', $preview),
      '#news_index_url' => $this->withPreview('/news', $preview),
    ], ['node:' . $page['nid'], 'node_list:gs_wiki_page', 'node_list:gs_wiki_reference', 'node_list:gs_news_digest'], $space === 'operations' || (($page['audience'] ?? '') === 'staff'));
  }

  private function digestCardData(array $d, string $preview): array {
    $dom = (string) $d['domain'];
    $date = (string) $d['digest_date'];
    return [
      'domain' => $dom,
      'date_label' => DomainRegistry::formatDateLabel($date),
      'locked' => !empty($d['locked']),
      'title' => (string) $d['title'],
      'deck_short' => mb_substr((string) ($d['deck'] ?? ''), 0, 180),
      'update_count' => (int) ($d['update_count'] ?? 1),
      'url' => $this->withPreview('/news/' . $dom . '/' . $date, $preview),
    ];
  }

  private function buildTabs(?string $active, array $counts, string $prefix, ?string $allHref, string $preview): array {
    $tabs = [[
      'label' => 'All',
      'count' => array_sum($counts),
      'url' => $allHref ?? $prefix,
      'active' => $active === NULL,
    ]];
    $onStage = in_array(strtolower(trim(\Drupal::request()->getHost())), ['globalstatus-cms-stage.fly.dev', 'localhost', '127.0.0.1'], TRUE);
    foreach (DomainRegistry::DOMAINS as $dom => $meta) {
      $tabs[] = [
        'label' => (string) ($meta['short'] ?? $dom),
        'count' => (int) ($counts[$dom] ?? 0),
        'url' => $this->withPreview($prefix . '/' . $dom, $onStage ? $dom : $preview),
        'active' => $active === $dom,
      ];
    }
    return $tabs;
  }

  private function renderMarkdown(string $md): string {
    if (\Drupal::hasService('gs_support.markdown')) {
      try {
        return (string) \Drupal::service('gs_support.markdown')->toHtml($md);
      }
      catch (\Throwable) {}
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

  private function themedBuild(array $build, array $tags, bool $private = FALSE): array {
    $build['#attached']['library'][] = 'gs_digest/digest';
    $host = \Drupal::request()->getHost();
    $build['#attached']['http_header'][] = ['X-Robots-Tag', \Drupal\gs_digest\PublicSeo::robots($host, $private)];
    $build['#cache'] = [
      'tags' => $tags,
      'contexts' => ['url.site', 'theme', 'url.query_args', 'user.permissions'],
      'max-age' => $private ? 0 : 300,
    ];
    if ($private) {
      $build['#attached']['http_header'][] = ['Cache-Control', 'private, no-store'];
    }
    return $build;
  }

}
