<?php

declare(strict_types=1);

namespace Drupal\gs_core\Form;

use Drupal\Component\Utility\Html;
use Drupal\Core\Form\FormBase;
use Drupal\Core\Form\FormStateInterface;
use Drupal\Core\Site\Settings;
use Drupal\gs_core\Licence\LicenceRegistry;
use Symfony\Component\DependencyInjection\ContainerInterface;

/**
 * One acknowledgement covering every third-party licence in the registry.
 */
final class LicenceAcknowledgeForm extends FormBase {

  public const COOKIE = 'gs_licence_ack';

  public function __construct(private readonly LicenceRegistry $registry) {}

  public static function create(ContainerInterface $container): static {
    return new static($container->get('gs_core.licence_registry'));
  }

  public function getFormId(): string {
    return 'gs_core_licence_acknowledge';
  }

  public function buildForm(array $form, FormStateInterface $form_state): array {
    $set = $this->registry->build();
    $form_state->set('set_version', $set['set_version']);
    $form['#cache']['max-age'] = 0;
    // The page depends on the visitor's cookie; the anonymous page cache
    // ignores max-age, so keep this page out of it.
    \Drupal::service('page_cache_kill_switch')->trigger();
    $form['#attributes']['class'][] = 'gs-portal-form';
    $current = $this->cookieVersion();
    if ($current === $set['set_version']) {
      $form['done'] = ['#markup' => '<p>' . $this->t('You have already acknowledged this set of third-party licences (version @v).', ['@v' => $set['set_version']]) . ' ' . $this->t('<a href=":url">View the public attributions list</a>.', [':url' => '/attributions']) . '</p>'];
      return $form;
    }
    if ($current !== '') {
      $form['renew'] = ['#markup' => '<p class="gs-portal__notice" role="status">' . $this->t('The licence set has changed since you last acknowledged it. Please review and accept again.') . '</p>'];
    }
    $form['intro'] = ['#markup' => '<div class="gs-portal__body"><p>' . Html::escape($set['intro']) . '</p></div>'];
    $rows = [];
    foreach ($set['items'] as $item) {
      $link = $item['terms_url'] ?: $item['url'];
      $lic = Html::escape($item['licence_label']);
      if ($link) {
        $lic = '<a href="' . Html::escape($link) . '" rel="noreferrer" target="_blank">' . $lic . '</a>';
      }
      // Plain cells are escaped by the table theme; only the linked licence
      // label is pre-escaped and passed as #markup.
      $rows[] = [
        $item['source'],
        ['data' => ['#markup' => $lic]],
        $item['commercial_use'] ? $this->t('Yes') : $this->t('No / unconfirmed'),
        !empty($item['free_tier_only']) ? $this->t('Free tier only') : $this->t('All plans'),
        $item['attribution'],
      ];
    }
    $form['list'] = [
      '#type' => 'table',
      '#header' => [$this->t('Source'), $this->t('Licence'), $this->t('Commercial use'), $this->t('Plans'), $this->t('Attribution')],
      '#rows' => $rows,
      '#attributes' => ['class' => ['gs-licence-table']],
      '#attached' => ['library' => ['gs_core/licence']],
    ];
    $form['accept'] = [
      '#type' => 'checkbox',
      '#title' => $this->t('I have read and acknowledge every third-party licence and attribution listed above (set @v).', ['@v' => $set['set_version']]),
      '#required' => TRUE,
    ];
    $form['actions'] = ['#type' => 'actions', 'submit' => ['#type' => 'submit', '#value' => $this->t('Acknowledge licences')]];
    return $form;
  }

  public function submitForm(array &$form, FormStateInterface $form_state): void {
    $version = (string) $form_state->get('set_version');
    $now = \Drupal::time()->getRequestTime();
    $uid = (int) $this->currentUser()->id();
    $sid = \Drupal::service('session')->getId() ?: uniqid('gs', TRUE);
    $hash = hash('sha256', $sid . '|' . Settings::getHashSalt() . '|gs_licence');
    \Drupal::database()->insert('gs_licence_acceptance')->fields([
      'uid' => $uid,
      'session_hash' => $hash,
      'set_version' => $version,
      'accepted_at' => $now,
    ])->execute();
    $redirect = $this->redirect('gs_core.licence_acknowledge');
    $redirect->headers->setCookie(new \Symfony\Component\HttpFoundation\Cookie(
      self::COOKIE,
      $version,
      $now + 400 * 86400,
      '/',
      NULL,
      FALSE,
      FALSE,
      FALSE,
      'Lax',
    ));
    $form_state->setResponse($redirect);
    $this->messenger()->addStatus($this->t('Thank you. Your acknowledgement of third-party licences has been recorded (version @v).', ['@v' => $version]));
  }

  public function cookieVersion(): string {
    $req = $this->getRequest();
    $v = (string) $req->cookies->get(self::COOKIE, '');
    return preg_match('/^[a-f0-9]{8,64}$/', $v) ? $v : '';
  }

}
