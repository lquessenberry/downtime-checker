<?php

declare(strict_types=1);

namespace Drupal\gs_app_data\Controller;

use Drupal\Core\Controller\ControllerBase;
use Drupal\Core\Url;
use Drupal\gs_app_data\Export\AppDataExport;
use Drupal\gs_app_data\Form\NukeSettingsForm;
use Drupal\node\NodeInterface;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;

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
    $build = [
      '#type' => 'container',
      '#attributes' => ['class' => ['gs-nextpanel-host'], 'data-gs-preview-host' => ''],
      '#attached' => ['library' => ['gs_app_data/nuke_panel_host']],
      'bar' => [
        '#type' => 'container',
        '#attributes' => ['class' => ['gs-nextpanel__bar']],
      ],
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
    // WOR-33 live app preview: same pane as the edit forms. The panel's live
    // values reach it through the host script (gs-preview:values event).
    if ($this->moduleHandler()->moduleExists('gs_preview') && $this->currentUser()->hasPermission(\Drupal\gs_preview\PreviewToken::PERMISSION)) {
      $controller = \Drupal::classResolver()->getInstanceFromDefinition(\Drupal\gs_preview\Controller\PreviewController::class);
      $build['bar']['toggle'] = [
        '#type' => 'html_tag',
        '#tag' => 'button',
        '#value' => $this->t('App preview'),
        '#attributes' => [
          'type' => 'button',
          'class' => ['button', 'gs-preview-toggle'],
          'data-gs-preview-toggle' => '',
          'aria-controls' => 'gs-preview-pane',
          'aria-expanded' => 'false',
          'title' => $this->t('Show the app next to this panel (Alt+P)'),
        ],
      ];
      $build['pane'] = [
        '#theme' => 'gs_preview_pane',
        '#mode' => 'form',
        '#app_url' => \Drupal::service('gs_preview.context')->appUrl(),
        '#entity_label' => (string) $this->t('Nuke Simulator settings'),
      ];
      $build['#attached']['library'][] = 'gs_preview/pane';
      $build['#attached']['drupalSettings']['gsPreview'] = $controller->settings(['type' => 'config', 'bundle' => 'gs_app_data_nuke_settings', 'id' => NULL, 'key' => NULL, 'label' => 'Nuke Simulator settings']);
    }
    return $build;
  }

  public function data(): JsonResponse {
    return self::noStore(new JsonResponse($this->payload()));
  }

  /**
   * @return array<string, mixed>
   */
  private function payload(): array {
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
    $due = \Drupal::service('gs_core.export_scheduler')->dueIn();
    $out['export'] = ['pending' => $due !== NULL, 'due_in' => $due];
    return $out;
  }

  private static function noStore(JsonResponse $r): JsonResponse {
    $r->headers->set('Cache-Control', 'no-store, private');
    $r->headers->set('X-Robots-Tag', 'noindex');
    return $r;
  }

  /** Settings the panel may change, with their types. */
  private const SETTINGS = [
    'layer_label' => 'string', 'theme' => 'string', 'default_weapon' => 'string', 'default_burst' => 'string',
    'show_mushroom_pin' => 'bool', 'pin_icon_key' => 'string', 'show_radius_rings' => 'bool', 'max_concurrent' => 'int',
    'start_at_user_location' => 'bool', 'pin_historic_places' => 'bool', 'disclaimer' => 'string',
  ];

  /**
   * POST /admin/gs/api/nuke-panel: save settings, labels and weapon yields.
   *
   * Session + X-CSRF-Token header (route requirement) + "administer gs app
   * data"; each weapon also needs node update access. Weapons are saved as new
   * node revisions with the editor's note as the revision log. Everything is
   * validated before anything is written. The public export is marked dirty
   * (debounced rebuild) and the preview save counter moves with the saves.
   */
  public function save(Request $request): JsonResponse {
    $body = json_decode((string) $request->getContent(), TRUE);
    if (!is_array($body)) {
      return self::noStore(new JsonResponse(['errors' => [['field' => '', 'message' => 'Send a JSON object.']]], 400));
    }
    $note = trim(strip_tags((string) ($body['note'] ?? '')));
    $note = mb_substr($note !== '' ? $note : 'Changed in the Nuke Simulator control panel.', 0, 500);
    $errors = [];
    $storage = $this->entityTypeManager()->getStorage('node');

    // Settings.
    $settings = NULL;
    if (isset($body['settings'])) {
      if (!is_array($body['settings'])) {
        $errors[] = ['field' => 'settings', 'message' => 'Settings must be an object.'];
      }
      else {
        $settings = [];
        foreach ($body['settings'] as $k => $val) {
          if (!isset(self::SETTINGS[$k])) {
            $errors[] = ['field' => "settings.$k", 'message' => "Unknown setting $k."];
            continue;
          }
          $settings[$k] = match (self::SETTINGS[$k]) {
            'bool' => (bool) $val,
            'int' => is_numeric($val) ? (int) $val : NULL,
            default => is_scalar($val) ? trim(strip_tags((string) $val)) : NULL,
          };
        }
        $chk = $settings + ['layer_label' => 'x', 'pin_icon_key' => 'x', 'max_concurrent' => 3];
        if ($chk['layer_label'] === NULL || $chk['layer_label'] === '' || mb_strlen((string) $chk['layer_label']) > 60) {
          $errors[] = ['field' => 'layer_label', 'message' => 'Layer name: 1 to 60 characters.'];
        }
        if (!preg_match('/^[a-z0-9][a-z0-9_-]{0,63}$/', (string) $chk['pin_icon_key'])) {
          $errors[] = ['field' => 'pin_icon_key', 'message' => 'Pin icon key: lowercase letters, numbers, dashes or underscores.'];
        }
        if (!is_int($chk['max_concurrent']) || $chk['max_concurrent'] < 1 || $chk['max_concurrent'] > 10) {
          $errors[] = ['field' => 'max_concurrent', 'message' => 'Detonations at once: a whole number from 1 to 10.'];
        }
        if (isset($settings['theme']) && !in_array($settings['theme'], ['wopr', 'plain'], TRUE)) {
          $errors[] = ['field' => 'theme', 'message' => 'Look: wopr or plain.'];
        }
        if (isset($settings['default_burst']) && !in_array($settings['default_burst'], ['air', 'surface'], TRUE)) {
          $errors[] = ['field' => 'default_burst', 'message' => 'Default burst: air or surface.'];
        }
        if (isset($settings['disclaimer']) && mb_strlen((string) $settings['disclaimer']) > 1000) {
          $errors[] = ['field' => 'disclaimer', 'message' => 'Disclaimer: at most 1000 characters.'];
        }
        if (!empty($settings['default_weapon'])) {
          $known = FALSE;
          foreach (['gs_simulator', 'gs_nuke_preset'] as $b) {
            $known = $known || (bool) $storage->getQuery()->accessCheck(FALSE)->condition('type', $b)->condition('field_machine_name', $settings['default_weapon'])->range(0, 1)->execute();
          }
          if (!$known) {
            $errors[] = ['field' => 'default_weapon', 'message' => 'Default weapon is not in the catalog.'];
          }
        }
      }
    }

    // Labels.
    $labels = NULL;
    if (isset($body['labels'])) {
      if (!is_array($body['labels'])) {
        $errors[] = ['field' => 'labels', 'message' => 'Labels must be an object.'];
      }
      else {
        $labels = [];
        foreach ($body['labels'] as $k => $val) {
          if (!isset(NukeSettingsForm::LABELS[$k]) || !is_scalar($val)) {
            $errors[] = ['field' => "labels.$k", 'message' => "Unknown label $k."];
            continue;
          }
          $val = trim(strip_tags((string) $val));
          if (mb_strlen($val) > 60) {
            $errors[] = ['field' => "labels.$k", 'message' => NukeSettingsForm::LABELS[$k][0] . ': at most 60 characters.'];
          }
          if (preg_match('/osint/i', $val)) {
            $errors[] = ['field' => "labels.$k", 'message' => NukeSettingsForm::LABELS[$k][0] . ': use plain words, not intelligence-agency jargon.'];
          }
          $labels[$k] = $val;
        }
      }
    }

    // Weapons.
    $nodes = [];
    foreach ((array) ($body['weapons'] ?? []) as $i => $w) {
      $id = is_array($w) ? (int) ($w['id'] ?? 0) : 0;
      $n = $id ? $storage->load($id) : NULL;
      if (!$n instanceof NodeInterface || !in_array($n->bundle(), ['gs_simulator', 'gs_nuke_preset'], TRUE)
        || ($n->bundle() === 'gs_simulator' && $n->get('field_hazard_mode')->value !== 'nuclear')) {
        $errors[] = ['field' => "weapons.$i", 'message' => 'Not a weapon in the Nuke Simulator catalog.'];
        continue;
      }
      if (!$n->access('update')) {
        $errors[] = ['field' => "weapons.$i", 'message' => 'You may not edit ' . $n->label() . '.'];
        continue;
      }
      if (array_key_exists('yield_kt', $w)) {
        $kt = $w['yield_kt'];
        if (!is_numeric($kt) || $kt <= 0 || $kt > 100000) {
          $errors[] = ['field' => "weapons.$i.yield_kt", 'message' => $n->label() . ': yield must be more than 0 and at most 100 Mt.'];
        }
        else {
          $n->set('field_yield_kt', (float) $kt);
        }
      }
      if (array_key_exists('burst', $w)) {
        if (!in_array($w['burst'], ['air', 'surface'], TRUE)) {
          $errors[] = ['field' => "weapons.$i.burst", 'message' => $n->label() . ': burst must be air or surface.'];
        }
        else {
          $n->set('field_burst_type', $w['burst']);
        }
      }
      if (array_key_exists('burst_height_m', $w)) {
        $h = $w['burst_height_m'];
        if ($h !== NULL && (!is_numeric($h) || $h < 0 || $h > 100000)) {
          $errors[] = ['field' => "weapons.$i.burst_height_m", 'message' => $n->label() . ': burst height 0 to 100,000 m.'];
        }
        else {
          $n->set('field_burst_altitude_m', $h === NULL ? NULL : (float) $h);
        }
      }
      $nodes[] = $n;
    }

    if ($errors) {
      return self::noStore(new JsonResponse(['errors' => $errors], 422));
    }

    $saved = ['settings' => FALSE, 'labels' => FALSE, 'weapons' => []];
    if ($settings !== NULL || $labels !== NULL) {
      $cfg = \Drupal::configFactory()->getEditable('gs_app_data.nuke');
      foreach ((array) $settings as $k => $val) {
        $cfg->set($k, $k === 'max_concurrent' ? max(1, min(10, (int) $val)) : $val);
      }
      if ($labels !== NULL) {
        $cfg->set('labels', $labels + (array) ($cfg->get('labels') ?? []));
      }
      $cfg->set('casualty_display', 'percent_by_distance')->save();
      $saved['settings'] = $settings !== NULL;
      $saved['labels'] = $labels !== NULL;
    }
    $uid = (int) $this->currentUser()->id();
    foreach ($nodes as $n) {
      $n->setNewRevision(TRUE);
      $n->setRevisionLogMessage($note);
      $n->setRevisionUserId($uid);
      $n->setRevisionCreationTime(\Drupal::time()->getRequestTime());
      $n->save();
      $saved['weapons'][] = ['id' => (int) $n->id(), 'revision' => (int) $n->getRevisionId()];
    }
    \Drupal::service('gs_core.export_scheduler')->markDirty();
    $this->getLogger('gs_app_data')->notice('Nuke Simulator control panel save by @user: settings @s, labels @l, @n weapon(s). Note: @note', [
      '@user' => $this->currentUser()->getAccountName(), '@s' => $saved['settings'] ? 'yes' : 'no', '@l' => $saved['labels'] ? 'yes' : 'no',
      '@n' => count($saved['weapons']), '@note' => $note,
    ]);
    return self::noStore(new JsonResponse(['saved' => $saved, 'note' => $note] + $this->payload()));
  }

}
