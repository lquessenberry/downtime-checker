<?php

declare(strict_types=1);

namespace Drupal\gs_core\Controller;

use Drupal\Core\DependencyInjection\ContainerInjectionInterface;
use Drupal\Core\File\FileSystemInterface;
use Drupal\Core\Config\ConfigFactoryInterface;
use Symfony\Component\DependencyInjection\ContainerInterface;
use Symfony\Component\HttpFoundation\BinaryFileResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

/**
 * Serves the static export at /api/v1/* when no web server rule does.
 *
 * In Docker, Caddy serves /api/v1/* straight from the export directory and
 * PHP never runs (docker/Caddyfile). This route covers `php -S`, Apache
 * without the generated .htaccess, and local tests, with the same headers:
 * hashed files are immutable for a year, app-config.json and manifest.json
 * revalidate after 60 s, ETag is the content hash, gzip when asked.
 */
final class AppExportController implements ContainerInjectionInterface {

  public function __construct(
    private readonly FileSystemInterface $fs,
    private readonly ConfigFactoryInterface $configFactory,
  ) {}

  public static function create(ContainerInterface $container): static {
    return new static($container->get('file_system'), $container->get('config.factory'));
  }

  public function serve(Request $request, string $file, string $dir = ''): Response {
    $file = $dir !== '' ? $dir . '/' . $file : $file;
    if (!preg_match('#^(pins/|schema/)?[A-Za-z0-9][A-Za-z0-9._-]*\.(json|geojson)$#', $file) || str_contains($file, '..')) {
      throw new NotFoundHttpException();
    }
    $cfg = $this->configFactory->get('gs_core.settings');
    $base = rtrim((string) ($cfg->get('export.directory') ?: 'public://gs-export'), '/') . '/api/' . ($cfg->get('export.api_version') ?: 'v1');
    $dir = $this->fs->realpath($base);
    $path = $dir ? $dir . '/' . $file : '';
    if (!$path || !is_file($path)) {
      throw new NotFoundHttpException();
    }
    $hashed = (bool) preg_match('/\.([0-9a-f]{16})\.(json|geojson)$/', $file, $m);
    $etag = '"' . ($hashed ? $m[1] : hash_file('xxh128', $path)) . '"';
    $cache = $hashed ? 'public, max-age=31536000, immutable' : 'public, max-age=' . (int) ($cfg->get('export.manifest_max_age') ?? 60) . ', stale-while-revalidate=300';
    $type = str_ends_with($file, '.geojson') ? 'application/geo+json' : 'application/json';
    if (in_array($etag, array_map('trim', explode(',', (string) $request->headers->get('If-None-Match'))), TRUE)) {
      $r = new Response('', 304);
    }
    else {
      $gz = str_contains((string) $request->headers->get('Accept-Encoding'), 'gzip') && is_file($path . '.gz');
      $r = new BinaryFileResponse($gz ? $path . '.gz' : $path, 200, [], TRUE, NULL, FALSE, FALSE);
      if ($gz) {
        $r->headers->set('Content-Encoding', 'gzip');
      }
      $r->headers->set('Content-Type', $type . '; charset=utf-8');
    }
    $r->headers->set('ETag', $etag);
    $r->headers->set('Cache-Control', $cache);
    $r->setVary(['Accept-Encoding', 'Origin']);
    $r->headers->set('X-Content-Type-Options', 'nosniff');
    return $r;
  }

}
