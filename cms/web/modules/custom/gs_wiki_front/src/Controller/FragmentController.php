<?php

declare(strict_types=1);

namespace Drupal\gs_wiki_front\Controller;

use Drupal\Component\Utility\Html;
use Drupal\Core\Controller\ControllerBase;
use Drupal\gs_digest\ControlPlaneReader;
use Drupal\gs_digest\DomainRegistry;
use Drupal\gs_wiki_front\WikiFragmentBuilder;
use Symfony\Component\DependencyInjection\ContainerInterface;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpKernel\Exception\AccessDeniedHttpException;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

/**
 * Local-only JSON + semantic HTML fragments for the Astro wiki pilot.
 */
final class FragmentController extends ControllerBase {

  public function __construct(
    private readonly ControlPlaneReader $reader,
    private readonly WikiFragmentBuilder $builder,
  ) {}

  public static function create(ContainerInterface $container): static {
    return new static(
      $container->get('gs_digest.reader'),
      $container->get('gs_wiki_front.builder'),
    );
  }

  public function index(Request $request): JsonResponse {
    $this->assertInternal($request);
    $domain = $this->resolveDomain($request);
    $preview = $this->previewParam($request);
    $typeFilter = strtolower(trim((string) $request->query->get('type', '')));
    if (!isset(DomainRegistry::ENTRY_TYPES[$typeFilter])) {
      $typeFilter = NULL;
    }
    $search = trim((string) $request->query->get('q', ''));
    $payload = $this->buildIndex($domain, $typeFilter, $search !== '' ? $search : NULL, $preview);
    return $this->json($payload, $request);
  }

  public function page(string $slug, Request $request): JsonResponse {
    $this->assertInternal($request);
    $page = $this->reader->loadWikiPage($slug);
    if (!$page) {
      return $this->json([
        'ok' => FALSE,
        'status' => 404,
        'cacheable' => FALSE,
        'private' => TRUE,
        'reason' => 'missing_or_unpublished',
      ], $request, 404);
    }
    if (!$this->canViewPage($page)) {
      return $this->json([
        'ok' => FALSE,
        'status' => 403,
        'cacheable' => FALSE,
        'private' => TRUE,
        'reason' => 'restricted',
      ], $request, 403);
    }
    $preview = $this->previewParam($request);
    $domain = $this->resolveDomain($request);
    $view = $this->buildPageView($page, $preview);
    $html = $this->builder->pageHtml($view);
    $section = 'wiki';
    $type = strtolower((string) ($page['entry_type_label'] ?? ''));
    if (str_contains($type, 'person')) {
      $section = 'person';
    }
    elseif (str_contains($type, 'place')) {
      $section = 'place';
    }
    elseif (str_contains($type, 'layer') || str_contains($type, 'feature')) {
      $section = 'layer';
    }
    elseif (str_contains($type, 'event')) {
      $section = 'simulation';
    }
    $shot = $this->builder->fallbackShot($domain ?: 'globalstatus.app', $section, (string) ($page['title'] ?? ''));
    $og = (string) (($page['map_references'][0]['screenshot_url'] ?? '') ?: $shot['webp']);
    if ($section === 'simulation' && !preg_match('/quake|earthquake|seismic|hurricane|volcano|wildfire|globalsims|simulator|intensity-rings/i', $og . ' ' . (string) ($page['map_references'][0]['screenshot_alt'] ?? ''))) {
      $og = $shot['webp'];
    }
    if ($section === 'person' && !preg_match('/will casey|bible history|painting|illustration/i', $og . ' ' . (string) ($page['map_references'][0]['screenshot_alt'] ?? ''))) {
      $og = $shot['webp'] !== '' ? $shot['webp'] : $this->builder->fallbackShot($domain ?: 'globalstatus.app', 'wiki')['webp'];
    }
    if ($og === '') {
      $og = $this->builder->fallbackShot($domain ?: 'globalstatus.app', 'wiki')['webp'];
    }
    $cacheable = $this->isAnonymousPublic($request) && !$this->isRestricted($page);
    return $this->json([
      'ok' => TRUE,
      'status' => 200,
      'cacheable' => $cacheable,
      'private' => !$cacheable,
      'kind' => 'page',
      'slug' => (string) $page['slug'],
      'title' => (string) $page['title'],
      'og_image' => $og,
      'og_image_alt' => $shot['alt'],
      'domain' => $domain,
      'canonical_path' => '/wiki/' . rawurlencode((string) $page['slug']),
      'canonical_url' => \Drupal\gs_digest\PublicSeo::wikiCanonical($page),
      'description' => $this->pageDescription($page),
      'html' => $html,
    ], $request, 200);
  }

  /**
   * @return array<string, mixed>
   */
  private function buildIndex(?string $domain, ?string $typeFilter, ?string $search, string $preview): array {
    $activeDomain = $domain;
    $appEntries = $this->reader->listWikiPages($activeDomain, 'app_reference', $search, $typeFilter, 500);
    $showShared = $activeDomain === NULL || in_array($activeDomain, ['globalstatus.app', 'quietearth.app'], TRUE);
    $pyrateRows = $showShared && !$typeFilter ? $this->reader->listWikiPages(NULL, 'pyrateradio', $search, NULL, 100) : [];
    $opsRows = $showShared && !$typeFilter && $this->canSeeRestricted() ? $this->reader->listWikiPages(NULL, 'operations', $search, NULL, 100) : [];
    $baseAction = $activeDomain && $preview !== '' ? ('/wiki/domain/' . $activeDomain) : '/wiki';
    if ($activeDomain && DomainRegistry::isStagingControlHost(\Drupal::request()->getHost()) && $preview === '' && $activeDomain !== 'globalstatus.app') {
      $baseAction = '/wiki/domain/' . $activeDomain;
    }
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
    $shotNids = [];
    foreach (array_merge($appEntries, $pyrateRows) as $shotRow) {
      $shotNids[] = (int) ($shotRow['nid'] ?? 0);
    }
    $listingShots = $this->reader->wikiListingShots($shotNids);
    $grouped = [];
    foreach ($appEntries as $row) {
      if (!$this->canViewPage($row)) {
        continue;
      }
      $g = (string) ($row['entry_type_label'] ?: 'Reference');
      $shot = $listingShots[(int) ($row['nid'] ?? 0)] ?? [];
      $grouped[$g][] = [
        'title' => (string) $row['title'],
        'url' => $this->withPreview('/wiki/' . $row['slug'], $preview),
        'screenshot_url' => (string) ($shot['screenshot_url'] ?? ''),
        'screenshot_alt' => (string) ($shot['screenshot_alt'] ?? ''),
      ];
    }
    ksort($grouped);
    $groups = [];
    foreach ($grouped as $gLabel => $items) {
      $groups[] = ['label' => $gLabel, 'items' => $items];
    }
    $meta = $activeDomain ? (DomainRegistry::info($activeDomain) ?? []) : [];
    $label = $activeDomain === 'quietearth.app' ? 'QuietEarth' : (string) ($meta['label'] ?? 'Wiki');
    $title = $activeDomain ? ($label . ' Wiki') : 'Wiki';
    $index = [
      'eyebrow' => $activeDomain ? ($activeDomain . ' · Reference Wiki') : 'Reference Wiki',
      'title' => $title,
      'lede' => 'Reference entries for people, organizations, places, events, and map layers, plus the PyrateRadio analog radio reference.',
      'form_action' => $baseAction,
      'type_filter' => (string) ($typeFilter ?? ''),
      'preview_domain' => $preview,
      'search' => (string) ($search ?? ''),
      'search_domain' => $activeDomain ?: 'globalstatus.app',
      'type_chips' => $typeChips,
      'groups' => $groups,
      'pyrate' => array_map(function ($r) use ($preview, $listingShots) {
        $shot = $listingShots[(int) ($r['nid'] ?? 0)] ?? [];
        return [
          'title' => (string) $r['title'],
          'url' => $this->withPreview('/wiki/' . $r['slug'], $preview),
          'screenshot_url' => (string) ($shot['screenshot_url'] ?? ''),
          'screenshot_alt' => (string) ($shot['screenshot_alt'] ?? ''),
        ];
      }, $pyrateRows),
      'ops' => array_map(fn ($r) => ['title' => (string) $r['title'], 'url' => $this->withPreview('/wiki/' . $r['slug'], $preview)], $opsRows),
    ];
    $cacheable = $this->isAnonymousPublic(\Drupal::request()) && $opsRows === [];
    return [
      'ok' => TRUE,
      'status' => 200,
      'cacheable' => $cacheable,
      'private' => !$cacheable,
      'kind' => 'index',
      'title' => $title,
      'og_image' => $this->builder->fallbackShot($activeDomain ?: 'globalstatus.app', 'wiki')['webp'],
      'og_image_alt' => $this->builder->fallbackShot($activeDomain ?: 'globalstatus.app', 'wiki')['alt'],
      'domain' => $activeDomain ?: 'globalstatus.app',
      'canonical_path' => $activeDomain && $preview !== '' ? ('/wiki/domain/' . $activeDomain) : '/wiki',
      'description' => (string) $index['lede'],
      'html' => $this->builder->indexHtml($index),
    ];
  }

  /**
   * @param array<string, mixed> $page
   * @return array<string, mixed>
   */
  private function buildPageView(array $page, string $preview): array {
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
        'app_domain' => $dom,
        'link_title' => (string) ($mr['link_title'] ?: ($mr['globe_title'] ?: ('Open on ' . $dom))),
        'screenshot_url' => (string) ($mr['screenshot_url'] ?? ''),
        'screenshot_alt' => (string) ($mr['screenshot_alt'] ?: ($page['title'] . ' on ' . $dom)),
      ];
      $mrIdx++;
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
    $space = (string) ($page['space'] ?? '');
    $spaceLabel = $space === 'app_reference' ? 'App reference' : ($space === 'pyrateradio' ? 'PyrateRadio' : 'Operations');
    return [
      'title' => (string) $page['title'],
      'domain' => $this->resolveDomain(\Drupal::request()) ?: 'globalstatus.app',
      'space_label' => $spaceLabel,
      'entry_type_label' => (string) ($page['entry_type_label'] ?? ''),
      'domains' => $domains,
      'framing_note' => (string) ($page['framing_note'] ?? ''),
      'globe_links' => $globeLinks,
      'map_references' => $mapReferences,
      'coords' => $coords,
      'body_html' => $this->renderMarkdown((string) ($page['body_md'] ?? '')),
      'news_digests' => $digests,
      'wiki_index_url' => $this->withPreview('/wiki', $preview),
      'news_index_url' => $this->withPreview('/news', $preview),
    ];
  }

  /**
   * @param array<string, mixed> $row
   */
  /**
   * @param array<string, mixed> $page
   */
  private function pageDescription(array $page): string {
    $note = trim((string) ($page['framing_note'] ?? ''));
    $body = trim(preg_replace('/\s+/', ' ', strip_tags((string) ($page['body_md'] ?? ''))) ?? '');
    $text = $note !== '' ? $note : $body;
    if ($text === '') {
      $text = (string) ($page['title'] ?? 'Wiki');
    }
    if (mb_strlen($text) > 155) {
      $text = rtrim(mb_substr($text, 0, 154)) . '…';
    }
    return $text;
  }

  private function isRestricted(array $row): bool {
    $audience = strtolower(trim((string) ($row['audience'] ?? 'public')));
    $space = strtolower(trim((string) ($row['space'] ?? '')));
    return $audience === 'staff' || $space === 'operations';
  }

  private function canSeeRestricted(): bool {
    return $this->currentUser()->hasPermission('view gs staff pages');
  }

  /**
   * @param array<string, mixed> $page
   */
  private function canViewPage(array $page): bool {
    if (\Drupal::moduleHandler()->moduleExists('gs_privacy')) {
      return \Drupal\gs_privacy\Privacy::canViewWiki((int) ($page['nid'] ?? 0), isset($page['audience']) ? (string) $page['audience'] : NULL);
    }
    return !$this->isRestricted($page) || $this->canSeeRestricted();
  }

  private function isAnonymousPublic(Request $request): bool {
    if ($this->currentUser()->isAuthenticated()) {
      return FALSE;
    }
    $cookie = (string) $request->headers->get('Cookie', '');
    return !preg_match('/(?:^|;\s*)S?SESS[0-9a-f]+=/i', $cookie);
  }

  private function resolveDomain(Request $request): ?string {
    $hostDomain = DomainRegistry::domainFromHost($request->getHost());
    if ($hostDomain !== NULL) {
      return $hostDomain;
    }
    $preview = $this->previewParam($request);
    if ($preview !== '') {
      return $preview;
    }
    $qDomain = strtolower(trim((string) $request->query->get('domain', '')));
    if (DomainRegistry::isValidDomain($qDomain)) {
      return $qDomain;
    }
    $path = $request->getPathInfo();
    if (preg_match('#/wiki/domain/([a-z0-9.\-]+)#', (string) $request->headers->get('X-GS-Wiki-Path', $path), $m) && DomainRegistry::isValidDomain($m[1])) {
      return $m[1];
    }
    if (DomainRegistry::isStagingControlHost($request->getHost())) {
      return 'globalstatus.app';
    }
    return NULL;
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

  private function renderMarkdown(string $md): string {
    if (\Drupal::hasService('gs_support.markdown')) {
      try {
        return (string) \Drupal::service('gs_support.markdown')->toHtml($md);
      }
      catch (\Throwable) {
      }
    }
    $esc = Html::escape($md);
    return '<p>' . nl2br($esc) . '</p>';
  }

  private function assertInternal(Request $request): void {
    $expected = (string) (getenv('GS_WIKI_FRONT_SECRET') ?: '');
    $provided = (string) $request->headers->get('X-GS-Wiki-Front-Secret', '');
    if ($expected === '' || $provided === '' || !hash_equals($expected, $provided)) {
      throw new AccessDeniedHttpException('Wiki fragments require an internal secret.');
    }
  }

  /**
   * @param array<string, mixed> $payload
   */
  private function json(array $payload, Request $request, int $status = 200): JsonResponse {
    $response = new JsonResponse($payload, $status);
    $cacheable = !empty($payload['cacheable']) && $status === 200 && $this->isAnonymousPublic($request);
    if ($cacheable) {
      $response->headers->set('Cache-Control', 'private, no-store');
      $response->headers->set('X-GS-Wiki-Cacheable', '1');
    }
    else {
      $response->headers->set('Cache-Control', 'private, no-store');
      $response->headers->set('X-GS-Wiki-Cacheable', '0');
    }
    $response->headers->set('X-Robots-Tag', 'noindex');
    return $response;
  }

}
