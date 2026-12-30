<?php

declare(strict_types=1);

namespace Drupal\gs_dam\Controller;

use Drupal\Core\Controller\ControllerBase;
use Drupal\Core\Session\AccountProxyInterface;
use Drupal\gs_dam\DamStore;
use Drupal\gs_dam\Delivery;
use Drupal\gs_dam\LocalStorageBackend;
use Drupal\gs_dam\Policy;
use Drupal\gs_dam\VariantBuilder;
use Symfony\Component\DependencyInjection\ContainerInterface;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;
use Symfony\Component\HttpKernel\Exception\AccessDeniedHttpException;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

/**
 * Serves hashed DAM URLs with cache headers, ETags, and video ranges.
 */
final class DamMediaController extends ControllerBase {

  public function __construct(
    private readonly DamStore $store,
    private readonly LocalStorageBackend $local,
    private readonly VariantBuilder $variants,
    private readonly AccountProxyInterface $account,
  ) {}

  public static function create(ContainerInterface $container): static {
    return new static(
      $container->get('gs_dam.store'),
      $container->get('gs_dam.local_storage'),
      $container->get('gs_dam.variants'),
      $container->get('current_user'),
    );
  }

  public function serve(string $hash, string $name, Request $request): Response {
    $asset = $this->store->loadByPrefix($hash);
    if (!$asset) {
      throw new NotFoundHttpException();
    }
    $staff = $this->account->isAuthenticated() && $this->account->hasPermission('view gs dam library');
    if (!Policy::mayServe($asset, $staff)) {
      throw new AccessDeniedHttpException();
    }
    $public = Policy::isPubliclyCacheable($asset) && !$staff;
    if ($staff && !Policy::isPubliclyCacheable($asset)) {
      $public = FALSE;
    }
    elseif (Policy::isPubliclyCacheable($asset)) {
      $public = TRUE;
    }

    $remote = (string) ($asset['remote_url'] ?? '');
    $localPath = $this->local->resolve($asset);
    if (!$localPath && $remote !== '' && Policy::isPubliclyCacheable($asset)) {
      $response = new Response('', 302, [
        'Location' => $remote,
        'Cache-Control' => 'public, max-age=300',
      ]);
      return $response;
    }
    if (!$localPath) {
      throw new NotFoundHttpException();
    }

    $mime = (string) $asset['mime'];
    $path = $localPath;
    if (preg_match('/^(w640|w1280|w1920)\.(webp|avif|jpg)$/', $name, $m) && str_starts_with($mime, 'image/')) {
      $built = $this->variants->build($localPath, (string) $asset['sha256'], $m[1], $m[2]);
      if ($built) {
        $path = $built['path'];
        $asset['mime'] = $built['mime'];
        $mime = $built['mime'];
      }
    }

    $size = (int) filesize($path);
    $etag = Policy::hashPrefix((string) $asset['sha256']) . '-' . $name . '-' . $size;
    if (Delivery::etagMatches($request->headers->get('If-None-Match'), $etag)) {
      return new Response('', 304, Delivery::headers($asset, $etag, 0, $public));
    }

    $range = Delivery::parseRange($request->headers->get('Range'), $size);
    $start = 0;
    $end = $size - 1;
    $status = 200;
    if ($range) {
      [$start, $end] = $range;
      $status = 206;
    }
    $length = max(0, $end - $start + 1);
    $headers = Delivery::headers($asset, $etag, $length, $public);
    $headers['Content-Type'] = $mime;
    if ($status === 206) {
      $headers['Content-Range'] = sprintf('bytes %d-%d/%d', $start, $end, $size);
    }

    $response = new StreamedResponse(static function () use ($path, $start, $length): void {
      $fh = fopen($path, 'rb');
      if ($fh === FALSE) {
        return;
      }
      fseek($fh, $start);
      $left = $length;
      while ($left > 0 && !feof($fh)) {
        $chunk = fread($fh, min(8192, $left));
        if ($chunk === FALSE) {
          break;
        }
        echo $chunk;
        $left -= strlen($chunk);
      }
      fclose($fh);
    }, $status, $headers);
    return $response;
  }

  public function lookup(Request $request): Response {
    $domain = strtolower(trim((string) $request->query->get('domain', 'globalstatus.app')));
    $section = strtolower(trim((string) $request->query->get('section', 'landing')));
    $hero = $this->store->pickHero($domain, $section);
    $payload = ['ok' => TRUE, 'hero' => NULL];
    if ($hero) {
      $payload['hero'] = [
        'url' => Policy::publicUrl((string) $hero['sha256'], 'w1280', 'webp'),
        'avif' => Policy::publicUrl((string) $hero['sha256'], 'w1280', 'avif'),
        'alt' => (string) $hero['alt'],
        'credit' => (string) $hero['credit'],
        'focal' => [(int) $hero['focal_x'], (int) $hero['focal_y']],
      ];
    }
    $response = new Response(json_encode($payload, JSON_UNESCAPED_SLASHES), 200, [
      'Content-Type' => 'application/json',
      'Cache-Control' => 'public, max-age=60',
    ]);
    return $response;
  }

}
