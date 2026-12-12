<?php

declare(strict_types=1);

namespace Drupal\gs_funnel\Mail;

use GuzzleHttp\ClientInterface;
use Psr\Log\LoggerInterface;

/**
 * Builds the sender from the environment on every container build.
 */
final class ResendSenderFactory {

  public static function create(LoggerInterface $logger, ClientInterface $http): ResendSender {
    return new ResendSender(ResendConfig::fromEnv(), $logger, $http);
  }

}
