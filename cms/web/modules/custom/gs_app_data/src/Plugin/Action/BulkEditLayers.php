<?php

declare(strict_types=1);

namespace Drupal\gs_app_data\Plugin\Action;

use Drupal\Core\Action\ActionBase;
use Drupal\Core\Action\Attribute\Action;
use Drupal\Core\Plugin\ContainerFactoryPluginInterface;
use Drupal\Core\Session\AccountInterface;
use Drupal\Core\StringTranslation\TranslatableMarkup;
use Drupal\Core\TempStore\PrivateTempStoreFactory;
use Symfony\Component\DependencyInjection\ContainerInterface;

/**
 * Bulk action on the Layers list: move to a group, set live/static, counts, order.
 *
 * Like core's Delete action, it stores the chosen layers and sends the editor
 * to a form (LayersBulkForm) where they pick what to change.
 */
#[Action(
  id: 'gs_app_data_bulk_edit_layers',
  label: new TranslatableMarkup('Layers: move to a group or change live/static, counts, order'),
  confirm_form_route_name: 'gs_app_data.layers_bulk',
  type: 'node'
)]
final class BulkEditLayers extends ActionBase implements ContainerFactoryPluginInterface {

  public const STORE = 'gs_app_data_layers_bulk';

  public function __construct(array $configuration, $plugin_id, $plugin_definition, private readonly PrivateTempStoreFactory $tempStore, private readonly AccountInterface $currentUser) {
    parent::__construct($configuration, $plugin_id, $plugin_definition);
  }

  public static function create(ContainerInterface $container, array $configuration, $plugin_id, $plugin_definition): static {
    return new static($configuration, $plugin_id, $plugin_definition, $container->get('tempstore.private'), $container->get('current_user'));
  }

  public function executeMultiple(array $entities): void {
    $ids = [];
    foreach ($entities as $e) {
      if ($e->getEntityTypeId() === 'node' && $e->bundle() === 'gs_layer') {
        $ids[] = (int) $e->id();
      }
    }
    $this->tempStore->get(self::STORE)->set((string) $this->currentUser->id(), $ids);
  }

  public function execute($object = NULL): void {
    $this->executeMultiple([$object]);
  }

  public function access($object, ?AccountInterface $account = NULL, $return_as_object = FALSE) {
    return $object->access('update', $account, $return_as_object);
  }

}
