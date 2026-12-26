<?php

declare(strict_types=1);

namespace Drupal\gs_brand_theme\Controller;

use Drupal\Core\Controller\ControllerBase;
use Drupal\gs_brand_theme\BrandCatalog;
use Symfony\Component\DependencyInjection\ContainerInterface;
use Symfony\Component\HttpFoundation\Request;

/**
 * Twig-rendered Privacy Policy and Terms of Service for the 8 app domains.
 */
final class LegalPageController extends ControllerBase {

  public function __construct(private readonly BrandCatalog $catalog) {}

  public static function create(ContainerInterface $container): static {
    return new static($container->get('gs_brand_theme.catalog'));
  }

  public function privacy(Request $request): array {
    return $this->renderLegal($request, 'privacy');
  }

  public function terms(Request $request): array {
    return $this->renderLegal($request, 'terms');
  }

  private function renderLegal(Request $request, string $page): array {
    $brand = $this->catalog->buildThemeContext($request, $this->currentUser());
    $preview = $this->catalog->previewDomainFromRequest($request);
    $n = $brand['label'];
    $d = $brand['domain'];
    $billing = $this->moduleHandler()->moduleExists('gs_billing');

    if ($page === 'privacy') {
      $title = 'Privacy Policy';
      $lede = $n . ' tries to collect as little as it can. This page says plainly what we collect, why, and the choices you have.';
      $sections = [
        ['heading' => 'What we collect', 'paragraphs' => [
          'If you just look around, our servers keep standard request logs (IP address, browser, the page asked for, and time) for security and to keep the site running. Logs are kept for a short time and are not sold.',
          'If you give us your email, for example to start a trial or ask for a preview, we keep the address and the page you sent it from so we can follow up on what you asked for. Every email we send has an unsubscribe link.',
          'If you make an account' . ($billing ? ' or subscribe' : '') . ', we keep your account details' . ($billing ? ' and plan. Card payments are handled by our payment processor; we never see or store your full card number.' : '.'),
          'We do not sell your personal information.',
        ]],
        ['heading' => 'Cookies', 'paragraphs' => [
          $n . ' uses only the cookies it needs to keep you signed in and to keep forms secure.',
        ]],
        ['heading' => 'Services we use', 'paragraphs' => [
          'We build on free and open-source software and open data first. To run the site we use Fly.io for hosting' . ($billing ? ', a payment processor for paid plans,' : '') . ' and an email delivery service for messages you ask for.',
        ]],
        ['heading' => 'Your choices and rights', 'paragraphs' => [
          'You can ask us to show you, correct, or delete the personal information we hold about you, and you can close your account at any time.',
        ]],
        ['heading' => 'Children', 'paragraphs' => [
          $n . ' is not directed at children under 13, and we do not knowingly collect their information.',
        ]],
      ];
      $otherUrl = $this->catalog->appendPreview('/terms', $preview);
      $otherLabel = 'Terms of Service';
    }
    else {
      $title = 'Terms of Service';
      $lede = 'These terms cover your use of ' . $n . ' (' . $d . '). By using the site you agree to them.';
      $sections = [
        ['heading' => 'Information, not advice', 'paragraphs' => [
          'The maps, layers, and models on ' . $n . ' draw on public and published sources and can be late, incomplete, or wrong. Simulations and models are schematic and for learning; they are not engineering, medical, legal, or emergency advice.',
        ]],
        ['heading' => 'Accounts and acceptable use', 'paragraphs' => [
          'Keep your account details safe and do not share your login. Do not try to break, overload, or scrape the service in ways that harm other users, and do not use it for anything unlawful.',
        ]],
        ['heading' => 'Data and credits', 'paragraphs' => [
          'Map data, imagery, and feeds belong to their providers and are used under their licences. Open-source parts of ' . $n . ' keep their own licences.',
        ]],
        ['heading' => 'No warranty', 'paragraphs' => [
          'The service is provided "as is", without warranties of any kind. To the extent the law allows, ' . $n . ' is not liable for losses that come from using or relying on the site.',
        ]],
      ];
      $otherUrl = $this->catalog->appendPreview('/privacy', $preview);
      $otherLabel = 'Privacy Policy';
    }

    return [
      '#theme' => 'gs_brand_legal',
      '#brand' => $brand,
      '#page' => $page,
      '#title_text' => $title,
      '#lede' => $lede,
      '#sections' => $sections,
      '#other_url' => $otherUrl,
      '#other_label' => $otherLabel,
      '#home_url' => $this->catalog->appendPreview('/', $preview),
      '#cache' => [
        'contexts' => ['url.site', 'theme', 'url.query_args:brand_preview'],
        'max-age' => 300,
      ],
    ];
  }

}
