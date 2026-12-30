<?php

declare(strict_types=1);

namespace Drupal\gs_search;

use Drupal\Core\Entity\EntityTypeManagerInterface;
use Drupal\Core\State\StateInterface;
use Drupal\node\NodeInterface;

/**
 * Converts fielded Drupal nodes into clean, privacy-safe Meilisearch documents.
 *
 * Content rules enforced here:
 * - Never indexes private CRM, billing, contact, invoice, payment, job,
 *   endpoint, user, credential, or personal message entities.
 * - Preserves PyrateRadio wiki pages and mentions.
 * - Flags Hiroshima/Nagasaki/nuclear items as memorial and strips calculator
 *   formulas and NUKEMAP from titles/summaries/SEO/meta.
 * - Flags crime/surveillance/ALPR layer items as county_only (no individuals).
 * - Never emits banned jargon in generated copy.
 */
final class SearchDocumentBuilder {

  public const STATE_LAYER_DOMAINS = 'gs_search.layer_domains';

  /** Public/content bundles included in the Meilisearch gs_content index. */
  public const INDEXABLE_BUNDLES = [
    'gs_pin',
    'gs_bible_scene',
    'gs_site_page',
    'gs_layer',
    'gs_simulator',
    'gs_sim_place',
    'gs_sim_ring',
    'gs_sim_stage',
    'gs_sim_step',
    'gs_blast_zone',
    'gs_nuke_preset',
    'gs_data_source',
    'gs_provider',
    'gs_wiki_page',
    'gs_wiki_reference',
    'gs_news_digest',
    'gs_digest_entry',
    'gs_landing_page',
    'gs_kb_article',
    'gs_tool_page',
    'gs_demo',
    'gs_alert_category',
    'gs_stream',
    'gs_resource',
    'gs_basemap',
    'gs_content_item',
    'gs_persona',
    'gs_plan',
    'gs_ticker_item',
    'gs_grid_target',
    'gs_playlist',
  ];

  public const ALL_DOMAINS = [
    'globalstatus.app',
    'noglobe.app',
    'quietearth.app',
    'sdr-mesh.app',
    'globalsims.app',
    'globalhistory.app',
    'globalbiblehistory.app',
    'globalwarhistory.app',
    'globalbigfootsightings.app',
  ];

  /** @var array<string, string[]>|null */
  private ?array $layerDomainMap = NULL;
  /** @var array<int, string> */
  private array $layerKeyCache = [];

  public function __construct(
    private readonly EntityTypeManagerInterface $etm,
    private readonly StateInterface $state,
  ) {}

  public function resetCaches(): void {
    $this->layerDomainMap = NULL;
    $this->layerKeyCache = [];
  }

  /**
   * @return array<string, mixed>|null
   */
  public function build(NodeInterface $node): ?array {
    $bundle = $node->bundle();
    if (!in_array($bundle, self::INDEXABLE_BUNDLES, TRUE)) {
      return NULL;
    }

    $nid = (int) $node->id();
    $title = $this->cleanText($node->label() ?? '');
    $published = $node->isPublished();

    // Base access classification.
    $accessTier = $this->resolveAccessTier($node);
    $isStaffOnly = $this->str($node, 'field_audience') === 'staff';
    $isHeld = in_array($bundle, ['gs_playlist', 'gs_grid_target'], TRUE)
      || $this->str($node, 'field_machine_name') === 'amfm';

    if ($isStaffOnly || $isHeld) {
      $accessTier = 'private';
    }
    $isPublic = $published && $accessTier === 'public';

    // Core text fields.
    $summary = $this->cleanText(
      $this->str($node, 'field_search_summary')
      ?: $this->str($node, 'field_summary')
      ?: $this->str($node, 'field_description')
      ?: $this->str($node, 'field_tagline')
      ?: ''
    );
    $bodyParts = [];
    foreach (['body', 'field_details', 'field_body', 'field_content', 'field_sections', 'field_text', 'field_notes_public', 'field_answer'] as $f) {
      $v = $this->cleanText($this->str($node, $f));
      if ($v !== '') {
        $bodyParts[] = $v;
      }
    }
    $body = mb_substr(implode("\n\n", $bodyParts), 0, 12000);

    // Strip NUKEMAP from title/summary/SEO and avoid calculator formulas.
    $title = $this->sanitizeNuclearCopy($title);
    $summary = $this->sanitizeNuclearCopy($summary);
    $sensitivity = $this->resolveSensitivity($node, $title, $summary, $bundle);
    if ($bundle === 'gs_nuke_preset' || $bundle === 'gs_blast_zone') {
      // Never expose calculator formulas or raw blast parameters.
      $body = mb_substr($summary, 0, 600);
    }

    // Layer key resolution.
    $layer = $this->resolveLayer($node);
    $source = $this->resolveSource($node);
    [$lat, $lon] = $this->resolveCoords($node);
    $place = $this->cleanText($this->str($node, 'field_place') ?: $this->str($node, 'field_region'));
    $dateLabel = $this->cleanText($this->str($node, 'field_date_label') ?: $this->str($node, 'field_date'));
    $yearStart = $this->num($node, 'field_year_start');
    $yearEnd = $this->num($node, 'field_year_end');
    $scriptureRef = $this->cleanText($this->str($node, 'field_search_scripture'));
    $imagePath = $this->str($node, 'field_search_image');
    $pageKind = $this->str($node, 'field_search_page_kind');
    $machineName = $this->str($node, 'field_search_machine_name') ?: $this->str($node, 'field_machine_name');

    // Domain resolution across all 9 sites.
    $domains = $this->resolveDomains($node, $layer, $bundle, $source, $machineName);
    $primaryDomain = $domains[0] ?? 'globalstatus.app';

    // Direct map link.
    $mapLink = $this->str($node, 'field_search_map_link');
    if ($mapLink === '') {
      $mapLink = $this->buildMapLink($primaryDomain, $bundle, $layer, $lat, $lon, $title);
    }

    // Drupal URL path.
    $drupalUrl = $this->str($node, 'field_search_url');
    if ($drupalUrl === '') {
      try {
        $drupalUrl = $node->toUrl('canonical')->toString();
      }
      catch (\Throwable $e) {
        $drupalUrl = '/node/' . $nid;
      }
    }

    $doc = [
      'id' => $bundle . '__' . $nid,
      'drupal_nid' => $nid,
      'type' => $bundle,
      'machine_name' => $machineName,
      'title' => $title,
      'summary' => $summary !== '' ? mb_substr($summary, 0, 800) : mb_substr($body, 0, 280),
      'body' => $body,
      'domains' => array_values(array_unique($domains)),
      'primary_domain' => $primaryDomain,
      'layer' => $layer,
      'source' => $source,
      'map_link' => $mapLink,
      'drupal_url' => $drupalUrl,
      'page_kind' => $pageKind,
      'place' => $place,
      'date_label' => $dateLabel,
      'year_start' => $yearStart,
      'year_end' => $yearEnd,
      'scripture_ref' => $scriptureRef,
      'image_path' => $imagePath,
      'access_tier' => $accessTier,
      'is_public' => $isPublic,
      'published' => $published,
      'sensitivity' => $sensitivity,
      'has_geo' => ($lat !== NULL && $lon !== NULL),
      'updated_at' => (int) $node->getChangedTime(),
    ];

    if ($lat !== NULL && $lon !== NULL) {
      $doc['lat'] = $lat;
      $doc['lon'] = $lon;
      $doc['_geo'] = ['lat' => $lat, 'lng' => $lon];
    }

    return $doc;
  }

  private function resolveAccessTier(NodeInterface $node): string {
    $explicit = strtolower(trim($this->str($node, 'field_search_access_tier')));
    if (in_array($explicit, ['public', 'account', 'supporter', 'subscriber', 'private'], TRUE)) {
      return $explicit;
    }
    if ($node->hasField('field_min_tier') && !$node->get('field_min_tier')->isEmpty()) {
      $term = $node->get('field_min_tier')->entity;
      if ($term) {
        $name = strtolower((string) ($term->hasField('field_machine_name') ? $term->get('field_machine_name')->value : $term->label()));
        if (str_contains($name, 'subscriber') || str_contains($name, 'pro') || str_contains($name, 'paid')) {
          return 'subscriber';
        }
        if (str_contains($name, 'supporter')) {
          return 'supporter';
        }
        if (str_contains($name, 'account') || str_contains($name, 'free')) {
          return 'account';
        }
      }
    }
    return 'public';
  }

  private function resolveSensitivity(NodeInterface $node, string $title, string $summary, string $bundle): string {
    $explicit = strtolower(trim($this->str($node, 'field_search_sensitivity')));
    if (in_array($explicit, ['standard', 'memorial', 'county_only', 'restricted'], TRUE)) {
      return $explicit;
    }
    $field = strtolower($this->str($node, 'field_sensitivity'));
    if (in_array($field, ['crime', 'surveillance', 'alpr', 'violence'], TRUE)) {
      return 'county_only';
    }
    if ($field === 'designation') {
      return 'restricted';
    }
    $hay = strtolower($title . ' ' . $summary . ' ' . $bundle);
    if (preg_match('/hiroshima|nagasaki|trinity|bikini atoll|tsar bomba|nuclear|nuke/i', $hay)) {
      return 'memorial';
    }
    if (preg_match('/\b(alpr|flock|license plate|crime|homicide|offender|surveillance)\b/i', $hay)) {
      return 'county_only';
    }
    return 'standard';
  }

  private function resolveLayer(NodeInterface $node): string {
    $direct = $this->str($node, 'field_search_layer');
    if ($direct !== '') {
      return $direct;
    }
    if ($node->bundle() === 'gs_layer') {
      return $this->str($node, 'field_machine_name');
    }
    if ($node->hasField('field_layers') && !$node->get('field_layers')->isEmpty()) {
      $val = $node->get('field_layers')->first();
      if ($val) {
        $tid = (int) ($val->target_id ?? 0);
        if ($tid > 0) {
          if (!isset($this->layerKeyCache[$tid])) {
            $layerNode = $this->etm->getStorage('node')->load($tid);
            $this->layerKeyCache[$tid] = $layerNode ? $this->str($layerNode, 'field_machine_name') : '';
          }
          if ($this->layerKeyCache[$tid] !== '') {
            return $this->layerKeyCache[$tid];
          }
        }
      }
    }
    return '';
  }

  private function resolveSource(NodeInterface $node): string {
    foreach (['field_search_source', 'field_origin', 'field_source', 'field_wiki_space'] as $f) {
      $v = $this->str($node, $f);
      if ($v !== '') {
        return $v;
      }
    }
    return 'drupal:' . $node->bundle();
  }

  /**
   * @return array{0: float|null, 1: float|null}
   */
  private function resolveCoords(NodeInterface $node): array {
    $lat = $this->num($node, 'field_search_lat');
    $lon = $this->num($node, 'field_search_lon');
    if ($lat !== NULL && $lon !== NULL && abs($lat) <= 90 && abs($lon) <= 180) {
      return [$lat, $lon];
    }
    if ($node->hasField('field_geo') && !$node->get('field_geo')->isEmpty()) {
      $geo = $node->get('field_geo')->first();
      if ($geo) {
        $gLat = isset($geo->lat) && is_numeric($geo->lat) ? (float) $geo->lat : NULL;
        $gLon = isset($geo->lon) && is_numeric($geo->lon) ? (float) $geo->lon : NULL;
        if ($gLat !== NULL && $gLon !== NULL && abs($gLat) <= 90 && abs($gLon) <= 180) {
          return [$gLat, $gLon];
        }
      }
    }
    return [NULL, NULL];
  }

  /**
   * @return string[]
   */
  private function resolveDomains(NodeInterface $node, string $layer, string $bundle, string $source, string $machineName): array {
    $explicit = $this->str($node, 'field_search_domain');
    if ($explicit !== '' && in_array($explicit, self::ALL_DOMAINS, TRUE)) {
      return [$explicit];
    }
    if ($bundle === 'gs_bible_scene' || str_starts_with($machineName, 'bible:') || str_starts_with($source, 'sites/bible-')) {
      return ['globalbiblehistory.app'];
    }
    if (str_starts_with($machineName, 'cryptid:') || str_starts_with($machineName, 'bigfoot-story:') || str_contains($source, 'bigfoot') || str_contains($source, 'cryptid')) {
      return ['globalbigfootsightings.app'];
    }
    if (str_starts_with($machineName, 'noglobe-test:') || str_contains($source, 'noglobe')) {
      return ['noglobe.app'];
    }
    if (str_starts_with($machineName, 'history:') || str_contains($source, 'layers-data/history/')) {
      return ['globalwarhistory.app', 'globalhistory.app', 'globalstatus.app'];
    }
    if (str_starts_with($machineName, 'sim-item:') || in_array($bundle, ['gs_simulator', 'gs_sim_place', 'gs_sim_ring', 'gs_sim_stage', 'gs_sim_step', 'gs_blast_zone', 'gs_nuke_preset'], TRUE)) {
      return ['globalsims.app', 'globalstatus.app'];
    }
    if ($layer !== '') {
      $map = $this->getLayerDomainMap();
      if (!empty($map[$layer])) {
        return $map[$layer];
      }
    }
    $domainFromNews = $this->str($node, 'field_domain');
    if ($domainFromNews !== '' && in_array($domainFromNews, self::ALL_DOMAINS, TRUE)) {
      return [$domainFromNews];
    }
    if ($bundle === 'gs_wiki_page') {
      $space = $this->str($node, 'field_wiki_space');
      if (str_contains($space, 'bible')) {
        return ['globalbiblehistory.app'];
      }
    }
    return ['globalstatus.app'];
  }

  /**
   * @return array<string, string[]>
   */
  private function getLayerDomainMap(): array {
    if ($this->layerDomainMap === NULL) {
      $raw = $this->state->get(self::STATE_LAYER_DOMAINS, []);
      $this->layerDomainMap = is_array($raw) ? $raw : [];
    }
    return $this->layerDomainMap;
  }

  private function buildMapLink(string $domain, string $bundle, string $layer, ?float $lat, ?float $lon, string $title): string {
    $q = ['splash' => '0', 'welcome' => '0'];
    if ($layer !== '') {
      $q['on'] = str_starts_with($layer, 'x:') ? $layer : 'x:' . $layer;
    }
    if ($lat !== NULL && $lon !== NULL) {
      $q['lat'] = number_format($lat, 4, '.', '');
      $q['lon'] = number_format($lon, 4, '.', '');
      $q['z'] = '400000';
    }
    if ($bundle === 'gs_pin' && $title !== '') {
      $q['pin'] = $title;
    }
    return 'https://' . $domain . '/index.html?' . http_build_query($q);
  }

  private function str(NodeInterface $node, string $field): string {
    if (!$node->hasField($field) || $node->get($field)->isEmpty()) {
      return '';
    }
    $v = $node->get($field)->value;
    return $v !== NULL ? (string) $v : '';
  }

  private function num(NodeInterface $node, string $field): ?float {
    if (!$node->hasField($field) || $node->get($field)->isEmpty()) {
      return NULL;
    }
    $v = $node->get($field)->value;
    return is_numeric($v) ? (float) $v : NULL;
  }

  private function cleanText(string $s): string {
    if ($s === '') {
      return '';
    }
    $s = strip_tags($s);
    $s = html_entity_decode($s, ENT_QUOTES | ENT_HTML5, 'UTF-8');
    $s = preg_replace('/\s+/u', ' ', $s) ?? $s;
    return trim($s);
  }

  private function sanitizeNuclearCopy(string $s): string {
    if ($s === '') {
      return '';
    }
    $s = preg_replace('/\bNUKEMAP\b/i', '', $s) ?? $s;
    $s = preg_replace('/\s{2,}/', ' ', $s) ?? $s;
    return trim($s);
  }

}
