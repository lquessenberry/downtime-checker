<?php

declare(strict_types=1);

namespace Drupal\gs_core;

use Drupal\Component\Serialization\Yaml;
use Drupal\Component\Utility\Html;
use Drupal\Core\Cache\CacheBackendInterface;

/**
 * The editor help catalog (help/editor-help.yml) at runtime.
 *
 * The same file feeds field config descriptions and docs/EDITOR-GUIDE.md via
 * cms/scripts/build_help.py; at runtime it supplies base-field help (title,
 * author, published ...), form intros, checklists, section help and default
 * term descriptions.
 */
final class HelpCatalog {

  /**
   * Base fields on each entity form, as in build_help.py BASE.
   */
  public const BASE_FIELDS = [
    'node' => ['title', 'uid', 'created', 'status', 'revision_log', 'langcode'],
    'taxonomy_term' => ['name', 'description', 'status', 'revision_log_message', 'langcode'],
    'media' => ['name', 'uid', 'created', 'status', 'revision_log_message', 'langcode'],
  ];

  private ?array $data = NULL;

  public function __construct(
    private readonly CacheBackendInterface $cache,
  ) {}

  /**
   * Path of the catalog file.
   */
  public static function path(): string {
    return dirname(__DIR__) . '/help/editor-help.yml';
  }

  /**
   * All catalog files: gs_core's first, then any other custom module's
   * help/editor-help.yml (gs_wiring, gs_crm ...), merged by bundle.
   *
   * @return string[]
   */
  public static function paths(): array {
    $extra = glob(dirname(__DIR__, 2) . '/*/help/editor-help.yml') ?: [];
    $extra = array_values(array_filter($extra, static fn ($p) => realpath($p) !== realpath(self::path())));
    sort($extra);
    return array_merge([self::path()], $extra);
  }

  /**
   * Merges module catalogs into the base one (bundles, terms, readonly add up).
   */
  public static function merge(array $base, array $more): array {
    foreach (['bundles', 'terms', 'readonly'] as $key) {
      foreach ($more[$key] ?? [] as $k => $v) {
        if ($key === 'bundles') {
          // Per entity type: bundle => definition. A module may add fields to
          // another module's bundle (gs_app_data on gs_simulator), so fields merge too.
          foreach ($v as $bundle => $def) {
            $prev = $base[$key][$k][$bundle] ?? [];
            $fields = ($prev['fields'] ?? []) + ($def['fields'] ?? []);
            $base[$key][$k][$bundle] = $prev + $def;
            if ($fields) {
              $base[$key][$k][$bundle]['fields'] = $fields;
            }
          }
        }
        elseif ($key === 'terms') {
          $base[$key][$k] = ($base[$key][$k] ?? []) + $v;
        }
        else {
          $base[$key][$k] = $v;
        }
      }
    }
    foreach ($more['common'] ?? [] as $entity => $fields) {
      $base['common'][$entity] = ($base['common'][$entity] ?? []) + $fields;
    }
    return $base;
  }

  /**
   * The parsed catalog (cached until the file changes).
   */
  public function data(): array {
    if ($this->data === NULL) {
      $paths = self::paths();
      $cid = 'gs_core:help:' . md5(implode('|', array_map(static fn ($p) => $p . @filemtime($p), $paths)));
      if ($hit = $this->cache->get($cid)) {
        $this->data = $hit->data;
      }
      else {
        $data = [];
        foreach ($paths as $i => $path) {
          $one = Yaml::decode((string) file_get_contents($path)) ?: [];
          $data = $i === 0 ? $one : self::merge($data, $one);
        }
        $this->data = $data;
        $this->cache->set($cid, $this->data);
      }
    }
    return $this->data;
  }

  /**
   * A field's help entry: bundle, then entity-type common, then any.
   *
   * @return array{help: string, more?: string, example?: mixed, illustrative?: bool}|null
   */
  public function field(string $entity_type, string $bundle, string $field): ?array {
    $d = $this->data();
    $common = $d['common'][$entity_type] ?? [];
    $any = $d['common']['any'] ?? [];
    foreach ([$d['bundles'][$entity_type][$bundle]['fields'] ?? [], $common, $any] as $src) {
      if (isset($src[$field])) {
        $e = is_string($src[$field]) ? ['help' => $src[$field]] : $src[$field];
        if (!isset($e['more'])) {
          foreach ([$common, $any] as $fb) {
            if (is_array($fb[$field] ?? NULL) && !empty($fb[$field]['more'])) {
              $e['more'] = $fb[$field]['more'];
              break;
            }
          }
        }
        return $e;
      }
    }
    return NULL;
  }

  /**
   * Description HTML for an entry. Keep in sync with build_help.py render().
   */
  public static function render(array $e): string {
    $esc = static fn ($s) => Html::escape(trim((string) $s));
    $out = $esc($e['help'] ?? '');
    $extra = [];
    if (!empty($e['more'])) {
      $extra[] = $esc($e['more']);
    }
    if (isset($e['example']) && $e['example'] !== '') {
      $extra[] = (!empty($e['illustrative']) ? 'Example (illustrative)' : 'Example') . ': <code>' . $esc($e['example']) . '</code>';
    }
    if ($extra) {
      $out .= ' <span class="gs-more">' . implode(' ', $extra) . '</span>';
    }
    return $out;
  }

  /**
   * Form-level help for a bundle: label, intro, checklist, sections.
   */
  public function form(string $entity_type, string $bundle): array {
    return $this->data()['bundles'][$entity_type][$bundle] ?? [];
  }

  /**
   * Default description for a term, by vocabulary and machine name.
   */
  public function term(string $vid, string $machine_name): ?string {
    return $this->data()['terms'][$vid][$machine_name] ?? NULL;
  }

  /**
   * All default term descriptions, keyed by vocabulary then machine name.
   */
  public function terms(): array {
    return $this->data()['terms'] ?? [];
  }

}
