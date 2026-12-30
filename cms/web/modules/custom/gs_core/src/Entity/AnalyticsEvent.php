<?php

declare(strict_types=1);

namespace Drupal\gs_core\Entity;

use Drupal\Core\Entity\Attribute\ContentEntityType;
use Drupal\Core\Entity\ContentEntityBase;
use Drupal\Core\Entity\EntityTypeInterface;
use Drupal\Core\Field\BaseFieldDefinition;
use Drupal\Core\StringTranslation\TranslatableMarkup;

/**
 * First-party, privacy-safe analytics event.
 *
 * Written in batches from edge logs (never per page view through Drupal).
 * There is no IP field on purpose: the edge turns the IP into a daily-salted
 * session hash and a coarse country code, then drops it.
 */
#[ContentEntityType(
  id: 'gs_analytics_event',
  label: new TranslatableMarkup('Analytics event'),
  label_collection: new TranslatableMarkup('Analytics events'),
  handlers: [
    'views_data' => 'Drupal\views\EntityViewsData',
  ],
  base_table: 'gs_analytics_event',
  admin_permission: 'administer gs analytics',
  entity_keys: [
    'id' => 'id',
    'uuid' => 'uuid',
  ],
)]
final class AnalyticsEvent extends ContentEntityBase {

  /**
   * {@inheritdoc}
   */
  public static function baseFieldDefinitions(EntityTypeInterface $entity_type): array {
    $fields = parent::baseFieldDefinitions($entity_type);
    $string = static function (string $label, int $max = 128): BaseFieldDefinition {
      return BaseFieldDefinition::create('string')
        ->setLabel(new TranslatableMarkup($label))
        ->setSetting('max_length', $max);
    };
    $fields['created'] = BaseFieldDefinition::create('created')
      ->setLabel(new TranslatableMarkup('When'));
    $fields['session_hash'] = $string('Session hash (daily salt, not reversible)', 32);
    $fields['event_type'] = $string('Event type', 32)->setRequired(TRUE);
    $fields['path'] = $string('Path', 255);
    $fields['layer_key'] = $string('Layer key', 128);
    $fields['simulator_key'] = $string('Simulator key', 128);
    $fields['search_term'] = $string('Search term (trimmed)', 128);
    $fields['referrer_host'] = $string('Referrer host', 128);
    $fields['utm_source'] = $string('UTM source', 64);
    $fields['utm_medium'] = $string('UTM medium', 64);
    $fields['utm_campaign'] = $string('UTM campaign', 64);
    $fields['country_code'] = $string('Country (ISO 3166-1 alpha-2)', 2);
    $fields['device_class'] = $string('Device class', 16);
    $fields['app_surface'] = $string('Surface (web, android, ios, carplay, android_auto)', 16);
    $fields['duration_ms'] = BaseFieldDefinition::create('integer')
      ->setLabel(new TranslatableMarkup('Duration (ms)'))
      ->setSetting('unsigned', TRUE);
    return $fields;
  }

}
