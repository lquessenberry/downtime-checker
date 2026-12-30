<?php

declare(strict_types=1);

namespace Drupal\gs_demo;

use Drupal\Core\Extension\ModuleHandlerInterface;
use Drupal\Core\StringTranslation\StringTranslationTrait;
use Drupal\Core\Url;
use Drupal\gs_marketing\Landing;
use Drupal\gs_support\Markdown;
use Drupal\node\NodeInterface;

/**
 * Builds the /demo/{slug} page: player config, instant poster, summary.
 */
final class DemoBuilder {

  use StringTranslationTrait;

  /** Poster: at most this many markers in the server-rendered SVG. */
  public const POSTER_MARKS = 700;

  public function __construct(
    private readonly DemoData $data,
    private readonly Landing $landing,
    private readonly ?Markdown $markdown,
    private readonly ModuleHandlerInterface $modules,
  ) {}

  public function find(string $slug): ?NodeInterface {
    $found = \Drupal::entityTypeManager()->getStorage('node')->loadByProperties(['type' => 'gs_demo', 'field_machine_name' => $slug]);
    $n = $found ? reset($found) : NULL;
    if (!$n instanceof NodeInterface || !$n->isPublished() || ((string) $n->get('field_status')->value ?: 'active') !== 'active') {
      return NULL;
    }
    return $n;
  }

  /**
   * The demo paired with a landing, for its "Watch the demo" button.
   *
   * @return array{url: string, label: string}|null
   */
  public function forLanding(string $landing): ?array {
    try {
      $storage = \Drupal::entityTypeManager()->getStorage('node');
      $ids = $storage->getQuery()->accessCheck(FALSE)->condition('type', 'gs_demo')->condition('status', 1)->condition('field_demo_landing', $landing)->sort('nid')->range(0, 5)->execute();
      foreach ($storage->loadMultiple($ids) as $n) {
        if (((string) $n->get('field_status')->value ?: 'active') !== 'active') {
          continue;
        }
        $kind = (string) $n->get('field_demo_kind')->value;
        return [
          'url' => Url::fromRoute('gs_demo.demo', ['slug' => (string) $n->get('field_machine_name')->value])->toString(),
          'label' => $kind === 'scan' ? (string) $this->t('Watch the scan demo') : ($kind === 'chain' ? (string) $this->t('Watch your demo') : (string) $this->t('Take the tour')),
        ];
      }
    }
    catch (\Throwable) {
    }
    return NULL;
  }

  /**
   * One step per line: id | label | filter | camera | caption.
   *
   * @return list<array<string, mixed>>
   */
  public static function parseSteps(string $text): array {
    $out = [];
    foreach (preg_split('/\R/', $text) ?: [] as $line) {
      $line = trim($line);
      if ($line === '' || str_starts_with($line, '#')) {
        continue;
      }
      $p = array_map('trim', explode('|', $line));
      $id = strtolower($p[0]);
      if (!preg_match('/^[a-z0-9][a-z0-9\-]{0,60}$/', $id)) {
        continue;
      }
      $step = ['id' => $id, 'label' => mb_substr($p[1] ?? $id, 0, 60) ?: $id, 'filter' => [], 'camera' => NULL, 'caption' => mb_substr($p[4] ?? '', 0, 300)];
      foreach (array_filter(array_map('trim', explode(';', $p[2] ?? ''))) as $cond) {
        if (preg_match('/^(kind|group|status)=([0-9,\s]+)$/', $cond, $m)) {
          $step['filter'][$m[1]] = array_values(array_map('intval', array_filter(array_map('trim', explode(',', $m[2])), 'strlen')));
        }
        elseif (preg_match('/^beat=([a-z0-9\-]{1,40})$/', $cond, $m)) {
          $step['beat'] = $m[1];
        }
        elseif (preg_match('/^only=([a-z0-9\-,\s]{1,200})$/', $cond, $m)) {
          // Chain parts: play only these steps of the linked demo.
          $step['only'] = array_values(array_filter(array_map('trim', explode(',', $m[1])), 'strlen'));
        }
      }
      $cam = array_map('trim', explode(',', $p[3] ?? ''));
      if (count($cam) >= 3 && is_numeric($cam[0]) && is_numeric($cam[1]) && is_numeric($cam[2])) {
        $step['camera'] = [max(-180.0, min(180.0, (float) $cam[0])), max(-85.0, min(85.0, (float) $cam[1])), max(1.0, min(40.0, (float) $cam[2]))];
      }
      $out[] = $step;
      if (count($out) >= 10) {
        break;
      }
    }
    return $out;
  }

  /**
   * Player config for one demo node (a chain expands its demos).
   *
   * @return array<string, mixed>
   */
  public function config(NodeInterface $n, int $depth = 0): array {
    $slug = (string) $n->get('field_machine_name')->value;
    $kind = (string) ($n->get('field_demo_kind')->value ?: 'scan');
    $source = (string) $n->get('field_demo_source')->value;
    $landing = (string) $n->get('field_demo_landing')->value;
    $steps = self::parseSteps((string) $n->get('field_demo_steps')->value);
    $cfg = [
      'slug' => $slug,
      'kind' => $kind,
      'title' => (string) $n->label(),
      'landing' => $landing !== '' ? Url::fromRoute('gs_marketing.landing', ['slug' => $landing])->toString() : '',
      'steps' => $steps,
    ];
    if ($kind === 'scan' && DemoData::valid($source)) {
      $snap = (string) $n->get('field_demo_snapshot')->value;
      $snap = preg_match('/^[a-z][a-z\-]{0,30}$/', $snap) ? $snap : $source;
      $cfg['source'] = $source;
      $cfg['dataUrl'] = Url::fromRoute('gs_demo.data', ['source' => $source])->toString();
      $cfg['snapshotUrl'] = $this->assetBase() . 'snapshots/' . $snap . '.json';
    }
    elseif ($kind === 'tour') {
      $beats = [];
      foreach ($this->landing->beats($landing) as $b) {
        $beats[$b['id']] = $b;
      }
      foreach ($cfg['steps'] as &$s) {
        $b = $beats[$s['beat'] ?? $s['id']] ?? NULL;
        if ($b) {
          $s['caption'] = $s['caption'] !== '' ? $s['caption'] : (string) ($b['caption'] ?? '');
          $s['credit'] = (string) ($b['credit'] ?? '');
          $s['poster'] = is_array($b['poster']) ? ['avif' => $b['poster']['wide']['avif'] ?? '', 'webp' => $b['poster']['wide']['webp'] ?? '', 'lqip' => $b['poster']['lqip'] ?? ''] : NULL;
        }
      }
      unset($s);
      $cfg['steps'] = array_values(array_filter($cfg['steps'], static fn ($s) => !empty($s['poster'])));
    }
    elseif ($kind === 'chain' && $depth === 0) {
      $parts = [];
      $leads = [];
      foreach ($steps as $s) {
        $leads[$s['id']] = ['label' => $s['label'], 'lead' => $s['caption'], 'only' => $s['only'] ?? []];
      }
      $chain = array_filter(array_map('trim', explode(',', (string) $n->get('field_demo_chain')->value)));
      if ($chain === []) {
        $chain = array_keys($leads);
      }
      foreach (array_slice(array_values($chain), 0, 6) as $c) {
        $d = $this->find($c);
        if (!$d || (string) $d->get('field_demo_kind')->value === 'chain') {
          continue;
        }
        $sub = $this->config($d, 1);
        if (!empty($leads[$c]['only'])) {
          $keep = $leads[$c]['only'];
          $sub['steps'] = array_values(array_filter($sub['steps'], static fn ($st) => in_array($st['id'], $keep, TRUE))) ?: $sub['steps'];
        }
        $sub['lead'] = $leads[$c]['lead'] ?? '';
        $sub['label'] = $leads[$c]['label'] ?? $sub['title'];
        $sub['url'] = Url::fromRoute('gs_demo.demo', ['slug' => $c])->toString();
        $parts[] = $sub;
      }
      $cfg['chain'] = $parts;
      $cfg['steps'] = [];
    }
    return $cfg;
  }

  private function assetBase(): string {
    $path = \Drupal::hasService('extension.list.module') ? \Drupal::service('extension.list.module')->getPath('gs_demo') : 'modules/custom/gs_demo';
    return base_path() . $path . '/';
  }

  /**
   * Server-rendered poster marks (no network call): the cached or recorded
   * data's non-normal items, so the first paint already shows the result.
   *
   * @return array{marks: list<array<string, mixed>>, rings: list<array<string, mixed>>, data: array<string, mixed>}
   */
  public function poster(array $cfg): array {
    $first = $cfg;
    if (($cfg['kind'] ?? '') === 'chain') {
      foreach ($cfg['chain'] ?? [] as $c) {
        if (($c['kind'] ?? '') === 'scan') {
          $first = $c;
          break;
        }
      }
    }
    if (($first['kind'] ?? '') !== 'scan' || empty($first['source'])) {
      return ['marks' => [], 'rings' => [], 'data' => []];
    }
    $d = $this->data->peek((string) $first['source']);
    $marks = [];
    $rings = [];
    if (!empty($d['history'])) {
      $at = [];
      foreach ($d['items'] ?? [] as $i) {
        $at[$i[4] . ',' . $i[5]][] = $i;
      }
      foreach ($at as $list) {
        $rings[] = ['x' => self::x((float) $list[0][5]), 'y' => self::y((float) $list[0][4]), 'n' => count($list)];
      }
    }
    else {
      foreach ($d['items'] ?? [] as $i) {
        if ((int) $i[3] === 0) {
          continue;
        }
        $marks[] = ['x' => self::x((float) $i[5]), 'y' => self::y((float) $i[4]), 's' => (int) $i[3]];
        if (count($marks) >= self::POSTER_MARKS) {
          break;
        }
      }
    }
    return ['marks' => $marks, 'rings' => $rings, 'data' => $d];
  }

  public static function x(float $lon): float {
    return round(($lon + 180) / 360 * 1000, 1);
  }

  public static function y(float $lat): float {
    return round((90 - $lat) / 180 * 500, 1);
  }

  /**
   * Starting view box for the first step's camera.
   */
  public static function viewBox(?array $camera): string {
    if (!$camera) {
      return '0 40 1000 400';
    }
    [$lon, $lat, $z] = $camera;
    $w = 1000 / $z;
    $h = 400 / $z;
    $x = max(0, min(1000 - $w, self::x($lon) - $w / 2));
    $y = max(0, min(500 - $h, self::y($lat) - $h / 2));
    return round($x, 1) . ' ' . round($y, 1) . ' ' . round($w, 1) . ' ' . round($h, 1);
  }

  /**
   * @return array<string, mixed>
   */
  public function build(NodeInterface $n): array {
    $slug = (string) $n->get('field_machine_name')->value;
    $cfg = $this->config($n);
    $poster = $this->poster($cfg);
    $d = $poster['data'];
    $raw = trim((string) $n->get('field_body_md')->value);
    $parts = preg_split('/\n[ \t]*\n/', $raw, 2) ?: [''];
    $firstStep = $cfg['steps'][0] ?? ($cfg['chain'][0]['steps'][0] ?? NULL);
    $cta = NULL;
    if (!$n->get('field_url')->isEmpty()) {
      $url = $n->get('field_url')->first()->getUrl();
      $url->setOption('query', ($url->getOption('query') ?: []) + ['utm_source' => 'demo', 'utm_campaign' => $slug]);
      $cta = ['url' => $url->toString(), 'label' => trim((string) $n->get('field_cta_label')->value) ?: (string) $this->t('Start 14-day trial')];
    }
    $personas = [];
    foreach ($n->get('field_personas')->referencedEntities() as $p) {
      $personas[] = (string) $p->get('field_machine_name')->value;
    }
    return [
      '#theme' => 'gs_demo',
      '#slug' => $slug,
      '#kind' => $cfg['kind'],
      '#headline' => (string) $n->get('field_headline')->value ?: (string) $n->label(),
      '#lede' => $parts[0] === '' ? '' : $this->markdownHtml($parts[0]),
      '#body' => isset($parts[1]) ? $this->markdownHtml($parts[1]) : '',
      '#config' => $cfg,
      '#map' => $this->assetBase() . 'assets/world-110m.svg',
      '#viewbox' => self::viewBox($firstStep['camera'] ?? NULL),
      '#marks' => $poster['marks'],
      '#rings' => $poster['rings'],
      '#summary' => $d['summary'] ?? [],
      '#legend' => $d['legend'] ?? [],
      '#sources' => $d['sources'] ?? [],
      '#recorded' => !empty($d['recorded']),
      '#history' => !empty($d['history']),
      '#unit' => (string) ($d['unit'] ?? 'documented damage zones'),
      '#updated' => (string) ($d['updated'] ?? ''),
      '#first_poster' => $cfg['kind'] === 'tour' ? ($cfg['steps'][0]['poster'] ?? NULL) : NULL,
      '#cta' => $cta,
      '#landing' => $cfg['landing'],
      '#app' => $this->landing->globeUrl(),
      '#related' => $this->related($slug),
      '#personas' => $personas,
      '#cache' => [
        'tags' => array_merge($n->getCacheTags(), ['node_list:gs_demo', 'node_list:gs_landing_page']),
        'contexts' => ['url.path'],
        'max-age' => 300,
      ],
    ];
  }

  /**
   * Other feature demos for the switcher (persona demos are not listed).
   *
   * @return list<array{url: string, label: string, current: bool}>
   */
  private function markdownHtml(string $text): string {
    if ($this->markdown) {
      return (string) $this->markdown->toHtml($text);
    }
    return nl2br(htmlspecialchars($text, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'));
  }

  public function related(string $slug): array {
    $out = [];
    foreach ((Generator::seed()['order'] ?? []) as $s) {
      $d = $this->find((string) $s);
      if ($d) {
        $out[] = ['url' => Url::fromRoute('gs_demo.demo', ['slug' => $s])->toString(), 'label' => trim(preg_replace('/\s+demo$/i', '', (string) $d->label()) ?? ''), 'current' => $s === $slug];
      }
    }
    return $out;
  }

}
