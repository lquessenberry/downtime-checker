<?php

declare(strict_types=1);

namespace Drupal\gs_auth;

use Drupal\gs_billing\Billing;

/**
 * Dry-run email drip that tells current subscribers about add-ons (stub).
 * Sends go through gs_core.mail, which stays in dry run while GS_RESEND_DRY_RUN=1.
 */
final class AddonDrip {

  /** Day offsets from a subscriber joining the drip. */
  public const STEPS = [
    0 => ['subject' => 'Your subscriber add-ons are ready (test)', 'body' => "Thanks for subscribing. As a subscriber you now have add-ons that are not listed publicly:\n- QuietEarth briefings\n- Night frame\n- Dossiers\nSee them on your account page: /account\n\n(Test message. Dry run.)"],
    3 => ['subject' => 'QuietEarth briefings: the first one is waiting (test)', 'body' => "Your first QuietEarth briefing is up. Darker tone, same facts.\n/quietearth\n\n(Test message. Dry run.)"],
    7 => ['subject' => 'One week in: dossiers for subscribers (test)', 'body' => "Dossiers are longer write-ups for subscribers only.\n/account\n\n(Test message. Dry run.)"],
  ];

  private function kv() {
    return \Drupal::keyValue('gs_auth_addon_drip');
  }

  /**
   * Sends every due step to current subscribers. Returns a report.
   *
   * @return array{subscribers: int, sent: int, dry_run: int, steps: list<string>}
   */
  public function run(?int $now = NULL): array {
    $now ??= \Drupal::time()->getRequestTime();
    $nodes = \Drupal::entityTypeManager()->getStorage('node');
    $users = \Drupal::entityTypeManager()->getStorage('user');
    $ids = $nodes->getQuery()->accessCheck(FALSE)->condition('type', 'gs_subscription')
      ->condition('field_sub_status', Billing::LIVE, 'IN')->exists('field_account')->execute();
    $uids = [];
    foreach ($nodes->loadMultiple($ids) as $sub) {
      if ((int) ($sub->get('field_plan')->entity?->get('field_price_cents')->value ?? 0) > 0) {
        $uids[(int) $sub->get('field_account')->target_id] = TRUE;
      }
    }
    $mailer = \Drupal::service('gs_core.mail');
    $out = ['subscribers' => count($uids), 'sent' => 0, 'dry_run' => 0, 'steps' => []];
    foreach (array_keys($uids) as $uid) {
      $user = $users->load($uid);
      if (!$user || !$user->isActive() || !$user->getEmail()) {
        continue;
      }
      $state = (array) $this->kv()->get('u' . $uid, ['joined' => $now, 'done' => []]);
      foreach (self::STEPS as $day => $step) {
        if (in_array($day, $state['done'], TRUE) || $now < $state['joined'] + $day * 86400) {
          continue;
        }
        $r = $mailer->send($user->getEmail(), $step['subject'], $step['body']);
        $state['done'][] = $day;
        $out[$r['error'] === 'dry_run' ? 'dry_run' : ($r['status'] === 'sent' ? 'sent' : 'dry_run')]++;
        $out['steps'][] = 'uid ' . $uid . ' day ' . $day . ': ' . $r['status'] . ($r['error'] ? ' (' . $r['error'] . ')' : '');
      }
      $this->kv()->set('u' . $uid, $state);
    }
    return $out;
  }

  public function reset(): void {
    $this->kv()->deleteAll();
  }

}
