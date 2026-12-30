<?php

declare(strict_types=1);

namespace Drupal\gs_crm;

use Drupal\Component\Datetime\TimeInterface;
use Drupal\Core\Database\Connection;
use Drupal\Core\Entity\EntityTypeManagerInterface;
use Drupal\Core\Site\Settings;
use Drupal\node\NodeInterface;
use Psr\Log\LoggerInterface;

/**
 * CRM logic: contact upsert, touchpoints, scoring, attribution, retention.
 *
 * Privacy rules: no IP addresses, referrer host only, UTM values trimmed to
 * 100 characters, consent stored with its source and time.
 */
final class Crm {

  /** Points per touch type in the scoring window. */
  public const WEIGHTS = ['visit' => 1, 'email_click' => 2, 'form' => 5, 'event' => 8, 'signup' => 10, 'trial' => 15, 'demo' => 20, 'purchase' => 30, 'support' => 0];

  public const WINDOW_DAYS = 90;

  public const MQL_SCORE = 30;

  public const TIER_BONUS = ['target' => 10, 'engaged' => 5, 'customer' => 5];

  /** Free mail: never make an organization from these. */
  public const FREEMAIL = ['gmail.com', 'googlemail.com', 'yahoo.com', 'outlook.com', 'hotmail.com', 'live.com', 'msn.com', 'icloud.com',
    'me.com', 'aol.com', 'proton.me', 'protonmail.com', 'gmx.com', 'gmx.de', 'mail.com', 'yandex.ru', 'zoho.com', 'fastmail.com',
    'hey.com', 'example.com', 'example.org', 'example.net'];

  public const UTM = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'];

  public function __construct(
    private readonly EntityTypeManagerInterface $etm,
    private readonly Connection $db,
    private readonly TimeInterface $time,
    private readonly LoggerInterface $logger,
  ) {}

  private function nodes() {
    return $this->etm->getStorage('node');
  }

  private static function now(int $ts): string {
    return gmdate('Y-m-d\TH:i:s', $ts);
  }

  public static function normalizeEmail(string $email): string {
    return mb_strtolower(trim($email));
  }

  public static function domainOf(string $email): ?string {
    $at = strrpos($email, '@');
    if ($at === FALSE) {
      return NULL;
    }
    $d = mb_strtolower(trim(substr($email, $at + 1)));
    $d = preg_replace('/^www\./', '', $d);
    return ($d === '' || in_array($d, self::FREEMAIL, TRUE)) ? NULL : $d;
  }

  public static function cleanUtm(array $in): array {
    $out = [];
    foreach (self::UTM as $k) {
      $v = isset($in[$k]) ? mb_strtolower(trim((string) $in[$k])) : '';
      $v = preg_replace('/[^a-z0-9._\-+ ]/', '', $v);
      $out[$k] = mb_substr($v, 0, 100);
    }
    return $out;
  }

  public static function referrerHost(?string $referer): string {
    $host = $referer ? (string) parse_url($referer, PHP_URL_HOST) : '';
    return mb_substr(mb_strtolower($host), 0, 255);
  }

  public static function unsubscribeToken(int $nid, string $email, string $list = ''): string {
    $payload = $nid . '|' . self::normalizeEmail($email);
    if ($list === 'quietearth' || $list === 'globalstatus') {
      $payload .= '|' . $list;
    }
    return substr(hash_hmac('sha256', $payload, Settings::getHashSalt() . 'gs_crm.unsubscribe'), 0, 32);
  }

  /**
   * Marks one list unsubscribed without touching the other list.
   */
  public static function markListUnsubscribed(string $email, string $list): void {
    $list = $list === 'quietearth' ? 'quietearth' : 'globalstatus';
    \Drupal::keyValue('gs_list_unsub')->set(self::normalizeEmail($email) . '|' . $list, 1);
  }

  public static function listFromConsentSource(string $source): string {
    return str_contains(strtolower($source), 'quietearth') ? 'quietearth' : 'globalstatus';
  }

  /**
   * Append one list's consent event. Earlier events stay in the history.
   */
  public static function rememberListConsent(string $email, string $list, string $source, int $now): void {
    $list = $list === 'quietearth' ? 'quietearth' : 'globalstatus';
    $key = self::normalizeEmail($email) . '|' . $list;
    $store = \Drupal::keyValue('gs_list_consent');
    $history = $store->get($key);
    if (!is_array($history)) {
      $history = [];
    }
    $history[] = [
      'list' => $list,
      'source' => mb_substr($source, 0, 255),
      'at' => $now,
    ];
    $store->set($key, $history);
  }

  /**
   * @return list<array{list: string, source: string, at: int}>
   */
  public static function listConsentHistory(string $email, string $list): array {
    $list = $list === 'quietearth' ? 'quietearth' : 'globalstatus';
    $history = \Drupal::keyValue('gs_list_consent')->get(self::normalizeEmail($email) . '|' . $list);
    return is_array($history) ? $history : [];
  }

  public function findOne(string $bundle, string $field, string $value): ?NodeInterface {
    $ids = $this->nodes()->getQuery()->accessCheck(FALSE)->condition('type', $bundle)->condition($field, $value)->range(0, 1)->execute();
    $n = $ids ? $this->nodes()->load(reset($ids)) : NULL;
    return $n instanceof NodeInterface ? $n : NULL;
  }

  /**
   * Organization from an email domain (created as a Prospect when new).
   */
  public function organizationFor(string $email, string $name = ''): ?NodeInterface {
    $domain = self::domainOf($email);
    if (!$domain) {
      return NULL;
    }
    if ($org = $this->findOne('gs_organization', 'field_domain', $domain)) {
      return $org;
    }
    $org = $this->nodes()->create(['type' => 'gs_organization', 'title' => mb_substr($name !== '' ? $name : $domain, 0, 200), 'uid' => 0, 'status' => 1,
      'field_domain' => $domain, 'field_org_tier' => 'prospect']);
    $org->save();
    return $org;
  }

  /**
   * Creates or updates the contact for an email. Never downgrades lifecycle
   * or removes consent; an unsubscribed contact stays unsubscribed.
   */
  public function upsertContact(string $email, array $data): NodeInterface {
    $email = self::normalizeEmail($email);
    $c = $this->findOne('gs_contact', 'field_email', $email);
    $now = $this->time->getRequestTime();
    if (!$c) {
      $c = $this->nodes()->create(['type' => 'gs_contact', 'title' => $email, 'uid' => 0, 'status' => 1, 'field_email' => $email,
        'field_lifecycle' => $data['lifecycle'] ?? 'subscriber']);
    }
    if (!empty($data['name']) && $c->get('field_person_name')->isEmpty()) {
      $c->set('field_person_name', mb_substr((string) $data['name'], 0, 200));
      $c->setTitle(mb_substr((string) $data['name'], 0, 200));
    }
    if (!empty($data['organization'])) {
      $c->set('field_organization', $data['organization']);
    }
    $order = array_keys(self::lifecycleOrder());
    $want = $data['lifecycle'] ?? NULL;
    $have = (string) $c->get('field_lifecycle')->value;
    if ($want && array_search($want, $order, TRUE) > array_search($have, $order, TRUE)) {
      $c->set('field_lifecycle', $want);
    }
    if (!empty($data['consent']) && !$c->get('field_unsubscribed')->value) {
      $source = mb_substr((string) ($data['consent_source'] ?? ''), 0, 255);
      $c->set('field_consent_marketing', TRUE);
      // Keep the first consent source and its timestamp together. A later
      // signup for the other list is stored in that list's history.
      if ($c->get('field_consent_source')->isEmpty()) {
        $c->set('field_consent_on', self::now($now));
        if ($source !== '') {
          $c->set('field_consent_source', $source);
        }
      }
      elseif ($c->get('field_consent_on')->isEmpty()) {
        $c->set('field_consent_on', self::now($now));
      }
      self::rememberListConsent($email, self::listFromConsentSource($source), $source, $now);
    }
    $c->save();
    return $c;
  }

  public static function lifecycleOrder(): array {
    return array_flip(['other', 'subscriber', 'lead', 'mql', 'sql', 'opportunity', 'customer', 'evangelist']);
  }

  /**
   * Records a touchpoint; the campaign is matched from utm_campaign.
   */
  public function touch(string $type, ?NodeInterface $contact, array $utm, array $extra = []): NodeInterface {
    $utm = self::cleanUtm($utm);
    $campaign = $extra['campaign'] ?? NULL;
    if ($utm['utm_campaign'] !== '' && ($found = $this->findOne('gs_campaign', 'field_machine_name', $utm['utm_campaign']))) {
      $campaign = $found;
    }
    $now = $this->time->getRequestTime();
    $t = $this->nodes()->create([
      'type' => 'gs_touchpoint', 'uid' => 0, 'status' => 1,
      'title' => mb_substr($type . ' · ' . ($utm['utm_campaign'] ?: ($campaign ? $campaign->get('field_machine_name')->value : 'direct')) . ' · ' . gmdate('Y-m-d', $now), 0, 200),
      'field_touch_type' => $type,
      'field_contact' => $contact,
      'field_organization' => $contact && !$contact->get('field_organization')->isEmpty() ? $contact->get('field_organization')->target_id : NULL,
      'field_campaign' => $campaign,
      'field_utm_source' => $utm['utm_source'], 'field_utm_medium' => $utm['utm_medium'], 'field_utm_campaign' => $utm['utm_campaign'],
      'field_utm_term' => $utm['utm_term'], 'field_utm_content' => $utm['utm_content'],
      'field_landing_path' => mb_substr((string) ($extra['path'] ?? ''), 0, 255),
      'field_referrer_host' => self::referrerHost($extra['referer'] ?? NULL),
      'field_occurred_on' => self::now((int) ($extra['at'] ?? $now)),
      'field_value_cents' => (int) ($extra['value_cents'] ?? 0),
    ]);
    $t->save();
    if ($contact) {
      $contact->set('field_last_activity_on', self::now((int) ($extra['at'] ?? $now)))->save();
      $this->scoreContact($contact);
    }
    return $t;
  }

  /**
   * Touchpoints of a contact, oldest first: [nid, type, campaign nid, ts].
   */
  public function touches(int $contact_nid, ?int $before = NULL): array {
    $q = $this->db->select('node__field_contact', 'c');
    $q->join('node__field_occurred_on', 'o', 'o.entity_id = c.entity_id');
    $q->join('node__field_touch_type', 't', 't.entity_id = c.entity_id');
    $q->leftJoin('node__field_campaign', 'k', 'k.entity_id = c.entity_id');
    $q->condition('c.bundle', 'gs_touchpoint')->condition('c.field_contact_target_id', $contact_nid);
    $q->addField('c', 'entity_id', 'nid');
    $q->addField('t', 'field_touch_type_value', 'type');
    $q->addField('k', 'field_campaign_target_id', 'campaign');
    $q->addField('o', 'field_occurred_on_value', 'at');
    $q->orderBy('o.field_occurred_on_value')->orderBy('c.entity_id');
    $rows = [];
    foreach ($q->execute() as $r) {
      $ts = strtotime($r->at . ' UTC');
      if ($before !== NULL && $ts > $before) {
        continue;
      }
      $rows[] = ['nid' => (int) $r->nid, 'type' => (string) $r->type, 'campaign' => $r->campaign ? (int) $r->campaign : NULL, 'at' => $ts];
    }
    return $rows;
  }

  /**
   * First, last and linear (equal shares) campaign credit for a contact.
   *
   * @return array{first: ?int, last: ?int, linear: array<int, float>}
   */
  public function attribution(int $contact_nid, ?int $before = NULL): array {
    $camp = array_values(array_filter(array_column($this->touches($contact_nid, $before), 'campaign')));
    $linear = [];
    foreach ($camp as $c) {
      $linear[$c] = ($linear[$c] ?? 0) + 1 / count($camp);
    }
    return ['first' => $camp[0] ?? NULL, 'last' => $camp ? end($camp) : NULL, 'linear' => $linear];
  }

  public function scoreContact(NodeInterface $contact): int {
    $since = $this->time->getRequestTime() - self::WINDOW_DAYS * 86400;
    $score = 0;
    foreach ($this->touches((int) $contact->id()) as $t) {
      if ($t['at'] >= $since) {
        $score += self::WEIGHTS[$t['type']] ?? 0;
      }
    }
    $changed = (int) $contact->get('field_lead_score')->value !== $score;
    $contact->set('field_lead_score', $score);
    if ($score >= self::MQL_SCORE && in_array($contact->get('field_lifecycle')->value, ['subscriber', 'lead'], TRUE)) {
      $contact->set('field_lifecycle', 'mql');
      $changed = TRUE;
      $this->logger->notice('Contact @id reached @s points: now a marketing-qualified lead. Owner would be notified (log-only).', ['@id' => $contact->id(), '@s' => $score]);
    }
    if ($changed) {
      $contact->save();
    }
    return $score;
  }

  public function scoreOrganization(NodeInterface $org): int {
    $tier = (string) $org->get('field_org_tier')->value;
    $score = 0;
    if ($tier !== 'excluded') {
      $sum = $this->db->query("SELECT SUM(s.field_lead_score_value) FROM {node__field_organization} o INNER JOIN {node__field_lead_score} s ON s.entity_id = o.entity_id WHERE o.bundle = 'gs_contact' AND o.field_organization_target_id = :id", [':id' => $org->id()])->fetchField();
      $score = (int) $sum + (self::TIER_BONUS[$tier] ?? 0);
    }
    if ((int) $org->get('field_abm_score')->value !== $score) {
      $org->set('field_abm_score', $score)->save();
    }
    return $score;
  }

  /**
   * Cron: rescore contacts with recent or expiring activity, then all orgs.
   */
  public function rescoreAll(int $limit = 2000): array {
    $n = 0;
    foreach (array_chunk($this->nodes()->getQuery()->accessCheck(FALSE)->condition('type', 'gs_contact')->range(0, $limit)->execute(), 100) as $ids) {
      foreach ($this->nodes()->loadMultiple($ids) as $c) {
        $this->scoreContact($c);
        $n++;
      }
      $this->nodes()->resetCache($ids);
    }
    $o = 0;
    foreach (array_chunk($this->nodes()->getQuery()->accessCheck(FALSE)->condition('type', 'gs_organization')->range(0, $limit)->execute(), 100) as $ids) {
      foreach ($this->nodes()->loadMultiple($ids) as $org) {
        $this->scoreOrganization($org);
        $o++;
      }
      $this->nodes()->resetCache($ids);
    }
    return ['contacts scored' => $n, 'organizations scored' => $o];
  }

  /**
   * Retention: delete quiet contacts without consent (2 years) with their
   * touchpoints; delete touchpoints older than 3 years; strip unsubscribed
   * contacts down to a suppression record (email only).
   */
  public function purge(int $now): array {
    $storage = $this->nodes();
    $quiet = self::now($now - 730 * 86400);
    $q = $storage->getQuery();
    $ids = $q->accessCheck(FALSE)->condition('type', 'gs_contact')
      ->condition($q->orConditionGroup()->notExists('field_consent_marketing')->condition('field_consent_marketing', 0))
      ->condition($q->orConditionGroup()->notExists('field_unsubscribed')->condition('field_unsubscribed', 0))
      ->condition($q->orConditionGroup()
        ->condition('field_last_activity_on', $quiet, '<')
        ->condition($q->andConditionGroup()->notExists('field_last_activity_on')->condition('created', $now - 730 * 86400, '<')))
      ->range(0, 200)->execute();
    $deleted = 0;
    $touch_deleted = 0;
    foreach ($ids as $cid) {
      $tids = $storage->getQuery()->accessCheck(FALSE)->condition('type', 'gs_touchpoint')->condition('field_contact', $cid)->execute();
      $storage->delete($storage->loadMultiple($tids));
      $touch_deleted += count($tids);
      $storage->delete([$storage->load($cid)]);
      $deleted++;
    }
    $old = $storage->getQuery()->accessCheck(FALSE)->condition('type', 'gs_touchpoint')->condition('field_occurred_on', self::now($now - 1095 * 86400), '<')->range(0, 500)->execute();
    $storage->delete($storage->loadMultiple($old));
    $stripped = 0;
    $unsub = $storage->getQuery()->accessCheck(FALSE)->condition('type', 'gs_contact')->condition('field_unsubscribed', 1)
      ->exists('field_person_name')->range(0, 200)->execute();
    foreach ($storage->loadMultiple($unsub) as $c) {
      $c->set('field_person_name', NULL)->set('field_job_title', NULL)->set('field_consent_marketing', FALSE)->setTitle((string) $c->get('field_email')->value)->save();
      $stripped++;
    }
    return ['contacts deleted' => $deleted, 'touchpoints deleted' => $touch_deleted + count($old), 'unsubscribed stripped' => $stripped];
  }

  /**
   * Report rows per campaign.
   */
  public function report(): array {
    $storage = $this->nodes();
    $camps = $storage->loadMultiple($storage->getQuery()->accessCheck(FALSE)->condition('type', 'gs_campaign')->sort('title')->execute());
    $rows = [];
    foreach ($camps as $id => $c) {
      $rows[$id] = ['campaign' => $c, 'touches' => 0, 'contacts' => [], 'first_won' => 0, 'last_won' => 0, 'linear_won' => 0.0, 'budget' => (int) $c->get('field_budget_cents')->value];
    }
    foreach ($this->db->query("SELECT k.field_campaign_target_id AS c, ct.field_contact_target_id AS p FROM {node__field_campaign} k LEFT JOIN {node__field_contact} ct ON ct.entity_id = k.entity_id WHERE k.bundle = 'gs_touchpoint'") as $r) {
      if (isset($rows[$r->c])) {
        $rows[$r->c]['touches']++;
        if ($r->p) {
          $rows[$r->c]['contacts'][$r->p] = TRUE;
        }
      }
    }
    $won = $storage->loadMultiple($storage->getQuery()->accessCheck(FALSE)->condition('type', 'gs_opportunity')->condition('field_opp_stage', 'won')->execute());
    foreach ($won as $o) {
      $amount = (int) $o->get('field_amount_cents')->value;
      $cid = (int) $o->get('field_contact')->target_id;
      $first = (int) $o->get('field_first_campaign')->target_id;
      $last = (int) $o->get('field_last_campaign')->target_id;
      if (isset($rows[$first])) {
        $rows[$first]['first_won'] += $amount;
      }
      if (isset($rows[$last])) {
        $rows[$last]['last_won'] += $amount;
      }
      if ($cid) {
        foreach ($this->attribution($cid, (int) $o->getCreatedTime())['linear'] as $camp => $share) {
          if (isset($rows[$camp])) {
            $rows[$camp]['linear_won'] += $amount * $share;
          }
        }
      }
    }
    return $rows;
  }

}
