<?php

declare(strict_types=1);

namespace Drupal\gs_marketing;

use Drupal\Core\Extension\ModuleHandlerInterface;
use Drupal\Core\Link;
use Drupal\Core\StringTranslation\StringTranslationTrait;
use Drupal\Core\Url;
use Drupal\gs_billing\Billing;
use Drupal\gs_support\Markdown;
use Drupal\node\NodeInterface;

/**
 * Product landing page at /l/{slug}: globe, pitch, plans, subscribe.
 */
final class Landing {

  use StringTranslationTrait;

  public function __construct(
    private readonly Markdown $markdown,
    private readonly ModuleHandlerInterface $modules,
  ) {}

  /**
   * @return array<string, mixed>
   */
  public function build(NodeInterface $node, string $slug): array {
    $headline = (string) $node->get('field_headline')->value;
    $raw = trim((string) $node->get('field_body_md')->value);
    [$lede, $rest] = $this->splitLede($raw);
    $cta = $this->cta($node, $slug);
    $secondary = Link::fromTextAndUrl(
      $this->t('See plans'),
      Url::fromUserInput('#gs-landing-plans', [
        'attributes' => ['class' => ['gs-landing__btn', 'gs-landing__btn--ghost']],
      ]),
    )->toRenderable();
    $sections = $this->sections($rest);
    if (!$this->modules->moduleExists('gs_billing')) {
      $secondary = [];
    }
    $tour = $this->tour($slug);
    $play = in_array($slug, ['global-status', 'nuclear', 'live-map'], TRUE);

    return [
      '#theme' => 'gs_product_landing',
      '#headline' => $headline,
      '#lede' => $lede === '' ? '' : $this->markdown->toHtml($lede),
      '#body' => $rest === '' ? '' : $this->markdown->toHtml($rest),
      '#sections' => $sections,
      '#prose' => $sections === [] && $rest !== '' ? $this->markdown->toHtml($rest) : '',
      '#eyebrow' => $this->eyebrow($slug),
      '#slug' => $slug,
      '#cta' => $cta,
      '#secondary' => $secondary,
      '#chips' => array_column($tour, 'label'),
      '#tour' => $tour,
      '#globe' => $this->globeEmbedUrl($tour[0]),
      '#app' => $this->appUrl(),
      '#plans' => $this->planCards($slug),
      '#play' => $play,
      '#play_url' => $play ? Url::fromRoute('gs_marketing.play')->toString() : '',
      '#play_next' => $play && $this->modules->moduleExists('gs_billing')
        ? Url::fromRoute('gs_billing.subscribe', ['slug' => 'supporter-monthly'], [
          'query' => [
            'utm_source' => 'landing',
            'utm_medium' => 'cta',
            'utm_campaign' => $slug,
            'utm_content' => 'nuke-me',
          ],
        ])->toString()
        : '',
      '#cache' => [
        'tags' => array_merge($node->getCacheTags(), ['node_list:gs_plan']),
        'contexts' => ['url.path'],
      ],
    ];
  }

  /**
   * @return array<string, mixed>
   */
  private function cta(NodeInterface $node, string $slug): array {
    $label = trim((string) $node->get('field_cta_label')->value) ?: (string) $this->t('Start a free trial');
    if ($node->get('field_url')->isEmpty()) {
      if (!$this->modules->moduleExists('gs_billing')) {
        return [];
      }
      $url = Url::fromRoute('gs_billing.pricing');
    }
    else {
      $url = $node->get('field_url')->first()->getUrl();
    }
    $query = $url->getOption('query') ?: [];
    $query += ['utm_source' => 'landing', 'utm_campaign' => $slug];
    $url->setOption('query', $query);
    $url->setOption('attributes', ['class' => ['gs-landing__cta', 'gs-landing__btn']]);
    return Link::fromTextAndUrl($label, $url)->toRenderable();
  }

  /**
   * @return list<array{title: string, amount: string, cadence: string, trial: string, features: list<string>, url: string, highlight: bool, cta: string}>
   */
  private function planCards(string $slug): array {
    if (!$this->modules->moduleExists('gs_billing') || !\Drupal::hasService('gs_billing.billing')) {
      return [];
    }
    $cards = [];
    foreach (\Drupal::service('gs_billing.billing')->activePlans() as $plan) {
      $interval = (string) $plan->get('field_billing_interval')->value;
      $cents = (int) $plan->get('field_price_cents')->value;
      if ($interval === 'year' && $cents > 0) {
        continue;
      }
      $features = array_values(array_filter(array_map('trim', explode("\n", (string) $plan->get('field_features')->value))));
      $mn = (string) $plan->get('field_machine_name')->value;
      $days = (int) $plan->get('field_trial_days')->value;
      $cards[] = [
        'title' => $this->publicTitle((string) $plan->label()),
        'amount' => $cents === 0 ? '$0' : Billing::money($cents),
        'cadence' => $cents === 0 ? '' : ($interval === 'year' ? (string) $this->t('per year') : (string) $this->t('per month')),
        'trial' => $days > 0 ? (string) $this->t('@d-day trial', ['@d' => $days]) : '',
        'features' => $features,
        'url' => Url::fromRoute('gs_billing.subscribe', ['slug' => $mn], [
          'query' => ['utm_source' => 'landing', 'utm_campaign' => $slug],
        ])->toString(),
        'highlight' => $mn === 'supporter-monthly',
        'cta' => $mn === 'supporter-monthly'
          ? (string) $this->t('Start trial')
          : ($cents === 0 ? (string) $this->t('Start free') : (string) $this->t('Choose')),
      ];
    }
    return $cards;
  }

  /**
   * One hero beat: the chip label, the basemap, the single layer set, and a
   * camera that puts that layer on the open side of the hero.
   *
   * @param list<string> $layers
   * @param array{lon: float, lat: float, alt: float, heading: float, pitch: float} $view
   * @return array{label: string, basemap: string, layers: list<string>, view: array{lon: float, lat: float, alt: float, heading: float, pitch: float}}
   */
  private function frame(string $label, string $basemap, array $layers, array $view): array {
    return [
      'label' => $label,
      'basemap' => $basemap,
      'layers' => $layers,
      'view' => $view,
    ];
  }

  /**
   * Slideshow the hero walks. The iframe opens on the first frame. The rest
   * are posted as gs-preview:focus so each chip gets the globe to itself.
   *
   * @return list<array{label: string, basemap: string, layers: list<string>, view: array{lon: float, lat: float, alt: float, heading: float, pitch: float}}>
   */
  private function tour(string $slug): array {
    return match ($slug) {
      'nuclear' => [
        $this->frame('Esri World Imagery', 'satellite', [], ['lon' => -108.4, 'lat' => 33.6, 'alt' => 700000, 'heading' => 40, 'pitch' => -55]),
        $this->frame('Nuclear history', 'satellite', ['effects'], ['lon' => -107.7, 'lat' => 32.85, 'alt' => 360000, 'heading' => 50, 'pitch' => -68]),
      ],
      'live-map' => [
        $this->frame('Esri World Imagery', 'satellite', [], ['lon' => -98, 'lat' => 38, 'alt' => 5200000, 'heading' => -8, 'pitch' => -52]),
        $this->frame('Power outages', 'satellite', ['outages'], ['lon' => -97, 'lat' => 33, 'alt' => 1800000, 'heading' => -10, 'pitch' => -48]),
        $this->frame('Population', 'satellite', ['uspop', 'worldpop'], ['lon' => -86, 'lat' => 38, 'alt' => 1600000, 'heading' => -6, 'pitch' => -50]),
        $this->frame('Weather radar', 'satellite', ['radar'], ['lon' => -93, 'lat' => 39, 'alt' => 2400000, 'heading' => -8, 'pitch' => -50]),
        $this->frame('Fire', 'satellite', ['fire'], ['lon' => -118, 'lat' => 36, 'alt' => 900000, 'heading' => 8, 'pitch' => -48]),
        $this->frame('Hospitals', 'satellite', ['hospitals'], ['lon' => -88.4, 'lat' => 41.6, 'alt' => 220000, 'heading' => 24, 'pitch' => -48]),
        $this->frame('Police', 'satellite', ['police'], ['lon' => -74.5, 'lat' => 40.5, 'alt' => 160000, 'heading' => 28, 'pitch' => -46]),
        $this->frame('Sheriff', 'satellite', ['sheriff'], ['lon' => -97.5, 'lat' => 35.5, 'alt' => 700000, 'heading' => -8, 'pitch' => -48]),
      ],
      default => [
        $this->frame('Sentinel-2 cloudless', 'sentinel', [], ['lon' => 18, 'lat' => 14, 'alt' => 15500000, 'heading' => 8, 'pitch' => -58]),
        $this->frame('Population', 'sentinel', ['worldpop'], ['lon' => 22, 'lat' => 18, 'alt' => 8500000, 'heading' => 6, 'pitch' => -62]),
        $this->frame('Outages', 'sentinel', ['outages'], ['lon' => -98, 'lat' => 38, 'alt' => 4500000, 'heading' => -12, 'pitch' => -50]),
        $this->frame('Weather radar', 'sentinel', ['radar'], ['lon' => -94, 'lat' => 37, 'alt' => 5200000, 'heading' => -8, 'pitch' => -52]),
        $this->frame('Wildfires', 'sentinel', ['wildfires'], ['lon' => 18, 'lat' => 6, 'alt' => 11000000, 'heading' => 4, 'pitch' => -60]),
        $this->frame('Quakes', 'sentinel', ['quakes'], ['lon' => 118, 'lat' => 8, 'alt' => 14000000, 'heading' => -16, 'pitch' => -56]),
        $this->frame('Aircraft', 'sentinel', ['aircraft'], ['lon' => -95, 'lat' => 39, 'alt' => 2100000, 'heading' => -10, 'pitch' => -48]),
        $this->frame('Ships', 'sentinel', ['ships'], ['lon' => 1.4, 'lat' => 50.6, 'alt' => 620000, 'heading' => 18, 'pitch' => -42]),
        $this->frame('Satellites', 'sentinel', ['sats'], ['lon' => 12, 'lat' => 8, 'alt' => 26000000, 'heading' => 6, 'pitch' => -38]),
      ],
    };
  }

  /**
   * @param array{basemap: string, layers: list<string>, view: array<string, float>, chips: list<string>} $shot
   */
  public function globeEmbedUrl(array $shot = []): string {
    $app = $this->appUrl();
    if ($app === '') {
      return '';
    }
    $url = $app . '?welcome=0&embed=1';
    if ($shot !== []) {
      $payload = [
        'basemap' => $shot['basemap'],
        'layers' => $shot['layers'],
        'view' => $shot['view'],
      ];
      $url .= '#gs-shot=' . rawurlencode((string) json_encode($payload));
    }
    return $url;
  }

  public function appUrl(): string {
    if ($this->modules->moduleExists('gs_preview') && \Drupal::hasService('gs_preview.context')) {
      return rtrim(\Drupal::service('gs_preview.context')->appUrl(), '/') . '/';
    }
    $env = (string) (getenv('GS_PREVIEW_APP_URL') ?: '');
    return $env !== '' ? rtrim($env, '/') . '/' : '';
  }

  /**
   * Strip seed suffixes so the public card reads "Supporter", not "Supporter (test) — monthly".
   */
  private function publicTitle(string $label): string {
    $label = preg_replace('/\s*\(test\)/iu', '', $label) ?? $label;
    $label = preg_replace('/\s+[\x{2010}-\x{2015}\-]\s+\p{L}+$/u', '', $label) ?? $label;
    return trim($label);
  }

  private function eyebrow(string $slug): string {
    return match ($slug) {
      'nuclear' => (string) $this->t('Simulator'),
      'live-map' => (string) $this->t('Live map'),
      default => (string) $this->t('Live globe'),
    };
  }

  /**
   * @return list<array{title: string, html: string}>
   */
  private function sections(string $rest): array {
    if ($rest === '' || !preg_match('/^##\s+/m', $rest)) {
      return [];
    }
    $parts = preg_split('/^##\s+/m', $rest) ?: [];
    array_shift($parts);
    $out = [];
    foreach ($parts as $part) {
      $part = trim($part);
      if ($part === '') {
        continue;
      }
      if (!preg_match('/\A(.+?)(?:\n(.*))?\z/s', $part, $m)) {
        continue;
      }
      $body = trim($m[2] ?? '');
      $out[] = [
        'title' => trim($m[1]),
        'html' => $body === '' ? '' : $this->markdown->toHtml($body),
      ];
    }
    return $out;
  }

  /**
   * @return array{0: string, 1: string}
   */
  private function splitLede(string $raw): array {
    if ($raw === '') {
      return ['', ''];
    }
    if (preg_match('/\A(.+?)(?:\n[ \t]*\n(.*))?\z/s', $raw, $m)) {
      return [trim($m[1]), trim($m[2] ?? '')];
    }
    return [$raw, ''];
  }

}
