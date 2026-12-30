<?php

declare(strict_types=1);

namespace Drupal\gs_web_app;

use Drupal\Core\Cache\CacheBackendInterface;
use Drupal\Core\Database\Connection;
use Drupal\Core\Entity\EntityTypeManagerInterface;
use Drupal\Core\Extension\ModuleExtensionList;

/**
 * Genealogy person records for the globalbiblehistory.app family trees.
 *
 * Each person is a published gs_wv_person node, editable at
 * /admin/content?type=gs_wv_person. The bundled seed file is only the
 * fallback used before any person content has been created.
 */
final class GenealogyPeople {

  public const BUNDLE = 'gs_wv_person';
  public const ENDPOINT = '/app/genealogy-people.json';
  public const CACHE_TAG = 'gs_web_app:genealogy_people';
  public const INITIALIZED = 'gs_web_app.genealogy_initialized';

  public const FIELDS = [
    'otherNames' => 'field_wvp_other_names',
    'meaning' => 'field_wvp_meaning',
    'line' => 'field_wvp_line',
    'position' => 'field_wvp_position',
    'father' => 'field_wvp_father',
    'mother' => 'field_wvp_mother',
    'spouses' => 'field_wvp_spouses',
    'children' => 'field_wvp_children',
    'era' => 'field_wvp_era',
    'role' => 'field_wvp_role',
    'summary' => 'field_wvp_summary',
    'events' => 'field_wvp_events',
    'references' => 'field_wvp_references',
    'lessons' => 'field_wvp_lessons',
    'prophecy' => 'field_wvp_prophecy',
    'disputed' => 'field_wvp_disputed',
    'confidence' => 'field_wvp_confidence',
  ];

  public function __construct(
    private readonly EntityTypeManagerInterface $etm,
    private readonly Connection $db,
    private readonly CacheBackendInterface $cache,
    private readonly ModuleExtensionList $modules,
  ) {}

  public static function seedFile(string $modulePath): string {
    return $modulePath . '/seed/genealogy/people.json';
  }

  public function seed(): array {
    $file = DRUPAL_ROOT . '/' . self::seedFile($this->modules->getPath('gs_web_app'));
    $doc = is_file($file) ? json_decode((string) file_get_contents($file), TRUE) : NULL;
    return is_array($doc) ? $doc + ['people' => []] : ['people' => []];
  }

  /**
   * Follows "same person as" links to the shared record.
   */
  public static function canon(string $id, array $see): string {
    $guard = 0;
    while (!empty($see[$id]) && $guard++ < 5) {
      $id = $see[$id];
    }
    return $id;
  }

  public function build(): array {
    // Use a new key so cached fallback data from the previous logic is rebuilt.
    $cid = self::CACHE_TAG . ':v2';
    if ($cached = $this->cache->get($cid)) {
      return $cached->data;
    }
    $data = $this->fromContent() ?? $this->fromSeed();
    $this->cache->set($cid, $data, CacheBackendInterface::CACHE_PERMANENT, [self::CACHE_TAG, 'node_list:' . self::BUNDLE]);
    return $data;
  }

  private function fromContent(): ?array {
    if (!$this->etm->getStorage('node_type')->load(self::BUNDLE) || !$this->db->schema()->tableExists('node__field_wvp_id')) {
      return NULL;
    }
    $nodes = $this->etm->getStorage('node');
    $ids = $nodes->getQuery()->accessCheck(FALSE)
      ->condition('type', self::BUNDLE)->condition('status', 1)->execute();
    $initialized = (bool) $ids
      || \Drupal::state()->get(self::INITIALIZED, FALSE)
      || $this->hasImportRecords();
    if (!$initialized) {
      $initialized = (bool) $nodes->getQuery()->accessCheck(FALSE)
        ->condition('type', self::BUNDLE)->range(0, 1)->execute();
    }
    if (!$initialized) {
      return NULL;
    }
    if (!\Drupal::state()->get(self::INITIALIZED, FALSE)) {
      \Drupal::state()->set(self::INITIALIZED, TRUE);
    }
    $rows = [];
    foreach ($this->etm->getStorage('node')->loadMultiple($ids) as $node) {
      if (!$node->hasField('field_wvp_id')) {
        continue;
      }
      $id = trim((string) $node->get('field_wvp_id')->value);
      if ($id === '') {
        continue;
      }
      $p = ['id' => $id, 'name' => (string) $node->label(), 'nid' => (int) $node->id()];
      $see = $node->hasField('field_wvp_see') ? trim((string) $node->get('field_wvp_see')->value) : '';
      if ($see !== '') {
        $p['see'] = $see;
      }
      foreach (self::FIELDS as $key => $field) {
        $v = $node->hasField($field) ? trim((string) $node->get($field)->value) : '';
        if ($v !== '') {
          $p[$key] = $v;
        }
      }
      $slots = $node->hasField('field_wvp_slots') ? (string) $node->get('field_wvp_slots')->value : '';
      $weight = $node->hasField('field_wvp_weight') ? $node->get('field_wvp_weight')->value : NULL;
      $rows[] = [$weight === NULL ? PHP_INT_MAX : (int) $weight, (int) $node->id(), $p, $slots];
    }
    usort($rows, static fn ($a, $b) => [$a[0], $a[1]] <=> [$b[0], $b[1]]);
    $people = [];
    $see = [];
    $slotMap = [];
    foreach ($rows as [, , $p, $slots]) {
      if (isset($people[$p['id']])) {
        continue;
      }
      $people[$p['id']] = $p;
      if (!empty($p['see'])) {
        $see[$p['id']] = $p['see'];
      }
      foreach (preg_split('/\R/', $slots) ?: [] as $slot) {
        $slot = trim($slot);
        if ($slot !== '' && !isset($slotMap[$slot])) {
          $slotMap[$slot] = $p['id'];
        }
      }
    }
    $tree = ['matthew' => [], 'luke' => [], 'mary' => NULL, 'notes' => new \stdClass()];
    $notes = [];
    foreach (['matthew' => 41, 'luke' => 77] as $line => $count) {
      for ($n = 1; $n <= $count; $n++) {
        $slot = $line . ':' . $n;
        $tree[$line][] = isset($slotMap[$slot]) ? self::canon($slotMap[$slot], $see) : NULL;
      }
    }
    if (isset($slotMap['mary'])) {
      $tree['mary'] = self::canon($slotMap['mary'], $see);
    }
    foreach ($slotMap as $slot => $pid) {
      if (preg_match('/^(matthew|luke):(\d+):(.+)$/', $slot, $m)) {
        $notes[$m[1] . ':' . (int) $m[2]][] = ['label' => trim($m[3]), 'id' => self::canon($pid, $see)];
      }
    }
    if ($notes) {
      $tree['notes'] = $notes;
    }
    return ['schema' => 1, 'source' => 'cms', 'people' => $people, 'tree' => $tree];
  }

  private function hasImportRecords(): bool {
    return !empty(\Drupal::keyValue('gs_web_app.genealogy_seeded')->getAll());
  }

  private function fromSeed(): array {
    $seed = $this->seed();
    $people = [];
    $see = [];
    foreach ($seed['people'] as $p) {
      unset($p['slots'], $p['order']);
      $people[$p['id']] = $p;
      if (!empty($p['see'])) {
        $see[$p['id']] = $p['see'];
      }
    }
    $tree = $seed['tree'] ?? ['matthew' => [], 'luke' => [], 'mary' => NULL, 'notes' => []];
    return ['schema' => 1, 'source' => 'fallback', 'people' => $people, 'tree' => $tree];
  }

}
