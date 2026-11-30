<?php

declare(strict_types=1);

namespace Drupal\gs_wiring\Export;

use Drupal\gs_core\Export\AppExporter;
use Drupal\gs_core\Export\FieldReader;

/**
 * Builds runtime.json and the i18n "ui" strings for the static export.
 *
 * Public by design: no notes, request budgets, storage paths, write or
 * private endpoints, CMS-only flags or anything from CRM bundles.
 */
final class RuntimeExport {

  /** Node bundles whose edits re-run the export. */
  public const BUNDLES = ['gs_job', 'gs_endpoint', 'gs_basemap', 'gs_feature_flag', 'gs_ui_string', 'gs_stream', 'gs_playlist'];

  public function __construct(private readonly FieldReader $read) {}

  /**
   * Adds 'runtime' and strings.ui (i18n.en) to the export files.
   */
  public function alter(array &$files): void {
    $files['runtime'] = $this->runtime();
    if (isset($files['i18n.en']['strings'])) {
      $files['i18n.en']['strings']['ui'] = (object) $this->ui();
    }
  }

  /**
   * @return array<string, mixed>
   */
  public function runtime(): array {
    $mn = $this->read->single('node', 'field_machine_name');
    $tmn = $this->read->single('taxonomy_term', 'field_machine_name');
    $str = static fn (array $m, int $id): string => (string) ($m[$id] ?? '');
    $int = static fn (array $m, int $id): ?int => isset($m[$id]) && $m[$id] !== '' ? (int) $m[$id] : NULL;
    $ref = static fn (array $m, int $id, array $names): ?string => isset($m[$id], $names[(int) $m[$id]]) && $names[(int) $m[$id]] !== '' ? (string) $names[(int) $m[$id]] : NULL;

    // Jobs.
    $jobs = [];
    $jobNodes = $this->read->base('node', 'gs_job');
    $kind = $this->read->single('node', 'field_job_kind');
    $on = $this->read->single('node', 'field_runs_on');
    $cad = $this->read->single('node', 'field_cadence_seconds');
    $min = $this->read->single('node', 'field_min_cadence_seconds');
    $sched = $this->read->single('node', 'field_schedule');
    $enabled = $this->read->single('node', 'field_enabled');
    foreach ($jobNodes as $nid => $n) {
      $jobs[] = [
        'key' => $str($mn, $nid),
        'label' => $n['label'],
        'kind' => $str($kind, $nid),
        'runs_on' => $str($on, $nid),
        'cadence_seconds' => $int($cad, $nid),
        'min_cadence_seconds' => $int($min, $nid),
        'schedule' => $str($sched, $nid),
        'enabled' => (bool) ($enabled[$nid] ?? TRUE),
      ];
    }
    usort($jobs, static fn ($a, $b) => strcmp($a['key'], $b['key']));

    // Endpoints: public GET routes only (write/control/private stay internal).
    $endpoints = [];
    $path = $this->read->single('node', 'field_path');
    $method = $this->read->single('node', 'field_http_method');
    $ekind = $this->read->single('node', 'field_endpoint_kind');
    $ejob = $this->read->single('node', 'field_job', 'target_id');
    $cache = $this->read->single('node', 'field_cache_seconds');
    $public = $this->read->single('node', 'field_is_public');
    $status = $this->read->single('node', 'field_status');
    foreach ($this->read->base('node', 'gs_endpoint') as $nid => $n) {
      if (empty($public[$nid]) || strtoupper($str($method, $nid) ?: 'GET') !== 'GET' || in_array($str($ekind, $nid), ['write', 'control'], TRUE)) {
        continue;
      }
      if (!in_array($str($status, $nid) ?: 'active', ['active'], TRUE)) {
        continue;
      }
      $endpoints[] = [
        'key' => $str($mn, $nid),
        'path' => $str($path, $nid),
        'kind' => $str($ekind, $nid),
        'job' => $ref($ejob, $nid, $mn),
        'cache_seconds' => $int($cache, $nid),
      ];
    }
    usort($endpoints, static fn ($a, $b) => strcmp($a['path'], $b['path']));

    // Basemaps: active only.
    $basemaps = [];
    $bkind = $this->read->single('node', 'field_basemap_kind');
    $url = $this->read->single('node', 'field_url_template');
    $credit = $this->read->single('node', 'field_credit');
    $lic = $this->read->single('node', 'field_license', 'target_id');
    $maxl = $this->read->single('node', 'field_max_level');
    $def = $this->read->single('node', 'field_is_default');
    $w = $this->read->single('node', 'field_weight');
    foreach ($this->read->base('node', 'gs_basemap') as $nid => $n) {
      if (($str($status, $nid) ?: 'active') !== 'active') {
        continue;
      }
      $key = $str($mn, $nid);
      $basemaps[] = [
        'key' => str_starts_with($key, 'basemap-') ? substr($key, 8) : $key,
        'label' => $n['label'],
        'kind' => $str($bkind, $nid),
        'url' => $str($url, $nid),
        'credit' => AppExporter::plain($credit[$nid] ?? ''),
        'license' => $ref($lic, $nid, $tmn),
        'max_level' => $int($maxl, $nid),
        'default' => !empty($def[$nid]),
        'weight' => (int) ($w[$nid] ?? 0),
      ];
    }
    usort($basemaps, static fn ($a, $b) => [$a['weight'], $a['key']] <=> [$b['weight'], $b['key']]);

    // Flags: everything except CMS-only switches.
    $flags = [];
    $scope = $this->read->single('node', 'field_flag_scope');
    $roll = $this->read->single('node', 'field_rollout_percent');
    $tier = $this->read->single('node', 'field_min_tier', 'target_id');
    foreach ($this->read->base('node', 'gs_feature_flag') as $nid => $n) {
      if ($str($scope, $nid) === 'cms') {
        continue;
      }
      $key = $str($mn, $nid);
      $flags[str_starts_with($key, 'flag-') ? substr($key, 5) : $key] = [
        'enabled' => !empty($enabled[$nid]),
        'scope' => $str($scope, $nid) ?: 'app',
        'rollout_percent' => $int($roll, $nid),
        'min_tier' => $ref($tier, $nid, $tmn),
      ];
    }
    ksort($flags);

    // Streams and AM/FM places editors switched off. The live lists stay the
    // source of truth; the app only drops these ids from them.
    $hidden = ['streams' => [], 'amfm' => []];
    $skind = $this->read->single('node', 'field_stream_kind');
    foreach (['gs_stream' => ['streams', 'openmhz-'], 'gs_playlist' => ['amfm', 'amfm-']] as $bundle => [$list, $prefix]) {
      foreach ($this->read->base('node', $bundle) as $nid => $n) {
        if (!in_array($str($status, $nid), ['paused', 'broken', 'retired'], TRUE)) {
          continue;
        }
        if ($bundle === 'gs_stream' && $str($skind, $nid) !== 'scanner_system') {
          continue;
        }
        $key = $str($mn, $nid);
        if (str_starts_with($key, $prefix) && preg_match('/^[a-z0-9-]{1,120}$/', substr($key, strlen($prefix)))) {
          $hidden[$list][] = substr($key, strlen($prefix));
        }
      }
      sort($hidden[$list]);
      $hidden[$list] = array_values(array_unique($hidden[$list]));
    }

    return [
      '$schema' => 'schema/runtime.schema.json',
      'schema_version' => 1,
      'jobs' => $jobs,
      'endpoints' => $endpoints,
      'basemaps' => $basemaps,
      'flags' => (object) $flags,
      'hidden' => $hidden,
    ];
  }

  /**
   * UI text keyed by string key (published, default language).
   *
   * @return array<string, string>
   */
  public function ui(): array {
    $mn = $this->read->single('node', 'field_machine_name');
    $text = $this->read->single('node', 'field_ui_text');
    $out = [];
    foreach ($this->read->base('node', 'gs_ui_string') as $nid => $n) {
      $key = (string) ($mn[$nid] ?? '');
      if ($key !== '' && isset($text[$nid]) && $text[$nid] !== '') {
        $out[$key] = (string) $text[$nid];
      }
    }
    ksort($out);
    return $out;
  }

}
