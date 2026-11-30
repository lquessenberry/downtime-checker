<?php

declare(strict_types=1);

namespace Drupal\gs_app_data\Controller;

use Drupal\Core\Controller\ControllerBase;
use Drupal\Core\Url;
use Drupal\gs_app_data\Export\AppDataExport;
use Drupal\gs_app_data\Form\NukeSettingsForm;
use Drupal\node\NodeInterface;
use Symfony\Component\HttpFoundation\JsonResponse;

/**
 * Nuke Simulator control panel (Next.js, WOR-34).
 *
 * page() hosts the static Next.js build (served from /admin-ui/nuke/) inside
 * the normal admin chrome. data() is the same-origin JSON the panel reads; it
 * needs the "administer gs app data" permission and is never cached.
 *
 * Display only: radii are computed in the app from yield, burst type and
 * height. The panel draws a schematic ring preview from the damage-zone
 * catalog (order, colour, threshold, percentages), not a blast model.
 */
final class NukePanelController extends ControllerBase {

  /** Where the static build lives under the web root. */
  public const BUILD = '/admin-ui/nuke/';

  public static function buildPresent(): bool {
    return is_file(DRUPAL_ROOT . self::BUILD . 'index.html');
  }

  public function page(): array {
    $classic = Url::fromRoute('gs_app_data.nuke_settings')->toString();
    if (!self::buildPresent()) {
      return [
        '#markup' => '<div class="messages messages--warning">' . $this->t('The new control panel is not built on this site yet. Use the <a href=":c">classic settings form</a>.', [':c' => $classic]) . '</div>',
      ];
    }
    return [
      '#attached' => ['library' => ['gs_app_data/nuke_panel_host']],
      'panel' => [
        '#type' => 'inline_template',
        '#template' => '<div class="gs-nextpanel" data-gs-nextpanel="nuke">'
          . '<iframe class="gs-nextpanel__frame" src="{{ src }}" title="{{ title }}" loading="eager" referrerpolicy="same-origin"></iframe>'
          . '<p class="gs-nextpanel__fallback">{{ fallback }} <a href="{{ classic }}">{{ classic_label }}</a></p>'
          . '</div>',
        '#context' => [
          'src' => self::BUILD,
          'title' => $this->t('Nuke Simulator control panel'),
          'fallback' => $this->t('Prefer plain fields?'),
          'classic' => $classic,
          'classic_label' => $this->t('Open the classic settings form'),
        ],
      ],
      '#cache' => ['max-age' => 0],
    ];
  }

  public function data(): JsonResponse {
    $c = $this->config('gs_app_data.nuke');
    $storage = $this->entityTypeManager()->getStorage('node');
    $v = static fn (NodeInterface $n, string $f) => $n->hasField($f) ? $n->get($f)->value : NULL;
    $num = static fn ($x) => ($x === NULL || $x === '') ? NULL : $x + 0;
    $edit = static fn (NodeInterface $n): string => Url::fromRoute('entity.node.edit_form', ['node' => $n->id()])->toString();

    $weapons = [];
    foreach ($storage->loadByProperties(['type' => 'gs_simulator', 'field_hazard_mode' => 'nuclear']) as $n) {
      $kt = $num($v($n, 'field_yield_kt'));
      $weapons[] = [
        'id' => (int) $n->id(),
        'kind' => 'weapon',
        'key' => (string) $v($n, 'field_machine_name'),
        'name' => $n->label(),
        'yield_kt' => $kt,
        'yield_label' => AppDataExport::yieldLabel($kt),
        'burst' => (string) ($v($n, 'field_burst_type') ?: 'air'),
        'burst_height_m' => $num($v($n, 'field_burst_altitude_m')),
        'year' => $num($v($n, 'field_weapon_year')),
        'country' => $v($n, 'field_weapon_country') ?: NULL,
        'status' => $v($n, 'field_weapon_status') ?: NULL,
        'published' => $n->isPublished(),
        'weight' => $num($v($n, 'field_weight')),
        'changed' => (int) $n->getChangedTime(),
        'edit_url' => $edit($n),
      ];
    }
    foreach ($storage->loadByProperties(['type' => 'gs_nuke_preset']) as $n) {
      $kt = $num($v($n, 'field_yield_kt'));
      $weapons[] = [
        'id' => (int) $n->id(),
        'kind' => 'preset',
        'key' => (string) $v($n, 'field_machine_name'),
        'name' => $n->label(),
        'yield_kt' => $kt,
        'yield_label' => AppDataExport::yieldLabel($kt),
        'burst' => (string) ($v($n, 'field_burst_type') ?: 'air'),
        'burst_height_m' => $num($v($n, 'field_burst_altitude_m')),
        'year' => NULL,
        'country' => NULL,
        'status' => 'hypothetical',
        'published' => $n->isPublished() && in_array((string) ($v($n, 'field_status') ?? 'active'), ['active', ''], TRUE),
        'weight' => $num($v($n, 'field_weight')),
        'changed' => (int) $n->getChangedTime(),
        'edit_url' => $edit($n),
      ];
    }

    $zones = [];
    foreach ($storage->loadByProperties(['type' => 'gs_blast_zone']) as $n) {
      $zones[] = [
        'id' => (int) $n->id(),
        'key' => (string) $v($n, 'field_machine_name'),
        'name' => $n->label(),
        'effect' => (string) $v($n, 'field_effect'),
        'threshold' => $num($v($n, 'field_threshold')),
        'unit' => (string) ($v($n, 'field_threshold_unit') ?: 'none'),
        'color' => preg_match('/^#[0-9a-fA-F]{3,8}$/', (string) $v($n, 'field_color')) ? (string) $v($n, 'field_color') : NULL,
        'killed_pct' => $num($v($n, 'field_fatality_percent')),
        'injured_pct' => $num($v($n, 'field_injury_percent')),
        'active' => $n->isPublished() && in_array((string) ($v($n, 'field_status') ?? 'active'), ['active', ''], TRUE),
        'weight' => $num($v($n, 'field_weight')),
        'edit_url' => $edit($n),
      ];
    }
    usort($zones, static fn ($a, $b) => [$a['weight'] ?? PHP_INT_MAX, $a['key']] <=> [$b['weight'] ?? PHP_INT_MAX, $b['key']]);

    $labels = (array) ($c->get('labels') ?? []);
    $labelRows = [];
    foreach (NukeSettingsForm::LABELS as $key => [$title, $help]) {
      $labelRows[] = ['key' => $key, 'title' => $title, 'help' => $help, 'value' => (string) ($labels[$key] ?? '')];
    }

    $out = [
      'schema_version' => 1,
      'settings' => [
        'layer_label' => (string) ($c->get('layer_label') ?: 'Nuke Simulator'),
        'theme' => (string) ($c->get('theme') ?: 'wopr'),
        'default_weapon' => (string) ($c->get('default_weapon') ?? ''),
        'default_burst' => (string) ($c->get('default_burst') ?: 'air'),
        'show_mushroom_pin' => (bool) ($c->get('show_mushroom_pin') ?? TRUE),
        'pin_icon_key' => (string) ($c->get('pin_icon_key') ?? 'mushroom-cloud'),
        'show_radius_rings' => (bool) ($c->get('show_radius_rings') ?? TRUE),
        'max_concurrent' => max(1, min(10, (int) ($c->get('max_concurrent') ?? 3))),
        'start_at_user_location' => (bool) ($c->get('start_at_user_location') ?? TRUE),
        'pin_historic_places' => (bool) ($c->get('pin_historic_places') ?? TRUE),
        'disclaimer' => (string) ($c->get('disclaimer') ?? ''),
      ],
      'labels' => $labelRows,
      'weapons' => $weapons,
      'zones' => $zones,
      'links' => [
        'classic' => Url::fromRoute('gs_app_data.nuke_settings')->toString(),
        'simulators' => Url::fromUserInput('/admin/content/simulators')->toString(),
        'app_data' => Url::fromUserInput('/admin/content/app-data')->toString(),
      ],
    ];
    $r = new JsonResponse($out);
    $r->headers->set('Cache-Control', 'no-store, private');
    $r->headers->set('X-Robots-Tag', 'noindex');
    return $r;
  }

}
