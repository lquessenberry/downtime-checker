<?php

declare(strict_types=1);

namespace Drupal\gs_auth\Form;

use Drupal\Core\Entity\EntityTypeManagerInterface;
use Drupal\Core\Form\ConfigFormBase;
use Drupal\Core\Form\FormStateInterface;
use Drupal\gs_auth\SoftGateEvaluator;
use Drupal\user\Entity\Role;
use Symfony\Component\DependencyInjection\ContainerInterface;

/**
 * Manage per-role and per-account access rules for individual layers or domains.
 */
final class LayerPermissionsForm extends ConfigFormBase {

  public function __construct(private readonly EntityTypeManagerInterface $etm) {}

  public static function create(ContainerInterface $container): self {
    return new self($container->get('entity_type.manager'));
  }

  public function getFormId(): string {
    return 'gs_auth_layer_permissions_form';
  }

  protected function getEditableConfigNames(): array {
    return [SoftGateEvaluator::CONFIG_NAME];
  }

  public function buildForm(array $form, FormStateInterface $form_state): array {
    $cfg = $this->config(SoftGateEvaluator::CONFIG_NAME);
    $rules = array_values((array) ($cfg->get('layer_rules') ?? []));

    $roleOptions = [];
    foreach (Role::loadMultiple() as $rid => $role) {
      $roleOptions[$rid] = $role->label() . ' (' . $rid . ')';
    }

    $form['intro'] = [
      '#markup' => '<p>Add per-role and per-account rules for individual layer keys (trailing <code>*</code> prefix supported) '
        . 'or domains (e.g. <code>domain:globalstatus.app</code> to restrict a noglobe-only user). '
        . 'Deny rules override general exempt roles except <code>administrator</code>. '
        . 'Back to <a href="/admin/config/system/gs-soft-gate">Wiki soft gate settings</a>.</p>',
    ];

    $form['rules'] = [
      '#type' => 'table',
      '#header' => ['Pattern', 'Mode', 'Allowed roles', 'Denied roles', 'Allowed UIDs', 'Denied UIDs', 'Note', 'Remove'],
      '#empty' => $this->t('No custom per-layer rules yet.'),
      '#tree' => TRUE,
    ];
    foreach ($rules as $i => $r) {
      $form['rules'][$i]['pattern'] = ['#markup' => '<code>' . htmlspecialchars((string) ($r['pattern'] ?? ''), ENT_QUOTES) . '</code>'];
      $form['rules'][$i]['mode'] = ['#markup' => htmlspecialchars((string) ($r['mode'] ?? 'soft_gate'), ENT_QUOTES)];
      $form['rules'][$i]['allowed_roles'] = ['#markup' => htmlspecialchars(implode(', ', (array) ($r['allowed_roles'] ?? [])), ENT_QUOTES)];
      $form['rules'][$i]['denied_roles'] = ['#markup' => htmlspecialchars(implode(', ', (array) ($r['denied_roles'] ?? [])), ENT_QUOTES)];
      $form['rules'][$i]['allowed_uids'] = ['#markup' => htmlspecialchars(implode(', ', (array) ($r['allowed_uids'] ?? [])), ENT_QUOTES)];
      $form['rules'][$i]['denied_uids'] = ['#markup' => htmlspecialchars(implode(', ', (array) ($r['denied_uids'] ?? [])), ENT_QUOTES)];
      $form['rules'][$i]['note'] = ['#markup' => htmlspecialchars((string) ($r['note'] ?? ''), ENT_QUOTES)];
      $form['rules'][$i]['remove'] = ['#type' => 'checkbox', '#title' => $this->t('Remove'), '#title_display' => 'invisible'];
    }

    $form['add'] = [
      '#type' => 'details',
      '#title' => $this->t('Add or update a layer access rule'),
      '#open' => TRUE,
      '#tree' => TRUE,
    ];
    $form['add']['pattern'] = [
      '#type' => 'textfield',
      '#title' => $this->t('Layer key, prefix*, or domain:<host>'),
      '#description' => $this->t('Examples: cp-ancient-ruins-of-asia, alpr-*, simulator-asteroid, domain:globalstatus.app'),
      '#maxlength' => 120,
    ];
    $form['add']['mode'] = [
      '#type' => 'select',
      '#title' => $this->t('Mode'),
      '#options' => [
        'soft_gate' => $this->t('Soft gate (prompt non-allowed visitors)'),
        'restrict' => $this->t('Restrict (prompt anyone not explicitly allowed)'),
        'open' => $this->t('Open (exempt from soft gate unless denied)'),
      ],
      '#default_value' => 'soft_gate',
    ];
    $form['add']['allowed_roles'] = [
      '#type' => 'checkboxes',
      '#title' => $this->t('Allowed roles'),
      '#options' => $roleOptions,
    ];
    $form['add']['denied_roles'] = [
      '#type' => 'checkboxes',
      '#title' => $this->t('Denied roles (always prompt, even members)'),
      '#options' => $roleOptions,
    ];
    $form['add']['allowed_uids'] = [
      '#type' => 'textfield',
      '#title' => $this->t('Allowed user IDs (comma-separated)'),
    ];
    $form['add']['denied_uids'] = [
      '#type' => 'textfield',
      '#title' => $this->t('Denied user IDs (comma-separated)'),
    ];
    $form['add']['note'] = [
      '#type' => 'textfield',
      '#title' => $this->t('Custom modal message (optional)'),
      '#maxlength' => 300,
    ];

    $form['tier_info'] = [
      '#type' => 'details',
      '#title' => $this->t('gs_layer nodes with non-free field_min_tier'),
      '#open' => FALSE,
      '#markup' => $this->renderNonFreeLayers(),
    ];

    $form = parent::buildForm($form, $form_state);
    $form['actions']['submit']['#value'] = $this->t('Save rules');
    return $form;
  }

  public function submitForm(array &$form, FormStateInterface $form_state): void {
    $cfg = $this->config(SoftGateEvaluator::CONFIG_NAME);
    $existing = array_values((array) ($cfg->get('layer_rules') ?? []));
    $removeFlags = (array) $form_state->getValue('rules', []);
    $kept = [];
    foreach ($existing as $i => $rule) {
      if (!empty($removeFlags[$i]['remove'])) {
        continue;
      }
      $kept[] = $rule;
    }

    $add = (array) $form_state->getValue('add', []);
    $pat = trim((string) ($add['pattern'] ?? ''));
    if ($pat !== '' && preg_match('/^[a-z0-9:._\-*]{1,120}$/i', $pat)) {
      $newRule = [
        'pattern' => $pat,
        'mode' => in_array($add['mode'] ?? 'soft_gate', ['soft_gate', 'open', 'restrict'], TRUE) ? $add['mode'] : 'soft_gate',
        'allowed_roles' => array_values(array_filter((array) ($add['allowed_roles'] ?? []))),
        'denied_roles' => array_values(array_filter((array) ($add['denied_roles'] ?? []))),
        'allowed_uids' => $this->parseUids((string) ($add['allowed_uids'] ?? '')),
        'denied_uids' => $this->parseUids((string) ($add['denied_uids'] ?? '')),
        'note' => trim((string) ($add['note'] ?? '')),
      ];
      $replaced = FALSE;
      foreach ($kept as $k => $r) {
        if (($r['pattern'] ?? '') === $pat) {
          $kept[$k] = $newRule;
          $replaced = TRUE;
          break;
        }
      }
      if (!$replaced) {
        $kept[] = $newRule;
      }
    }

    $cfg->set('layer_rules', array_values($kept))->save();
    parent::submitForm($form, $form_state);
  }

  /**
   * @return int[]
   */
  private function parseUids(string $raw): array {
    $out = [];
    foreach (preg_split('/[\s,]+/', trim($raw)) ?: [] as $part) {
      if (ctype_digit($part) && (int) $part > 0) {
        $out[(int) $part] = (int) $part;
      }
    }
    return array_values($out);
  }

  private function renderNonFreeLayers(): string {
    try {
      $storage = $this->etm->getStorage('node');
      $ids = $storage->getQuery()->accessCheck(FALSE)->condition('type', 'gs_layer')->exists('field_min_tier')->execute();
      $rows = [];
      foreach ($storage->loadMultiple($ids) as $node) {
        $term = $node->get('field_min_tier')->entity;
        $machine = $term && $term->hasField('field_machine_name') ? (string) $term->get('field_machine_name')->value : ($term ? $term->label() : '');
        if ($machine !== '' && strtolower($machine) !== 'free') {
          $mn = (string) ($node->get('field_machine_name')->value ?? '');
          $rows[] = '<li><code>' . htmlspecialchars($mn, ENT_QUOTES) . '</code> — tier: <strong>' . htmlspecialchars($machine, ENT_QUOTES) . '</strong> (<a href="/node/' . $node->id() . '/edit">edit</a>)</li>';
        }
      }
      return $rows ? '<ul>' . implode('', $rows) . '</ul>' : '<p>All gs_layer nodes are currently set to <code>free</code>. Edit any layer node to change its <code>field_min_tier</code>.</p>';
    }
    catch (\Throwable) {
      return '<p>Could not load gs_layer nodes.</p>';
    }
  }

}
