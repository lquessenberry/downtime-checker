<?php

declare(strict_types=1);

namespace Drupal\gs_web_app\Controller;

use Drupal\Core\Controller\ControllerBase;
use Drupal\gs_web_app\SecretRapture;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

/**
 * Serves Secret Rapture? study cards and full studies from Drupal content.
 */
final class SecretRaptureController extends ControllerBase {

  /**
   * Returns the study data as JSON.
   */
  public function json(Request $request): JsonResponse {
    $doc = SecretRapture::build();
    $id = trim((string) $request->query->get('id', ''));
    if ($id !== '') {
      if (!isset($doc['studies'][$id])) {
        throw new NotFoundHttpException();
      }
      $payload = $doc['studies'][$id];
    }
    else {
      $payload = SecretRapture::cards($doc);
    }
    $response = new JsonResponse($payload);
    $response->headers->set('Cache-Control', 'private, no-cache');
    $response->setEtag(md5((string) $response->getContent()));
    $response->isNotModified($request);
    return $response;
  }

}
