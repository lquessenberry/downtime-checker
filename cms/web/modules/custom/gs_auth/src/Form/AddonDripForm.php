<?php

declare(strict_types=1);

namespace Drupal\gs_auth\Form;

use Drupal\Component\Utility\Html;
use Drupal\Core\Form\FormBase;
use Drupal\Core\Form\FormStateInterface;
use Drupal\gs_auth\AddonDrip;

/**
 * Admin: preview and run the subscriber add-on drip (dry run while GS_RESEND_DRY_RUN=1).
 */
final class AddonDripForm extends FormBase {

  public function getFormId(): string {
    return 'gs_auth_addon_drip';
  }

  public function buildForm(array $form, FormStateInterface $form_state): array {
    $dry = \Drupal\gs_core\Mail\ResendMailer::dryRunFromEnvironment();
    $form['mode'] = ['#markup' => '<p><strong>' . ($dry ? $this->t('Dry run: nothing is sent.') : $this->t('LIVE: messages would be sent.')) . '</strong></p>'];
    $rows = '';
    foreach (AddonDrip::STEPS as $day => $s) {
      $rows .= '<tr><td>' . $this->t('Day @d', ['@d' => $day]) . '</td><td>' . Html::escape($s['subject']) . '</td></tr>';
    }
    $form['steps'] = ['#markup' => '<table><thead><tr><th>' . $this->t('When') . '</th><th>' . $this->t('Subject') . '</th></tr></thead><tbody>' . $rows . '</tbody></table>'];
    $form['actions'] = ['#type' => 'actions'];
    $form['actions']['run'] = ['#type' => 'submit', '#value' => $this->t('Run due steps now'), '#name' => 'run', '#access' => $dry];
    $form['actions']['reset'] = ['#type' => 'submit', '#value' => $this->t('Reset drip progress'), '#name' => 'reset'];
    return $form;
  }

  public function submitForm(array &$form, FormStateInterface $form_state): void {
    $drip = new AddonDrip();
    if (($form_state->getTriggeringElement()['#name'] ?? '') === 'reset') {
      $drip->reset();
      $this->messenger()->addStatus($this->t('Drip progress reset.'));
      return;
    }
    $r = $drip->run();
    $this->messenger()->addStatus($this->t('@n subscriber(s): @d dry-run message(s), @s sent.', ['@n' => $r['subscribers'], '@d' => $r['dry_run'], '@s' => $r['sent']]));
  }

}
