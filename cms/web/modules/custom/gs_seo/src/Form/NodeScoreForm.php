<?php

declare(strict_types=1);

namespace Drupal\gs_seo\Form;

use Drupal\Core\Form\FormBase;
use Drupal\Core\Form\FormStateInterface;
use Drupal\gs_seo\Toolkit;
use Drupal\node\NodeInterface;
use Symfony\Component\DependencyInjection\ContainerInterface;

/**
 * The "SEO" tab on every node: set a target keyword, see the 0-100 score.
 */
final class NodeScoreForm extends FormBase {

  public function __construct(private readonly Toolkit $kit) {}

  public static function create(ContainerInterface $container): self {
    return new self($container->get('gs_seo.toolkit'));
  }

  public function getFormId(): string {
    return 'gs_seo_node_score';
  }

  public function buildForm(array $form, FormStateInterface $form_state, ?NodeInterface $node = NULL): array {
    $form_state->set('nid', $node?->id());
    $saved = $this->kit->store()->db()->select('gs_seo_target', 't')->fields('t')->condition('nid', (int) $node?->id())->execute()->fetchAssoc() ?: [];
    $form['keyword'] = ['#type' => 'textfield', '#title' => $this->t('Target keyword'), '#default_value' => $saved['keyword'] ?? '', '#required' => TRUE, '#maxlength' => 120];
    $form['actions'] = ['#type' => 'actions', 'submit' => ['#type' => 'submit', '#value' => $this->t('Score this page')]];
    $res = $form_state->get('result') ?? (($saved['keyword'] ?? '') !== '' && $node ? $this->kit->score($node, NULL, FALSE) : NULL);
    if ($res && !isset($res['error'])) {
      $form['score'] = ['#markup' => '<h2>' . $this->t('Score: @s / 100 for "@k"', ['@s' => $res['score'], '@k' => $res['keyword']]) . '</h2><p>' . $this->t('@w words, keyword density @d%.', ['@w' => $res['words'], '@d' => $res['density']]) . '</p>'];
      $form['checks'] = ['#type' => 'table', '#header' => [$this->t('Check'), $this->t('Points'), $this->t('Why')],
        '#rows' => array_map(static fn ($c) => [$c['check'], $c['points'] . ' / ' . $c['max'], $c['reason']], $res['checks'])];
    }
    elseif ($res) {
      $form['err'] = ['#markup' => '<p>' . $res['error'] . '</p>'];
    }
    $form['#cache'] = ['max-age' => 0];
    return $form;
  }

  public function submitForm(array &$form, FormStateInterface $form_state): void {
    $node = $this->kit->store()->db() ? \Drupal::entityTypeManager()->getStorage('node')->load($form_state->get('nid')) : NULL;
    if ($node instanceof NodeInterface) {
      $form_state->set('result', $this->kit->score($node, (string) $form_state->getValue('keyword')));
    }
    $form_state->setRebuild();
  }

}
