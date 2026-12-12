<?php

declare(strict_types=1);

namespace Drupal\gs_funnel;

use Drupal\Core\Config\ConfigFactoryInterface;
use Drupal\gs_funnel\Mail\ResendSender;
use Drupal\gs_funnel\Mail\WelcomeComposer;
use Psr\Log\LoggerInterface;

final class WelcomeProcessorFactory {

  public static function create(
    LeadRepositoryInterface $repo,
    CrmBridge $crm,
    WelcomeComposer $composer,
    ResendSender $sender,
    LoggerInterface $logger,
    ConfigFactoryInterface $config,
    SiteUrls $urls,
  ): WelcomeProcessor {
    return new WelcomeProcessor(
      $repo,
      $crm,
      $composer,
      $sender,
      $logger,
      static fn (): array => (array) $config->get('gs_funnel.settings')->get(),
      static fn (): array => $urls->all(),
    );
  }

}
