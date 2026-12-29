<?php

declare(strict_types=1);

namespace Drupal\gs_web_app\Controller;

use Drupal\Core\Controller\ControllerBase;
use Drupal\gs_web_app\BibleStudies;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

/**
 * Serves one Bible study page, or the card list, from Drupal content.
 */
final class BibleStudiesController extends ControllerBase {

  public function json(Request $request): JsonResponse {
    $doc = BibleStudies::build();
    $id = (string) $request->query->get('id', '');
    if ($id !== '') {
      if (!isset($doc['studies'][$id])) {
        throw new NotFoundHttpException();
      }
      $out = $doc['studies'][$id];
    }
    else {
      $out = BibleStudies::cards($doc);
    }
    $response = new JsonResponse($out);
    $response->headers->set('Cache-Control', 'private, no-cache');
    $response->setEtag(md5((string) $response->getContent()));
    $response->isNotModified($request);
    return $response;
  }

}
