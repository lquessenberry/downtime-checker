<?php

declare(strict_types=1);

namespace Drupal\gs_core\Controller;

use Drupal\Core\Access\AccessResult;
use Drupal\Core\Cache\CacheableJsonResponse;
use Drupal\Core\Cache\CacheableMetadata;
use Drupal\Core\Controller\ControllerBase;
use Drupal\Core\Entity\ContentEntityInterface;
use Drupal\Core\Session\AccountInterface;
use Drupal\gs_core\EditorContext;
use Symfony\Component\DependencyInjection\ContainerInterface;
use Symfony\Component\HttpFoundation\Request;

/**
 * A short summary of a referenced item for the edit-form summary cards.
 *
 * GET /admin/gs/ref/{type}/{id}?for=<field>&host=node.<bundle>
 * Returns label, status, icon, a few plain-language lines, and "fill": values
 * for empty fields on the host form (a provider's license, a group's plan).
 */
final class ReferenceSummaryController extends ControllerBase {

  public function __construct(private readonly EditorContext $context) {}

  public static function create(ContainerInterface $container): static {
    return new static($container->get('gs_core.editor_context'));
  }

  /**
   * Access: the referenced item must be viewable and the user an editor.
   */
  public function access(string $type, string $id, AccountInterface $account): AccessResult {
    if (!in_array($type, ['node', 'taxonomy_term'], TRUE) || !ctype_digit($id)) {
      return AccessResult::forbidden();
    }
    $entity = $this->entityTypeManager()->getStorage($type)->load((int) $id);
    return AccessResult::allowedIfHasPermission($account, 'access content overview')
      ->andIf($entity ? $entity->access('view', $account, TRUE) : AccessResult::forbidden())
      ->addCacheableDependency($entity);
  }

  /**
   * The summary JSON.
   */
  public function summary(string $type, string $id, Request $request): CacheableJsonResponse {
    /** @var \Drupal\Core\Entity\ContentEntityInterface $e */
    $e = $this->entityTypeManager()->getStorage($type)->load((int) $id);
    $host = (string) $request->query->get('host', '');
    $lines = [];
    $fill = [];
    $icon = NULL;
    $cache = (new CacheableMetadata())->addCacheableDependency($e)->addCacheContexts(['url.query_args:host']);
    $line = function (string $label, ?string $value) use (&$lines): void {
      if ($value !== NULL && $value !== '') {
        $lines[] = ['label' => $label, 'value' => $value];
      }
    };
    $ref = function (string $field) use ($e, $cache): ?ContentEntityInterface {
      $r = $e->hasField($field) ? $e->get($field)->entity : NULL;
      if ($r) {
        $cache->addCacheableDependency($r);
      }
      return $r;
    };
    $status = $e->hasField('field_status') ? $e->get('field_status')->value : NULL;

    switch ($e->bundle()) {
      case 'gs_provider':
        $line((string) $this->t('Kind'), $this->listLabel($e, 'field_provider_kind'));
        $license = $ref('field_license');
        $line((string) $this->t('License'), $license?->label() ?? $e->get('field_terms')->value);
        if ($e->get('field_is_designator')->value) {
          $line((string) $this->t('Designator'), $e->get('field_legal_status')->value ?: (string) $this->t('Yes'));
        }
        $icon = $this->mediaUrl($ref('field_icon'));
        if ($host === 'node.gs_data_source') {
          $fill['field_license'] = $license ? ['label' => $license->label(), 'id' => $license->id()] : NULL;
          $fill['field_license_note'] = $e->get('field_terms')->value;
        }
        break;

      case 'gs_data_source':
        $provider = $ref('field_provider');
        $license = $ref('field_license');
        $line((string) $this->t('Provider'), $provider?->label());
        $line((string) $this->t('License'), $this->licenseText($license) ?? $e->get('field_license_note')->value);
        $line((string) $this->t('Access'), $this->listLabel($e, 'field_access_mode'));
        $cadence = (int) $e->get('field_cadence_seconds')->value;
        if ($cadence > 0) {
          $line((string) $this->t('Polls every'), $cadence >= 3600 ? round($cadence / 3600, 1) . ' h' : round($cadence / 60) . ' min');
        }
        $icon = $this->mediaUrl($ref('field_favicon'));
        if ($host === 'node.gs_layer') {
          $fill['field_credit'] = $this->context->creditFor([$e]);
        }
        break;

      case 'gs_layer':
        $line((string) $this->t('Group'), $ref('field_layer_group')?->label());
        $line((string) $this->t('Kind'), $this->listLabel($e, 'field_layer_kind'));
        $line((string) $this->t('Credit'), $e->get('field_credit')->value);
        $line((string) $this->t('Minimum plan'), $ref('field_min_tier')?->label() ?? (string) $this->t('Free'));
        $icon = $this->mediaUrl($ref('field_marker_icon'));
        break;

      case 'gs_simulator':
        $line((string) $this->t('Mode'), $this->listLabel($e, 'field_hazard_mode'));
        $line((string) $this->t('About'), $e->get('field_sim_class')->value);
        break;

      case 'gs_pin':
        $line((string) $this->t('Type'), $this->listLabel($e, 'field_pin_type'));
        $line((string) $this->t('When'), $e->get('field_date_label')->value);
        $line((string) $this->t('Where'), $e->get('field_place')->value);
        break;

      case 'gs_layer_group':
        $line((string) $this->t('Icon set'), $e->get('field_icon_key')->value);
        $tier = $ref('field_min_tier');
        $line((string) $this->t('Minimum plan'), $tier?->label());
        if ($host === 'node.gs_layer') {
          $fill['field_icon_key'] = $e->get('field_icon_key')->value;
          $fill['field_min_tier'] = $tier ? ['id' => $tier->id()] : NULL;
        }
        break;

      case 'gs_plan_tier':
        $line((string) $this->t('Unlocks'), strip_tags((string) $e->get('description')->value));
        break;

      case 'gs_license':
        $line((string) $this->t('Commercial use'), $e->get('field_commercial_use')->value ? (string) $this->t('Allowed (ads and partner API OK)') : (string) $this->t('Not allowed: keep layers using it on a paid plan'));
        break;
    }
    $data = [
      'id' => (int) $e->id(),
      'label' => $e->label(),
      'bundle' => $e->bundle(),
      'status' => $status ? $this->listLabel($e, 'field_status') : NULL,
      'retired' => $status === 'retired',
      'edit' => $e->toUrl('edit-form')->toString(),
      'icon' => $icon,
      'lines' => $lines,
      'fill' => array_filter($fill, static fn ($v) => $v !== NULL && $v !== ''),
    ];
    return (new CacheableJsonResponse($data))->addCacheableDependency($cache);
  }

  private function listLabel(ContentEntityInterface $e, string $field): ?string {
    if (!$e->hasField($field) || $e->get($field)->isEmpty()) {
      return NULL;
    }
    $value = $e->get($field)->value;
    $allowed = $e->getFieldDefinition($field)->getSetting('allowed_values') ?? [];
    return (string) ($allowed[$value] ?? $value);
  }

  private function licenseText(?ContentEntityInterface $license): ?string {
    if (!$license) {
      return NULL;
    }
    $commercial = $license->get('field_commercial_use')->value;
    return $license->label() . ($commercial === NULL ? '' : ($commercial ? ' · commercial use OK' : ' · non-commercial'));
  }

  private function mediaUrl(?ContentEntityInterface $media): ?string {
    if (!$media || !$media->hasField('field_media_image') || !($file = $media->get('field_media_image')->entity)) {
      return NULL;
    }
    return \Drupal::service('file_url_generator')->generateString($file->getFileUri());
  }

}
