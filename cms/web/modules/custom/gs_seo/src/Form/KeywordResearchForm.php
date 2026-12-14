<?php

declare(strict_types=1);

namespace Drupal\gs_seo\Form;

use Drupal\Component\Utility\Html;
use Drupal\Core\Form\FormBase;
use Drupal\Core\Form\FormStateInterface;
use Drupal\gs_seo\Toolkit;
use Symfony\Component\DependencyInjection\ContainerInterface;

/**
 * Keyword research and saved lists.
 */
final class KeywordResearchForm extends FormBase {

  public function __construct(private readonly Toolkit $kit) {}

  public static function create(ContainerInterface $container): self {
    return new self($container->get('gs_seo.toolkit'));
  }

  public function getFormId(): string {
    return 'gs_seo_keyword_research';
  }

  public function buildForm(array $form, FormStateInterface $form_state): array {
    $form['panel'] = ['#markup' => '<p>' . $this->t('Prefer charts? Open the <a href=":u">SEO panel</a>.', [':u' => '/admin-ui/seo/keywords/']) . '</p>'];
    $form['seed'] = ['#type' => 'textfield', '#title' => $this->t('Seed keyword'), '#required' => TRUE, '#maxlength' => 120];
    $form['list'] = ['#type' => 'textfield', '#title' => $this->t('Save to list'), '#description' => $this->t('Leave empty to preview without saving.'), '#maxlength' => 64];
    $form['persona'] = ['#type' => 'textfield', '#title' => $this->t('Persona slug'), '#maxlength' => 64];
    $form['modifiers'] = ['#type' => 'checkbox', '#title' => $this->t('Add modifiers (map, live, near me, tracker...)')];
    $form['deep'] = ['#type' => 'checkbox', '#title' => $this->t('Deep: Google a-z expansion (26 more requests, cached a week)')];
    $form['actions'] = ['#type' => 'actions', 'submit' => ['#type' => 'submit', '#value' => $this->t('Research')]];
    if ($res = $form_state->get('result')) {
      $form['result'] = ['#type' => 'table', '#caption' => $this->t('@n keywords for "@s". Not connected: @nc', ['@n' => $res['count'], '@s' => $res['seed'], '@nc' => implode('; ', array_keys($res['not_connected'])) ?: 'none']),
        '#header' => [$this->t('Keyword'), $this->t('Intent'), $this->t('KD'), $this->t('Confidence'), $this->t('Demand'), $this->t('Demand source'), $this->t('GSC position'), $this->t('Sources')],
        '#rows' => array_map(static fn ($k) => [Html::escape($k['keyword']), $k['intent'], $k['difficulty'], $k['confidence'], $k['demand'] ?? '—', $k['demand_source'], $k['gsc_position'] ? round((float) $k['gsc_position'], 1) : '—', implode(', ', $k['sources'])], $res['keywords'])];
      if ($res['blocked']) {
        $form['blocked'] = ['#markup' => '<p>' . $this->t('Blocked by guardrails: @b', ['@b' => implode('; ', array_map(static fn ($k, $w) => "$k ($w)", array_keys($res['blocked']), $res['blocked']))]) . '</p>'];
      }
    }
    $lists = $this->kit->store()->lists();
    $rows = [];
    foreach ($lists as $l => $n) {
      foreach (array_slice($this->kit->store()->keywords($l), 0, 50) as $k) {
        $rows[] = [$l, Html::escape($k['keyword']), $k['intent'], $k['difficulty'], $k['demand'] ?? '—', $k['persona']];
      }
    }
    $form['lists'] = ['#type' => 'table', '#caption' => $this->t('Saved lists (first 50 per list)'), '#header' => [$this->t('List'), $this->t('Keyword'), $this->t('Intent'), $this->t('KD'), $this->t('Demand'), $this->t('Persona')], '#rows' => $rows, '#empty' => $this->t('No saved keywords.')];
    $form['#cache'] = ['max-age' => 0];
    return $form;
  }

  public function submitForm(array &$form, FormStateInterface $form_state): void {
    $list = trim((string) $form_state->getValue('list'));
    $form_state->set('result', $this->kit->research((string) $form_state->getValue('seed'), [
      'list' => $list !== '' ? $list : NULL,
      'persona' => (string) $form_state->getValue('persona'),
      'modifiers' => (bool) $form_state->getValue('modifiers'),
      'deep' => (bool) $form_state->getValue('deep'),
    ]));
    $form_state->setRebuild();
  }

}
