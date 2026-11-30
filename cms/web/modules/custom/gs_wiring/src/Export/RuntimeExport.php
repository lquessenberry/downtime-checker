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
  public const BUNDLES = ['gs_job', 'gs_endpoint', 'gs_basemap', 'gs_feature_flag', 'gs_ui_string', 'gs_stream', 'gs_playlist', 'gs_grid_target'];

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

    // Grid-scanner targets switched off: a domain is dropped only when every
    // CMS row for it is off (a few domains sit in two lists).
    $gridOn = [];
    $gridOff = [];
    $gdom = $this->read->single('node', 'field_domain');
    $gridNodes = $this->read->base('node', 'gs_grid_target');
    foreach ($gridNodes as $nid => $n) {
      $d = strtolower(trim($str($gdom, $nid)));
      if (!self::isDomain($d)) {
        continue;
      }
      if (in_array($str($status, $nid), ['paused', 'broken', 'retired'], TRUE)) {
        $gridOff[$d] = TRUE;
      }
      else {
        $gridOn[$d] = TRUE;
      }
    }
    $hidden['grid'] = array_keys(array_diff_key($gridOff, $gridOn));
    sort($hidden['grid']);

    // Layers switched off (paused, broken, retired) as "group:legacy_key".
    // The registry already leaves them out; this lets the app also drop the
    // hand-written toggles in index.html, which don't come from the registry.
    $hidden['layers'] = [];
    $lGroup = $this->read->single('node', 'field_layer_group', 'target_id');
    $lLegacy = $this->read->single('node', 'field_legacy_key');
    foreach ($this->read->base('node', 'gs_layer') as $nid => $n) {
      if (!in_array($str($status, $nid), ['paused', 'broken', 'retired'], TRUE)) {
        continue;
      }
      $g = $ref($lGroup, $nid, $tmn) ?? '';
      $k = $str($lLegacy, $nid) !== '' ? $str($lLegacy, $nid) : $str($mn, $nid);
      if (preg_match('/^[A-Za-z0-9_.-]{1,120}$/', $g) && preg_match('/^[A-Za-z0-9_.-]{1,120}$/', $k)) {
        $hidden['layers'][] = $g . ':' . $k;
      }
    }
    sort($hidden['layers']);
    $hidden['layers'] = array_values(array_unique($hidden['layers']));

    // Live-cam networks switched off: a gs_data_source "livecams-<key>" set to
    // paused, broken or retired. The app leaves that network out of its camera
    // layers and refuses its image route.
    $hidden['cams'] = [];
    foreach ($this->read->base('node', 'gs_data_source') as $nid => $n) {
      if (!in_array($str($status, $nid), ['paused', 'broken', 'retired'], TRUE)) {
        continue;
      }
      $key = $str($mn, $nid);
      if (str_starts_with($key, 'livecams-') && preg_match('/^[a-z0-9]{1,40}$/', substr($key, 9))) {
        $hidden['cams'][] = substr($key, 9);
      }
    }
    sort($hidden['cams']);
    $hidden['cams'] = array_values(array_unique($hidden['cams']));

    // Renames: only where an editor changed the title from the seeded one, so
    // the live lists (OpenMHz, the bundled grid list) keep their own names
    // for everything else.
    $labels = ['streams' => [], 'grid' => []];
    $seed = self::seedLabels();
    foreach ($this->read->base('node', 'gs_stream') as $nid => $n) {
      $key = $str($mn, $nid);
      if ($str($skind, $nid) !== 'scanner_system' || !str_starts_with($key, 'openmhz-')) {
        continue;
      }
      $id = substr($key, 8);
      $label = self::cleanLabel($n['label']);
      if ($label !== '' && preg_match('/^[a-z0-9-]{1,120}$/', $id) && isset($seed[$key]) && $seed[$key] !== $label) {
        $labels['streams'][$id] = $label;
      }
    }
    foreach ($gridNodes as $nid => $n) {
      $key = $str($mn, $nid);
      $d = strtolower(trim($str($gdom, $nid)));
      $label = self::cleanLabel($n['label']);
      if ($label !== '' && self::isDomain($d) && isset($seed[$key]) && $seed[$key] !== $label) {
        $labels['grid'][$d] = $label;
      }
    }
    ksort($labels['streams']);
    ksort($labels['grid']);

    // AM/FM places: a changed title becomes the place name (the trailing
    // ", <country>" of the seeded "City, Country" title is dropped), and a
    // changed station list replaces the live one. Seed-diff only, so the
    // bundled list keeps everything an editor didn't touch.
    $labels['amfm'] = [];
    $stations = ['amfm' => []];
    $seedP = self::seedPlaylists();
    $pStations = $this->read->values('node', 'field_stations');
    $pCountry = $this->read->single('node', 'field_country');
    foreach ($this->read->base('node', 'gs_playlist') as $nid => $n) {
      $key = $str($mn, $nid);
      if (!str_starts_with($key, 'amfm-') || !isset($seedP[$key])) {
        continue;
      }
      $id = substr($key, 5);
      if (!preg_match('/^[a-z0-9-]{1,120}$/', $id)) {
        continue;
      }
      $label = self::cleanLabel($n['label']);
      if ($label !== '' && $label !== $seedP[$key]['label']) {
        $country = trim($str($pCountry, $nid)) ?: $seedP[$key]['country'];
        $name = $country !== '' && str_ends_with($label, ', ' . $country) ? substr($label, 0, -strlen(', ' . $country)) : $label;
        if ($name !== '') {
          $labels['amfm'][$id] = $name;
        }
      }
      $lines = array_values(array_filter(array_map(static fn ($v) => trim((string) $v), $pStations[$nid] ?? []), static fn ($v) => $v !== ''));
      if ($lines !== $seedP[$key]['stations']) {
        $stations['amfm'][$id] = array_slice(array_values(array_filter(array_map([self::class, 'stationRow'], $lines))), 0, 300);
      }
    }
    ksort($labels['amfm']);
    ksort($stations['amfm']);

    return [
      '$schema' => 'schema/runtime.schema.json',
      'schema_version' => 1,
      'jobs' => $jobs,
      'endpoints' => $endpoints,
      'basemaps' => $basemaps,
      'flags' => (object) $flags,
      'hidden' => $hidden,
      'labels' => ['streams' => (object) $labels['streams'], 'grid' => (object) $labels['grid'], 'amfm' => (object) $labels['amfm']],
      'stations' => ['amfm' => (object) $stations['amfm']],
    ];
  }

  private static function isDomain(string $d): bool {
    return strlen($d) <= 253 && (bool) preg_match('/^([a-z0-9-]{1,63}\.)+[a-z]{2,63}$/', $d);
  }

  /** Plain, single-line, at most 120 characters. */
  /** "Name | band" (band fm, am or ?) -> {name, band}; NULL for an empty name. */
  public static function stationRow(string $line): ?array {
    $parts = array_map('trim', explode('|', $line));
    $band = strtolower(count($parts) > 1 ? (string) array_pop($parts) : '');
    $name = self::cleanLabel(implode(' | ', $parts));
    return $name === '' ? NULL : ['name' => $name, 'band' => in_array($band, ['am', 'fm'], TRUE) ? $band : ''];
  }

  /** Seeded AM/FM places: machine name -> {label, country, stations[]}. */
  public static function seedPlaylists(): array {
    static $map = NULL;
    if ($map !== NULL) {
      return $map;
    }
    $map = [];
    $raw = @file_get_contents(dirname(__DIR__, 2) . '/seed/playlists.json');
    foreach ((is_string($raw) ? (json_decode($raw, TRUE)['items'] ?? []) : []) as $r) {
      if (isset($r['id'], $r['label'])) {
        $map[(string) $r['id']] = [
          'label' => self::cleanLabel((string) $r['label']),
          'country' => trim((string) ($r['country'] ?? '')),
          'stations' => array_values(array_filter(array_map(static fn ($v) => trim((string) $v), $r['stations'] ?? []), static fn ($v) => $v !== '')),
        ];
      }
    }
    return $map;
  }

  private static function cleanLabel(string $v): string {
    $v = trim(preg_replace('/\s+/u', ' ', strip_tags($v)) ?? '');
    return mb_substr($v, 0, 120);
  }

  /**
   * Seeded titles by machine name (streams and grid targets), from the
   * module's seed files, so only real edits count as renames.
   *
   * @return array<string, string>
   */
  public static function seedLabels(): array {
    static $map = NULL;
    if ($map !== NULL) {
      return $map;
    }
    $map = [];
    foreach (['streams.json', 'grid_targets.json'] as $f) {
      $raw = @file_get_contents(dirname(__DIR__, 2) . '/seed/' . $f);
      $rows = is_string($raw) ? (json_decode($raw, TRUE)['items'] ?? []) : [];
      foreach ($rows as $r) {
        if (isset($r['id'], $r['label'])) {
          $map[(string) $r['id']] = self::cleanLabel((string) $r['label']);
        }
      }
    }
    return $map;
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
