<?php

declare(strict_types=1);

namespace Drupal\gs_web_app\Controller;

use Drupal\Core\Controller\ControllerBase;
use Drupal\gs_web_app\HistoryAtlas;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

/**
 * Serves the history atlas of one site from Drupal content.
 */
final class HistoryAtlasController extends ControllerBase {

  public function json(Request $request): JsonResponse {
    $site = (string) $request->query->get('site', '');
    if (!in_array($site, HistoryAtlas::SITES, TRUE)) {
      throw new NotFoundHttpException();
    }
    $response = new JsonResponse(HistoryAtlas::build($site));
    $response->headers->set('Cache-Control', 'private, no-cache');
    $response->setEtag(md5((string) $response->getContent()));
    $response->isNotModified($request);
    return $response;
  }

}
