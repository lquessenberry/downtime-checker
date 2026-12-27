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
    private readonly ?Markdown $markdown,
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
    $tour = $this->beats($slug, $node);
    $scenario = self::scenario($slug);
    $play = !empty($scenario['play']);
    $globe = $tour === [] ? '' : $this->globeEmbedUrl($tour[0]);
    $credits = array_values(array_unique(array_filter(array_map(static fn ($b) => (string) ($b['credit'] ?? ''), $tour))));

    $build = [
      '#theme' => 'gs_product_landing',
      '#headline' => $headline,
      '#lede' => $lede === '' ? '' : $this->markdownHtml($lede),
      '#body' => $rest === '' ? '' : $this->markdownHtml($rest),
      '#sections' => $sections,
      '#prose' => $sections === [] && $rest !== '' ? $this->markdownHtml($rest) : '',
      '#eyebrow' => $this->eyebrow($slug),
      '#slug' => $slug,
      '#cta' => $cta,
      '#secondary' => $secondary,
      '#chips' => array_column($tour, 'label'),
      '#tour' => $tour,
      '#captions' => array_values(array_filter(array_map(static fn ($b) => (string) ($b['caption'] ?? ''), $tour))) !== [],
      '#credits' => $credits,
      '#scenes' => $this->switcher($slug),
      '#replay' => $slug === 'nuclear' ? self::replays() : [],
      '#demo' => \Drupal::hasService('gs_demo.builder') ? \Drupal::service('gs_demo.builder')->forLanding($slug) : NULL,
      '#globe' => $globe,
      '#globe_origin' => $globe === '' ? '' : (string) preg_replace('#^(https?://[^/]+).*$#', '$1', $globe),
      '#zones' => $play ? $this->zones() : [],
      '#app' => $this->globeUrl(),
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
        'tags' => array_merge($node->getCacheTags(), ['node_list:gs_plan', 'node_list:gs_landing_page', 'node_list:gs_demo']),
        'contexts' => ['url.path'],
      ],
    ];
    // Other modules add to a landing (gs_tools: tool and demo links on
    // persona landings). Context: the landing node and its slug.
    $this->modules->alter('gs_marketing_landing', $build, $node, $slug);
    return $build;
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
  public static function frame(string $id, string $label, string $basemap, array $layers, array $target, string $caption = '', string $credit = ''): array {
    $f = [
      'id' => $id,
      'label' => $label,
      'basemap' => $basemap,
      'layers' => $layers,
      'target' => $target,
      'view' => self::aim($target),
    ];
    if ($caption !== '') {
      $f['caption'] = $caption;
    }
    if ($credit !== '') {
      $f['credit'] = $credit;
    }
    return $f;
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
   * Slideshow the hero walks, one beat per chip, from seed/scenarios.json.
   * Each beat has a baked poster (and a loop on wide screens) from
   * scripts/bake-landing-views.mjs, so the hero never waits on the live
   * globe. Change a beat there, then re-run the bake: tests/marketing fails
   * while the manifest is stale. An unknown slug gets the home landing's beats.
   *
   * Basemaps: "marble" is NASA GIBS Blue Marble (free). "satellite" is the
   * app's aerial photo (Esri World Imagery), used for the closer beats.
   *
   * @return list<array<string, mixed>>
   */
  public static function tour(string $slug): array {
    $s = self::scenario($slug) ?: self::scenario('global-status');
    $out = [];
    foreach (($s['beats'] ?? []) as $b) {
      $f = self::beatFromArray(is_array($b) ? $b : []);
      if ($f !== NULL) {
        $out[] = $f;
      }
    }
    return $out;
  }

  /**
   * seed/scenarios.json, read once per request.
   *
   * @return array<string, mixed>
   */
  private static function registry(): array {
    static $cache = NULL;
    if ($cache === NULL) {
      $raw = @file_get_contents(dirname(__DIR__) . '/seed/scenarios.json');
      $data = $raw === FALSE ? NULL : json_decode($raw, TRUE);
      $cache = is_array($data) ? $data : [];
    }
    return $cache;
  }

  /**
   * Every scenario in the registry, keyed by landing slug.
   *
   * @return array<string, array<string, mixed>>
   */
  public static function scenarios(): array {
    $s = self::registry()['scenarios'] ?? NULL;
    return is_array($s) ? $s : [];
  }

  /**
   * Switcher order: registry "order" first, then any other scenario.
   *
   * @return list<string>
   */
  public static function order(): array {
    $order = array_values(array_filter((array) (self::registry()['order'] ?? []), 'is_string'));
    foreach (array_keys(self::scenarios()) as $slug) {
      if (!in_array($slug, $order, TRUE)) {
        $order[] = (string) $slug;
      }
    }
    return $order;
  }

  /**
   * Historic replays (seed/replays.json) for the nuclear landing, keyed by
   * beat id, with the cited sources. Documented figures only.
   *
   * @return array<string, mixed>
   */
  public static function replays(): array {
    static $cache = NULL;
    if ($cache === NULL) {
      $raw = @file_get_contents(dirname(__DIR__) . '/seed/replays.json');
      $data = $raw === FALSE ? NULL : json_decode($raw, TRUE);
      $cache = is_array($data) && is_array($data['replays'] ?? NULL) ? $data : [];
      unset($cache['_doc']);
    }
    return $cache;
  }

  /**
   * @return array<string, mixed>
   */
  public static function scenario(string $slug): array {
    return self::scenarios()[$slug] ?? [];
  }

  /**
   * One registry or editor beat to a frame, or NULL when it is unusable.
   * Numbers are cast to float so the bake key matches the PHP-built beats.
   *
   * @param array<string, mixed> $b
   * @return array<string, mixed>|null
   */
  public static function beatFromArray(array $b): ?array {
    $id = strtolower(trim((string) ($b['id'] ?? '')));
    $t = $b['target'] ?? NULL;
    if (!preg_match('/^[a-z0-9][a-z0-9\-]{0,40}$/', $id) || !is_array($t) || count($t) < 3) {
      return NULL;
    }
    $t = array_values($t);
    foreach ($t as $v) {
      if (!is_numeric($v)) {
        return NULL;
      }
    }
    $lon = (float) $t[0];
    $lat = (float) $t[1];
    $range = (float) $t[2];
    if ($lon < -180 || $lon > 180 || $lat < -90 || $lat > 90 || $range < 1000 || $range > 400000000) {
      return NULL;
    }
    $basemap = (string) ($b['basemap'] ?? 'marble');
    if (!in_array($basemap, ['marble', 'satellite', 'osm', 'topo', 'dark', 'streets'], TRUE)) {
      $basemap = 'marble';
    }
    $layers = array_values(array_filter(array_map(static fn ($k) => strtolower(trim((string) $k)), (array) ($b['layers'] ?? [])), static fn ($k) => (bool) preg_match('/^[a-z0-9][a-z0-9_\-]{0,60}$/', $k)));
    $label = trim((string) ($b['label'] ?? $id));
    return self::frame(
      $id,
      mb_substr($label === '' ? $id : $label, 0, 40),
      $basemap,
      array_slice($layers, 0, 6),
      ['lon' => $lon, 'lat' => $lat, 'range' => $range, 'heading' => (float) ($t[3] ?? 0.0), 'pitch' => (float) ($t[4] ?? -90.0)],
      mb_substr(trim((string) ($b['caption'] ?? '')), 0, 160),
      mb_substr(trim((string) ($b['credit'] ?? '')), 0, 320),
    );
  }

  /**
   * Editor override from the landing page's "Hero views" field. One beat per
   * line: id | label | basemap | layer, layer | lon, lat, range[, heading,
   * pitch] | caption | credit. Blank lines and lines starting with # are
   * skipped; a line that does not parse is skipped too.
   *
   * @return list<array<string, mixed>>
   */
  public static function parseBeats(string $text): array {
    $out = [];
    $seen = [];
    foreach (preg_split('/\R/', $text) ?: [] as $line) {
      $line = trim($line);
      if ($line === '' || str_starts_with($line, '#')) {
        continue;
      }
      $p = array_map('trim', explode('|', $line));
      if (count($p) < 5) {
        continue;
      }
      $f = self::beatFromArray([
        'id' => $p[0],
        'label' => $p[1],
        'basemap' => $p[2],
        'layers' => $p[3] === '' ? [] : explode(',', $p[3]),
        'target' => array_map('trim', explode(',', $p[4])),
        'caption' => $p[5] ?? '',
        'credit' => $p[6] ?? '',
      ]);
      if ($f !== NULL && !isset($seen[$f['id']])) {
        $seen[$f['id']] = TRUE;
        $out[] = $f;
      }
      if (count($out) >= 8) {
        break;
      }
    }
    return $out;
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
  public function beats(string $slug, ?NodeInterface $node = NULL): array {
    $manifest = self::manifest();
    $baked = $manifest['slugs'][$slug] ?? [];
    $byId = [];
    foreach ($baked as $entry) {
      if (is_array($entry) && isset($entry['id'])) {
        $byId[(string) $entry['id']] = $entry;
      }
    }
    $base = self::assetBase();
    $v = rawurlencode((string) ($manifest['version'] ?? '0'));
    $frames = self::tour($slug);
    if ($node && $node->hasField('field_hero_beats') && trim((string) $node->get('field_hero_beats')->value) !== '') {
      $edited = self::parseBeats((string) $node->get('field_hero_beats')->value);
      if ($edited !== []) {
        $frames = $edited;
      }
    }
    $out = [];
    foreach ($frames as $i => $frame) {
      $key = self::beatKey($frame);
      // Posters are matched by beat id, so an editor can reorder beats.
      $b = $byId[$frame['id']] ?? NULL;
      // A beat copied from another landing (persona landings reuse feature
      // beats) has no poster under this slug: reuse the one baked for the
      // same camera and layers anywhere in the manifest.
      if (!is_array($b) || ($b['key'] ?? '') !== $key) {
        $b = self::bakedByKey()[$key] ?? $b;
        if (is_array($b) && ($b['key'] ?? '') === $key) {
          $b['id'] = $frame['id'];
        }
      }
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
        if (!empty($b['loop']['webm']) || !empty($b['loop']['ogg']) || !empty($b['loop']['mp4'])) {
          $poster['loop'] = [
            'webm' => $url($b['loop']['webm'] ?? NULL),
            'ogg' => $url($b['loop']['ogg'] ?? NULL),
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

  /**
   * Every baked beat in the manifest, keyed by its camera/layers key.
   *
   * @return array<string, array<string, mixed>>
   */
  public static function bakedByKey(): array {
    static $cache = NULL;
    if ($cache === NULL) {
      $cache = [];
      foreach ((self::manifest()['slugs'] ?? []) as $entries) {
        foreach ((array) $entries as $e) {
          if (is_array($e) && !empty($e['key']) && !isset($cache[$e['key']])) {
            $cache[(string) $e['key']] = $e;
          }
        }
      }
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

  /**
   * Public link to the live globe for CTAs and nav. With GS_GLOBE_PATH set
   * (single-origin front door, e.g. /globe) it is that same-origin path;
   * otherwise the app's own URL. Embeds, preview and server fetches keep
   * using appUrl().
   */
  public function globeUrl(): string {
    $path = self::globePath();
    return $path !== '' ? $path : $this->appUrl();
  }

  /** GS_GLOBE_PATH when it is a clean absolute path, else ''. */
  public static function globePath(): string {
    $path = trim((string) (getenv('GS_GLOBE_PATH') ?: ''));
    return preg_match('#^/[a-z0-9][a-z0-9/_-]*$#i', $path) ? rtrim($path, '/') : '';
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

  /**
   * Scenario switcher: every published, active landing in the registry, in
   * order, with its first baked poster as the thumbnail and its first beat so
   * the live globe can fly there before the page changes.
   *
   * @return list<array{slug: string, title: string, url: string, current: bool, thumb: string, lqip: string, wide: string, focus: array<string, mixed>}>
   */
  public function switcher(string $slug): array {
    $order = self::order();
    if (count($order) < 2) {
      return [];
    }
    $live = [];
    try {
      $storage = \Drupal::entityTypeManager()->getStorage('node');
      $ids = $storage->getQuery()->accessCheck(FALSE)
        ->condition('type', 'gs_landing_page')
        ->condition('status', 1)
        ->condition('field_machine_name', $order, 'IN')
        ->execute();
      foreach ($storage->loadMultiple($ids) as $n) {
        $st = (string) ($n->get('field_status')->value ?: 'active');
        if ($st === 'active' && !$n->get('field_noindex')->value) {
          $live[(string) $n->get('field_machine_name')->value] = TRUE;
        }
      }
    }
    catch (\Throwable) {
      return [];
    }
    $out = [];
    foreach ($order as $s) {
      if (!isset($live[$s]) && $s !== $slug) {
        continue;
      }
      $beats = $this->beats($s);
      $first = $beats[0] ?? NULL;
      if (!$first) {
        continue;
      }
      $p = $first['poster'] ?? NULL;
      $out[] = [
        'slug' => $s,
        'title' => (string) (self::scenario($s)['title'] ?? $s),
        'url' => Url::fromRoute('gs_marketing.landing', ['slug' => $s])->toString(),
        'current' => $s === $slug,
        'thumb' => is_array($p) ? (string) ($p['square']['webp'] ?? $p['wide']['webp'] ?? '') : '',
        'lqip' => is_array($p) ? (string) ($p['lqip'] ?? '') : '',
        'wide' => is_array($p) ? (string) ($p['wide']['avif'] ?: $p['wide']['webp']) : '',
        'focus' => ['basemap' => $first['basemap'], 'layers' => $first['layers'], 'view' => $first['view'], 'target' => $first['target']],
      ];
    }
    return count($out) > 1 ? $out : [];
  }

  private function eyebrow(string $slug): string {
    $e = trim((string) (self::scenario($slug)['eyebrow'] ?? ''));
    if ($e !== '') {
      return $e;
    }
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
        'html' => $body === '' ? '' : $this->markdownHtml($body),
      ];
    }
    return $out;
  }

  /**
   * @return array{0: string, 1: string}
   */
  private function markdownHtml(string $text): string {
    if ($this->markdown) {
      return (string) $this->markdown->toHtml($text);
    }
    return nl2br(htmlspecialchars($text, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'));
  }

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
