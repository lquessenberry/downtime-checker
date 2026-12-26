<?php

declare(strict_types=1);

namespace Drupal\gs_brand_theme\Controller;

use Drupal\Core\Controller\ControllerBase;
use Drupal\gs_brand_theme\BrandCatalog;
use Symfony\Component\DependencyInjection\ContainerInterface;
use Symfony\Component\HttpFoundation\Request;

/**
 * Brand-themed GET /start (CMS front page) extending the live homepage look.
 */
final class HomePageController extends ControllerBase {

  public function __construct(private readonly BrandCatalog $catalog) {}

  public static function create(ContainerInterface $container): static {
    return new static($container->get('gs_brand_theme.catalog'));
  }

  public function title(Request $request): string {
    return (string) $this->catalog->info($this->catalog->resolveDomain($request))['label'];
  }

  public function home(Request $request): array {
    $brand = $this->catalog->buildThemeContext($request, $this->currentUser());
    $preview = $this->catalog->previewDomainFromRequest($request);
    $trialOpen = $this->moduleHandler()->moduleExists('gs_start')
      && class_exists('\Drupal\gs_apps\Homepage')
      && !$preview;
    $token = '';
    if ($trialOpen) {
      try {
        $token = (string) \Drupal\gs_apps\Homepage::token();
      }
      catch (\Throwable) {
        $trialOpen = FALSE;
      }
    }
    $email = $this->currentUser()->isAuthenticated() ? (string) $this->currentUser()->getEmail() : '';
    $newsUrl = $preview ? ('/news/' . $brand['domain'] . '?brand_preview=' . rawurlencode($preview)) : '/news';
    $wikiUrl = $preview ? ('/wiki/domain/' . $brand['domain'] . '?brand_preview=' . rawurlencode($preview)) : '/wiki';
    $pricingUrl = $this->catalog->appendPreview('/pricing', $preview);
    return [
      '#theme' => 'gs_brand_home',
      '#brand' => $brand,
      '#card_title' => $brand['card_title'],
      '#card_copy' => $brand['card_copy'],
      '#show_trial_form' => $trialOpen,
      '#trial_token' => $token,
      '#email' => $email,
      '#news_url' => $newsUrl,
      '#wiki_url' => $wikiUrl,
      '#pricing_url' => $pricingUrl,
      '#has_pricing' => $this->moduleHandler()->moduleExists('gs_billing'),
      '#cache' => [
        'contexts' => ['url.site', 'theme', 'url.query_args:brand_preview', 'user.roles:authenticated'],
        'max-age' => $trialOpen ? 0 : 300,
      ],
    ];
  }

}
