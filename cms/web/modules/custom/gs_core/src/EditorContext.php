<?php

declare(strict_types=1);

namespace Drupal\gs_core;

use Drupal\Core\Cache\CacheBackendInterface;
use Drupal\Core\Database\Connection;
use Drupal\Core\Entity\ContentEntityInterface;
use Drupal\Core\Entity\EntityTypeManagerInterface;
use Drupal\Core\Session\AccountInterface;
use Drupal\user\UserDataInterface;
use Symfony\Component\HttpFoundation\RequestStack;

/**
 * Contextual prefills and derived defaults for Global Status edit forms.
 *
 * Three sources, in order, only ever filling fields that are still empty:
 *  1. Context: ?layer=, ?source=, ?group=, ?provider=, ?simulator= (an id or
 *     machine name), used by the "Add pin to this layer" style links.
 *  2. Derived: a provider's license/terms, a source's credit, a group's icon
 *     set and plan, a news layer's language, a pin's region from its point.
 *  3. Last used: the editor's previous choices for that content type, only
 *     when there is no context.
 */
final class EditorContext {

  /**
   * Query parameter => [bundle the id refers to, entity type].
   */
  public const CONTEXT = [
    'layer' => ['gs_layer', 'node'],
    'source' => ['gs_data_source', 'node'],
    'provider' => ['gs_provider', 'node'],
    'simulator' => ['gs_simulator', 'node'],
    'group' => ['gs_layer_group', 'taxonomy_term'],
  ];

  /**
   * Fields remembered per bundle for "last used" defaults (never status).
   */
  public const LAST_USED = [
    'gs_layer' => ['field_layer_group', 'field_layer_kind', 'field_min_tier', 'field_sensitivity'],
    'gs_data_source' => ['field_access_mode', 'field_format', 'field_auth', 'field_provider'],
    'gs_pin' => ['field_pin_type', 'field_layers'],
    'gs_simulator' => ['field_hazard_mode', 'field_sim_group', 'field_min_tier'],
    'gs_provider' => ['field_provider_kind'],
  ];

  public function __construct(
    private readonly EntityTypeManagerInterface $entityTypeManager,
    private readonly UserDataInterface $userData,
    private readonly AccountInterface $currentUser,
    private readonly RequestStack $requestStack,
    private readonly Connection $database,
    private readonly CacheBackendInterface $cache,
  ) {}

  /**
   * Loads a GS entity by id or machine name, checking view access.
   */
  public function resolve(string $param, string|int|null $value): ?ContentEntityInterface {
    if (!isset(self::CONTEXT[$param]) || $value === NULL || $value === '') {
      return NULL;
    }
    [$bundle, $type] = self::CONTEXT[$param];
    $storage = $this->entityTypeManager->getStorage($type);
    $bundle_key = $type === 'node' ? 'type' : 'vid';
    $value = (string) $value;
    if (ctype_digit($value)) {
      $entity = $storage->load((int) $value);
    }
    else {
      $ids = $storage->getQuery()->accessCheck(TRUE)
        ->condition($bundle_key, $bundle)
        ->condition('field_machine_name', $value)
        ->range(0, 1)->execute();
      $entity = $ids ? $storage->load(reset($ids)) : NULL;
    }
    if (!$entity instanceof ContentEntityInterface || $entity->bundle() !== $bundle || !$entity->access('view')) {
      return NULL;
    }
    return $entity;
  }

  /**
   * Prefills a new node from the request context, derived values and last use.
   *
   * @return string[]
   *   Plain-language notes on what was filled in, for the form.
   */
  public function prefill(ContentEntityInterface $entity): array {
    $notes = [];
    $request = $this->requestStack->getCurrentRequest();
    $context = [];
    foreach (array_keys(self::CONTEXT) as $param) {
      if ($request && ($ref = $this->resolve($param, $request->query->get($param)))) {
        $context[$param] = $ref;
      }
    }
    $bundle = $entity->bundle();
    $set = function (string $field, $value, \Stringable|string $why) use ($entity, &$notes): void {
      if ($entity->hasField($field) && $entity->get($field)->isEmpty() && $value !== NULL && $value !== [] && $value !== '') {
        $entity->set($field, $value);
        $notes[] = $entity->getFieldDefinition($field)->getLabel() . ' ' . $why;
      }
    };

    if ($bundle === 'gs_pin') {
      if ($layer = $context['layer'] ?? NULL) {
        $set('field_layers', [$layer->id()], t('from layer “@l”', ['@l' => $layer->label()]));
        $set('field_tags', $this->targetIds($layer, 'field_tags'), t('copied from the layer'));
        $kind = $layer->get('field_layer_kind')->value;
        $set('field_pin_type', $kind === 'pins' ? 'historical_event' : ($kind === 'pack' ? 'curated_place' : NULL), t('suits that layer'));
      }
      if ($sim = $context['simulator'] ?? NULL) {
        $set('field_simulators', [$sim->id()], t('from simulator “@s”', ['@s' => $sim->label()]));
        $set('field_pin_type', 'historical_event', t('(history boxes are past events)'));
        $set('field_tags', $this->targetIds($sim, 'field_tags'), t('copied from the simulator'));
      }
      if ($provider = $context['provider'] ?? NULL) {
        $set('field_provider', $provider->id(), t('from “@p”', ['@p' => $provider->label()]));
      }
    }
    elseif ($bundle === 'gs_layer') {
      if ($source = $context['source'] ?? NULL) {
        $set('field_sources', [$source->id()], t('from source “@s”', ['@s' => $source->label()]));
        $set('field_regions', $this->targetIds($source, 'field_coverage'), t('from the source’s coverage'));
      }
      if ($group = $context['group'] ?? NULL) {
        $set('field_layer_group', $group->id(), t('from group “@g”', ['@g' => $group->label()]));
        if ($group->get('field_machine_name')->value === 'live-world-news') {
          $set('field_layer_kind', 'news', t('(Live World News layers are news)'));
        }
      }
    }
    elseif ($bundle === 'gs_data_source') {
      if ($provider = $context['provider'] ?? NULL) {
        $set('field_provider', $provider->id(), t('from “@p”', ['@p' => $provider->label()]));
      }
    }

    if (!$context) {
      foreach ($this->lastUsed($bundle) as $field => $value) {
        $set($field, $value, t('as on your last @type', ['@type' => mb_strtolower((string) $entity->get('type')->entity?->label())]));
      }
    }
    foreach ($this->derive($entity) as $note) {
      $notes[] = $note;
    }
    return $notes;
  }

  /**
   * Fills empty fields that follow from the references already set.
   *
   * Runs on prefill and when an edit form is submitted (never on migration
   * imports), so editors can leave these empty.
   *
   * @return string[]
   *   Notes on what was filled.
   */
  public function derive(ContentEntityInterface $entity): array {
    $notes = [];
    $set = function (string $field, $value, \Stringable|string $why) use ($entity, &$notes): void {
      if ($entity->hasField($field) && $entity->get($field)->isEmpty() && $value !== NULL && $value !== [] && $value !== '') {
        $entity->set($field, $value);
        $notes[] = $entity->getFieldDefinition($field)->getLabel() . ' ' . $why;
      }
    };
    switch ($entity->bundle()) {
      case 'gs_data_source':
        if ($provider = $entity->get('field_provider')->entity) {
          $set('field_license', $provider->get('field_license')->target_id, t('from the provider'));
          $set('field_license_note', $provider->get('field_terms')->value, t('from the provider’s terms'));
        }
        break;

      case 'gs_layer':
        $set('field_credit', $this->creditFor($entity->get('field_sources')->referencedEntities()), t('from its sources'));
        if ($group = $entity->get('field_layer_group')->entity) {
          $set('field_icon_key', $group->get('field_icon_key')->value, t('from the layer group'));
          $set('field_min_tier', $group->get('field_min_tier')->target_id, t('from the layer group'));
        }
        if (preg_match('/^news-([a-z]{2,3}(?:-[a-z0-9]+)?)$/i', (string) $entity->get('field_machine_name')->value, $m)
          && ($lang = $this->termByMachineName('gs_language', strtolower($m[1])))) {
          $set('field_language', $lang, t('from the layer key'));
        }
        break;

      case 'gs_pin':
        $geo = $entity->get('field_geo')->first();
        if ($geo && $geo->lat !== NULL && $geo->lon !== NULL && $entity->get('field_regions')->isEmpty()) {
          $set('field_regions', $this->regionsAt((float) $geo->lat, (float) $geo->lon), t('from the location'));
        }
        break;
    }
    return $notes;
  }

  /**
   * Credit line for a set of sources: "Provider (license note) / ...".
   *
   * @param \Drupal\Core\Entity\ContentEntityInterface[] $sources
   */
  public function creditFor(array $sources): ?string {
    $parts = [];
    foreach ($sources as $source) {
      $provider = $source->get('field_provider')->entity;
      $name = $provider ? $provider->label() : $source->label();
      $license = $source->get('field_license')->entity?->label() ?? $source->get('field_license_note')->value;
      $license = in_array($license, [NULL, '', 'check-terms'], TRUE) ? '' : ' (' . $license . ')';
      $parts[$name . $license] = $name . $license;
    }
    return $parts ? implode(' / ', $parts) : NULL;
  }

  /**
   * Country (and, in the US, state) regions whose centroid is nearest a point.
   *
   * @return int[]
   *   Region term ids.
   */
  public function regionsAt(float $lat, float $lon): array {
    $centroids = $this->centroids();
    $nearest = static function (array $rows) use ($lat, $lon): ?array {
      $best = NULL;
      $best_d = INF;
      foreach ($rows as $row) {
        $p1 = deg2rad($lat);
        $p2 = deg2rad($row['lat']);
        $a = sin(($p2 - $p1) / 2) ** 2 + cos($p1) * cos($p2) * sin(deg2rad($row['lon'] - $lon) / 2) ** 2;
        if ($a < $best_d) {
          $best_d = $a;
          $best = $row;
        }
      }
      return $best;
    };
    $country = $nearest($centroids['country'] ?? []);
    if (!$country) {
      return [];
    }
    $out = [(int) $country['tid']];
    $states = array_filter($centroids['state'] ?? [], static fn ($r) => (int) $r['parent'] === (int) $country['tid']);
    if ($states && ($state = $nearest($states))) {
      $out[] = (int) $state['tid'];
    }
    return $out;
  }

  /**
   * Region centroids by type (country, state), cached.
   */
  private function centroids(): array {
    if ($hit = $this->cache->get('gs_core:region_centroids')) {
      return $hit->data;
    }
    $q = $this->database->select('taxonomy_term__field_geo', 'g');
    $q->join('taxonomy_term__field_region_type', 'r', 'r.entity_id = g.entity_id');
    $q->leftJoin('taxonomy_term__parent', 'p', 'p.entity_id = g.entity_id');
    $q->addField('g', 'entity_id', 'tid');
    $q->addField('g', 'field_geo_lat', 'lat');
    $q->addField('g', 'field_geo_lon', 'lon');
    $q->addField('r', 'field_region_type_value', 'type');
    $q->addField('p', 'parent_target_id', 'parent');
    $q->condition('g.bundle', 'gs_region');
    $out = [];
    foreach ($q->execute()->fetchAll(\PDO::FETCH_ASSOC) as $row) {
      $out[$row['type']][] = ['tid' => (int) $row['tid'], 'lat' => (float) $row['lat'], 'lon' => (float) $row['lon'], 'parent' => (int) $row['parent']];
    }
    $this->cache->set('gs_core:region_centroids', $out, CacheBackendInterface::CACHE_PERMANENT, ['taxonomy_term_list:gs_region']);
    return $out;
  }

  /**
   * A term id by vocabulary and machine name.
   */
  public function termByMachineName(string $vid, string $machine_name): ?int {
    $ids = $this->entityTypeManager->getStorage('taxonomy_term')->getQuery()->accessCheck(FALSE)
      ->condition('vid', $vid)->condition('field_machine_name', $machine_name)->range(0, 1)->execute();
    return $ids ? (int) reset($ids) : NULL;
  }

  /**
   * Remembers this editor's choices for the bundle.
   */
  public function remember(ContentEntityInterface $entity): void {
    $values = [];
    foreach (self::LAST_USED[$entity->bundle()] ?? [] as $field) {
      if (!$entity->hasField($field) || $entity->get($field)->isEmpty()) {
        continue;
      }
      $item = $entity->get($field);
      $prop = $item->getFieldDefinition()->getType() === 'entity_reference' ? 'target_id' : 'value';
      $values[$field] = array_column($item->getValue(), $prop);
    }
    if ($values && $this->currentUser->isAuthenticated()) {
      $this->userData->set('gs_core', (int) $this->currentUser->id(), 'last_used.' . $entity->bundle(), $values);
    }
  }

  /**
   * This editor's last choices for a bundle.
   */
  public function lastUsed(string $bundle): array {
    if (!$this->currentUser->isAuthenticated()) {
      return [];
    }
    $values = $this->userData->get('gs_core', (int) $this->currentUser->id(), 'last_used.' . $bundle);
    return is_array($values) ? array_intersect_key($values, array_flip(self::LAST_USED[$bundle] ?? [])) : [];
  }

  /**
   * Target ids of a reference field.
   */
  private function targetIds(ContentEntityInterface $entity, string $field): array {
    return $entity->hasField($field) ? array_column($entity->get($field)->getValue(), 'target_id') : [];
  }

}
