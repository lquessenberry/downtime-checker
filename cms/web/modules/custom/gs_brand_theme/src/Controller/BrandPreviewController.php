<?php

declare(strict_types=1);

namespace Drupal\gs_brand_theme\Controller;

use Drupal\Core\Controller\ControllerBase;
use Drupal\gs_brand_theme\BrandCatalog;
use Symfony\Component\DependencyInjection\ContainerInterface;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

/**
 * Staging-only gallery to preview all 9 domain brand themes.
 */
final class BrandPreviewController extends ControllerBase {

  public function __construct(private readonly BrandCatalog $catalog) {}

  public static function create(ContainerInterface $container): static {
    return new static($container->get('gs_brand_theme.catalog'));
  }

  public function gallery(Request $request): array {
    if (!$this->catalog->isPreviewAllowed($request)) {
      throw new NotFoundHttpException();
    }
    return [
      '#theme' => 'gs_brand_preview',
      '#items' => $this->catalog->allForPreview(),
      '#cache' => [
        'contexts' => ['url.site', 'theme', 'url.query_args:brand_preview'],
        'max-age' => 300,
      ],
    ];
  }

}
