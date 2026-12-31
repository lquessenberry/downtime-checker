<?php

declare(strict_types=1);

namespace Drupal\gs_web_app\Controller;

use Drupal\Core\Controller\ControllerBase;
use Drupal\gs_web_app\LifeOfMoses;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;

/**
 * Serves the Life of Moses study from Drupal content.
 */
final class LifeOfMosesController extends ControllerBase {

  /**
   * Returns the study data as JSON.
   */
  public function json(Request $request): JsonResponse {
    $response = new JsonResponse(LifeOfMoses::build());
    $response->headers->set('Cache-Control', 'private, no-cache');
    $response->setEtag(md5((string) $response->getContent()));
    $response->isNotModified($request);
    return $response;
  }

}
