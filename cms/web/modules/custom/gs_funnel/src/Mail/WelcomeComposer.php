<?php

declare(strict_types=1);

namespace Drupal\gs_funnel\Mail;

use Drupal\gs_funnel\Persona\PersonaCatalog;

/**
 * Renders welcome email 1, 2 or 3 for a lead from the templates editors keep
 * in Drupal (config gs_funnel.settings), matched to the lead's persona.
 */
final class WelcomeComposer {

  public const STEPS = [1, 2, 3];

  /** Layers offered when a lead has no (known) persona. */
  private const GENERAL_LAYERS = ['aircraft', 'quakes', 'wildfires', 'nwsalerts', 'outages'];

  public function __construct(private readonly PersonaCatalog $personas) {}

  /**
   * @param array<string, mixed> $lead
   *   persona_slug is used. The email itself is never put in the body.
   * @param array<string, mixed> $settings
   *   The gs_funnel.settings values.
   * @param array{site: string, app: string, unsubscribe: string} $urls
   *   Absolute URLs. app may be '' when no live globe is configured.
   *
   * @return array{subject: string, text: string, html: string, unsubscribe_url: string, unknown_tokens: list<string>}
   */
  public function compose(int $step, array $lead, array $settings, array $urls): array {
    if (!in_array($step, self::STEPS, TRUE)) {
      throw new \InvalidArgumentException('Welcome step must be 1, 2 or 3.');
    }
    $tpl = (array) ($settings['emails']['step' . $step] ?? []);
    $persona = (string) ($lead['persona_slug'] ?? '');
    $tokens = $this->tokens($step, $persona, $settings, $urls);

    $subjectT = (string) ($tpl['subject'] ?? '');
    $bodyT = rtrim((string) ($tpl['body'] ?? '')) . "\n\n" . trim((string) ($settings['footer'] ?? ''));
    $unknown = array_values(array_unique(array_merge(
      TemplateRenderer::unknownTokens($subjectT, $tokens),
      TemplateRenderer::unknownTokens($bodyT, $tokens),
    )));

    $subject = trim((string) preg_replace('/\s+/', ' ', TemplateRenderer::fill($subjectT, $tokens)));
    $filled = TemplateRenderer::fill($bodyT, $tokens);
    return [
      'subject' => $subject,
      'text' => TemplateRenderer::toText($filled),
      'html' => TemplateRenderer::layout(TemplateRenderer::toHtml($filled), TemplateRenderer::fill((string) ($tpl['preheader'] ?? ''), $tokens), $urls['site']),
      'unsubscribe_url' => $urls['unsubscribe'],
      'unknown_tokens' => $unknown,
    ];
  }

  /**
   * @param array<string, mixed> $settings
   * @param array{site: string, app: string, unsubscribe: string} $urls
   *
   * @return array<string, string>
   */
  public function tokens(int $step, string $persona, array $settings, array $urls): array {
    $site = rtrim($urls['site'], '/');
    $has = $this->personas->has($persona);
    $utm = static fn (string $url, string $content): string => $url . (str_contains($url, '?') ? '&' : '?')
      . http_build_query(['utm_source' => 'welcome', 'utm_medium' => 'email', 'utm_campaign' => 'welcome-' . $step, 'utm_content' => $content]);

    $landingSlug = $has ? 'for-' . $persona : 'global-status';
    $demoUrl = $has ? $utm($site . '/demo/for-' . $persona, 'persona-demo') : $utm($site . '/demo/live-map', 'live-map-demo');
    $landingUrl = $utm($site . '/l/' . $landingSlug, 'persona-page');
    $layers = $has ? $this->personas->safeLayerKeys($persona, 5) : [];
    $globeBase = $site . '/app/';
    if ($layers) {
      $globeBase .= '?on=' . rawurlencode(implode(',', $layers));
    }
    $globe = $utm($globeBase, 'open-globe');

    $links = ['- [Open the live globe](' . $globe . ')', '- [Your guided demo](' . $demoUrl . ')'];
    if ($has) {
      $links[] = '- [Your page: ' . $this->personas->archetype($persona) . '](' . $landingUrl . ')';
    }
    foreach ($has ? $this->personas->landings($persona, 3) : [] as $l) {
      $links[] = '- [' . $l['title'] . '](' . $utm($site . '/l/' . $l['slug'], 'landing-' . $l['slug']) . ')';
    }

    $keys = $has ? $this->personas->safeLayerKeys($persona, 5) : [];
    if (!$keys) {
      $keys = array_values(array_filter(self::GENERAL_LAYERS, fn (string $k): bool => $this->personas->isSafeLayer($k)));
    }
    $layers = array_map(fn (string $k): string => '- ' . $this->personas->layerName($k), $keys);

    return [
      'persona_name' => $has ? $this->personas->archetype($persona) : 'Global Status',
      'quickstart_links' => implode("\n", $links),
      'top_layers' => implode("\n", $layers),
      'simulator_links' => $this->linkList((string) ($settings['simulators'] ?? ''), $site, $urls['app'], $step, 'simulator'),
      'tool_links' => $this->linkList((string) ($settings['tools'] ?? ''), $site, $urls['app'], $step, 'tool'),
      'globe_url' => $globe,
      'demo_url' => $demoUrl,
      'landing_url' => $landingUrl,
      'pricing_url' => $utm($site . '/pricing', 'member-upgrade'),
      'wiki_url' => $utm($site . '/wiki', 'wiki'),
      'help_url' => $utm($site . '/help', 'help'),
      'pyrateradio_url' => $utm($site . '/wiki/pyrateradio-home', 'pyrateradio'),
      'support_url' => $utm($site . '/support/new', 'support'),
      'site_url' => $site,
      'unsubscribe_url' => $urls['unsubscribe'],
      'postal_footer' => trim((string) ($settings['postal_footer'] ?? '')),
    ];
  }

  /**
   * "Label | target | blurb" lines to a markdown list. Target is a /path on
   * this site, app: (the live globe, with an optional path) or an https URL.
   */
  private function linkList(string $lines, string $site, string $app, int $step, string $kind): string {
    $out = [];
    foreach (preg_split('/\R/', $lines) ?: [] as $line) {
      $line = trim($line);
      if ($line === '' || str_starts_with($line, '#')) {
        continue;
      }
      $p = array_map('trim', explode('|', $line));
      $label = $p[0];
      $target = $p[1] ?? '';
      $blurb = $p[2] ?? '';
      if ($label === '') {
        continue;
      }
      $url = '';
      if (str_starts_with($target, '/') && !str_starts_with($target, '//')) {
        $url = $site . $target;
      }
      elseif (str_starts_with($target, 'app:')) {
        // Simulator links open this site's map, not the staging preview host.
        $url = $site . '/app/' . ltrim(substr($target, 4), '/');
      }
      elseif (preg_match('#^https://[^\s)]+$#', $target)) {
        $url = $target;
      }
      if ($url !== '' && str_starts_with($url, $site)) {
        $url .= (str_contains($url, '?') ? '&' : '?') . http_build_query(['utm_source' => 'welcome', 'utm_medium' => 'email', 'utm_campaign' => 'welcome-' . $step, 'utm_content' => $kind]);
      }
      $label = str_replace(['[', ']', '(', ')'], '', $label);
      $out[] = '- ' . ($url !== '' ? '[' . $label . '](' . $url . ')' : $label) . ($blurb !== '' ? ': ' . $blurb : '');
    }
    return implode("\n", $out);
  }

}
