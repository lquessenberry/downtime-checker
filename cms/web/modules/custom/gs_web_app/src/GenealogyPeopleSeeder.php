<?php

declare(strict_types=1);

namespace Drupal\gs_web_app;

use Drupal\Core\Cache\Cache;

/**
 * Imports seed/genealogy/people.json into gs_wv_person nodes once.
 *
 * Every imported ID is remembered, so people editors change or delete are
 * never overwritten or brought back, and an interrupted import resumes.
 */
final class GenealogyPeopleSeeder {

  public static function run(): string {
    if (!ImportScope::wanted(ImportScope::BIBLE_HISTORY)) {
      return 'Genealogy content skipped on this domain site.';
    }
    $etm = \Drupal::entityTypeManager();
    if (!$etm->getStorage('node_type')->load(GenealogyPeople::BUNDLE)) {
      return 'Genealogy person content type is missing.';
    }
    $base = DRUPAL_ROOT . '/' . \Drupal::service('extension.list.module')->getPath('gs_web_app');
    $file = GenealogyPeople::seedFile($base);
    $doc = is_file($file) ? json_decode((string) file_get_contents($file), TRUE) : NULL;
    if (!is_array($doc) || empty($doc['people'])) {
      return 'Genealogy seed file is missing.';
    }
    $done = \Drupal::keyValue('gs_web_app.genealogy_seeded');
    $have = $done->getAll();
    $db = \Drupal::database();
    $existing = [];
    if ($db->schema()->tableExists('node__field_wvp_id')) {
      $existing = array_flip(array_map('strval', $db->select('node__field_wvp_id', 'k')->fields('k', ['entity_id', 'field_wvp_id_value'])->condition('k.bundle', GenealogyPeople::BUNDLE)->execute()->fetchAllKeyed()));
    }
    $nodes = $etm->getStorage('node');
    $count = 0;
    $batch = NULL;
    $n = 0;
    foreach ($doc['people'] as $i => $p) {
      $id = (string) $p['id'];
      if (isset($have[$id])) {
        continue;
      }
      $batch ??= $db->startTransaction();
      if (!isset($existing[$id])) {
        $values = [
          'type' => GenealogyPeople::BUNDLE, 'title' => mb_substr((string) $p['name'], 0, 255), 'uid' => 1, 'status' => 1, 'promote' => 0,
          'field_wvp_id' => $id,
          'field_wvp_weight' => (int) ($p['order'] ?? $i),
          'field_wvp_slots' => !empty($p['slots']) ? implode("\n", $p['slots']) : NULL,
        ];
        if (!empty($p['see'])) {
          $values['field_wvp_see'] = $p['see'];
        }
        foreach (GenealogyPeople::FIELDS as $key => $field) {
          if (isset($p[$key]) && $p[$key] !== '') {
            $values[$field] = $p[$key];
          }
        }
        $nodes->create($values)->save();
        $count++;
      }
      $done->set($id, TRUE);
      if (++$n % 40 === 0) {
        $batch = NULL;
        $nodes->resetCache();
        gc_collect_cycles();
      }
    }
    unset($batch);
    Cache::invalidateTags([GenealogyPeople::CACHE_TAG]);
    return "Genealogy: imported {$count} people.";
  }

}
