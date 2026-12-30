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
    $filter = strtolower(trim((string) \Drupal::request()->query->get('list', '')));
    if (!in_array($filter, ['globalstatus', 'quietearth'], TRUE)) {
      $filter = '';
    }
    $storage = $this->entityTypeManager()->getStorage('node');
    $ids = $storage->getQuery()
      ->accessCheck(TRUE)
      ->condition('type', 'gs_contact')
      ->sort('changed', 'DESC')
      ->range(0, 500)
      ->execute();
    $rows = [];
    foreach ($storage->loadMultiple($ids) as $contact) {
      if (!$contact->access('view')) {
        continue;
      }
      $email = $contact->hasField('field_email') ? (string) $contact->get('field_email')->value : '';
      $lists = $this->leadLists($email);
      if ($filter !== '' && !isset($lists[$filter])) {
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
      $listLabels = [];
      $consentBits = [];
      foreach ($lists as $list => $info) {
        $listLabels[] = $list === 'quietearth' ? (string) $this->t('QuietEarth') : (string) $this->t('Global Status');
        $consentBits[] = ($list === 'quietearth' ? 'QuietEarth' : 'Global Status') . ': ' . $info;
      }
      $rows[] = [
        $contact->toLink(),
        $email,
        $personas ? implode(', ', $personas) : (string) $this->t('None'),
        $listLabels ? implode(', ', $listLabels) : (string) $this->t('None'),
        $consentBits ? implode('; ', $consentBits) : (string) $this->t('No consent'),
      ];
    }
    $build = [
      'filter' => [
        '#type' => 'container',
        'all' => ['#type' => 'link', '#title' => $this->t('All lists'), '#url' => \Drupal\Core\Url::fromRoute('gs_crm.leads')],
        'gs' => ['#type' => 'link', '#title' => $this->t('Global Status'), '#url' => \Drupal\Core\Url::fromRoute('gs_crm.leads', [], ['query' => ['list' => 'globalstatus']]), '#prefix' => ' · '],
        'qe' => ['#type' => 'link', '#title' => $this->t('QuietEarth'), '#url' => \Drupal\Core\Url::fromRoute('gs_crm.leads', [], ['query' => ['list' => 'quietearth']]), '#prefix' => ' · '],
      ],
      'table' => [
        '#type' => 'table',
        '#header' => [$this->t('Lead'), $this->t('Email'), $this->t('Persona'), $this->t('Email list'), $this->t('Consent')],
        '#rows' => $rows,
        '#empty' => $this->t('No leads yet.'),
      ],
      '#cache' => ['max-age' => 0, 'contexts' => ['user.permissions', 'url.query_args:list']],
    ];
    return $build;
  }

  /**
   * @return array<string, string>
   *   Consent summary keyed by list id.
   */
  private function leadLists(string $email): array {
    $lists = [];
    if ($email !== '' && \Drupal::database()->schema()->tableExists('gs_funnel_lead')) {
      $query = \Drupal::database()->select('gs_funnel_lead', 'l')->fields('l', ['list', 'status', 'consented_at', 'source_path'])->condition('email', $email);
      foreach ($query->execute() as $row) {
        $list = ((string) $row->list) === 'quietearth' ? 'quietearth' : 'globalstatus';
        $history = \Drupal\gs_crm\Crm::listConsentHistory($email, $list);
        $source = $history ? (string) ($history[array_key_last($history)]['source'] ?? '') : (string) $row->source_path;
        $lists[$list] = trim((string) $row->status . ($source !== '' ? ' · ' . $source : ''));
      }
    }
    foreach (['globalstatus', 'quietearth'] as $list) {
      $history = \Drupal\gs_crm\Crm::listConsentHistory($email, $list);
      if ($history && !isset($lists[$list])) {
        $last = $history[array_key_last($history)];
        $lists[$list] = (string) ($last['source'] ?? '');
      }
    }
    return $lists;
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
      $normalized = Crm::normalizeEmail($email);
      foreach (['globalstatus', 'quietearth'] as $one) {
        Crm::markListUnsubscribed($normalized, $one);
      }
      if (\Drupal::database()->schema()->tableExists('gs_funnel_lead')) {
        \Drupal::database()->update('gs_funnel_lead')
          ->fields(['status' => 'unsubscribed', 'next_send_at' => NULL])
          ->condition('email', $normalized)
          ->execute();
      }
      if (\Drupal::moduleHandler()->moduleExists('gs_ma')) {
        try {
          \Drupal::service('gs_ma.engine')->unsubscribe($normalized, \Drupal::time()->getRequestTime());
        }
        catch (\Throwable) {
        }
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
