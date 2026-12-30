<?php

declare(strict_types=1);

namespace Drupal\gs_brand_theme\Controller;

use Drupal\Core\Controller\ControllerBase;
use Drupal\gs_brand_theme\BrandCatalog;
use Symfony\Component\DependencyInjection\ContainerInterface;
use Symfony\Component\HttpFoundation\Request;

/**
 * Twig-rendered QuietEarth landing page (zero ads, memorial tone, gated add-ons).
 */
final class QuietEarthPageController extends ControllerBase {

  public function __construct(private readonly BrandCatalog $catalog) {}

  public static function create(ContainerInterface $container): static {
    return new static($container->get('gs_brand_theme.catalog'));
  }

  public function home(Request $request): array {
    $brand = $this->catalog->buildThemeContext($request, $this->currentUser());
    $preview = $this->catalog->previewDomainFromRequest($request);
    $addons = [];
    if (class_exists('\Drupal\gs_auth\Addons') && \Drupal\gs_auth\Addons::isSubscriber($this->currentUser())) {
      foreach (\Drupal\gs_auth\Addons::all() as $a) {
        $addons[] = ['label' => (string) ($a['label'] ?? ''), 'teaser' => (string) ($a['teaser'] ?? '')];
      }
    }
    return [
      '#theme' => 'gs_quietearth_home',
      '#brand' => $brand,
      '#news_url' => $this->catalog->appendPreview($preview ? '/news/quietearth.app' : '/news', $preview),
      '#wiki_url' => $this->catalog->appendPreview($preview ? '/wiki/domain/quietearth.app' : '/wiki', $preview),
      '#addons' => $addons,
      '#cache' => [
        'contexts' => ['url.site', 'theme', 'url.query_args:brand_preview', 'user.roles'],
        'max-age' => 0,
      ],
    ];
  }

}
