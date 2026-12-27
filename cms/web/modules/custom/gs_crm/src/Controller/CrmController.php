<?php

declare(strict_types=1);

namespace Drupal\gs_crm\Controller;

use Drupal\Core\Controller\ControllerBase;
use Drupal\Core\Link;
use Drupal\gs_crm\Crm;
use Symfony\Component\DependencyInjection\ContainerInterface;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

/**
 * Unsubscribe link and the attribution / ABM report.
 */
final class CrmController extends ControllerBase {

  public function __construct(private readonly Crm $crm) {}

  public static function create(ContainerInterface $container): self {
    return new self($container->get('gs_crm.crm'));
  }

  /**
   * Individual leads for CRM staff: persona, list stage, and consent.
   */
  public function leads(): array {
    $storage = $this->entityTypeManager()->getStorage('node');
    $ids = $storage->getQuery()
      ->accessCheck(TRUE)
      ->condition('type', 'gs_contact')
      ->sort('changed', 'DESC')
      ->range(0, 200)
      ->execute();
    $rows = [];
    foreach ($storage->loadMultiple($ids) as $contact) {
      if (!$contact->access('view')) {
        continue;
      }
      $personas = [];
      if ($contact->hasField('field_personas')) {
        foreach ($contact->get('field_personas') as $item) {
          if ($item->entity) {
            $personas[] = $item->entity->label();
          }
        }
      }
      $consent = $contact->hasField('field_consent_marketing') && !empty($contact->get('field_consent_marketing')->value);
      $unsubscribed = $contact->hasField('field_unsubscribed') && !empty($contact->get('field_unsubscribed')->value);
      $rows[] = [
        $contact->toLink(),
        $contact->hasField('field_email') ? (string) $contact->get('field_email')->value : '',
        $personas ? implode(', ', $personas) : (string) $this->t('None'),
        $contact->hasField('field_lifecycle') ? (string) $contact->get('field_lifecycle')->value : '',
        $unsubscribed ? $this->t('Unsubscribed') : ($consent ? $this->t('Consented') : $this->t('No consent')),
      ];
    }
    return [
      'table' => [
        '#type' => 'table',
        '#header' => [$this->t('Lead'), $this->t('Email'), $this->t('Persona'), $this->t('Email list'), $this->t('Consent')],
        '#rows' => $rows,
        '#empty' => $this->t('No leads yet.'),
      ],
      '#cache' => ['max-age' => 0, 'contexts' => ['user.permissions']],
    ];
  }

  public function unsubscribe(int $nid, string $token): array {
    $c = $this->entityTypeManager()->getStorage('node')->load($nid);
    $email = $c ? (string) $c->get('field_email')->value : '';
    $list = strtolower(trim((string) \Drupal::request()->query->get('list', '')));
    $list = in_array($list, ['globalstatus', 'quietearth'], TRUE) ? $list : '';
    if (!$c || $c->bundle() !== 'gs_contact' || !hash_equals(Crm::unsubscribeToken($nid, $email, $list), $token)) {
      throw new NotFoundHttpException();
    }
    if ($list !== '') {
      Crm::markListUnsubscribed($email, $list);
      if (\Drupal::database()->schema()->tableExists('gs_funnel_lead')) {
        \Drupal::database()->update('gs_funnel_lead')
          ->fields(['status' => 'unsubscribed', 'next_send_at' => NULL])
          ->condition('email', Crm::normalizeEmail($email))
          ->condition('list', $list)
          ->execute();
      }
      if (\Drupal::moduleHandler()->moduleExists('gs_ma')) {
        try {
          \Drupal::service('gs_ma.engine')->unsubscribe($email, \Drupal::time()->getRequestTime(), $list);
        }
        catch (\Throwable) {
        }
      }
      $this->getLogger('gs_crm')->notice('Contact @id unsubscribed from the @list list.', ['@id' => $nid, '@list' => $list]);
      $msg = $list === 'quietearth'
        ? 'You are unsubscribed from QuietEarth dispatches. Global Status email is unchanged unless you unsubscribe from that list too.'
        : 'You are unsubscribed from Global Status email. QuietEarth dispatches are unchanged unless you unsubscribe from that list too.';
    }
    else {
      if (!$c->get('field_unsubscribed')->value) {
        $c->set('field_unsubscribed', TRUE)->set('field_consent_marketing', FALSE)->save();
        $this->getLogger('gs_crm')->notice('Contact @id unsubscribed by link.', ['@id' => $nid]);
      }
      $msg = 'You are unsubscribed. We will not send you marketing email again.';
    }
    return [
      '#markup' => '<div class="gs-portal"><p>' . $this->t($msg) . '</p></div>',
      '#attached' => ['library' => ['gs_support/portal']],
      '#cache' => ['max-age' => 0],
    ];
  }

  public function attribution(): array {
    $money = static fn (float $c) => '$' . number_format($c / 100, 2);
    $rows = [];
    foreach ($this->crm->report() as $r) {
      $contacts = count($r['contacts']);
      $rows[] = [
        Link::fromTextAndUrl($r['campaign']->label(), $r['campaign']->toUrl('edit-form')),
        $r['touches'],
        $contacts,
        $money($r['first_won']),
        $money($r['last_won']),
        $money($r['linear_won']),
        $contacts ? $money($r['budget'] / $contacts) : '—',
      ];
    }
    $storage = $this->entityTypeManager()->getStorage('node');
    $lists = $storage->loadMultiple($storage->getQuery()->accessCheck(FALSE)->condition('type', 'gs_abm_list')->sort('title')->execute());
    $focus = [];
    foreach ($lists as $list) {
      $min = (int) $list->get('field_min_score')->value;
      $ids = $storage->getQuery()->accessCheck(FALSE)->condition('type', 'gs_organization')->condition('field_abm_lists', $list->id())
        ->condition('field_abm_score', $min, '>=')->condition('field_org_tier', 'excluded', '<>')->sort('field_abm_score', 'DESC')->range(0, 50)->execute();
      foreach ($storage->loadMultiple($ids) as $org) {
        $focus[] = [$list->label(), Link::fromTextAndUrl($org->label(), $org->toUrl('edit-form')), (int) $org->get('field_abm_score')->value,
          (string) $org->get('field_org_tier')->value];
      }
    }
    return [
      'intro' => ['#markup' => '<p>' . $this->t('Won amounts credited three ways: the first campaign that touched the contact, the last one before the deal, and shared equally across every campaign touch (linear). Cost per contact uses the campaign budget.') . '</p>'],
      'campaigns' => ['#type' => 'table', '#caption' => $this->t('Campaigns'),
        '#header' => [$this->t('Campaign'), $this->t('Touches'), $this->t('Contacts'), $this->t('Won (first touch)'), $this->t('Won (last touch)'), $this->t('Won (linear)'), $this->t('Cost per contact')],
        '#rows' => $rows, '#empty' => $this->t('No campaigns yet.')],
      'focus' => ['#type' => 'table', '#caption' => $this->t('ABM focus: target accounts at or above their list score'),
        '#header' => [$this->t('List'), $this->t('Organization'), $this->t('ABM score'), $this->t('Tier')],
        '#rows' => $focus, '#empty' => $this->t('No accounts above their list score yet.')],
      '#cache' => ['max-age' => 0],
    ];
  }

}
