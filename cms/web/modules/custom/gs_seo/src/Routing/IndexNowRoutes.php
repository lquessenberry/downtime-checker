<?php

declare(strict_types=1);

namespace Drupal\gs_seo\Routing;

use Drupal\gs_seo\Credentials;
use Symfony\Component\Routing\Route;
use Symfony\Component\Routing\RouteCollection;

/**
 * Serves the IndexNow key file at /{key}.txt only when GS_SEO_INDEXNOW_KEY is set.
 */
final class IndexNowRoutes {

  public function routes(): RouteCollection {
    $c = new RouteCollection();
    $key = (new Credentials())->get('GS_SEO_INDEXNOW_KEY');
    if ($key !== NULL && preg_match('/^[a-zA-Z0-9-]{8,128}$/', $key)) {
      $c->add('gs_seo.indexnow_key', new Route('/' . $key . '.txt', [
        '_controller' => '\Drupal\gs_seo\Controller\SeoController::indexNowKey',
      ], ['_access' => 'TRUE']));
    }
    return $c;
  }

}
