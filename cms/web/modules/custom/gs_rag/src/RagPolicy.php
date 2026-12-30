<?php

declare(strict_types=1);

namespace Drupal\gs_rag;

use Drupal\Core\Session\AnonymousUserSession;
use Drupal\node\NodeInterface;

/**
 * Default-deny rules for what may enter the public search index.
 *
 * A node is indexed only if (1) its bundle is on ALLOWED, (2) the anonymous
 * visitor can view it through Drupal's own access system (published, not
 * staff-only), and (3) no rule below excludes it. Everything else gets a
 * reason code that the coverage report shows.
 */
final class RagPolicy {

  /** Bundles that may be indexed at all. Anything not listed is denied. */
  public const ALLOWED = [
    'gs_layer', 'gs_data_source', 'gs_provider', 'gs_pin', 'gs_simulator',
    'gs_sim_place', 'gs_blast_zone', 'gs_kb_article', 'gs_alert_category', 'gs_stream',
  ];

  /** Bundles that are looked at on purpose and held back, with the reason. */
  public const HELD = [
    'gs_playlist' => 'held_provenance',
    'gs_idea' => 'ideas',
    'gs_landing_page' => 'not_indexed',
    // Parts of a simulator: only their zone text is read, through the simulator.
    'gs_sim_ring' => 'folded_into_simulator',
    'gs_sim_stage' => 'folded_into_simulator',
    'gs_sim_step' => 'folded_into_simulator',
  ];

  /** Layers held back by machine name (unknown provenance). */
  public const HELD_LAYERS = ['amfm'];

  /** Wiki spaces and sensitivity values that never go in. */
  public const EXCLUDED_WIKI_SPACES = ['pyrateradio'];
  public const EXCLUDED_SENSITIVITY = ['designation', 'crime', 'violence'];

  /**
   * Names that must never appear in an indexed chunk (belt and braces on top
   * of the structured rules): designation sources, link-only scanner/offender
   * sources and the GPL border set.
   */
  public const DENY_TERMS = ['splc', 'southern poverty', 'anti-defamation', 'radioreference', 'broadcastify', 'nsopw', 'gadm', 'historical-basemaps'];

  /** Hosts whose links are never indexed (link-only / restricted). */
  public const BLOCKED_HOSTS = ['broadcastify.com', 'radioreference.com', 'nsopw.gov'];

  private ?AnonymousUserSession $anon = NULL;

  public function anonymous(): AnonymousUserSession {
    return $this->anon ??= new AnonymousUserSession();
  }

  /**
   * Generic checks that apply to every candidate node.
   *
   * @return string|null
   *   A reason code to exclude, or NULL when the node may continue.
   */
  public function baseReason(NodeInterface $node): ?string {
    $bundle = $node->bundle();
    if (isset(self::HELD[$bundle])) {
      return self::HELD[$bundle];
    }
    if (!in_array($bundle, self::ALLOWED, TRUE)) {
      return 'bundle_not_allowed';
    }
    if (!$node->isPublished()) {
      return 'unpublished';
    }
    if ($node->hasField('field_audience') && $node->get('field_audience')->value === 'staff') {
      return 'staff_only';
    }
    if (!$node->access('view', $this->anonymous())) {
      return 'no_anonymous_access';
    }
    if ($node->hasField('field_status') && $node->get('field_status')->value
      && !in_array($node->get('field_status')->value, ['active', 'published'], TRUE)) {
      return 'not_active';
    }
    return NULL;
  }

  /**
   * Source-specific rules (licence and access mode).
   */
  public function sourceReason(NodeInterface $src): ?string {
    if (self::denyTerm($src->label(), (string) $src->get('field_provider')->entity?->label())) {
      return 'source_deny_term';
    }
    $mode = (string) $src->get('field_access_mode')->value;
    $lic = (string) ($src->get('field_license')->entity?->label() ?? '');
    if ($mode === 'manual_export') {
      return 'source_manual_export';
    }
    if ($mode === 'link_only' && stripos($lic, 'link only') === 0) {
      return 'source_link_only';
    }
    if ($src->hasField('field_free_tier_only') && $src->get('field_free_tier_only')->value) {
      return 'source_free_tier_only';
    }
    if (stripos($lic, 'GPL') !== FALSE) {
      return 'source_gpl';
    }
    if ($src->get('field_provider')->entity?->get('field_is_designator')->value) {
      return 'source_designator';
    }
    return NULL;
  }

  public function providerReason(NodeInterface $prov): ?string {
    if (self::denyTerm($prov->label())) {
      return 'deny_term';
    }
    if ($prov->get('field_is_designator')->value) {
      return 'provider_designator';
    }
    if (stripos((string) ($prov->get('field_license')->entity?->label() ?? ''), 'GPL') !== FALSE) {
      return 'provider_gpl';
    }
    return NULL;
  }

  /**
   * @param array<string, string> $badSources
   *   Source nid => reason for sources that are out.
   */
  public function layerReason(NodeInterface $layer, array $badSources): ?string {
    if (in_array((string) $layer->get('field_machine_name')->value, self::HELD_LAYERS, TRUE)) {
      return 'held_provenance';
    }
    if (in_array((string) $layer->get('field_sensitivity')->value, self::EXCLUDED_SENSITIVITY, TRUE)) {
      return 'sensitivity_' . $layer->get('field_sensitivity')->value;
    }
    foreach ($layer->get('field_sources')->getValue() as $v) {
      if (isset($badSources[$v['target_id']])) {
        return 'layer_reads_' . $badSources[$v['target_id']];
      }
    }
    return NULL;
  }

  public function wikiReason(NodeInterface $n): ?string {
    if ($n->bundle() === 'gs_wiki_page') {
      return in_array((string) $n->get('field_wiki_space')->value, self::EXCLUDED_WIKI_SPACES, TRUE) ? 'wiki_space_excluded' : 'bundle_not_allowed';
    }
    return NULL;
  }

  public static function denyTerm(string ...$parts): ?string {
    $hay = mb_strtolower(implode(' ', $parts));
    foreach (self::DENY_TERMS as $t) {
      if (str_contains($hay, $t)) {
        return $t;
      }
    }
    return NULL;
  }

  public static function blockedUrl(?string $url): bool {
    if (!$url) {
      return FALSE;
    }
    $host = strtolower((string) parse_url($url, PHP_URL_HOST));
    foreach (self::BLOCKED_HOSTS as $h) {
      if ($host === $h || str_ends_with($host, '.' . $h)) {
        return TRUE;
      }
    }
    return FALSE;
  }

}
