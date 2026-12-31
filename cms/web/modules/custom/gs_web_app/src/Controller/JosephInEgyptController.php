<?php

declare(strict_types=1);

namespace Drupal\gs_web_app\Controller;

use Drupal\Core\Controller\ControllerBase;
use Drupal\gs_web_app\JosephInEgypt;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;

/**
 * Serves the Joseph in Egypt study from Drupal content.
 */
final class JosephInEgyptController extends ControllerBase {

  /**
   * Returns the study data as JSON.
   */
  public function json(Request $request): JsonResponse {
    $response = new JsonResponse(JosephInEgypt::build());
    $response->headers->set('Cache-Control', 'private, no-cache');
    $response->setEtag(md5((string) $response->getContent()));
    $response->isNotModified($request);
    return $response;
  }

}
