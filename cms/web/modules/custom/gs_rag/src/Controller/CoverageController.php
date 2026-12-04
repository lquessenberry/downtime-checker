<?php

declare(strict_types=1);

namespace Drupal\gs_rag\Controller;

use Drupal\Core\Controller\ControllerBase;
use Drupal\Core\Database\Connection;
use Drupal\Core\Url;
use Drupal\gs_rag\RagExport;
use Drupal\gs_rag\RagPolicy;
use Symfony\Component\DependencyInjection\ContainerInterface;
use Symfony\Component\HttpFoundation\Request;

/**
 * /admin/reports/gs-rag: what the public index holds and why the rest is out.
 */
final class CoverageController extends ControllerBase {

  public function __construct(private readonly Connection $db) {}

  public static function create(ContainerInterface $container): static {
    return new static($container->get('database'));
  }

  public function page(Request $request): array {
    $db = $this->db;
    $inc = (int) $db->query("SELECT COUNT(*) FROM {gs_rag_decision} WHERE decision = 'include'")->fetchField();
    $exc = (int) $db->query("SELECT COUNT(*) FROM {gs_rag_decision} WHERE decision = 'exclude'")->fetchField();
    $chunks = (int) $db->query('SELECT COUNT(*) FROM {gs_rag_chunk}')->fetchField();
    $missing = (int) $db->query('SELECT COUNT(DISTINCT c.hash) FROM {gs_rag_chunk} c LEFT JOIN {gs_rag_vector} v ON v.hash = c.hash AND v.model = :m WHERE v.hash IS NULL', [':m' => RagExport::MODEL])->fetchField();
    $last = \Drupal::state()->get('gs_rag.last_build');
    // Bundles that were never looked at (default deny), counted straight from node.
    $seen = array_flip($db->query('SELECT DISTINCT bundle FROM {gs_rag_decision}')->fetchCol());
    $denied = [];
    foreach ($db->query("SELECT type, COUNT(*) AS n FROM {node_field_data} WHERE type LIKE 'gs\\_%' ESCAPE '\\' GROUP BY type ORDER BY type") as $r) {
      if (!isset($seen[$r->type]) && !in_array($r->type, RagPolicy::ALLOWED, TRUE)) {
        $denied[$r->type] = (int) $r->n;
      }
    }
    $cards = [
      ['In the index', $inc . ' items'], ['Chunks', (string) $chunks], ['Left out', (string) $exc],
      ['Missing vectors', (string) $missing], ['Rebuild pending', \Drupal::state()->get('gs_rag.pending') ? 'yes' : 'no'],
      ['Last build', $last ? sprintf('%d ms, %s MB', $last['ms'], $last['peak_mb']) : 'never'],
    ];
    $out = ['#attached' => ['library' => ['gs_rag/coverage']], '#cache' => ['max-age' => 0]];
    $out['note'] = ['#markup' => '<p class="gs-rag-note">Default deny: only the bundles on the allow-list are looked at. Each one must be published, viewable by an anonymous visitor through Drupal access checks, and pass the rules below. Retrieval only; nothing here writes answers.</p>'];
    $html = '<div class="gs-rag-cards">';
    foreach ($cards as [$k, $v]) {
      $html .= '<div class="gs-rag-card"><b>' . htmlspecialchars($v) . '</b><span>' . htmlspecialchars($k) . '</span></div>';
    }
    $out['cards'] = ['#markup' => \Drupal\Core\Render\Markup::create($html . '</div>')];

    $rows = [];
    foreach ($db->query('SELECT bundle, decision, reason, COUNT(*) AS n, SUM(chunks) AS c FROM {gs_rag_decision} GROUP BY bundle, decision, reason ORDER BY bundle, decision DESC, n DESC') as $r) {
      $url = Url::fromRoute('gs_rag.coverage', [], ['query' => ['bundle' => $r->bundle, 'reason' => $r->reason]]);
      $rows[] = [$r->bundle, $r->decision, ['data' => ['#markup' => '<span class="gs-rag-reason">' . htmlspecialchars($r->reason) . '</span>']], $r->n, (int) $r->c, ['data' => ['#type' => 'link', '#title' => 'list', '#url' => $url]]];
    }
    foreach ($denied as $b => $n) {
      $rows[] = [$b, 'exclude', ['data' => ['#markup' => '<span class="gs-rag-reason">bundle_not_allowed</span>']], $n, 0, ''];
    }
    $out['summary'] = ['#type' => 'table', '#caption' => 'Decisions by content type and rule',
      '#header' => ['Type', 'Decision', 'Rule', 'Items', 'Chunks', ''], '#rows' => $rows, '#empty' => 'No index yet. Run drush gs:rag:build.'];

    $f = array_filter(['bundle' => $request->query->get('bundle'), 'reason' => $request->query->get('reason'), 'decision' => $request->query->get('decision')]);
    $q = $db->select('gs_rag_decision', 'd')->fields('d', ['entity_id', 'bundle', 'label', 'decision', 'reason', 'chunks'])->orderBy('bundle')->orderBy('label')->range(0, 200);
    foreach ($f as $k => $v) {
      $q->condition($k, (string) $v);
    }
    $list = [];
    foreach ($q->execute() as $r) {
      $list[] = [$r->entity_id, $r->bundle, $r->label, $r->decision, $r->reason, $r->chunks];
    }
    $out['list'] = ['#type' => 'table', '#caption' => $f ? ('Items (' . http_build_query($f, '', ', ') . '; first 200)') : 'Items (first 200; click "list" above to filter)',
      '#header' => ['ID', 'Type', 'Title', 'Decision', 'Rule', 'Chunks'], '#rows' => $list, '#empty' => 'Nothing matches.'];
    return $out;
  }

}
