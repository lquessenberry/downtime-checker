<?php

declare(strict_types=1);

namespace Drupal\gs_persona;

use Drupal\Core\Config\ConfigFactoryInterface;
use Drupal\Core\Database\Connection;
use Drupal\Core\Entity\EntityTypeManagerInterface;

/**
 * Persona coverage: how much content is tagged to each persona, and the gaps.
 */
class Coverage {

  /**
   * Column => bundles. "Content" columns count toward the gap threshold.
   */
  public const GROUPS = [
    'landings' => ['label' => 'Landings', 'bundles' => ['gs_landing_page'], 'content' => TRUE],
    'wiki_help' => ['label' => 'Wiki and help', 'bundles' => ['gs_wiki_page', 'gs_kb_article'], 'content' => TRUE],
    'campaigns' => ['label' => 'Campaigns and calendar', 'bundles' => ['gs_campaign', 'gs_content_item'], 'content' => TRUE],
    'funnel' => ['label' => 'Forms and ABM lists', 'bundles' => ['gs_inbound_form', 'gs_abm_list'], 'content' => FALSE],
    'crm' => ['label' => 'CRM records', 'bundles' => ['gs_contact', 'gs_organization', 'gs_opportunity'], 'content' => FALSE],
    'layers' => ['label' => 'Layers tagged', 'bundles' => ['gs_layer'], 'content' => FALSE],
  ];

  public function __construct(
    protected EntityTypeManagerInterface $etm,
    protected Connection $db,
    protected ConfigFactoryInterface $config,
  ) {}

  /**
   * Pure computation, so it can be unit-tested without a database.
   *
   * @param array<int, array<string, mixed>> $personas
   *   Rows with nid, title, archetype, priority, status, layers_linked.
   * @param array<int, array<string, int>> $tags
   *   persona nid => bundle => number of tagged nodes.
   * @param array<string, int> $min
   *   min_content, min_landings, min_wiki_help.
   *
   * @return array<int, array<string, mixed>>
   *   Rows (fewest content first), each with counts, content total, gaps and
   *   is_gap.
   */
  public static function compute(array $personas, array $tags, array $min): array {
    $rows = [];
    foreach ($personas as $p) {
      $nid = (int) $p['nid'];
      $counts = [];
      $content = 0;
      foreach (self::GROUPS as $key => $g) {
        $n = 0;
        foreach ($g['bundles'] as $b) {
          $n += (int) ($tags[$nid][$b] ?? 0);
        }
        $counts[$key] = $n;
        if ($g['content']) {
          $content += $n;
        }
      }
      $gaps = [];
      if ($content < (int) ($min['min_content'] ?? 3)) {
        $gaps[] = sprintf('Only %d tagged content item%s', $content, $content === 1 ? '' : 's');
      }
      if ($counts['landings'] < (int) ($min['min_landings'] ?? 1)) {
        $gaps[] = 'No landing page';
      }
      if ($counts['wiki_help'] < (int) ($min['min_wiki_help'] ?? 1)) {
        $gaps[] = 'No wiki or help page';
      }
      $rows[] = $p + ['counts' => $counts, 'content_total' => $content, 'gaps' => $gaps, 'is_gap' => (bool) $gaps];
    }
    usort($rows, static fn(array $a, array $b): int => [$a['content_total'], (int) ($a['weight'] ?? 0), $a['title']] <=> [$b['content_total'], (int) ($b['weight'] ?? 0), $b['title']]);
    return $rows;
  }

  /**
   * The live report.
   *
   * @return array<int, array<string, mixed>>
   */
  public function report(): array {
    $personas = [];
    foreach ($this->etm->getStorage('node')->loadByProperties(['type' => 'gs_persona']) as $n) {
      $personas[] = [
        'nid' => (int) $n->id(),
        'title' => (string) $n->label(),
        'archetype' => (string) $n->get('field_archetype')->value,
        'priority' => (string) $n->get('field_persona_priority')->value,
        'status' => (string) $n->get('field_validation_status')->value,
        'weight' => (int) $n->get('field_weight')->value,
        'layers_linked' => count($n->get('field_layers')->getValue()),
        'landings_linked' => count($n->get('field_persona_landings')->getValue()),
      ];
    }
    $tags = [];
    $q = $this->db->query('SELECT t.field_personas_target_id AS pid, t.bundle, COUNT(DISTINCT t.entity_id) AS n FROM {node__field_personas} t INNER JOIN {node_field_data} d ON d.nid = t.entity_id AND d.langcode = t.langcode WHERE t.deleted = 0 GROUP BY t.field_personas_target_id, t.bundle');
    foreach ($q as $r) {
      $tags[(int) $r->pid][(string) $r->bundle] = (int) $r->n;
    }
    $cfg = $this->config->get('gs_persona.settings');
    return self::compute($personas, $tags, [
      'min_content' => (int) $cfg->get('min_content'),
      'min_landings' => (int) $cfg->get('min_landings'),
      'min_wiki_help' => (int) $cfg->get('min_wiki_help'),
    ]);
  }

}
