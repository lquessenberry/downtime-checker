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
    $tour = $this->beats($slug);
    $play = in_array($slug, ['global-status', 'nuclear', 'live-map'], TRUE);
    $globe = $this->globeEmbedUrl($tour[0]);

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
      '#globe' => $globe,
      '#globe_origin' => $globe === '' ? '' : (string) preg_replace('#^(https?://[^/]+).*$#', '$1', $globe),
      '#zones' => $play ? $this->zones() : [],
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
   * One hero beat: the chip label, the basemap, the layer set, and a camera
   * aimed at a ground target. The target form (lon, lat, range, heading,
   * pitch) keeps the subject in the middle of the frame. The view form is the
   * equivalent camera position for embeds that only read "view".
   *
   * @param list<string> $layers
   * @param array{lon: float, lat: float, range: float, heading: float, pitch: float} $target
   * @return array{id: string, label: string, basemap: string, layers: list<string>, target: array{lon: float, lat: float, range: float, heading: float, pitch: float}, view: array{lon: float, lat: float, alt: float, heading: float, pitch: float}}
   */
  public static function frame(string $id, string $label, string $basemap, array $layers, array $target): array {
    return [
      'id' => $id,
      'label' => $label,
      'basemap' => $basemap,
      'layers' => $layers,
      'target' => $target,
      'view' => self::aim($target),
    ];
  }

  /**
   * Camera position that looks at a ground target from range metres away.
   * Flat-earth offset on a sphere; good to a few km under 6000 km.
   *
   * @param array{lon: float, lat: float, range: float, heading: float, pitch: float} $t
   * @return array{lon: float, lat: float, alt: float, heading: float, pitch: float}
   */
  public static function aim(array $t): array {
    $pitch = max(-90.0, min(-5.0, (float) $t['pitch']));
    $range = max(1000.0, (float) $t['range']);
    $alt = $range * sin(deg2rad(-$pitch));
    $back = $range * cos(deg2rad(-$pitch));
    $lon = (float) $t['lon'];
    $lat = (float) $t['lat'];
    if ($back > 1.0) {
      $r = 6371008.8;
      $d = $back / $r;
      $brg = deg2rad(fmod((float) $t['heading'] + 180.0, 360.0));
      $la1 = deg2rad($lat);
      $lo1 = deg2rad($lon);
      $la2 = asin(sin($la1) * cos($d) + cos($la1) * sin($d) * cos($brg));
      $lo2 = $lo1 + atan2(sin($brg) * sin($d) * cos($la1), cos($d) - sin($la1) * sin($la2));
      $lat = rad2deg($la2);
      $lon = fmod(rad2deg($lo2) + 540.0, 360.0) - 180.0;
    }
    return [
      'lon' => round($lon, 4),
      'lat' => round($lat, 4),
      'alt' => round($alt),
      'heading' => (float) $t['heading'],
      'pitch' => $pitch,
    ];
  }

  /**
   * Slideshow the hero walks, one beat per chip. Each beat has a baked
   * poster (and a loop on wide screens) from scripts/bake-landing-views.mjs,
   * so the hero never waits on the live globe. Change a beat here, then
   * re-run the bake: LandingBakeTest fails while the manifest is stale.
   *
   * Basemaps: "marble" is NASA GIBS Blue Marble (free). "satellite" is the
   * app's aerial photo, used only for the close-up beats.
   *
   * @return list<array<string, mixed>>
   */
  public static function tour(string $slug): array {
    $t = static fn (float $lon, float $lat, float $range, float $heading = 0.0, float $pitch = -90.0) => [
      'lon' => $lon, 'lat' => $lat, 'range' => $range, 'heading' => $heading, 'pitch' => $pitch,
    ];
    return match ($slug) {
      'nuclear' => [
        self::frame('trinity', 'Trinity site', 'satellite', ['effects'], $t(-106.4754, 33.6773, 95000, 18, -52)),
        self::frame('history', 'Nuclear history', 'satellite', ['effects'], $t(-109.5, 35.4, 1500000, 8, -62)),
      ],
      'live-map' => [
        self::frame('us', 'US overview', 'satellite', [], $t(-97.0, 38.6, 5600000, 0, -80)),
        self::frame('outages', 'Power outages', 'satellite', ['outages'], $t(-95.5, 37.0, 4600000, 0, -72)),
        self::frame('people', 'Population', 'satellite', ['uspop'], $t(-96.5, 38.6, 5200000, 0, -78)),
        self::frame('radar', 'Weather radar', 'satellite', ['radar'], $t(-92.0, 37.5, 3800000, 0, -68)),
        self::frame('hospitals', 'Hospitals and fire', 'satellite', ['hospitals', 'fire'], $t(-87.75, 41.85, 170000, 12, -58)),
        self::frame('police', 'Police and sheriff', 'satellite', ['police', 'sheriff'], $t(-97.5, 35.47, 230000, 10, -58)),
      ],
      default => [
        self::frame('globe', 'Live globe', 'marble', [], $t(-28.0, 18.0, 17000000)),
        self::frame('outages', 'Outages', 'marble', ['outages'], $t(-96.0, 38.0, 4800000, 0, -74)),
        self::frame('radar', 'Weather radar', 'marble', ['radar'], $t(-92.0, 37.0, 4000000, 0, -68)),
        self::frame('hazards', 'Fires and quakes', 'marble', ['wildfires', 'quakes'], $t(165.0, 8.0, 17500000)),
        self::frame('traffic', 'Aircraft and ships', 'marble', ['aircraft', 'ships'], $t(2.0, 49.0, 3200000, 0, -66)),
      ],
    };
  }

  /**
   * Stable key for a beat's camera and layers. The bake manifest stores it so
   * a changed beat shows up as stale instead of a wrong poster.
   *
   * @param array<string, mixed> $frame
   */
  public static function beatKey(array $frame): string {
    return substr(hash('sha256', (string) json_encode([$frame['basemap'], $frame['layers'], $frame['target']])), 0, 12);
  }

  /**
   * Tour beats with their baked poster, LQIP and loop from the manifest.
   *
   * @return list<array<string, mixed>>
   */
  public function beats(string $slug): array {
    $manifest = self::manifest();
    $baked = $manifest['slugs'][$slug] ?? [];
    $base = self::assetBase();
    $v = rawurlencode((string) ($manifest['version'] ?? '0'));
    $out = [];
    foreach (self::tour($slug) as $i => $frame) {
      $key = self::beatKey($frame);
      $b = $baked[$i] ?? NULL;
      $poster = NULL;
      if (is_array($b) && ($b['id'] ?? '') === $frame['id']) {
        $url = static fn (?string $f) => $f ? $base . $f . '?v=' . $v : '';
        $poster = [
          'stale' => ($b['key'] ?? '') !== $key,
          'lqip' => preg_match('#^data:image/(webp|jpeg|png);base64,[A-Za-z0-9+/=]+$#', (string) ($b['lqip'] ?? '')) ? (string) $b['lqip'] : '',
        ];
        foreach (['wide', 'square'] as $shape) {
          if (!empty($b[$shape]['webp'])) {
            $poster[$shape] = [
              'avif' => $url($b[$shape]['avif'] ?? NULL),
              'webp' => $url($b[$shape]['webp']),
              'w' => (int) ($b[$shape]['w'] ?? 0),
              'h' => (int) ($b[$shape]['h'] ?? 0),
            ];
          }
        }
        if (!empty($b['loop']['webm']) || !empty($b['loop']['mp4'])) {
          $poster['loop'] = [
            'webm' => $url($b['loop']['webm'] ?? NULL),
            'mp4' => $url($b['loop']['mp4'] ?? NULL),
          ];
        }
        if (empty($poster['wide'])) {
          $poster = NULL;
        }
      }
      $frame['key'] = $key;
      $frame['poster'] = $poster;
      $out[] = $frame;
    }
    return $out;
  }

  /**
   * Baked views manifest (assets/landing/manifest.json), or empty.
   *
   * @return array<string, mixed>
   */
  public static function manifest(): array {
    static $cache = NULL;
    if ($cache === NULL) {
      $raw = @file_get_contents(dirname(__DIR__) . '/assets/landing/manifest.json');
      $data = $raw === FALSE ? NULL : json_decode($raw, TRUE);
      $cache = is_array($data) ? $data : [];
    }
    return $cache;
  }

  private static function assetBase(): string {
    $path = \Drupal::hasService('extension.list.module')
      ? \Drupal::service('extension.list.module')->getPath('gs_marketing')
      : 'modules/custom/gs_marketing';
    return base_path() . $path . '/assets/landing/';
  }

  /**
   * Damage-zone order, colours and short labels for the schematic Nuke Me
   * preview. No radii: the preview spaces rings evenly (see admin-ui
   * lib/rings.ts). Falls back to the published seed when gs_app_data is off.
   *
   * @return list<array{label: string, color: string}>
   */
  private function zones(): array {
    $rows = [];
    try {
      if ($this->modules->moduleExists('gs_app_data')) {
        $storage = \Drupal::entityTypeManager()->getStorage('node');
        foreach ($storage->loadByProperties(['type' => 'gs_blast_zone', 'status' => 1]) as $n) {
          $status = $n->hasField('field_status') ? (string) $n->get('field_status')->value : '';
          if (!in_array($status, ['active', ''], TRUE)) {
            continue;
          }
          $rows[] = [
            'label' => (string) $n->label(),
            'color' => $n->hasField('field_color') ? (string) $n->get('field_color')->value : '',
            'weight' => $n->hasField('field_weight') ? (int) $n->get('field_weight')->value : 0,
          ];
        }
      }
    }
    catch (\Throwable) {
      $rows = [];
    }
    if ($rows === []) {
      $seed = @file_get_contents(dirname(__DIR__, 2) . '/gs_app_data/seed/blast_zones.json');
      foreach ((json_decode((string) $seed, TRUE)['items'] ?? []) as $z) {
        $rows[] = ['label' => (string) $z['label'], 'color' => (string) ($z['color'] ?? ''), 'weight' => (int) ($z['w'] ?? 0)];
      }
    }
    usort($rows, static fn ($a, $b) => $a['weight'] <=> $b['weight']);
    $out = [];
    foreach (array_slice($rows, 0, 7) as $r) {
      $label = trim((string) preg_replace('/\s*\(.*\)\s*$/', '', $r['label']));
      $out[] = [
        'label' => mb_substr($label, 0, 40),
        'color' => preg_match('/^#[0-9a-fA-F]{3,8}$/', $r['color']) ? $r['color'] : '#ff9500',
      ];
    }
    return $out;
  }

  /**
   * @param array<string, mixed> $shot
   */
  public function globeEmbedUrl(array $shot = []): string {
    $app = $this->appUrl();
    if ($app === '') {
      return '';
    }
    // splash=classic: the embed never shows the boot splash, and classic
    // mode skips the video splash preloads (poster, frame0, end still, MP4s).
    $url = $app . '?welcome=0&embed=1&splash=classic';
    if ($shot !== []) {
      $payload = [
        'basemap' => $shot['basemap'],
        'layers' => $shot['layers'],
        'view' => $shot['view'],
      ];
      if (isset($shot['target'])) {
        $payload['target'] = $shot['target'];
      }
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
