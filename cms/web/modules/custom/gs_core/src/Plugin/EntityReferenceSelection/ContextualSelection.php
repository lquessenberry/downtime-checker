<?php

declare(strict_types=1);

namespace Drupal\gs_core\Plugin\EntityReferenceSelection;

use Drupal\Core\Entity\Attribute\EntityReferenceSelection;
use Drupal\Core\StringTranslation\TranslatableMarkup;
use Drupal\node\Plugin\EntityReferenceSelection\NodeSelection;

/**
 * Node references whose suggestions follow the Global Status content model.
 *
 * Only autocomplete suggestions are narrowed: existing references always stay
 * valid, so old content still saves.
 *  - Data sources: retired sources are not suggested.
 *  - Layers: the layer being edited and retired layers are not suggested.
 *  - Pins (simulator history boxes): only historical events.
 *  - Providers: designators are listed first.
 */
#[EntityReferenceSelection(
  id: 'gs_contextual',
  label: new TranslatableMarkup('Global Status contextual'),
  entity_types: ['node'],
  group: 'gs_contextual',
  weight: 5,
)]
class ContextualSelection extends NodeSelection {

  /**
   * TRUE while validating existing references (no narrowing).
   */
  protected bool $validating = FALSE;

  /**
   * {@inheritdoc}
   */
  protected function buildEntityQuery($match = NULL, $match_operator = 'CONTAINS') {
    $query = parent::buildEntityQuery($match, $match_operator);
    if ($this->validating) {
      return $query;
    }
    $bundles = array_keys($this->getConfiguration()['target_bundles'] ?? []);
    $host = $this->getConfiguration()['entity'] ?? NULL;
    if (array_intersect($bundles, ['gs_data_source', 'gs_layer'])) {
      $live = $query->orConditionGroup()
        ->notExists('field_status')
        ->condition('field_status', 'retired', '<>');
      $query->condition($live);
    }
    if (in_array('gs_layer', $bundles, TRUE) && $host && !$host->isNew() && $host->bundle() === 'gs_layer') {
      $query->condition('nid', $host->id(), '<>');
    }
    if ($bundles === ['gs_pin']) {
      $query->condition('field_pin_type', 'historical_event');
    }
    if ($bundles === ['gs_provider']) {
      $query->sort('field_is_designator', 'DESC');
    }
    return $query;
  }

  /**
   * {@inheritdoc}
   */
  public function validateReferenceableEntities(array $ids) {
    $this->validating = TRUE;
    try {
      return parent::validateReferenceableEntities($ids);
    }
    finally {
      $this->validating = FALSE;
    }
  }

}
