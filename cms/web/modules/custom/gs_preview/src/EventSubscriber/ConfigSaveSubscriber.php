<?php

declare(strict_types=1);

namespace Drupal\gs_preview\EventSubscriber;

use Drupal\Core\Config\ConfigCrudEvent;
use Drupal\Core\Config\ConfigEvents;
use Drupal\gs_preview\PreviewContext;
use Symfony\Component\EventDispatcher\EventSubscriberInterface;

/**
 * App settings kept in config (Nuke Simulator settings, licence text, ...)
 * bump the preview save counter too.
 */
final class ConfigSaveSubscriber implements EventSubscriberInterface {

  public function __construct(private readonly PreviewContext $context) {}

  public static function getSubscribedEvents(): array {
    return [ConfigEvents::SAVE => 'onSave', ConfigEvents::DELETE => 'onSave'];
  }

  public function onSave(ConfigCrudEvent $event): void {
    $name = $event->getConfig()->getName();
    if (preg_match('/^gs_(core|wiring|app_data)\./', $name)) {
      $this->context->bump();
    }
  }

}
