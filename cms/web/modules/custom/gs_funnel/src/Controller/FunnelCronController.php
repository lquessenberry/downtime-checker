<?php

declare(strict_types=1);

namespace Drupal\gs_funnel\Controller;

use Drupal\Core\Controller\ControllerBase;
use Drupal\gs_funnel\FunnelCronAuth;
use Drupal\gs_funnel\WelcomeProcessor;
use Symfony\Component\DependencyInjection\ContainerInterface;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;

/**
 * HMAC-signed welcome-email processing for an auto-stopping CMS.
 *
 * Uses the same FEATURE_DROP_INGEST_SECRET as /api/digest/cron. Dry run stays
 * the default: processDue logs and does not send unless GS_RESEND_DRY_RUN is
 * explicitly off.
 */
final class FunnelCronController extends ControllerBase {

  public function __construct(private readonly WelcomeProcessor $processor) {}

  public static function create(ContainerInterface $container): self {
    return new self($container->get('gs_funnel.processor'));
  }

  public function run(Request $request): JsonResponse {
    $secret = FunnelCronAuth::secret();
    if ($secret === '') {
      return self::json(['error' => 'ingest secret not configured'], 503);
    }
    $body = (string) $request->getContent();
    $timestamp = (string) $request->headers->get('X-GS-Timestamp', '');
    $signature = (string) $request->headers->get('X-GS-Signature', '');
    $now = \Drupal::time()->getRequestTime();
    if (!FunnelCronAuth::verifyTimedHmac($body, $signature, $timestamp, $secret, $now)) {
      return self::json(['error' => 'bad signature'], 401);
    }
    $replay = FunnelCronAuth::replayKey($timestamp, $signature);
    $store = \Drupal::keyValueExpirable('gs_funnel_cron');
    if ($store->get($replay)) {
      return self::json(['error' => 'replay'], 409);
    }
    $store->setWithExpire($replay, 1, FunnelCronAuth::MAX_SKEW);
    $counts = $this->processor->processDue($now, 50);
    $ma = NULL;
    if (\Drupal::moduleHandler()->moduleExists('gs_ma')) {
      $ma = \Drupal\gs_ma\Hook\MaHooks::runBatches(40);
    }
    return self::json(['ok' => TRUE, 'counts' => $counts, 'ma' => $ma, 'dry_run' => self::dryRun()]);
  }

  public function landingFlag(): JsonResponse {
    $flag = strtolower(trim((string) (getenv('GS_LANDING_CONVERT') ?: '')));
    $enabled = in_array($flag, ['1', 'true', 'yes', 'on'], TRUE);
    $response = self::json(['enabled' => $enabled]);
    $response->headers->set('Cache-Control', 'no-store');
    return $response;
  }

  private static function dryRun(): bool {
    $flag = strtolower(trim((string) (getenv('GS_RESEND_DRY_RUN') ?: '')));
    return !in_array($flag, ['0', 'false', 'no', 'off'], TRUE);
  }

  /**
   * @param array<string, mixed> $data
   */
  private static function json(array $data, int $status = 200): JsonResponse {
    $response = new JsonResponse($data, $status);
    $response->headers->set('Cache-Control', 'no-store');
    return $response;
  }

}
