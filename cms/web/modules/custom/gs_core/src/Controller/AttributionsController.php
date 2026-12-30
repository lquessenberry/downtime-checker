<?php

declare(strict_types=1);

namespace Drupal\gs_core\Controller;

use Drupal\Component\Utility\Html;
use Drupal\Core\Controller\ControllerBase;
use Drupal\Core\Link;
use Drupal\Core\Url;
use Drupal\gs_core\Licence\LicenceRegistry;
use Symfony\Component\DependencyInjection\ContainerInterface;

/**
 * Public list of third-party sources and their licences.
 */
final class AttributionsController extends ControllerBase {

  public function __construct(private readonly LicenceRegistry $registry) {}

  public static function create(ContainerInterface $container): static {
    return new static($container->get('gs_core.licence_registry'));
  }

  public function page(): array {
    $set = $this->registry->build();
    $rows = [];
    foreach ($set['items'] as $item) {
      $link = $item['terms_url'] ?: $item['url'];
      $lic = Html::escape($item['licence_label']);
      if ($link) {
        $lic = '<a href="' . Html::escape($link) . '" rel="noreferrer" target="_blank">' . $lic . '</a>';
      }
      // Plain cells are escaped by the table theme; pre-escaping them
      // double-encodes apostrophes and ampersands in the page.
      $rows[] = [
        $item['source'],
        ['data' => ['#markup' => $lic]],
        $item['commercial_use'] ? $this->t('Yes') : $this->t('No / unconfirmed'),
        !empty($item['free_tier_only']) ? $this->t('Free tier only') : $this->t('All plans'),
        $item['attribution'],
      ];
    }
    return [
      '#cache' => ['tags' => ['node_list:gs_data_source', 'node_list:gs_basemap', 'taxonomy_term_list:gs_license'], 'max-age' => 300],
      'intro' => ['#markup' => '<p>' . Html::escape($set['intro']) . '</p><p>' . Link::fromTextAndUrl($this->t('Acknowledge these licences'), Url::fromRoute('gs_core.licence_acknowledge'))->toString() . ' · ' . $this->t('Set version @v.', ['@v' => $set['set_version']]) . '</p>'],
      'list' => [
        '#type' => 'table',
        '#header' => [$this->t('Source'), $this->t('Licence'), $this->t('Commercial use'), $this->t('Plans'), $this->t('Attribution')],
        '#rows' => $rows,
        '#attributes' => ['class' => ['gs-licence-table']],
      '#attached' => ['library' => ['gs_core/licence']],
        '#empty' => $this->t('No third-party sources are listed yet.'),
      ],
    ];
  }

}
