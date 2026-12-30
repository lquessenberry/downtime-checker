<?php

declare(strict_types=1);

namespace Drupal\gs_ma;

use Drupal\Core\Site\Settings;
use Drupal\gs_ma\Engine\Automation;
use Drupal\gs_ma\Engine\Flag;
use Drupal\gs_ma\Engine\Sql;
use Psr\Log\LoggerInterface;

/**
 * Builds the engine. Dry run stays on unless GS_RESEND_DRY_RUN is explicitly off.
 * Live transport is never attached here: Drupal mail still goes through
 * gs_funnel ResendSender, which itself refuses to send in dry run.
 */
final class EngineFactory {

  public static function create(Sql $sql, LoggerInterface $logger): Automation {
    $engine = new Automation($sql, Settings::getHashSalt() . 'gs_ma', Flag::resendDryRun(), NULL);
    try {
      $engine->installAndSeed();
    }
    catch (\Throwable $e) {
      $logger->error('gs_ma seed failed: @m', ['@m' => $e->getMessage()]);
    }
    return $engine;
  }

}
