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
  public const BUNDLES = ['gs_blast_zone', 'gs_nuke_preset'];

  /** Bundles whose machine name must be unique. */
  public const KEYED = ['gs_blast_zone', 'gs_nuke_preset'];

  public function __construct(
    private readonly FieldReader $read,
    private readonly ConfigFactoryInterface $configFactory,
  ) {}

  public function alter(array &$files): void {
    $files['nuke'] = $this->nuke();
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
        'places' => self::places($params[$nid] ?? NULL),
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

}
