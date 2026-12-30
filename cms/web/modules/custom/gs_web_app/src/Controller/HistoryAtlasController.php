<?php

declare(strict_types=1);

namespace Drupal\gs_web_app\Controller;

use Drupal\Core\Controller\ControllerBase;
use Drupal\Core\Routing\TrustedRedirectResponse;
use Drupal\gs_web_app\HistoryAtlas;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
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
    $doc = HistoryAtlas::build($site);
    $id = (string) $request->query->get('id', '');
    if ($id !== '') {
      $doc['items'] = array_values(array_filter($doc['items'], static fn (array $i): bool => $i['id'] === $id || $i['kind'] === 'settings'));
      $doc['hidden'] = [];
    }
    $response = new JsonResponse($doc);
    $response->headers->set('Cache-Control', 'private, no-cache');
    $response->setEtag(md5((string) $response->getContent()));
    $response->isNotModified($request);
    return $response;
  }

  /**
   * Opens the 3D globe with the stops of one atlas item drawn as pins.
   */
  public function globe(Request $request): Response {
    $q = $request->query;
    $site = (string) $q->get('site', '');
    $id = (string) $q->get('atlas', '');
    if (!in_array($site, HistoryAtlas::SITES, TRUE) || !HistoryAtlas::validId($id)) {
      throw new NotFoundHttpException();
    }
    $params = ['layer' => 'atlas-pins', 'atlas' => $id, 'atlas_site' => $site];
    $country = trim((string) $q->get('atlas_country', ''));
    if ($country !== '') {
      $params['atlas_country'] = mb_substr($country, 0, 120);
    }
    $pick = (string) $q->get('atlas_pick', '');
    if (preg_match('/^\d+(,\d+){0,999}$/', $pick)) {
      $params['atlas_pick'] = $pick;
    }
    $stop = (string) $q->get('atlas_stop', '');
    if (ctype_digit($stop)) {
      $params['atlas_stop'] = $stop;
    }
    foreach (['lat', 'lon', 'z'] as $k) {
      if (is_numeric($q->get($k))) {
        $params[$k] = (string) (float) $q->get($k);
      }
    }
    $params += ['on' => '', 'splash' => '0', 'welcome' => '0'];
    if ($q->get('sidebar') === 'collapsed') {
      $params['sidebar'] = 'collapsed';
    }
    $target = '/globe?' . http_build_query($params, '', '&', PHP_QUERY_RFC3986);

    // Behind the front door, globe-shell.php adds the pins script to /globe
    // itself, so the globe keeps its own navigation and layer checks.
    $upstream = (string) getenv('GS_APP_UPSTREAM');
    if ($upstream !== '' && !str_starts_with($upstream, '127.0.0.1:')) {
      $redirect = new TrustedRedirectResponse($target);
      $redirect->getCacheableMetadata()->setCacheMaxAge(0);
      return $redirect;
    }

    // Elsewhere (the dev preview) the globe page cannot be extended, so it is
    // shown in a same-origin frame and the pins are added from this page.
    $e = static fn (string $s): string => htmlspecialchars($s, ENT_QUOTES);
    $base = base_path() . \Drupal::service('extension.list.module')->getPath('gs_web_app') . '/assets/shared/';
    $html = '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>3D globe</title>'
      . '<link rel="stylesheet" href="' . $e($base) . 'history-globe.css?v=1"></head><body class="hg-host">'
      . '<iframe id="hg-frame" title="3D globe" allow="fullscreen; geolocation" src="' . $e($target) . '"></iframe>'
      . '<script src="' . $e($base) . 'history-globe.js?v=1"></script></body></html>';
    return new Response($html, 200, ['Content-Type' => 'text/html; charset=UTF-8', 'Cache-Control' => 'private, no-cache']);
  }

}
