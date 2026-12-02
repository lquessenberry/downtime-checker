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
    $shot = $this->shot($slug);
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
      '#chips' => $shot['chips'],
      '#globe' => $this->globeEmbedUrl($shot),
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
   * Beauty shot for this landing: satellite basemap, the layers the page
   * brags about, and a camera that keeps that data in frame.
   *
   * @return array{basemap: string, layers: list<string>, view: array{lon: float, lat: float, alt: float, heading: float, pitch: float}, chips: list<string>}
   */
  private function shot(string $slug): array {
    return match ($slug) {
      'nuclear' => [
        'basemap' => 'satellite',
        'layers' => ['effects'],
        'view' => ['lon' => -107.7, 'lat' => 32.85, 'alt' => 360000, 'heading' => 50, 'pitch' => -68],
        'chips' => ['Esri World Imagery', 'Nuclear history'],
      ],
      'live-map' => [
        'basemap' => 'satellite',
        'layers' => ['outages', 'uspop', 'worldpop', 'radar', 'fire', 'hospitals', 'police', 'sheriff'],
        'view' => ['lon' => -91.4, 'lat' => 32.8, 'alt' => 1650000, 'heading' => -16, 'pitch' => -48],
        'chips' => ['Esri World Imagery', 'Power outages', 'Population', 'Weather radar', 'Fire', 'Hospitals', 'Police', 'Sheriff'],
      ],
      default => [
        'basemap' => 'sentinel',
        'layers' => ['worldpop', 'outages', 'radar', 'wildfires', 'quakes', 'aircraft', 'ships', 'sats'],
        'view' => ['lon' => 16, 'lat' => 8, 'alt' => 16800000, 'heading' => 4, 'pitch' => -72],
        'chips' => ['Sentinel-2 cloudless', 'Population', 'Outages', 'Weather radar', 'Wildfires', 'Quakes', 'Aircraft', 'Ships', 'Satellites'],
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
