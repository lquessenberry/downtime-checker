<?php

declare(strict_types=1);

namespace Drupal\gs_funnel\Persona;

/**
 * Persona facts for the funnel, read from the persona seed
 * (gs_persona/seed/personas.json) and the layer seed (gs_core/seed/layers.json).
 *
 * Layers that are crime, designation, firearms or violence topics, or opt-in
 * layers, are never offered in a funnel email or on a funnel block, whatever
 * the persona seed lists.
 */
final class PersonaCatalog {

  /** Layer sensitivities that never appear in funnel copy. */
  private const BLOCKED_SENSITIVITY = ['crime', 'designation', 'firearms', 'violence'];

  /** Layer keys never offered in funnel copy (surveillance and crime topics). */
  private const BLOCKED_KEY = '/crime|alpr|flock|offender|nsopw|splc|adl|militia|firearm|surveil|cctv|gang|arrest/i';

  /** @var array<string, array<string, mixed>>|null */
  private ?array $personas = NULL;

  /** @var array<string, array<string, mixed>>|null */
  private ?array $layers = NULL;

  /** @var array<string, string>|null */
  private ?array $landingTitles = NULL;

  public function __construct(
    private readonly string $personaFile,
    private readonly string $layerFile,
    private readonly string $scenarioFile = '',
  ) {}

  /**
   * @return array<string, array<string, mixed>>
   */
  public function all(): array {
    if ($this->personas === NULL) {
      $this->personas = [];
      $data = self::readJson($this->personaFile);
      foreach ((array) ($data['items'] ?? []) as $p) {
        if (is_array($p) && !empty($p['id']) && preg_match('/^[a-z0-9][a-z0-9\-]{0,100}$/', (string) $p['id'])) {
          $this->personas[(string) $p['id']] = $p;
        }
      }
    }
    return $this->personas;
  }

  /**
   * @return list<string>
   */
  public function slugs(): array {
    return array_keys($this->all());
  }

  public function has(string $slug): bool {
    return isset($this->all()[$slug]);
  }

  /**
   * @return array<string, mixed>|null
   */
  public function get(string $slug): ?array {
    return $this->all()[$slug] ?? NULL;
  }

  public function archetype(string $slug): string {
    $p = $this->get($slug);
    return $p ? trim((string) ($p['archetype'] ?? '')) : '';
  }

  /**
   * Layer keys safe to show, in the persona's own order.
   *
   * @return list<string>
   */
  public function safeLayerKeys(string $slug, int $limit = 5): array {
    $p = $this->get($slug);
    $keys = $p ? array_values(array_filter((array) ($p['layers'] ?? []), 'is_string')) : [];
    $out = [];
    foreach ($keys as $key) {
      if ($this->isSafeLayer($key)) {
        $out[] = $key;
      }
      if (count($out) >= $limit) {
        break;
      }
    }
    return $out;
  }

  public function isSafeLayer(string $key): bool {
    if (preg_match(self::BLOCKED_KEY, $key)) {
      return FALSE;
    }
    $l = $this->layers()[$key] ?? NULL;
    if ($l === NULL) {
      return FALSE;
    }
    if (!empty($l['opt_in']) || in_array((string) ($l['sensitivity'] ?? 'none'), self::BLOCKED_SENSITIVITY, TRUE)) {
      return FALSE;
    }
    return !preg_match(self::BLOCKED_KEY, (string) ($l['name'] ?? ''));
  }

  /**
   * A readable layer name ("LIVE AIR TRAFFIC" becomes "Live Air Traffic").
   */
  public function layerName(string $key): string {
    $name = trim((string) ($this->layers()[$key]['name'] ?? $key));
    if ($name !== strtoupper($name)) {
      return $name;
    }
    $small = ['OF', 'IN', 'AND', 'THE', 'FOR', 'TO', 'ON', 'A', 'OR'];
    $words = [];
    foreach (preg_split('/\s+/', $name) ?: [] as $i => $w) {
      if ($i > 0 && in_array($w, $small, TRUE)) {
        $words[] = strtolower($w);
      }
      elseif (strlen($w) <= 3 || !preg_match('/[A-Z]{2}/', $w)) {
        $words[] = $w;
      }
      else {
        $words[] = ucfirst(strtolower($w));
      }
    }
    return implode(' ', $words);
  }

  /**
   * The persona's landing scenarios (slug, title), skipping unknown ones.
   *
   * @return list<array{slug: string, title: string}>
   */
  public function landings(string $slug, int $limit = 4): array {
    $p = $this->get($slug);
    $out = [];
    foreach ((array) ($p['landings'] ?? []) as $l) {
      $l = (string) $l;
      if (preg_match('/^[a-z0-9][a-z0-9\-]{0,60}$/', $l)) {
        $out[] = ['slug' => $l, 'title' => $this->landingTitle($l)];
      }
      if (count($out) >= $limit) {
        break;
      }
    }
    return $out;
  }

  private function landingTitle(string $slug): string {
    if ($this->landingTitles === NULL) {
      $this->landingTitles = [];
      $data = $this->scenarioFile === '' ? [] : self::readJson($this->scenarioFile);
      foreach ((array) ($data['scenarios'] ?? []) as $k => $s) {
        if (is_array($s) && !empty($s['title'])) {
          $this->landingTitles[(string) $k] = (string) $s['title'];
        }
      }
    }
    return $this->landingTitles[$slug] ?? ucfirst(str_replace('-', ' ', $slug));
  }

  /**
   * @return array<string, array<string, mixed>>
   */
  private function layers(): array {
    if ($this->layers === NULL) {
      $this->layers = [];
      $data = self::readJson($this->layerFile);
      $rows = isset($data['items']) ? (array) $data['items'] : $data;
      foreach ($rows as $l) {
        if (is_array($l) && !empty($l['key'])) {
          $this->layers[(string) $l['key']] = $l;
        }
      }
    }
    return $this->layers;
  }

  /**
   * @return array<string, mixed>
   */
  private static function readJson(string $file): array {
    $raw = is_readable($file) ? file_get_contents($file) : FALSE;
    $data = $raw === FALSE ? NULL : json_decode($raw, TRUE);
    return is_array($data) ? $data : [];
  }

}
