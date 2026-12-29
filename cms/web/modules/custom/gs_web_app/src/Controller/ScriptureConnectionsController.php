<?php

declare(strict_types=1);

namespace Drupal\gs_web_app\Controller;

use Drupal\Core\Controller\ControllerBase;
use Drupal\gs_web_app\ScriptureConnections;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

/**
 * Serves the Scripture Connections settings built from Drupal content.
 */
final class ScriptureConnectionsController extends ControllerBase {

  public function json(Request $request): JsonResponse {
    $doc = ScriptureConnections::build();
    if (!$doc) {
      throw new NotFoundHttpException();
    }
    $response = new JsonResponse($doc);
    $response->headers->set('Cache-Control', 'private, no-cache');
    $response->setEtag(md5((string) $response->getContent()));
    $response->isNotModified($request);
    return $response;
  }

}
