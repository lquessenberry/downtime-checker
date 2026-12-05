<?php

declare(strict_types=1);

namespace Drupal\gs_persona\Controller;

use Drupal\Core\Controller\ControllerBase;
use Drupal\Core\Url;
use Drupal\gs_persona\Coverage;
use Symfony\Component\DependencyInjection\ContainerInterface;

/**
 * Admin report: personas with little tagged content, and what each is missing.
 */
final class CoverageController extends ControllerBase {

  public function __construct(private readonly Coverage $coverage) {}

  public static function create(ContainerInterface $container): static {
    return new static($container->get('gs_persona.coverage'));
  }

  public function page(): array {
    $rows = $this->coverage->report();
    $header = [$this->t('Persona'), $this->t('Priority'), $this->t('Status')];
    foreach (Coverage::GROUPS as $g) {
      $header[] = $g['label'];
    }
    $header[] = $this->t('Layers linked');
    $header[] = $this->t('Coverage');
    $body = [];
    $gaps = 0;
    foreach ($rows as $r) {
      $gaps += $r['is_gap'] ? 1 : 0;
      $cells = [
        [
          'data' => [
            '#type' => 'link',
            '#title' => $r['title'],
            '#url' => Url::fromRoute('entity.node.edit_form', ['node' => $r['nid']]),
            '#suffix' => '<br><small>' . htmlspecialchars($r['archetype'], ENT_QUOTES) . '</small>',
          ],
        ],
        ucfirst($r['priority']),
        ucfirst($r['status']),
      ];
      foreach (array_keys(Coverage::GROUPS) as $key) {
        $n = $r['counts'][$key];
        $cells[] = $n > 0 ? [
          'data' => ['#type' => 'link', '#title' => (string) $n, '#url' => Url::fromUri('internal:/admin/content/personas/' . $r['nid'] . '/content')],
        ] : '0';
      }
      $cells[] = (string) $r['layers_linked'];
      $cells[] = $r['is_gap'] ? $this->t('Gap: @why', ['@why' => implode('; ', $r['gaps'])]) : $this->t('Covered');
      $body[] = ['data' => $cells, 'class' => [$r['is_gap'] ? 'gs-persona-gap' : 'gs-persona-ok']];
    }
    return [
      'intro' => ['#markup' => '<p>' . $this->t('Personas with the least tagged content come first. Content here means landing pages, wiki and help pages, campaigns and calendar items. Funnel, CRM and layer tags are shown for context. Thresholds are in the <code>gs_persona.settings</code> config.') . '</p>'],
      'summary' => ['#markup' => '<p><strong>' . $this->t('@gaps of @total personas have a gap.', ['@gaps' => $gaps, '@total' => count($rows)]) . '</strong></p>'],
      'table' => [
        '#type' => 'table',
        '#header' => $header,
        '#rows' => $body,
        '#empty' => $this->t('No personas yet. Run drush gs:persona:seed.'),
        '#attributes' => ['class' => ['gs-persona-coverage']],
      ],
      '#cache' => ['tags' => ['node_list'], 'contexts' => ['user.permissions']],
    ];
  }

}
