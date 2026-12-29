<?php

declare(strict_types=1);

namespace Drupal\gs_web_app\Controller;

use Drupal\Core\DependencyInjection\ContainerInjectionInterface;
use Drupal\gs_brand_theme\BrandCatalog;
use GuzzleHttp\ClientInterface;
use GuzzleHttp\Exception\GuzzleException;
use Symfony\Component\DependencyInjection\ContainerInterface;
use Symfony\Component\HttpFoundation\RedirectResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

/**
 * Reaches the globe app without changes to the CMS front door.
 */
final class UpstreamController implements ContainerInjectionInterface {

  /** Picture folders that stay on the owning brand's app (about 400 MB). */
  public const PICTURES = [
    '/globalhistory-web/img/' => 'globalhistory.app',
    '/globalwarhistory-web/img/' => 'globalwarhistory.app',
    '/bible-pictures/' => 'globalbiblehistory.app',
  ];

  private const TYPES = ['jpg' => 'image/jpeg', 'jpeg' => 'image/jpeg', 'png' => 'image/png', 'webp' => 'image/webp', 'gif' => 'image/gif', 'avif' => 'image/avif'];

  private const MAX_BYTES = 15728640;

  public function __construct(private readonly ClientInterface $http, private readonly BrandCatalog $brands) {}

  public static function create(ContainerInterface $container): static {
    return new static($container->get('http_client'), $container->get('gs_brand_theme.catalog'));
  }

  /**
   * Sends /app/globe to the front door's /globe, keeping the query string.
   */
  public function globe(Request $request): RedirectResponse {
    $qs = (string) $request->server->get('QUERY_STRING', '');
    return new RedirectResponse('/globe' . ($qs !== '' ? '?' . $qs : ''), 308);
  }

  /**
   * Passes one picture through from the app that holds it.
   *
   * Off when GS_APP_UPSTREAM is unset, like the rest of the front door.
   */
  public function picture(string $prefix, Request $request): Response {
    $file = substr($request->getPathInfo(), strlen($prefix));
    $upstream = (string) getenv('GS_APP_UPSTREAM');
    $ext = strtolower(pathinfo($file, PATHINFO_EXTENSION));
    if ($upstream === '' || !isset(self::PICTURES[$prefix], self::TYPES[$ext]) || !preg_match('#^[A-Za-z0-9_-][A-Za-z0-9._-]*(/[A-Za-z0-9_-][A-Za-z0-9._-]*)*$#', $file) || str_contains($file, '..')) {
      throw new NotFoundHttpException();
    }
    $path = $prefix . $file;
    // The shared globe app does not carry these folders; each brand's own
    // app does. The configured upstream remains the second source.
    $sources = [];
    $host = (string) ($this->brands->info(self::PICTURES[$prefix])['fly_host'] ?? '');
    if ($host !== '') {
      $sources[] = 'https://' . $host . $path;
    }
    if (preg_match('/^([A-Za-z0-9.-]+|\[[0-9a-fA-F:]+\])(:\d+)?$/', $upstream)) {
      $sources[] = 'http://' . $upstream . $path;
    }
    foreach ($sources as $url) {
      try {
        $res = $this->http->request('GET', $url, ['http_errors' => FALSE, 'allow_redirects' => FALSE, 'connect_timeout' => 4, 'timeout' => 20, 'stream' => TRUE, 'headers' => ['Accept' => 'image/*']]);
      }
      catch (GuzzleException) {
        continue;
      }
      if ($res->getStatusCode() !== 200 || !str_starts_with(strtolower($res->getHeaderLine('Content-Type')), 'image/')) {
        continue;
      }
      $length = $res->getHeaderLine('Content-Length');
      if ($length !== '' && ctype_digit($length) && (int) $length > self::MAX_BYTES) {
        continue;
      }
      $stream = $res->getBody();
      $body = '';
      try {
        while (!$stream->eof() && strlen($body) <= self::MAX_BYTES) {
          $chunk = $stream->read(65536);
          if ($chunk === '') {
            break;
          }
          $body .= $chunk;
        }
      }
      catch (\RuntimeException) {
        // Headers arrived, but the body timed out or failed. Try the next source.
        $stream->close();
        continue;
      }
      $stream->close();
      if ($body === '' || strlen($body) > self::MAX_BYTES) {
        continue;
      }
      return new Response($body, 200, [
        'Content-Type' => self::TYPES[$ext],
        'Cache-Control' => 'public, max-age=86400',
        'X-Content-Type-Options' => 'nosniff',
      ]);
    }
    throw new NotFoundHttpException();
  }

}
