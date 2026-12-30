<?php

declare(strict_types=1);

namespace Drupal\gs_ads\Controller;

use Drupal\Core\Cache\CacheableMetadata;
use Drupal\Core\Cache\CacheableResponse;
use Drupal\Core\Controller\ControllerBase;
use Drupal\Core\Url;
use Drupal\gs_ads\AdsGate;
use Drupal\gs_ads\Legal;
use Symfony\Component\DependencyInjection\ContainerInterface;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

/**
 * /ads.txt and the legal and trust pages.
 */
final class AdsController extends ControllerBase {

  public function __construct(
    private readonly AdsGate $gate,
    private readonly Legal $legal,
  ) {}

  public static function create(ContainerInterface $container): self {
    return new self($container->get('gs_ads.gate'), $container->get('gs_ads.legal'));
  }

  /**
   * Always 200 text/plain, per domain (gs_ads.domains). A GlobalStatus domain
   * gets the Google line plus its extra lines; a QuietEarth domain only its own
   * lines and never google.com. A host with no entry keeps the old body.
   * With a publisher id: the Google line. Without one:
   * a comment line, which ads.txt crawlers treat as "no authorized sellers".
   */
  public function adsTxt(): CacheableResponse {
    $r = new CacheableResponse($this->gate->adsTxt(), 200, ['Content-Type' => 'text/plain; charset=utf-8']);
    $r->addCacheableDependency((new CacheableMetadata())->setCacheTags(['config:gs_ads.settings', 'config:gs_ads.domains'])->setCacheContexts(['url.site']));
    return $r;
  }

  public function pageTitle(string $page): string {
    $this->check($page);
    return $this->legal->title($page);
  }

  public function page(string $page): array {
    $this->check($page);
    $self = Url::fromRoute('gs_ads.page_' . $page)->setAbsolute()->toString();
    $desc = $this->legal->description($page);
    $build = [
      '#theme' => 'gs_ads_legal',
      '#page' => $page,
      '#title_text' => $this->legal->title($page),
      '#updated' => $this->legal->updated(),
      '#body' => $this->legal->body($page),
      '#attached' => ['library' => ['gs_marketing/landing', 'gs_ads/ads']],
      '#cache' => ['tags' => ['config:gs_ads.pages', 'config:gs_ads.settings']],
    ];
    $build['#attached']['html_head'][] = [['#tag' => 'link', '#attributes' => ['rel' => 'canonical', 'href' => $self]], 'gs_ads_canonical'];
    if ($desc !== '') {
      $build['#attached']['html_head'][] = [['#tag' => 'meta', '#attributes' => ['name' => 'description', 'content' => $desc]], 'gs_ads_description'];
    }
    return $build;
  }

  private function check(string $page): void {
    if (!in_array($page, Legal::PAGES, TRUE)) {
      throw new NotFoundHttpException();
    }
  }

}
