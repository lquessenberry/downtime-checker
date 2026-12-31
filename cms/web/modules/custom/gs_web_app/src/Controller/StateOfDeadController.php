<?php

declare(strict_types=1);

namespace Drupal\gs_web_app\Controller;

use Drupal\Core\Controller\ControllerBase;
use Drupal\gs_web_app\StateOfDead;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

/**
 * Serves State of the Dead? study cards and full studies from Drupal content.
 */
final class StateOfDeadController extends ControllerBase {

  /**
   * Returns the study data as JSON.
   */
  public function json(Request $request): JsonResponse {
    $doc = StateOfDead::build();
    $id = trim((string) $request->query->get('id', ''));
    if ($id !== '') {
      if (!isset($doc['studies'][$id])) {
        throw new NotFoundHttpException();
      }
      $payload = $doc['studies'][$id];
    }
    else {
      $payload = StateOfDead::cards($doc);
    }
    $response = new JsonResponse($payload);
    $response->headers->set('Cache-Control', 'private, no-cache');
    $response->setEtag(md5((string) $response->getContent()));
    $response->isNotModified($request);
    return $response;
  }

}
