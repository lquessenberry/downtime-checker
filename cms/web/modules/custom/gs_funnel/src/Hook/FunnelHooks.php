<?php

declare(strict_types=1);

namespace Drupal\gs_funnel\Hook;

use Drupal\Core\Hook\Attribute\Hook;
use Drupal\Core\Url;
use Drupal\gs_funnel\Lead\LeadValidator;
use Drupal\gs_funnel\Persona\PersonaCatalog;
use Drupal\gs_funnel\WelcomeProcessor;
use Psr\Log\LoggerInterface;

/**
 * Theme, persona landing blocks and cron for the funnel.
 */
final class FunnelHooks {

  public function __construct(
    private readonly PersonaCatalog $personas,
    private readonly WelcomeProcessor $processor,
  ) {}

  /**
   * @return array<string, array<string, mixed>>
   */
  #[Hook('theme')]
  public function theme(): array {
    return [
      'gs_funnel_capture' => [
        'variables' => [
          'persona' => '',
          'persona_name' => '',
          'action' => '',
          'source_path' => '',
          'utm' => [],
          'pricing_url' => '',
          'globe_url' => '',
          'demo_url' => '',
        ],
        'template' => 'gs-funnel-capture',
      ],
      'gs_funnel_hero_cta' => [
        'variables' => ['globe_url' => '', 'demo_url' => ''],
        'template' => 'gs-funnel-hero-cta',
      ],
      'gs_funnel_member_cta' => [
        'variables' => ['pricing_url' => ''],
        'template' => 'gs-funnel-member-cta',
      ],
    ];
  }

  /**
   * Every /l/for-{persona} landing gets the same primary CTA ("Open Live
   * Globe"), the same email capture block and the same Member upgrade CTA.
   *
   * @param array<string, mixed> $variables
   */
  #[Hook('preprocess_gs_product_landing')]
  public function preprocessLanding(array &$variables): void {
    $slug = (string) ($variables['slug'] ?? '');
    if (!str_starts_with($slug, 'for-')) {
      return;
    }
    $persona = substr($slug, 4);
    if (!$this->personas->has($persona)) {
      return;
    }
    $utm = static fn (string $url, string $content): string => $url . (str_contains($url, '?') ? '&' : '?')
      . http_build_query(['utm_source' => 'landing', 'utm_medium' => 'cta', 'utm_campaign' => $slug, 'utm_content' => $content]);
    $demoUrl = '/demo/for-' . $persona;
    // Open this domain's map with the persona's existing safe layers. Do not
    // send visitors to the staging preview host.
    $layers = $this->personas->safeLayerKeys($persona, 5);
    $globePath = '/app/';
    if ($layers) {
      $globePath .= '?on=' . rawurlencode(implode(',', $layers));
    }
    $globe = $utm($globePath, 'open-globe');
    $pricing = $utm($this->pricingPath(), 'member-upgrade');
    $variables['funnel_hero'] = [
      '#theme' => 'gs_funnel_hero_cta',
      '#globe_url' => $globe,
      '#demo_url' => '',
    ];
    $variables['funnel'] = [
      '#theme' => 'gs_funnel_capture',
      '#persona' => $persona,
      '#persona_name' => $this->personas->archetype($persona),
      '#action' => Url::fromRoute('gs_funnel.subscribe')->toString(),
      '#source_path' => '/l/' . $slug,
      '#utm' => ['utm_source' => 'landing', 'utm_medium' => 'capture', 'utm_campaign' => $slug],
      '#pricing_url' => $pricing,
      '#globe_url' => $globe,
      '#demo_url' => $demoUrl,
      '#attached' => ['library' => ['gs_funnel/capture']],
    ];
    $variables['funnel_member'] = ['#theme' => 'gs_funnel_member_cta', '#pricing_url' => $pricing];
  }

  /**
   * QuietEarth home and /start get a list sign-up when the brand template did not already render one.
   *
   * @param array<string, mixed> $page_bottom
   */
  #[Hook('page_bottom')]
  public function quietEarthSignup(array &$page_bottom): void {
    $request = \Drupal::request();
    $host = strtolower($request->getHost());
    if ($host !== 'quietearth.app' && !str_ends_with($host, '.quietearth.app')) {
      return;
    }
    $path = '/' . trim($request->getPathInfo(), '/');
    if (!in_array($path, ['/', '/start', '/quietearth'], TRUE)) {
      return;
    }
    $theme = (string) \Drupal::theme()->getActiveTheme()->getName();
    if (str_starts_with($theme, 'gs_brand')) {
      return;
    }
    $page_bottom['gs_quietearth_list'] = [
      '#type' => 'inline_template',
      '#template' => '<section class="gs-funnel" id="gs-quietearth-list"><h2>{{ title }}</h2><form method="post" action="/gs/funnel/subscribe"><label for="qe-hook-email">{{ email_label }}</label><input id="qe-hook-email" type="email" name="email" required autocomplete="email" maxlength="254"><label><input type="checkbox" name="consent" value="1"> {{ consent }}</label><label for="qe-hook-timezone">{{ timezone_label }}</label><select id="qe-hook-timezone" name="timezone"><option value="America/Chicago" selected>America/Chicago</option><option value="America/New_York">America/New_York</option><option value="America/Denver">America/Denver</option><option value="America/Los_Angeles">America/Los_Angeles</option><option value="UTC">UTC</option></select><input type="hidden" name="list" value="quietearth"><input type="hidden" name="source_path" value="{{ path }}"><button type="submit">{{ button }}</button></form></section>',
      '#context' => [
        'title' => 'Request QuietEarth Dispatches',
        'email_label' => 'Email',
        'consent' => 'Email me QuietEarth dispatches. I can unsubscribe any time.',
        'timezone_label' => 'Time zone (optional)',
        'button' => 'Request QuietEarth Dispatches',
        'path' => $path,
      ],
    ];
  }

  /**
   * Sends welcome emails that are due (or, in dry-run mode, logs them).
   */
  #[Hook('cron')]
  public function cron(): void {
    try {
      $counts = $this->processor->processDue(\Drupal::time()->getRequestTime(), 50);
      if ($counts) {
        \Drupal::logger('gs_funnel')->info('Welcome emails: @c', ['@c' => json_encode($counts)]);
      }
    }
    catch (\Throwable $e) {
      \Drupal::logger('gs_funnel')->error('Welcome email run failed: @m', ['@m' => $e->getMessage()]);
    }
  }

  private function pricingPath(): string {
    try {
      return Url::fromRoute('gs_billing.pricing')->toString();
    }
    catch (\Throwable) {
      return '/pricing';
    }
  }

}
