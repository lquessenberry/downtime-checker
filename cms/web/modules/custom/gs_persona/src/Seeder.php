<?php

declare(strict_types=1);

namespace Drupal\gs_persona;

use Drupal\Core\Entity\EntityTypeManagerInterface;
use Psr\Log\LoggerInterface;

/**
 * Seeds the hypothesis personas and tags existing content. Add-only.
 *
 * - A persona that already exists (same machine name) is never rewritten, so
 *   editor changes and a "Validated" status stay.
 * - Tagging only adds a persona to a node's tag field; it never removes one.
 * - Anything the seed names that is not on this site yet (for example a
 *   landing that ships in a later release) is skipped and reported, and a
 *   later run picks it up.
 */
class Seeder {

  /**
   * Seed file keys that become one text_long field each (list => lines).
   */
  public const LIST_FIELDS = [
    'goals' => 'field_persona_goals',
    'pains' => 'field_persona_pains',
    'jobs' => 'field_persona_jobs',
    'triggers' => 'field_persona_triggers',
    'features' => 'field_persona_features',
    'gaps' => 'field_persona_gaps',
    'content_ideas' => 'field_persona_content_ideas',
    'channels' => 'field_persona_channels',
    'objections' => 'field_persona_objections',
  ];

  public function __construct(
    protected EntityTypeManagerInterface $etm,
    protected LoggerInterface $logger,
  ) {}

  /**
   * Reads the seed file.
   *
   * @return array<int, array<string, mixed>>
   */
  public static function items(?string $file = NULL): array {
    $file ??= dirname(__DIR__) . '/seed/personas.json';
    $data = json_decode((string) file_get_contents($file), TRUE);
    return is_array($data['items'] ?? NULL) ? $data['items'] : [];
  }

  /**
   * One text_long value from a list: a line each.
   */
  public static function lines(array $list): string {
    return implode("\n", array_map('strval', $list));
  }

  /**
   * Splits a "problem :: solution" line.
   *
   * @return array{0: string, 1: string}
   */
  public static function splitPain(string $line): array {
    $parts = explode('::', $line, 2);
    return [trim($parts[0]), trim($parts[1] ?? '')];
  }

  /**
   * Creates missing personas and tags existing content.
   *
   * @param bool $relink
   *   Also add seed layers and landings that are missing on existing personas
   *   (adds only; an editor's extra links stay, removed ones come back).
   *
   * @return array<string, mixed>
   *   Counts and skipped references.
   */
  public function seed(bool $relink = FALSE, ?array $items = NULL): array {
    $items ??= self::items();
    $out = ['created' => 0, 'existing' => 0, 'relinked' => 0, 'tagged' => 0, 'already_tagged' => 0, 'skipped' => []];
    $nodes = $this->etm->getStorage('node');
    foreach ($items as $p) {
      $id = (string) $p['id'];
      $found = $nodes->loadByProperties(['type' => 'gs_persona', 'field_machine_name' => $id]);
      $node = $found ? reset($found) : NULL;
      if ($node) {
        $out['existing']++;
        if ($relink && $this->addRefs($node, $p, $out)) {
          $node->setNewRevision(TRUE);
          $node->setRevisionLogMessage('Seed: added missing layer and landing links.');
          $node->save();
          $out['relinked']++;
        }
        continue;
      }
      $node = $nodes->create([
        'type' => 'gs_persona',
        'title' => (string) $p['name'],
        'uid' => 1,
        'status' => 1,
        'field_machine_name' => $id,
        'field_archetype' => (string) $p['archetype'],
        'field_summary' => (string) ($p['summary'] ?? ''),
        'field_persona_context' => (string) ($p['context'] ?? ''),
        'field_persona_tier_note' => (string) ($p['tier_note'] ?? ''),
        'field_persona_priority' => (string) ($p['priority'] ?? 'secondary'),
        'field_industry' => (string) ($p['industry'] ?? ''),
        'field_weight' => (int) ($p['weight'] ?? 0),
        // Every seeded persona is a hypothesis until evidence is noted.
        'field_validation_status' => 'hypothesis',
      ]);
      foreach (self::LIST_FIELDS as $key => $field) {
        $node->set($field, self::lines((array) ($p[$key] ?? [])));
      }
      $node->set('field_persona_tiers', $this->termIds((array) ($p['tiers'] ?? []), $out));
      $this->addRefs($node, $p, $out);
      $node->setNewRevision(TRUE);
      $node->setRevisionLogMessage('Seeded hypothesis persona.');
      $node->save();
      $out['created']++;
    }
    $this->tag($items, $out);
    $this->logger->notice('Persona seed: @s', ['@s' => json_encode($out)]);
    return $out;
  }

  /**
   * Adds seed layers and landings the persona lacks. TRUE when it changed.
   */
  protected function addRefs($node, array $p, array &$out): bool {
    $changed = FALSE;
    $sets = [
      'field_layers' => $this->idsByMachine('gs_layer', (array) ($p['layers'] ?? []), 'layer', $out),
      'field_persona_landings' => $this->idsByMachine('gs_landing_page', (array) ($p['landings'] ?? []), 'landing', $out),
    ];
    foreach ($sets as $field => $ids) {
      $have = array_column($node->get($field)->getValue(), 'target_id');
      $add = array_values(array_diff($ids, $have));
      if ($add) {
        foreach ($add as $nid) {
          $node->get($field)->appendItem(['target_id' => $nid]);
        }
        $changed = TRUE;
      }
    }
    return $changed;
  }

  /**
   * Node ids by machine name (missing ones are skipped and reported).
   *
   * @return int[]
   */
  protected function idsByMachine(string $bundle, array $keys, string $kind, array &$out): array {
    if (!$keys) {
      return [];
    }
    $nodes = $this->etm->getStorage('node')->loadByProperties(['type' => $bundle, 'field_machine_name' => array_values($keys)]);
    $map = [];
    foreach ($nodes as $n) {
      $map[(string) $n->get('field_machine_name')->value] = (int) $n->id();
    }
    $ids = [];
    foreach ($keys as $k) {
      if (isset($map[$k])) {
        $ids[] = $map[$k];
      }
      else {
        $out['skipped'][$kind . ':' . $k] = TRUE;
      }
    }
    return $ids;
  }

  /**
   * Plan tier term ids by machine name.
   *
   * @return int[]
   */
  protected function termIds(array $keys, array &$out): array {
    $terms = $this->etm->getStorage('taxonomy_term')->loadByProperties(['vid' => 'gs_plan_tier']);
    $map = [];
    foreach ($terms as $t) {
      $map[(string) $t->get('field_machine_name')->value] = (int) $t->id();
    }
    $ids = [];
    foreach ($keys as $k) {
      if (isset($map[$k])) {
        $ids[] = $map[$k];
      }
      else {
        $out['skipped']['tier:' . $k] = TRUE;
      }
    }
    return $ids;
  }

  /**
   * Adds the persona tag to the landings, help articles and wiki pages the
   * seed names. Tagging saves the node without a new revision and changes
   * nothing else on it.
   */
  protected function tag(array $items, array &$out): void {
    $nodes = $this->etm->getStorage('node');
    $persona = [];
    foreach ($nodes->loadByProperties(['type' => 'gs_persona']) as $n) {
      $persona[(string) $n->get('field_machine_name')->value] = (int) $n->id();
    }
    $plan = [];
    foreach ($items as $p) {
      $pid = $persona[(string) $p['id']] ?? NULL;
      if (!$pid) {
        continue;
      }
      foreach (['tag_landings' => 'gs_landing_page', 'tag_kb' => 'gs_kb_article', 'tag_wiki' => 'gs_wiki_page'] as $key => $bundle) {
        foreach ((array) ($p[$key] ?? []) as $machine) {
          $plan[$bundle][$machine][] = $pid;
        }
      }
    }
    foreach ($plan as $bundle => $byMachine) {
      $found = $nodes->loadByProperties(['type' => $bundle, 'field_machine_name' => array_keys($byMachine)]);
      $have = [];
      foreach ($found as $n) {
        $have[(string) $n->get('field_machine_name')->value] = $n;
      }
      foreach ($byMachine as $machine => $pids) {
        if (!isset($have[$machine])) {
          $out['skipped'][$bundle . ':' . $machine] = TRUE;
          continue;
        }
        $n = $have[$machine];
        $cur = array_column($n->get('field_personas')->getValue(), 'target_id');
        $add = array_values(array_diff($pids, $cur));
        if (!$add) {
          $out['already_tagged']++;
          continue;
        }
        foreach ($add as $pid) {
          $n->get('field_personas')->appendItem(['target_id' => $pid]);
        }
        $n->setNewRevision(FALSE);
        $n->save();
        $out['tagged'] += count($add);
      }
    }
    $out['skipped'] = array_keys($out['skipped']);
  }

}
