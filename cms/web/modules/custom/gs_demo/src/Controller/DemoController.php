<?php

declare(strict_types=1);

namespace Drupal\gs_demo\Controller;

use Drupal\Core\Controller\ControllerBase;
use Drupal\Core\PageCache\ResponsePolicy\KillSwitch;
use Drupal\Core\Url;
use Drupal\gs_demo\DemoBuilder;
use Drupal\gs_demo\DemoData;
use Drupal\gs_marketing\Landing;
use Symfony\Component\DependencyInjection\ContainerInterface;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

/**
 * /demo/{slug} and its cached data endpoint.
 */
final class DemoController extends ControllerBase {

  public function __construct(
    private readonly DemoBuilder $builder,
    private readonly DemoData $data,
    private readonly Landing $landing,
    private readonly KillSwitch $killSwitch,
  ) {}

  public static function create(ContainerInterface $container): self {
    return new self(
      $container->get('gs_demo.builder'),
      $container->get('gs_demo.data'),
      $container->get('gs_marketing.landing'),
      $container->get('page_cache_kill_switch'),
    );
  }

  public function title(string $slug): string {
    $n = $this->builder->find($slug);
    if (!$n) {
      throw new NotFoundHttpException();
    }
    return (string) $n->get('field_headline')->value ?: (string) $n->label();
  }

  public function demo(string $slug): array {
    $n = $this->builder->find($slug);
    if (!$n) {
      throw new NotFoundHttpException();
    }
    $build = $this->builder->build($n);
    $build['#attached']['library'][] = 'gs_demo/demo';
    $title = trim((string) $n->get('field_seo_title')->value) ?: (string) $n->label();
    $desc = trim((string) $n->get('field_seo_description')->value);
    $self = Url::fromRoute('gs_demo.demo', ['slug' => $slug])->setAbsolute()->toString();
    $head = [['og:title', 'property', $title], ['og:type', 'property', 'website'], ['og:url', 'property', $self], ['twitter:card', 'name', 'summary']];
    if ($desc !== '') {
      $head[] = ['description', 'name', $desc];
      $head[] = ['og:description', 'property', $desc];
    }
    if ($n->get('field_noindex')->value) {
      $head[] = ['robots', 'name', 'noindex, nofollow'];
    }
    foreach ($head as $i => [$key, $attr, $value]) {
      $build['#attached']['html_head'][] = [['#tag' => 'meta', '#attributes' => [$attr => $key, 'content' => $value]], 'gs_demo_' . $i];
    }
    $build['#attached']['html_head_link'][] = [['rel' => 'canonical', 'href' => $self], TRUE];
    $build['#attached']['html_head_link'][] = [['rel' => 'preload', 'as' => 'image', 'href' => $build['#map'], 'type' => 'image/svg+xml', 'fetchpriority' => 'high'], FALSE];
    return $build;
  }

  /**
   * Cached demo data. At most one read of the app's poller cache per source
   * every DemoData::TTL seconds; never a scan; recorded snapshot fallback.
   */
  public function data(string $source): JsonResponse {
    if (!DemoData::valid($source)) {
      throw new NotFoundHttpException();
    }
    $this->killSwitch->trigger();
    $d = $this->data->get($source, $this->landing->appUrl());
    $r = new JsonResponse($d, $d === [] ? 503 : 200);
    $r->setEncodingOptions(JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    $r->headers->set('Cache-Control', 'public, max-age=' . DemoData::TTL);
    $r->headers->set('X-Content-Type-Options', 'nosniff');
    $r->headers->set('X-GS-Demo-Data', !empty($d['recorded']) ? 'recorded' : (!empty($d['live']) ? 'cache' : 'stale'));
    return $r;
  }

}
