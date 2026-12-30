<?php

declare(strict_types=1);

namespace Drupal\gs_app_data\Export;

use Drupal\Core\Config\ConfigFactoryInterface;
use Drupal\gs_core\Export\AppExporter;
use Drupal\gs_core\Export\FieldReader;

/**
 * Adds gs_app_data's public files to the static /api/v1 export.
 *
 * nuke.json: the Nuke Simulator's weapon list, hypothetical presets, damage
 * rings (colour plus killed/injured share inside each ring) and panel labels.
 * The physics stay in the app; nothing here is private.
 */
final class AppDataExport {

  /** Node bundles whose edits re-run the export. */
  public const BUNDLES = ['gs_blast_zone', 'gs_nuke_preset', 'gs_sim_ring', 'gs_sim_stage', 'gs_sim_step', 'gs_sim_place', 'gs_ticker_item', 'gs_alert_category', 'gs_station_link'];

  /** Bundles whose machine name must be unique. */
  public const KEYED = ['gs_blast_zone', 'gs_nuke_preset', 'gs_sim_ring', 'gs_sim_stage', 'gs_sim_step', 'gs_sim_place', 'gs_ticker_item', 'gs_alert_category', 'gs_idea', 'gs_station_link'];

  /** Per-simulator historic places, built once per export. */
  private ?array $placeCache = NULL;

  public function __construct(
    private readonly FieldReader $read,
    private readonly ConfigFactoryInterface $configFactory,
  ) {}

  public function alter(array &$files): void {
    $files['nuke'] = $this->nuke();
    $files['sims'] = $this->sims();
    $files['layer-status'] = $this->layerStatus();
    $files['ticker'] = $this->ticker();
    $files['historical-borders'] = $this->historicalBorders();
    $files['alerts'] = $this->alerts();
    $files['amfm-links'] = ['$schema' => 'schema/amfm-links.schema.json', 'schema_version' => 1,
      'playlist' => '/radio/amfm.m3u', 'stations' => $this->stationLinks()];
    $files['site-catalogs'] = $this->siteCatalogs();
  }

  /**
   * Station links for the AM FM towers layer, entered by editors (no scraping).
   *
   * Each row matches a station in amfm.json by country, city and name, or adds
   * a new one. Links that are not http(s) are dropped.
   *
   * @return list<array<string, mixed>>
   */
  public function stationLinks(): array {
    $mn = $this->read->single('node', 'field_machine_name');
    $city = $this->read->single('node', 'field_station_city');
    $country = $this->read->single('node', 'field_station_country');
    $band = $this->read->single('node', 'field_station_band');
    $freq = $this->read->single('node', 'field_station_frequency');
    $web = $this->read->single('node', 'field_station_website', 'uri');
    $stream = $this->read->single('node', 'field_station_stream', 'uri');
    $weight = $this->read->single('node', 'field_weight');
    $status = $this->read->single('node', 'field_status');
    // Lower-case the scheme so exported links match the case-sensitive ^https?:// schema patterns.
    $url = static fn ($v): ?string => is_string($v) && preg_match('#^https?://[^\s]+$#i', $v) ? preg_replace_callback('#^https?#i', static fn ($m) => strtolower($m[0]), $v) : NULL;
    $items = [];
    foreach ($this->read->base('node', 'gs_station_link') as $nid => $n) {
      if (!in_array((string) ($status[$nid] ?? 'active'), ['active', ''], TRUE)) {
        continue;
      }
      $row = [
        '_w' => (int) ($weight[$nid] ?? 0),
        'key' => (string) ($mn[$nid] ?? ''),
        'name' => AppExporter::plain($n['label'] ?? ''),
        'city' => AppExporter::plain($city[$nid] ?? ''),
        'country' => AppExporter::plain($country[$nid] ?? ''),
        'band' => (string) ($band[$nid] ?? '') ?: 'fm',
        'frequency' => ($f = trim(AppExporter::plain($freq[$nid] ?? ''))) !== '' ? $f : NULL,
        'website' => $url($web[$nid] ?? NULL),
        'stream' => $url($stream[$nid] ?? NULL),
      ];
      if ($row['name'] === '' || ($row['website'] === NULL && $row['stream'] === NULL)) {
        continue;
      }
      $items[] = $row;
    }
    usort($items, static fn ($a, $b) => [$a['country'], $a['city'], $a['_w'], $a['name']] <=> [$b['country'], $b['city'], $b['_w'], $b['name']]);
    return array_map(static function ($x) {
      unset($x['_w']);
      return $x;
    }, $items);
  }

  /**
   * The stations with a stream as an M3U playlist, optionally for one country.
   */
  public static function m3u(array $stations, string $country = ''): string {
    $clean = static fn (string $s): string => trim(preg_replace('/[\x00-\x1F\x7F",\s]+/u', ' ', $s) ?? '');
    $lines = ['#EXTM3U'];
    foreach ($stations as $s) {
      if (empty($s['stream']) || ($country !== '' && mb_strtolower($s['country']) !== mb_strtolower($country))) {
        continue;
      }
      $group = $clean($s['country'] . ' - ' . $s['city']);
      $title = $clean($s['name'] . ($s['frequency'] ? ' ' . $s['frequency'] : ''));
      $lines[] = sprintf('#EXTINF:-1 group-title="%s",%s', $group, $title);
      $lines[] = $s['stream'];
    }
    return implode("\n", $lines) . "\n";
  }

  /**
   * Alert categories visitors can follow; per-visitor choices live in the app.
   *
   * @return array<string, mixed>
   */
  public function alerts(): array {
    $mn = $this->read->single('node', 'field_machine_name');
    $desc = $this->read->single('node', 'field_alert_description');
    $layers = $this->read->values('node', 'field_alert_layers', 'target_id');
    $on = $this->read->single('node', 'field_default_on');
    $radius = $this->read->single('node', 'field_default_radius_mi');
    $sev = $this->read->single('node', 'field_min_severity');
    $icon = $this->read->single('node', 'field_icon_key');
    $weight = $this->read->single('node', 'field_weight');
    $status = $this->read->single('node', 'field_status');
    $live = $this->read->base('node', 'gs_layer');
    $items = [];
    foreach ($this->read->base('node', 'gs_alert_category') as $nid => $n) {
      if (!in_array((string) ($status[$nid] ?? 'active'), ['active', ''], TRUE)) {
        continue;
      }
      $keys = [];
      foreach ($layers[$nid] ?? [] as $lid) {
        if (isset($live[(int) $lid]) && ($k = (string) ($mn[(int) $lid] ?? '')) !== '') {
          $keys[] = $k;
        }
      }
      $items[] = [
        '_w' => (int) ($weight[$nid] ?? 0),
        'key' => (string) ($mn[$nid] ?? ''),
        'label' => AppExporter::plain($n['label'] ?? ''),
        'description' => AppExporter::plain($desc[$nid] ?? ''),
        'layers' => $keys,
        'default_on' => (bool) ($on[$nid] ?? FALSE),
        'radius_mi' => isset($radius[$nid]) && (int) $radius[$nid] > 0 ? (int) $radius[$nid] : 50,
        'min_severity' => (string) ($sev[$nid] ?? '') ?: 'moderate',
        'icon' => ($i = trim((string) ($icon[$nid] ?? ''))) !== '' ? $i : NULL,
      ];
    }
    usort($items, static fn ($a, $b) => [$a['_w'], $a['key']] <=> [$b['_w'], $b['key']]);
    return [
      '$schema' => 'schema/alerts.schema.json',
      'schema_version' => 1,
      'severities' => ['minor', 'moderate', 'severe', 'extreme'],
      'categories' => array_map(static function ($x) {
        unset($x['_w']);
        return $x;
      }, $items),
    ];
  }

  /**
   * Historical borders year slider (aourednik/historical-basemaps, GPL-3.0).
   *
   * Free tier only: "plans" is ["free"] while the data source is marked
   * Free tier only. Credit comes from the data source and its licence term.
   *
   * @return array<string, mixed>
   */
  public function historicalBorders(): array {
    $c = $this->configFactory->get('gs_app_data.historical_borders');
    $key = (string) ($c->get('source_key') ?? 'historical-borders');
    $mn = $this->read->single('node', 'field_machine_name');
    $src = NULL;
    foreach ($this->read->base('node', 'gs_data_source') as $nid => $n) {
      if ((string) ($mn[$nid] ?? '') === $key) {
        $src = $nid;
        break;
      }
    }
    $free = $src !== NULL && !empty($this->read->single('node', 'field_free_tier_only')[$src]);
    $licId = $src !== NULL ? ($this->read->single('node', 'field_license', 'target_id')[$src] ?? NULL) : NULL;
    $licKey = $licId ? (string) ($this->read->single('taxonomy_term', 'field_machine_name')[$licId] ?? '') : '';
    $note = $src !== NULL ? trim(AppExporter::plain((string) ($this->read->single('node', 'field_license_note')[$src] ?? ''))) : '';
    $docs = $src !== NULL ? AppExporter::publicUrl($this->read->single('node', 'field_docs_url', 'uri')[$src] ?? NULL) : NULL;
    $snaps = [];
    foreach ((array) ($c->get('snapshots') ?? []) as $s) {
      if (isset($s['year'], $s['file']) && preg_match('/^[a-z0-9_.-]+\.geojson$/i', (string) $s['file'])) {
        $snaps[] = ['year' => (int) $s['year'], 'label' => AppExporter::plain((string) ($s['label'] ?? $s['year'])), 'file' => (string) $s['file']];
      }
    }
    usort($snaps, static fn ($a, $b) => $a['year'] <=> $b['year']);
    return [
      '$schema' => 'schema/historical-borders.schema.json',
      'schema_version' => 1,
      'enabled' => (bool) ($c->get('enabled') ?? TRUE) && $src !== NULL && $snaps !== [],
      'layer_key' => (string) ($c->get('layer_key') ?? 'historical-borders'),
      'label' => AppExporter::plain((string) ($c->get('label') ?? 'Historical borders')),
      'plans' => $free ? ['free'] : ['all'],
      'source' => [
        'key' => $key,
        'licence' => $licKey ?: 'check-terms',
        'credit' => $note,
        'url' => $docs,
      ],
      'base_path' => (string) ($c->get('base_path') ?? '/data/historical-borders/'),
      'default_year' => (int) ($c->get('default_year') ?? 1914),
      'include_present' => (bool) ($c->get('include_present') ?? TRUE),
      'snapshots' => $snaps,
    ];
  }

  /**
   * Bottom ticker: settings and written messages (the app filters by date).
   *
   * @return array<string, mixed>
   */
  public function ticker(): array {
    $c = $this->configFactory->get('gs_app_data.ticker');
    $mn = $this->read->single('node', 'field_machine_name');
    $text = $this->read->single('node', 'field_ticker_text');
    $kind = $this->read->single('node', 'field_ticker_kind');
    $link = $this->read->single('node', 'field_ticker_link', 'uri');
    $from = $this->read->single('node', 'field_show_from');
    $until = $this->read->single('node', 'field_show_until');
    $weight = $this->read->single('node', 'field_weight');
    $status = $this->read->single('node', 'field_status');
    $iso = static fn ($v): ?string => is_string($v) && $v !== '' ? substr($v, 0, 19) . 'Z' : NULL;
    $items = [];
    foreach ($this->read->base('node', 'gs_ticker_item') as $nid => $n) {
      if (!in_array((string) ($status[$nid] ?? 'active'), ['active', ''], TRUE) || trim((string) ($text[$nid] ?? '')) === '') {
        continue;
      }
      $uri = (string) ($link[$nid] ?? '');
      $items[] = [
        '_w' => (int) ($weight[$nid] ?? 0),
        'key' => (string) ($mn[$nid] ?? ''),
        'text' => mb_substr(AppExporter::plain($text[$nid]), 0, 160),
        'kind' => (string) ($kind[$nid] ?? '') ?: 'info',
        'link' => preg_match('#^https?://#', $uri) ? $uri : NULL,
        'from' => $iso($from[$nid] ?? NULL),
        'until' => $iso($until[$nid] ?? NULL),
      ];
    }
    usort($items, static fn ($a, $b) => [$a['_w'], $a['key']] <=> [$b['_w'], $b['key']]);
    $items = array_map(static function ($x) {
      unset($x['_w']);
      return $x;
    }, $items);
    return [
      '$schema' => 'schema/ticker.schema.json',
      'schema_version' => 1,
      'settings' => [
        'enabled' => (bool) ($c->get('enabled') ?? TRUE),
        'label' => (string) ($c->get('label') ?? 'LIVE'),
        'speed' => (int) ($c->get('speed') ?? 60),
        'max_items' => (int) ($c->get('max_items') ?? 12),
        'separator' => (string) ($c->get('separator') ?? ' • '),
        'auto' => [
          'offline_feeds' => (bool) ($c->get('auto_offline_feeds') ?? TRUE),
          'counts' => (bool) ($c->get('auto_counts') ?? TRUE),
          'alerts' => (bool) ($c->get('auto_alerts') ?? TRUE),
        ],
      ],
      'items' => $items,
    ];
  }

  /**
   * Layer panel: per-layer live/static, cadence, count rules; group defaults; schedule.
   *
   * @return array<string, mixed>
   */
  public function layerStatus(): array {
    $c = $this->configFactory->get('gs_app_data.layer_panel');
    $mn = $this->read->single('node', 'field_machine_name');
    $mode = $this->read->single('node', 'field_data_mode');
    $cad = $this->read->single('node', 'field_update_cadence');
    $off = $this->read->single('node', 'field_count_when_off');
    $src = $this->read->single('node', 'field_count_source');
    $ep = $this->read->single('node', 'field_count_endpoint');
    $fixed = $this->read->single('node', 'field_static_count');
    $label = $this->read->single('node', 'field_count_label');
    $tally = $this->read->single('node', 'field_show_tally');
    $group = $this->read->single('node', 'field_layer_group', 'target_id');
    $tmn = $this->read->single('taxonomy_term', 'field_machine_name');
    $offDefault = (bool) ($c->get('count_when_off_default') ?? TRUE);
    $layers = [];
    foreach ($this->read->base('node', 'gs_layer') as $nid => $n) {
      $key = (string) ($mn[$nid] ?? '');
      if ($key === '') {
        continue;
      }
      $source = (string) ($src[$nid] ?? '') ?: 'features';
      $endpoint = trim((string) ($ep[$nid] ?? ''));
      $layers[$key] = [
        'group' => isset($group[$nid]) ? (string) ($tmn[(int) $group[$nid]] ?? '') : '',
        'mode' => (string) ($mode[$nid] ?? '') ?: 'static',
        'updates_every_s' => isset($cad[$nid]) && (int) $cad[$nid] > 0 ? (int) $cad[$nid] : NULL,
        'count' => [
          'source' => $source,
          'when_off' => isset($off[$nid]) ? (bool) $off[$nid] : $offDefault,
          'endpoint' => $source === 'endpoint' && $endpoint !== '' ? $endpoint : NULL,
          'fixed' => $source === 'fixed' && isset($fixed[$nid]) ? (int) $fixed[$nid] : NULL,
          'label' => AppExporter::plain($label[$nid] ?? ''),
          'tally' => (bool) ($tally[$nid] ?? FALSE),
        ],
      ];
    }
    ksort($layers);
    $groups = [];
    $exp = $this->read->single('taxonomy_term', 'field_group_expanded');
    $cards = $this->read->values('taxonomy_term', 'field_card_fields');
    foreach ($this->read->base('taxonomy_term', 'gs_layer_group') as $tid => $t) {
      $k = (string) ($tmn[$tid] ?? '');
      if ($k !== '') {
        $groups[$k] = ['expanded' => (bool) ($exp[$tid] ?? FALSE), 'card_fields' => array_values(array_map('strval', $cards[$tid] ?? []))];
      }
    }
    ksort($groups);
    $schedule = [];
    foreach ((array) ($c->get('schedule') ?? []) as $r) {
      $schedule[] = ['key' => (string) $r['key'], 'label' => (string) $r['label'], 'every_s' => (int) $r['seconds'],
        'layers' => array_values(array_map('strval', (array) ($r['layers'] ?? []))), 'note' => (string) ($r['note'] ?? '')];
    }
    return [
      '$schema' => 'schema/layer-status.schema.json',
      'schema_version' => 1,
      'settings' => [
        'show_counts' => (bool) ($c->get('show_counts') ?? TRUE),
        'count_when_off_default' => $offDefault,
        'default_count_label' => (string) ($c->get('default_count_label') ?? 'items'),
        'online_label' => (string) ($c->get('tally_online_label') ?? 'online'),
        'offline_label' => (string) ($c->get('tally_offline_label') ?? 'offline'),
        'pin_radius' => (static function (array $p): array {
          $radii = array_values(array_unique(array_map('intval', (array) $p['radii_mi'])));
          sort($radii);
          return ['radii_mi' => $radii, 'default_mi' => in_array((int) $p['default_mi'], $radii, TRUE) ? (int) $p['default_mi'] : ($radii[0] ?? 50), 'max_results' => (int) $p['max_results'], 'units' => 'mi'];
        })((array) ($c->get('pin_radius') ?? []) + \Drupal\gs_app_data\Form\LayerPanelSettingsForm::PIN_RADIUS_DEFAULTS),
      ],
      'schedule' => $schedule,
      'groups' => (object) $groups,
      'layers' => (object) $layers,
    ];
  }

  /**
   * @return array<string, mixed>
   */
  public function nuke(): array {
    $mn = $this->read->single('node', 'field_machine_name');
    $kt = $this->read->single('node', 'field_yield_kt');
    $burst = $this->read->single('node', 'field_burst_type');
    $alt = $this->read->single('node', 'field_burst_altitude_m');
    $weight = $this->read->single('node', 'field_weight');
    $status = $this->read->single('node', 'field_status');
    $url = $this->read->single('node', 'field_reference_url', 'uri');
    $str = static fn (array $m, int $id): string => (string) ($m[$id] ?? '');
    $num = static fn (array $m, int $id): int|float|null => isset($m[$id]) && $m[$id] !== '' ? $m[$id] + 0 : NULL;
    $active = static fn (int $id): bool => in_array((string) ($status[$id] ?? 'active'), ['active', ''], TRUE);

    // Historic weapons: the nuclear simulators.
    $mode = $this->read->single('node', 'field_hazard_mode');
    $class = $this->read->single('node', 'field_sim_class');
    $year = $this->read->single('node', 'field_weapon_year');
    $country = $this->read->single('node', 'field_weapon_country');
    $wstatus = $this->read->single('node', 'field_weapon_status');
    $params = $this->read->single('node', 'field_parameters');
    $weapons = [];
    foreach ($this->read->base('node', 'gs_simulator') as $nid => $n) {
      if (($mode[$nid] ?? '') !== 'nuclear') {
        continue;
      }
      $y = $num($kt, $nid);
      $weapons[] = [
        'key' => $str($mn, $nid),
        'name' => $n['label'],
        'yield_kt' => $y,
        'yield_label' => self::yieldLabel($y),
        'burst' => $str($burst, $nid) ?: 'air',
        'burst_height_m' => $num($alt, $nid),
        'year' => $num($year, $nid),
        'country' => $str($country, $nid) ?: NULL,
        'status' => $str($wstatus, $nid) ?: NULL,
        'class' => $str($class, $nid) ?: NULL,
        'source_url' => AppExporter::publicUrl($url[$nid] ?? NULL),
        'weight' => $num($weight, $nid),
        'places' => $this->placesFor($nid) ?? self::places($params[$nid] ?? NULL),
      ];
    }
    usort($weapons, static fn ($a, $b) => [$a['weight'] ?? PHP_INT_MAX, $a['yield_kt'] ?? INF, $a['name']] <=> [$b['weight'] ?? PHP_INT_MAX, $b['yield_kt'] ?? INF, $b['name']]);

    $presets = [];
    foreach ($this->read->base('node', 'gs_nuke_preset') as $nid => $n) {
      if (!$active($nid)) {
        continue;
      }
      $y = $num($kt, $nid);
      $presets[] = [
        'key' => $str($mn, $nid),
        'name' => $n['label'],
        'yield_kt' => $y,
        'yield_label' => self::yieldLabel($y),
        'burst' => $str($burst, $nid) ?: 'air',
        'burst_height_m' => $num($alt, $nid),
        'weight' => $num($weight, $nid),
      ];
    }
    usort($presets, static fn ($a, $b) => [$a['weight'] ?? PHP_INT_MAX, $a['yield_kt']] <=> [$b['weight'] ?? PHP_INT_MAX, $b['yield_kt']]);

    $effect = $this->read->single('node', 'field_effect');
    $thr = $this->read->single('node', 'field_threshold');
    $unit = $this->read->single('node', 'field_threshold_unit');
    $color = $this->read->single('node', 'field_color');
    $killed = $this->read->single('node', 'field_fatality_percent');
    $injured = $this->read->single('node', 'field_injury_percent');
    $text = $this->read->single('node', 'field_zone_text');
    $zones = [];
    foreach ($this->read->base('node', 'gs_blast_zone') as $nid => $n) {
      if (!$active($nid)) {
        continue;
      }
      $c = $str($color, $nid);
      $zones[] = [
        'key' => $str($mn, $nid),
        'name' => $n['label'],
        'effect' => $str($effect, $nid),
        'threshold' => $num($thr, $nid),
        'unit' => $str($unit, $nid) ?: 'none',
        'color' => preg_match('/^#[0-9a-fA-F]{3,8}$/', $c) ? $c : NULL,
        'killed_pct' => $num($killed, $nid),
        'injured_pct' => $num($injured, $nid),
        'text' => AppExporter::plain($text[$nid] ?? ''),
        'source_url' => AppExporter::publicUrl($url[$nid] ?? NULL),
        'weight' => $num($weight, $nid),
      ];
    }
    usort($zones, static fn ($a, $b) => [$a['weight'] ?? PHP_INT_MAX, $a['key']] <=> [$b['weight'] ?? PHP_INT_MAX, $b['key']]);

    $cfg = $this->configFactory->get('gs_app_data.nuke');
    $settings = [
      'layer_label' => (string) ($cfg->get('layer_label') ?: 'Nuke Simulator'),
      'theme' => (string) ($cfg->get('theme') ?: 'wopr'),
      'default_weapon' => (string) ($cfg->get('default_weapon') ?? ''),
      'default_burst' => (string) ($cfg->get('default_burst') ?: 'air'),
      'show_mushroom_pin' => (bool) ($cfg->get('show_mushroom_pin') ?? TRUE),
      'pin_icon_key' => (string) ($cfg->get('pin_icon_key') ?? 'mushroom-cloud'),
      'show_radius_rings' => (bool) ($cfg->get('show_radius_rings') ?? TRUE),
      'max_concurrent' => max(1, (int) ($cfg->get('max_concurrent') ?? 3)),
      'start_at_user_location' => (bool) ($cfg->get('start_at_user_location') ?? TRUE),
      'pin_historic_places' => (bool) ($cfg->get('pin_historic_places') ?? TRUE),
      'casualty_display' => 'percent_by_distance',
      'labels' => (object) array_map('strval', (array) ($cfg->get('labels') ?? [])),
      'disclaimer' => AppExporter::plain($cfg->get('disclaimer') ?? ''),
    ];
    return [
      '$schema' => 'schema/nuke.schema.json',
      'schema_version' => 1,
      'note' => 'Catalog, colours, percentages and labels only. Radii are computed in the app from yield, burst type and height.',
      'settings' => $settings,
      'weapons' => $weapons,
      'presets' => $presets,
      'zones' => $zones,
    ];
  }

  /**
   * Places managed as gs_sim_place for one simulator, or NULL when it has none.
   */
  private function placesFor(int $sid): ?array {
    if ($this->placeCache === NULL) {
      $this->placeCache = [];
      $sim = $this->read->single('node', 'field_simulator', 'target_id');
      $kind = $this->read->single('node', 'field_place_kind');
      $lat = $this->read->single('node', 'field_geo', 'lat');
      $lon = $this->read->single('node', 'field_geo', 'lon');
      $place = $this->read->single('node', 'field_place');
      $years = $this->read->single('node', 'field_date_label');
      $summary = $this->read->single('node', 'field_summary');
      $weight = $this->read->single('node', 'field_weight');
      $status = $this->read->single('node', 'field_status');
      $rows = [];
      foreach ($this->read->base('node', 'gs_sim_place') as $nid => $n) {
        if (!isset($sim[$nid]) || !in_array((string) ($status[$nid] ?? 'active'), ['active', ''], TRUE)) {
          continue;
        }
        if (!is_numeric($lat[$nid] ?? NULL) || !is_numeric($lon[$nid] ?? NULL)) {
          continue;
        }
        $rows[(int) $sim[$nid]][] = [(int) ($weight[$nid] ?? 0), [
          'name' => $n['label'],
          'kind' => (string) ($kind[$nid] ?? 'history'),
          'place' => AppExporter::plain($place[$nid] ?? ''),
          'lat' => round((float) $lat[$nid], 5),
          'lon' => round((float) $lon[$nid], 5),
          'years' => AppExporter::plain($years[$nid] ?? ''),
          'summary' => AppExporter::plain($summary[$nid] ?? ''),
        ]];
      }
      foreach ($rows as $sid => $list) {
        usort($list, static fn ($a, $b) => $a[0] <=> $b[0]);
        $this->placeCache[$sid] = array_column($list, 1);
      }
    }
    return $this->placeCache[$sid] ?? NULL;
  }

  /**
   * Chemical, biological and disease simulators: rings, stages, timeline, outcomes, places.
   *
   * @return array<string, mixed>
   */
  public function sims(): array {
    $mn = $this->read->single('node', 'field_machine_name');
    $mode = $this->read->single('node', 'field_hazard_mode');
    $sim = $this->read->single('node', 'field_simulator', 'target_id');
    $status = $this->read->single('node', 'field_status');
    $weight = $this->read->single('node', 'field_weight');
    $text = $this->read->single('node', 'field_zone_text');
    $color = $this->read->single('node', 'field_color');
    $tcfr = $this->read->single('node', 'field_treated_cfr');
    $ucfr = $this->read->single('node', 'field_untreated_cfr');
    $num = static fn (array $m, int $id): int|float|null => isset($m[$id]) && $m[$id] !== '' ? $m[$id] + 0 : NULL;
    $local = static function (string $key): string {
      $i = strpos($key, ':');
      $key = $i === FALSE ? $key : substr($key, $i + 1);
      return (string) preg_replace('/^(ring|stage|step)-/', '', $key);
    };
    $active = static fn (int $id): bool => in_array((string) ($status[$id] ?? 'active'), ['active', ''], TRUE);
    $out = [];
    foreach ($this->read->base('node', 'gs_simulator') as $nid => $n) {
      if (!in_array($mode[$nid] ?? '', ['chembio', 'disease'], TRUE)) {
        continue;
      }
      $out[$nid] = ['key' => (string) ($mn[$nid] ?? ''), 'name' => $n['label'], 'mode' => (string) $mode[$nid],
        'treated_cfr_pct' => $num($tcfr, $nid), 'untreated_cfr_pct' => $num($ucfr, $nid),
        'rings' => [], 'stages' => [], 'steps' => [], 'places' => $this->placesFor($nid) ?? []];
    }
    $collect = function (string $bundle, string $list, callable $row) use (&$out, $sim, $active, $weight, $mn, $local): void {
      foreach ($this->read->base('node', $bundle) as $nid => $n) {
        $sid = (int) ($sim[$nid] ?? 0);
        if (!isset($out[$sid]) || !$active($nid)) {
          continue;
        }
        $out[$sid][$list][] = ['_w' => (int) ($weight[$nid] ?? 0), 'key' => $local((string) ($mn[$nid] ?? '')), 'label' => $n['label']] + $row($nid);
      }
    };
    $r = $this->read->single('node', 'field_ring_radius');
    $sh = $this->read->single('node', 'field_ring_share');
    $collect('gs_sim_ring', 'rings', fn (int $id) => ['radius' => $num($r, $id), 'share' => $num($sh, $id),
      'color' => preg_match('/^#[0-9a-fA-F]{3,8}$/', (string) ($color[$id] ?? '')) ? (string) $color[$id] : NULL, 'text' => AppExporter::plain($text[$id] ?? '')]);
    $when = $this->read->single('node', 'field_stage_when');
    $ring = $this->read->single('node', 'field_stage_ring');
    $left = $this->read->single('node', 'field_untreated_remaining');
    $collect('gs_sim_stage', 'stages', fn (int $id) => ['when' => (string) ($when[$id] ?? ''), 'ring' => (string) ($ring[$id] ?? ''),
      'text' => AppExporter::plain($text[$id] ?? ''), 'untreated_remaining' => ($left[$id] ?? '') !== '' ? (string) $left[$id] : NULL]);
    $day = $this->read->single('node', 'field_day');
    $ti = $this->read->single('node', 'field_treated_infections');
    $td = $this->read->single('node', 'field_treated_deaths');
    $ui = $this->read->single('node', 'field_untreated_infections');
    $ud = $this->read->single('node', 'field_untreated_deaths');
    $co = $this->read->single('node', 'field_cohorts');
    $sz = $this->read->single('node', 'field_ring_sizes');
    $collect('gs_sim_step', 'steps', fn (int $id) => ['day' => (int) ($day[$id] ?? 0), 'text' => AppExporter::plain($text[$id] ?? ''),
      'treated' => ['infections' => $num($ti, $id), 'deaths' => $num($td, $id)],
      'untreated' => ['infections' => $num($ui, $id), 'deaths' => $num($ud, $id)],
      'cohorts' => (object) array_filter((array) (json_decode((string) ($co[$id] ?? ''), TRUE) ?: []), 'is_string'),
      'ring_sizes' => (object) array_map(static fn ($v) => max(0, min(1, (float) $v)),
        array_filter((array) (json_decode((string) ($sz[$id] ?? ''), TRUE) ?: []), 'is_numeric'))]);
    foreach ($out as &$s) {
      foreach (['rings', 'stages'] as $l) {
        usort($s[$l], static fn ($a, $b) => [$a['_w'], $a['key']] <=> [$b['_w'], $b['key']]);
      }
      usort($s['steps'], static fn ($a, $b) => [$a['day'], $a['_w']] <=> [$b['day'], $b['_w']]);
      foreach (['rings', 'stages', 'steps'] as $l) {
        $s[$l] = array_map(static function ($x) {
          unset($x['_w']);
          return $x;
        }, $s[$l]);
      }
    }
    unset($s);
    $list = array_values($out);
    usort($list, static fn ($a, $b) => strcmp($a['key'], $b['key']));
    return [
      '$schema' => 'schema/sims.schema.json',
      'schema_version' => 1,
      'note' => 'Illustrative figures for public education, not predictions. Rings grow by timeline step; the spread model stays in the app.',
      'simulators' => $list,
    ];
  }

  /**
   * Historic places (tests, use, design sites) from a simulator's parameters JSON.
   *
   * @return list<array{name: string, place: string, lat: float, lon: float, years: string, summary: string}>
   */
  public static function places(mixed $json): array {
    $p = is_string($json) ? json_decode($json, TRUE) : NULL;
    $out = [];
    foreach ((array) ($p['history'] ?? []) as $h) {
      if (!is_array($h) || !is_numeric($h['lat'] ?? NULL) || !is_numeric($h['lon'] ?? NULL)) {
        continue;
      }
      $lat = (float) $h['lat'];
      $lon = (float) $h['lon'];
      if ($lat < -90 || $lat > 90 || $lon < -180 || $lon > 180) {
        continue;
      }
      $out[] = [
        'name' => AppExporter::plain($h['name'] ?? ''),
        'kind' => 'history',
        'place' => AppExporter::plain($h['place'] ?? ''),
        'lat' => round($lat, 5),
        'lon' => round($lon, 5),
        'years' => AppExporter::plain($h['years'] ?? ''),
        'summary' => AppExporter::plain($h['summary'] ?? ''),
      ];
    }
    return $out;
  }

  /**
   * "20 t", "15 kt", "1.2 Mt".
   */
  public static function yieldLabel(int|float|null $kt): ?string {
    if ($kt === NULL) {
      return NULL;
    }
    $fmt = static fn (float $v): string => rtrim(rtrim(number_format($v, $v < 10 ? 2 : 1, '.', ','), '0'), '.');
    if ($kt < 1) {
      return $fmt($kt * 1000) . ' t';
    }
    if ($kt < 1000) {
      return $fmt((float) $kt) . ' kt';
    }
    return $fmt($kt / 1000) . ' Mt';
  }

  /**
   * 9-domain 2D /app/ Website View catalog registry (site-catalogs.json).
   *
   * Reads optional Drupal config overrides (gs_app_data.site_catalogs) merged
   * over the canonical seed/site_catalogs.json definition.
   *
   * @return array<string, mixed>
   */
  public function siteCatalogs(): array {
    $seedPath = dirname(__DIR__, 2) . '/seed/site_catalogs.json';
    $seed = [];
    if (is_file($seedPath)) {
      $decoded = json_decode((string) file_get_contents($seedPath), TRUE);
      if (is_array($decoded)) {
        $seed = $decoded;
      }
    }
    $sites = is_array($seed['sites'] ?? NULL) ? $seed['sites'] : [];
    $override = $this->configFactory->get('gs_app_data.site_catalogs')->get('sites');
    if (is_array($override)) {
      foreach ($override as $k => $v) {
        if (is_array($v)) {
          $sites[$k] = array_merge($sites[$k] ?? [], $v);
        }
      }
    }
    return [
      'schema_version' => 1,
      'note' => 'Canonical 9-domain 2D /app/ Website View catalog registry managed by Drupal gs_app_data.',
      'sites' => $sites,
    ];
  }

}
