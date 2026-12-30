<?php

declare(strict_types=1);

namespace Drupal\gs_app_data\Controller;

use Drupal\Core\Cache\CacheableMetadata;
use Drupal\Core\Cache\CacheableResponse;
use Drupal\gs_app_data\Export\AppDataExport;
use Drupal\gs_core\Export\FieldReader;
use Symfony\Component\HttpFoundation\Request;

/**
 * /radio/amfm.m3u: published station streams as a playlist.
 */
final class RadioPlaylistController {

  public function m3u(Request $request): CacheableResponse {
    $country = mb_substr(trim((string) $request->query->get('country', '')), 0, 128);
    $export = new AppDataExport(\Drupal::service('gs_core.field_reader'), \Drupal::configFactory());
    $body = AppDataExport::m3u($export->stationLinks(), $country);
    $response = new CacheableResponse($body, 200, [
      'Content-Type' => 'audio/x-mpegurl; charset=utf-8',
      'Content-Disposition' => 'inline; filename="amfm.m3u"',
      'X-Content-Type-Options' => 'nosniff',
    ]);
    $response->addCacheableDependency((new CacheableMetadata())
      ->setCacheTags(['node_list', 'node_list:gs_station_link'])
      ->setCacheContexts(['url.query_args:country']));
    return $response;
  }

}
