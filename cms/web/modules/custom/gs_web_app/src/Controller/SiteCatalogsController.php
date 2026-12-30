<?php

declare(strict_types=1);

namespace Drupal\gs_web_app\Controller;

use Drupal\gs_web_app\SiteCatalogs;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;

/**
 * Serves the per-site Website View settings built from Drupal config.
 *
 * Kept on a gs_web_app route so the shared /api/v1 export, whose files each
 * need a schema in gs_core, stays unchanged.
 */
final class SiteCatalogsController {

  public function json(Request $request): JsonResponse {
    $response = new JsonResponse(SiteCatalogs::build());
    $response->headers->set('Cache-Control', 'public, max-age=60, stale-while-revalidate=300');
    $response->setEtag(md5((string) $response->getContent()));
    $response->isNotModified($request);
    return $response;
  }

}
