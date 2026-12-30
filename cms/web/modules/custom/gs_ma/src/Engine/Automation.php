<?php

declare(strict_types=1);

namespace Drupal\gs_ma\Engine;

/**
 * Native marketing automation inspired by Mautic: contacts, timelines,
 * segments, scoring, campaigns, forms, mail, A/B tests, consent and reports.
 * No Mautic code is included.
 */
final class Automation {

  public const WEIGHTS = [
    'visit' => 1,
    'wiki' => 2,
    'map' => 2,
    'tour' => 4,
    'quiz' => 4,
    'email_open' => 1,
    'email_click' => 2,
    'signup' => 10,
    'form' => 5,
    'conversion' => 30,
    'donation' => 30,
    'unsubscribe' => 0,
  ];

  public const FREQ_PER_DAY = 2;

  public string $lastSendSkip = '';

  public const SCORE_WINDOW = 90 * 86400;

  /** @var list<array<string, mixed>> */
  public array $dryRunLog = [];

  public function __construct(
    private readonly Sql $sql,
    private readonly string $salt = 'gs-ma-test-salt',
    private readonly bool $dryRun = TRUE,
    private readonly mixed $liveTransport = NULL,
  ) {}

  public function installAndSeed(): void {
    Schema::install($this->sql);
    $this->seedDefaults();
  }

  public function seedDefaults(): void {
    foreach (Catalog::segments() as $s) {
      $this->sql->exec(
        'INSERT OR REPLACE INTO gs_ma_segment (id, label, list, filters) VALUES (?, ?, ?, ?)',
        [$s['id'], $s['label'], $s['list'], json_encode($s['filters'])]
      );
    }
    foreach (Catalog::forms() as $f) {
      $this->sql->exec(
        'INSERT OR REPLACE INTO gs_ma_form (id, domain, list, headline, cta, consent_text) VALUES (?, ?, ?, ?, ?, ?)',
        [$f['id'], $f['domain'], $f['list'], $f['headline'], $f['cta'], $f['consent_text']]
      );
    }
    foreach (Catalog::pages() as $p) {
      $this->sql->exec(
        'INSERT OR REPLACE INTO gs_ma_page (slug, domain, list, headline, cta, seo_title, seo_description) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [$p['slug'], $p['domain'], $p['list'], $p['headline'], $p['cta'], $p['seo_title'], $p['seo_description']]
      );
    }
    foreach (Catalog::campaigns() as $c) {
      $this->sql->exec(
        'INSERT OR REPLACE INTO gs_ma_campaign (id, label, list, domain, status, graph) VALUES (?, ?, ?, ?, ?, ?)',
        [$c['id'], $c['label'], $c['list'], $c['domain'], 'active', json_encode($c['graph'])]
      );
    }
  }

  public static function normalizeEmail(string $email): string {
    return strtolower(trim($email));
  }

  public static function cleanUtm(array $in): array {
    $out = [];
    foreach (['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'] as $k) {
      $v = isset($in[$k]) ? strtolower(trim((string) $in[$k])) : '';
      $v = preg_replace('/[^a-z0-9._\-+ ]/', '', $v) ?? '';
      $out[$k] = substr($v, 0, 100);
    }
    return $out;
  }

  /**
   * First-party event. Anonymous visits keep a visitor_id and stitch on signup.
   *
   * @param array<string, mixed> $in
   * @return array<string, mixed>
   */
  public function track(array $in, int $now): array {
    $type = preg_replace('/[^a-z_]/', '', strtolower((string) ($in['type'] ?? 'visit'))) ?: 'visit';
    $allowed = ['visit', 'wiki', 'map', 'tour', 'quiz', 'signup', 'form', 'email_open', 'email_click', 'conversion', 'donation', 'unsubscribe'];
    if (!in_array($type, $allowed, TRUE)) {
      $type = 'visit';
    }
    $domain = strtolower(trim((string) ($in['domain'] ?? 'globalstatus.app')));
    if (!in_array($domain, Catalog::DOMAINS, TRUE)) {
      $domain = 'globalstatus.app';
    }
    $requested = strtolower(trim((string) ($in['list'] ?? '')));
    $list = in_array($requested, [Catalog::LIST_GS, Catalog::LIST_QE], TRUE)
      ? $requested
      : Catalog::listForDomain($domain);
    $visitor = substr(preg_replace('/[^a-zA-Z0-9_-]/', '', (string) ($in['visitor_id'] ?? '')) ?? '', 0, 64);
    $path = (string) ($in['path'] ?? '/');
    if ($path === '' || $path[0] !== '/') {
      $path = '/';
    }
    $path = substr($path, 0, 255);
    $utm = self::cleanUtm($in);
    $contacts = [];
    if (!empty($in['email'])) {
      $contacts = $this->contactsByEmail((string) $in['email']);
    }
    elseif ($visitor !== '') {
      $contacts = $this->sql->all('SELECT * FROM gs_ma_contact WHERE visitor_id = ?', [$visitor]);
    }
    $contactId = $contacts[0]['id'] ?? NULL;
    $this->sql->exec(
      'INSERT INTO gs_ma_event (contact_id, visitor_id, type, domain, path, list, utm_source, utm_medium, utm_campaign, utm_term, utm_content, meta, value_cents, created)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [
        $contactId, $visitor, $type, $domain, $path, $list,
        $utm['utm_source'], $utm['utm_medium'], $utm['utm_campaign'], $utm['utm_term'], $utm['utm_content'],
        json_encode($in['meta'] ?? new \stdClass()), (int) ($in['value_cents'] ?? 0), $now,
      ]
    );
    foreach ($contacts as $c) {
      $this->touchInterests((int) $c['id'], $type, $in);
      $this->sql->exec('UPDATE gs_ma_contact SET last_activity = ? WHERE id = ?', [$now, $c['id']]);
      $this->scoreContact((int) $c['id'], $now);
    }
    return ['ok' => TRUE, 'type' => $type, 'list' => $list, 'contact_id' => $contactId];
  }

  /**
   * Consented signup onto one list. The same address may join the other list
   * later with a separate explicit consent. Never auto-subscribes.
   *
   * @param array<string, mixed> $in
   * @return array{ok: bool, error?: string, contact_id?: int, list?: string, created?: bool}
   */
  public function signup(array $in, int $now): array {
    $email = self::normalizeEmail((string) ($in['email'] ?? ''));
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
      return ['ok' => FALSE, 'error' => 'email'];
    }
    if (empty($in['consent'])) {
      return ['ok' => FALSE, 'error' => 'consent'];
    }
    $domain = strtolower(trim((string) ($in['domain'] ?? 'globalstatus.app')));
    if (!in_array($domain, Catalog::DOMAINS, TRUE)) {
      $domain = 'globalstatus.app';
    }
    $requested = strtolower(trim((string) ($in['list'] ?? '')));
    $list = in_array($requested, [Catalog::LIST_GS, Catalog::LIST_QE], TRUE)
      ? $requested
      : Catalog::listForDomain($domain);
    $existing = $this->contactByEmailAndList($email, $list);
    if ($existing) {
      if ((int) $existing['unsubscribed'] === 1) {
        return ['ok' => FALSE, 'error' => 'unsubscribed'];
      }
      return ['ok' => TRUE, 'contact_id' => (int) $existing['id'], 'list' => $list, 'created' => FALSE];
    }
    $utm = self::cleanUtm($in);
    $visitor = substr(preg_replace('/[^a-zA-Z0-9_-]/', '', (string) ($in['visitor_id'] ?? '')) ?? '', 0, 64);
    $persona = substr(preg_replace('/[^a-z0-9\-]/', '', strtolower((string) ($in['persona'] ?? ''))) ?? '', 0, 80);
    $this->sql->exec(
      'INSERT INTO gs_ma_contact (email, list, domain, persona, interests, visitor_id, score, lifecycle, consent, consented_at, unsubscribed, bounced, utm_source, utm_medium, utm_campaign, utm_term, utm_content, last_activity, created, timezone)
       VALUES (?, ?, ?, ?, ?, ?, 0, ?, 1, ?, 0, 0, ?, ?, ?, ?, ?, ?, ?, ?)',
      [$email, $list, $domain, $persona, '[]', $visitor, 'lead', $now, $utm['utm_source'], $utm['utm_medium'], $utm['utm_campaign'], $utm['utm_term'], $utm['utm_content'], $now, $now, self::subscriberTimezone((string) ($in['timezone'] ?? ''))]
    );
    $id = $this->sql->lastId();
    if ($visitor !== '') {
      $this->sql->exec('UPDATE gs_ma_event SET contact_id = ? WHERE visitor_id = ? AND contact_id IS NULL', [$id, $visitor]);
    }
    $this->track([
      'type' => 'signup',
      'email' => $email,
      'domain' => $domain,
      'path' => (string) ($in['path'] ?? '/'),
      'visitor_id' => $visitor,
      'list' => $list,
    ] + $utm, $now);
    $this->rebuildSegments($now);
    $this->enrollFromTriggers($now);
    return ['ok' => TRUE, 'contact_id' => $id, 'list' => $list, 'created' => TRUE];
  }

  public function rebuildSegments(?int $now = NULL): void {
    $now = $now ?? time();
    $this->sql->exec('DELETE FROM gs_ma_segment_member');
    $segments = $this->sql->all('SELECT * FROM gs_ma_segment');
    $contacts = $this->sql->all('SELECT * FROM gs_ma_contact');
    foreach ($segments as $seg) {
      $filters = json_decode((string) $seg['filters'], TRUE) ?: [];
      foreach ($contacts as $c) {
        if ($this->matches($c, $filters, $now)) {
          $this->sql->exec('INSERT OR IGNORE INTO gs_ma_segment_member (segment_id, contact_id) VALUES (?, ?)', [$seg['id'], $c['id']]);
        }
      }
    }
  }

  public function scoreContact(int $contactId, int $now): int {
    $since = $now - self::SCORE_WINDOW;
    $rows = $this->sql->all('SELECT type FROM gs_ma_event WHERE contact_id = ? AND created >= ?', [$contactId, $since]);
    $score = 0;
    foreach ($rows as $r) {
      $score += self::WEIGHTS[$r['type']] ?? 0;
    }
    $life = $score >= 30 ? 'mql' : 'lead';
    $c = $this->sql->one('SELECT lifecycle FROM gs_ma_contact WHERE id = ?', [$contactId]);
    if ($c && in_array($c['lifecycle'], ['customer', 'evangelist'], TRUE)) {
      $life = $c['lifecycle'];
    }
    $this->sql->exec('UPDATE gs_ma_contact SET score = ?, lifecycle = ? WHERE id = ?', [$score, $life, $contactId]);
    return $score;
  }

  public function enrollFromTriggers(int $now): int {
    $n = 0;
    foreach ($this->sql->all("SELECT * FROM gs_ma_campaign WHERE status = 'active'") as $camp) {
      $graph = json_decode((string) $camp['graph'], TRUE) ?: [];
      $trigger = $graph['trigger'] ?? [];
      $type = $trigger['type'] ?? '';
      $contacts = [];
      if ($type === 'signup') {
        $contacts = $this->contactsForCampaign($camp, 'consent = 1 AND unsubscribed = 0 AND bounced = 0');
      }
      elseif ($type === 'segment') {
        $seg = (string) ($trigger['segment'] ?? '');
        $contacts = [];
        foreach ($this->sql->all(
          'SELECT c.* FROM gs_ma_contact c INNER JOIN gs_ma_segment_member m ON m.contact_id = c.id WHERE m.segment_id = ? AND c.list = ? AND c.unsubscribed = 0 AND c.bounced = 0',
          [$seg, $camp['list']]
        ) as $c) {
          if ($this->campaignOwnsContact($camp, $c)) {
            $contacts[] = $c;
          }
        }
      }
      elseif ($type === 'conversion') {
        $contacts = [];
        foreach ($this->sql->all(
          "SELECT DISTINCT c.* FROM gs_ma_contact c INNER JOIN gs_ma_event e ON e.contact_id = c.id WHERE e.type IN ('conversion', 'donation') AND c.list = ? AND c.unsubscribed = 0",
          [$camp['list']]
        ) as $c) {
          if ($this->campaignOwnsContact($camp, $c)) {
            $contacts[] = $c;
          }
        }
      }
      foreach ($contacts as $c) {
        if ($this->enroll($camp, $c, $graph, $now)) {
          $n++;
        }
      }
    }
    return $n;
  }

  /**
   * Process due campaign steps. Unique send keys stop duplicate mail.
   *
   * @return array<string, int>
   */
  public function runDue(int $now, int $limit = 50): array {
    $counts = ['processed' => 0, 'emailed' => 0, 'skipped' => 0, 'completed' => 0];
    $due = $this->sql->all("SELECT * FROM gs_ma_enrollment WHERE status = 'active' AND next_at <= ? ORDER BY id LIMIT " . (int) $limit, [$now]);
    foreach ($due as $en) {
      $counts['processed']++;
      $guard = 0;
      $r = 'processed';
      while ($guard++ < 12) {
        $fresh = $this->sql->one('SELECT * FROM gs_ma_enrollment WHERE id = ?', [$en['id']]);
        if (!$fresh || $fresh['status'] !== 'active' || (int) $fresh['next_at'] > $now) {
          break;
        }
        $r = $this->advance($fresh, $now);
        $counts[$r] = ($counts[$r] ?? 0) + 1;
        if (in_array($r, ['emailed', 'skipped', 'completed'], TRUE)) {
          break;
        }
      }
    }
    return $counts;
  }

  public function open(string $token, int $now): bool {
    $send = $this->sendByToken($token);
    if (!$send) {
      return FALSE;
    }
    $c = $this->sql->one('SELECT * FROM gs_ma_contact WHERE id = ?', [$send['contact_id']]);
    if (!$c) {
      return FALSE;
    }
    $this->track(['type' => 'email_open', 'email' => $c['email'], 'domain' => $c['domain'], 'path' => '/email/open', 'meta' => ['send' => $send['id']]], $now);
    if ($send['variant'] !== '') {
      $this->sql->exec('UPDATE gs_ma_ab SET opens = opens + 1 WHERE campaign_id = ? AND step_id = ? AND variant = ?', [$send['campaign_id'], $send['step_id'], $send['variant']]);
    }
    return TRUE;
  }

  public function click(string $token, int $now): bool {
    $send = $this->sendByToken($token);
    if (!$send) {
      return FALSE;
    }
    $c = $this->sql->one('SELECT * FROM gs_ma_contact WHERE id = ?', [$send['contact_id']]);
    if (!$c) {
      return FALSE;
    }
    $this->track(['type' => 'email_click', 'email' => $c['email'], 'domain' => $c['domain'], 'path' => '/email/click', 'meta' => ['send' => $send['id']]], $now);
    if ($send['variant'] !== '') {
      $this->sql->exec('UPDATE gs_ma_ab SET clicks = clicks + 1 WHERE campaign_id = ? AND step_id = ? AND variant = ?', [$send['campaign_id'], $send['step_id'], $send['variant']]);
    }
    return TRUE;
  }

  public function unsubscribe(string $email, int $now, ?string $list = NULL): bool {
    $rows = $list !== NULL && $list !== ''
      ? array_filter([$this->contactByEmailAndList($email, $list)])
      : $this->contactsByEmail($email);
    if ($rows === []) {
      return FALSE;
    }
    foreach ($rows as $c) {
      $this->sql->exec('UPDATE gs_ma_contact SET unsubscribed = 1, consent = 0 WHERE id = ?', [$c['id']]);
      $this->sql->exec("UPDATE gs_ma_enrollment SET status = 'exited' WHERE contact_id = ? AND status = 'active'", [$c['id']]);
      $this->track(['type' => 'unsubscribe', 'email' => $c['email'], 'domain' => $c['domain'], 'path' => '/unsubscribe', 'list' => $c['list']], $now);
    }
    $this->rebuildSegments($now);
    return TRUE;
  }

  public function unsubscribeByToken(string $token, int $now): bool {
    $parsed = $this->parseUnsubscribeToken($token);
    if ($parsed === NULL) {
      return FALSE;
    }
    return $this->unsubscribe($parsed['email'], $now, $parsed['list']);
  }

  public function bounce(string $email, int $now): bool {
    $rows = $this->contactsByEmail($email);
    if ($rows === []) {
      return FALSE;
    }
    foreach ($rows as $c) {
      $this->sql->exec('UPDATE gs_ma_contact SET bounced = 1 WHERE id = ?', [$c['id']]);
      $this->sql->exec("UPDATE gs_ma_enrollment SET status = 'exited' WHERE contact_id = ? AND status = 'active'", [$c['id']]);
      $this->track(['type' => 'visit', 'email' => $c['email'], 'domain' => $c['domain'], 'path' => '/bounce', 'meta' => ['bounce' => TRUE]], $now);
    }
    return TRUE;
  }

  /**
   * Record a paid conversion. Does not create a list membership.
   *
   * @param array<string, mixed> $in
   */
  public function convert(array $in, int $now): array {
    $email = self::normalizeEmail((string) ($in['email'] ?? ''));
    $kind = (($in['kind'] ?? 'subscription') === 'donation') ? 'donation' : 'conversion';
    $cents = max(0, (int) ($in['value_cents'] ?? 0));
    $rows = $this->contactsByEmail($email);
    if ($rows === []) {
      $this->track([
        'type' => $kind,
        'domain' => (string) ($in['domain'] ?? 'globalstatus.app'),
        'path' => (string) ($in['path'] ?? '/subscribe'),
        'value_cents' => $cents,
        'meta' => ['email_present' => $email !== '', 'unenrolled' => TRUE],
      ], $now);
      return ['ok' => TRUE, 'kind' => $kind, 'value_cents' => $cents, 'enrolled' => FALSE];
    }
    foreach ($rows as $c) {
      $this->sql->exec("UPDATE gs_ma_contact SET lifecycle = 'customer' WHERE id = ?", [$c['id']]);
      $this->stopNurture((int) $c['id']);
    }
    $c = $rows[0];
    $this->track([
      'type' => $kind,
      'email' => $email,
      'domain' => $c['domain'],
      'path' => (string) ($in['path'] ?? '/subscribe'),
      'value_cents' => $cents,
      'utm_campaign' => $c['utm_campaign'],
      'utm_source' => $c['utm_source'],
      'utm_medium' => $c['utm_medium'],
    ], $now);
    $this->rebuildSegments($now);
    $this->enrollFromTriggers($now);
    return ['ok' => TRUE, 'kind' => $kind, 'value_cents' => $cents, 'enrolled' => TRUE];
  }

  /**
   * @return array<string, mixed>
   */
  public function report(): array {
    $domains = [];
    foreach (Catalog::DOMAINS as $d) {
      $domains[$d] = ['visits' => 0, 'signups' => 0, 'conversions' => 0, 'revenue_cents' => 0, 'list' => Catalog::listForDomain($d)];
    }
    foreach ($this->sql->all('SELECT domain, type, COUNT(*) AS n, SUM(value_cents) AS cents FROM gs_ma_event GROUP BY domain, type') as $r) {
      $d = $r['domain'];
      if (!isset($domains[$d])) {
        continue;
      }
      if (in_array($r['type'], ['visit', 'wiki', 'map', 'tour', 'quiz'], TRUE)) {
        $domains[$d]['visits'] += (int) $r['n'];
      }
      if ($r['type'] === 'signup') {
        $domains[$d]['signups'] += (int) $r['n'];
      }
      if (in_array($r['type'], ['conversion', 'donation'], TRUE)) {
        $domains[$d]['conversions'] += (int) $r['n'];
        $domains[$d]['revenue_cents'] += (int) $r['cents'];
      }
    }
    $lists = [
      Catalog::LIST_GS => (int) ($this->sql->one('SELECT COUNT(*) AS n FROM gs_ma_contact WHERE list = ? AND unsubscribed = 0', [Catalog::LIST_GS])['n'] ?? 0),
      Catalog::LIST_QE => (int) ($this->sql->one('SELECT COUNT(*) AS n FROM gs_ma_contact WHERE list = ? AND unsubscribed = 0', [Catalog::LIST_QE])['n'] ?? 0),
    ];
    return [
      'domains' => $domains,
      'lists' => $lists,
      'sends' => $this->sql->all('SELECT status, COUNT(*) AS n FROM gs_ma_send GROUP BY status'),
      'ab' => $this->sql->all('SELECT * FROM gs_ma_ab'),
    ];
  }

  /**
   * @return list<array<string, mixed>>
   */
  public function timeline(int $contactId): array {
    return $this->sql->all('SELECT * FROM gs_ma_event WHERE contact_id = ? ORDER BY created, id', [$contactId]);
  }

  public function contactByEmail(string $email): ?array {
    return $this->sql->one('SELECT * FROM gs_ma_contact WHERE email = ? ORDER BY id LIMIT 1', [self::normalizeEmail($email)]);
  }

  public function contactByEmailAndList(string $email, string $list): ?array {
    return $this->sql->one('SELECT * FROM gs_ma_contact WHERE email = ? AND list = ?', [self::normalizeEmail($email), $list]);
  }

  /**
   * @return list<array<string, mixed>>
   */
  public function contactsByEmail(string $email): array {
    return $this->sql->all('SELECT * FROM gs_ma_contact WHERE email = ? ORDER BY id', [self::normalizeEmail($email)]);
  }

  public function unsubscribeToken(int $contactId, string $email, string $list): string {
    $email = self::normalizeEmail($email);
    return $contactId . '.' . substr(hash_hmac('sha256', $contactId . '|' . $email . '|' . $list, $this->salt . 'unsub'), 0, 32);
  }

  /**
   * @return array{id: int, email: string, list: string}|null
   */
  public function parseUnsubscribeToken(string $token): ?array {
    $parts = explode('.', $token, 2);
    if (count($parts) !== 2 || !ctype_digit($parts[0])) {
      return NULL;
    }
    $c = $this->sql->one('SELECT * FROM gs_ma_contact WHERE id = ?', [(int) $parts[0]]);
    if (!$c) {
      return NULL;
    }
    $expect = $this->unsubscribeToken((int) $c['id'], (string) $c['email'], (string) $c['list']);
    if (!hash_equals($expect, $token)) {
      return NULL;
    }
    return ['id' => (int) $c['id'], 'email' => (string) $c['email'], 'list' => (string) $c['list']];
  }

  public function tokenForSend(int $sendId): string {
    return $sendId . '.' . substr(hash_hmac('sha256', (string) $sendId, $this->salt), 0, 16);
  }

  public function members(string $segmentId): array {
    return $this->sql->all('SELECT c.* FROM gs_ma_contact c INNER JOIN gs_ma_segment_member m ON m.contact_id = c.id WHERE m.segment_id = ?', [$segmentId]);
  }

  public function campaign(string $id): ?array {
    return $this->sql->one('SELECT * FROM gs_ma_campaign WHERE id = ?', [$id]);
  }

  public function saveCampaign(string $id, array $graph): void {
    $this->sql->exec('UPDATE gs_ma_campaign SET graph = ? WHERE id = ?', [json_encode($graph), $id]);
  }

  /**
   * Winner is the variant with the higher click rate, then open rate.
   */
  public function abWinner(string $campaignId, string $stepId): ?string {
    $rows = $this->sql->all('SELECT * FROM gs_ma_ab WHERE campaign_id = ? AND step_id = ?', [$campaignId, $stepId]);
    $best = NULL;
    $bestRate = -1.0;
    foreach ($rows as $r) {
      $sends = max(1, (int) $r['sends']);
      $rate = ((int) $r['clicks'] * 10 + (int) $r['opens']) / $sends;
      if ($rate > $bestRate) {
        $bestRate = $rate;
        $best = (string) $r['variant'];
      }
    }
    return $best;
  }

  private function enroll(array $camp, array $contact, array $graph, int $now): bool {
    if ($contact['list'] !== $camp['list']) {
      return FALSE;
    }
    $exists = $this->sql->one('SELECT id FROM gs_ma_enrollment WHERE campaign_id = ? AND contact_id = ?', [$camp['id'], $contact['id']]);
    if ($exists) {
      return FALSE;
    }
    $start = (string) ($graph['start'] ?? '');
    if ($start === '') {
      return FALSE;
    }
    $nextAt = $now;
    $startStep = $graph['steps'][$start] ?? [];
    if (($startStep['type'] ?? '') === 'delay') {
      $nextAt = $now + ((int) ($startStep['hours'] ?? 0) * 3600);
    }
    $this->sql->exec(
      'INSERT INTO gs_ma_enrollment (campaign_id, contact_id, step_id, status, next_at) VALUES (?, ?, ?, ?, ?)',
      [$camp['id'], $contact['id'], $start, 'active', $nextAt]
    );
    return TRUE;
  }

  private function advance(array $en, int $now): string {
    $camp = $this->sql->one('SELECT * FROM gs_ma_campaign WHERE id = ?', [$en['campaign_id']]);
    $contact = $this->sql->one('SELECT * FROM gs_ma_contact WHERE id = ?', [$en['contact_id']]);
    if (!$camp || !$contact) {
      $this->sql->exec("UPDATE gs_ma_enrollment SET status = 'exited' WHERE id = ?", [$en['id']]);
      return 'skipped';
    }
    if ((int) $contact['unsubscribed'] === 1 || (int) $contact['bounced'] === 1 || $contact['list'] !== $camp['list']) {
      $this->sql->exec("UPDATE gs_ma_enrollment SET status = 'exited' WHERE id = ?", [$en['id']]);
      return 'skipped';
    }
    $graph = json_decode((string) $camp['graph'], TRUE) ?: [];
    $stepId = (string) $en['step_id'];
    $step = $graph['steps'][$stepId] ?? NULL;
    if (!$step) {
      $this->sql->exec("UPDATE gs_ma_enrollment SET status = 'completed' WHERE id = ?", [$en['id']]);
      return 'completed';
    }
    $type = $step['type'] ?? '';
    if ($type === 'delay') {
      $next = (string) ($step['next'] ?? '');
      $this->sql->exec('UPDATE gs_ma_enrollment SET step_id = ?, next_at = ? WHERE id = ?', [$next, $now, $en['id']]);
      return 'processed';
    }
    if ($type === 'decision') {
      $yes = $this->decide($contact, $step['if'] ?? [], $camp['id']);
      $next = (string) ($yes ? ($step['yes'] ?? '') : ($step['no'] ?? ''));
      $this->sql->exec('UPDATE gs_ma_enrollment SET step_id = ?, next_at = ? WHERE id = ?', [$next, $now, $en['id']]);
      return 'processed';
    }
    if ($type === 'action' && ($step['action'] ?? '') === 'complete') {
      $this->sql->exec("UPDATE gs_ma_enrollment SET status = 'completed' WHERE id = ?", [$en['id']]);
      return 'completed';
    }
    if ($type === 'action' && ($step['action'] ?? '') === 'email') {
      $sent = $this->sendEmail($camp, $contact, $stepId, $step, $now);
      if (!$sent && $this->lastSendSkip === 'quiet') {
        $open = self::nextQuietOpen($now, (string) ($contact['timezone'] ?? ''));
        $this->sql->exec('UPDATE gs_ma_enrollment SET next_at = ? WHERE id = ?', [$open, $en['id']]);
        return 'skipped';
      }
      if (!$sent && $this->lastSendSkip === 'frequency') {
        // Try again after the UTC day rolls, so a capped contact is not skipped forever.
        $this->sql->exec('UPDATE gs_ma_enrollment SET next_at = ? WHERE id = ?', [$now - ($now % 86400) + 86400, $en['id']]);
        return 'skipped';
      }
      $next = (string) ($step['next'] ?? '');
      $nextStep = $graph['steps'][$next] ?? NULL;
      if ($nextStep && ($nextStep['type'] ?? '') === 'delay') {
        $delayHours = (int) ($nextStep['hours'] ?? 0);
        $this->sql->exec('UPDATE gs_ma_enrollment SET step_id = ?, next_at = ? WHERE id = ?', [$step['next'], $now + $delayHours * 3600, $en['id']]);
      }
      else {
        $this->sql->exec('UPDATE gs_ma_enrollment SET step_id = ?, next_at = ? WHERE id = ?', [$next, $now, $en['id']]);
      }
      return $sent ? 'emailed' : 'skipped';
    }
    $this->sql->exec("UPDATE gs_ma_enrollment SET status = 'completed' WHERE id = ?", [$en['id']]);
    return 'completed';
  }

  private function decide(array $contact, array $if, string $campaignId): bool {
    if (isset($if['opened_step'])) {
      $row = $this->sql->one(
        "SELECT id FROM gs_ma_event WHERE contact_id = ? AND type = 'email_open' AND meta LIKE ?",
        [$contact['id'], '%"campaign":"' . $campaignId . '"%']
      );
      // Also accept opens recorded against the send for this step.
      if (!$row) {
        $send = $this->sql->one('SELECT id FROM gs_ma_send WHERE campaign_id = ? AND contact_id = ? AND step_id = ?', [$campaignId, $contact['id'], $if['opened_step']]);
        if ($send) {
          $row = $this->sql->one("SELECT id FROM gs_ma_event WHERE contact_id = ? AND type = 'email_open' AND meta LIKE ?", [$contact['id'], '%"send":' . $send['id'] . '%']);
          if (!$row) {
            $row = $this->sql->one("SELECT id FROM gs_ma_event WHERE contact_id = ? AND type = 'email_open' AND meta LIKE ?", [$contact['id'], '%"send":"' . $send['id'] . '"%']);
          }
        }
      }
      return (bool) $row;
    }
    if (isset($if['min_score'])) {
      return (int) $contact['score'] >= (int) $if['min_score'];
    }
    if (isset($if['lifecycle'])) {
      return $contact['lifecycle'] === $if['lifecycle'];
    }
    return FALSE;
  }

  private function sendEmail(array $camp, array $contact, string $stepId, array $step, int $now): bool {
    $this->lastSendSkip = '';
    if ((int) $contact['consent'] !== 1 || (int) $contact['unsubscribed'] === 1 || (int) $contact['bounced'] === 1) {
      $this->lastSendSkip = 'consent';
      return FALSE;
    }
    if ($contact['list'] !== $camp['list']) {
      $this->lastSendSkip = 'list';
      return FALSE;
    }
    if (!FrequencyCap::allow($this->sql, (string) $contact['email'], $now)) {
      $this->lastSendSkip = 'frequency';
      return FALSE;
    }
    if (self::inQuietHours($now, (string) ($contact['timezone'] ?? ''))) {
      $this->lastSendSkip = 'quiet';
      return FALSE;
    }
    $variant = '';
    if (!empty($step['ab']) && is_array($step['ab'])) {
      $winner = $this->abWinner($camp['id'], $stepId);
      $total = $this->sql->one('SELECT SUM(sends) AS n FROM gs_ma_ab WHERE campaign_id = ? AND step_id = ?', [$camp['id'], $stepId]);
      if ($winner && (int) ($total['n'] ?? 0) >= 20) {
        $variant = $winner;
      }
      else {
        $variant = $step['ab'][((int) $contact['id']) % count($step['ab'])];
      }
    }
    $mode = $this->dryRun ? 'dry_run' : 'sent';
    $idem = $camp['id'] . '|' . $contact['id'] . '|' . $stepId . '|' . $variant . '|' . $mode;
    // Digest loops daily: include the UTC day in the key.
    if (($step['template'] ?? '') === 'digest') {
      $idem .= '|' . gmdate('Y-m-d', $now);
    }
    $existing = $this->sql->one('SELECT id FROM gs_ma_send WHERE idempotency = ?', [$idem]);
    if ($existing) {
      return FALSE;
    }
    $template = (string) ($step['template'] ?? 'welcome');
    $copy = Copy::domains()[$camp['domain']] ?? Copy::domains()['globalstatus.app'];
    $tokens = $copy + ['domain' => $camp['domain'], 'digest_lines' => 'See /news for today\'s published notes.'];
    $pending = [];
    foreach (Copy::pendingWopr() as $p) {
      $pending[$p['id']] = $p['text'];
    }
    $subjectKey = $template === 'welcome' && $variant === 'b' ? 'ab-welcome-b' : ($template . '-subject');
    if ($template === 'welcome' && $variant !== 'b') {
      $subjectKey = 'welcome-subject';
    }
    $subject = Copy::render($pending[$subjectKey] ?? $copy['headline'], $tokens);
    $body = Copy::render($pending[$template . '-body'] ?? $copy['benefit'], $tokens);
    $payload = [
      'to' => $contact['email'],
      'subject' => $subject,
      'text' => $body . "\n\n" . Copy::unsubscribeConfirm(),
      'list' => $contact['list'],
      'domain' => $camp['domain'],
      'template' => $template,
      'variant' => $variant,
      'unsubscribe' => '/gs/ma/unsubscribe?token=' . $this->unsubscribeToken((int) $contact['id'], (string) $contact['email'], (string) $contact['list']),
    ];
    if ($this->dryRun) {
      $this->dryRunLog[] = $payload;
    }
    elseif (is_callable($this->liveTransport)) {
      ($this->liveTransport)($payload, $idem);
    }
    else {
      // Live sending is refused here unless a transport is injected. Drupal
      // wraps ResendSender, which itself refuses to send while dry run is on.
      return FALSE;
    }
    $this->sql->exec(
      'INSERT INTO gs_ma_send (idempotency, campaign_id, contact_id, step_id, variant, template, status, created) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [$idem, $camp['id'], $contact['id'], $stepId, $variant, $template, $mode, $now]
    );
    if ($variant !== '') {
      $this->sql->exec(
        'INSERT INTO gs_ma_ab (campaign_id, step_id, variant, sends, opens, clicks) VALUES (?, ?, ?, 1, 0, 0)
         ON CONFLICT(campaign_id, step_id, variant) DO UPDATE SET sends = sends + 1',
        [$camp['id'], $stepId, $variant]
      );
    }
    FrequencyCap::record($this->sql, (string) $contact['email'], $now);
    return TRUE;
  }

  private function sendByToken(string $token): ?array {
    $parts = explode('.', $token, 2);
    if (count($parts) !== 2) {
      return NULL;
    }
    $id = (int) $parts[0];
    if (!hash_equals($this->tokenForSend($id), $token)) {
      return NULL;
    }
    return $this->sql->one('SELECT * FROM gs_ma_send WHERE id = ?', [$id]);
  }

  private function matches(array $c, array $filters, int $now): bool {
    if (isset($filters['list']) && $c['list'] !== $filters['list']) {
      return FALSE;
    }
    if (isset($filters['domain']) && !$this->domainMatches((string) $c['domain'], (string) $c['list'], (string) $filters['domain'])) {
      return FALSE;
    }
    if (isset($filters['persona']) && $c['persona'] !== $filters['persona']) {
      return FALSE;
    }
    if (isset($filters['consent']) && (int) $c['consent'] !== (int) $filters['consent']) {
      return FALSE;
    }
    if (isset($filters['unsubscribed']) && (int) $c['unsubscribed'] !== (int) $filters['unsubscribed']) {
      return FALSE;
    }
    if (isset($filters['min_score']) && (int) $c['score'] < (int) $filters['min_score']) {
      return FALSE;
    }
    if (!empty($filters['interest'])) {
      $interests = json_decode((string) $c['interests'], TRUE) ?: [];
      if (!in_array($filters['interest'], $interests, TRUE)) {
        return FALSE;
      }
    }
    if (isset($filters['quiet_days'])) {
      $cut = $now - ((int) $filters['quiet_days'] * 86400);
      if ((int) $c['last_activity'] > $cut) {
        return FALSE;
      }
    }
    if ((int) $c['bounced'] === 1) {
      return FALSE;
    }
    return TRUE;
  }

  /**
   * @return list<array<string, mixed>>
   */
  private function contactsForCampaign(array $camp, string $extraWhere): array {
    $rows = $this->sql->all('SELECT * FROM gs_ma_contact WHERE list = ? AND ' . $extraWhere, [$camp['list']]);
    $out = [];
    foreach ($rows as $c) {
      if ($this->campaignOwnsContact($camp, $c)) {
        $out[] = $c;
      }
    }
    return $out;
  }

  /**
   * @param array<string, mixed> $camp
   * @param array<string, mixed> $contact
   */
  private function campaignOwnsContact(array $camp, array $contact): bool {
    return $this->domainMatches((string) $contact['domain'], (string) $contact['list'], (string) $camp['domain']);
  }

  private function domainMatches(string $contactDomain, string $list, string $campaignDomain): bool {
    if ($contactDomain === $campaignDomain) {
      return TRUE;
    }
    // A QuietEarth opt-in from another host still belongs on quietearth.app
    // campaigns, and the reverse for a Global Status opt-in from QuietEarth.
    return Catalog::listForDomain($contactDomain) !== $list
      && Catalog::listForDomain($campaignDomain) === $list
      && $campaignDomain === ($list === Catalog::LIST_QE ? 'quietearth.app' : 'globalstatus.app');
  }

  private static function subscriberTimezone(string $raw): string {
    if (class_exists(\Drupal\gs_funnel\Mail\QuietHours::class)) {
      return \Drupal\gs_funnel\Mail\QuietHours::timezone($raw);
    }
    $raw = trim($raw);
    return $raw !== '' && in_array($raw, timezone_identifiers_list(), TRUE) ? $raw : 'America/Chicago';
  }

  private static function inQuietHours(int $now, string $timezone): bool {
    if (class_exists(\Drupal\gs_funnel\Mail\QuietHours::class)) {
      return \Drupal\gs_funnel\Mail\QuietHours::isQuiet($now, $timezone);
    }
    $hour = (int) (new \DateTimeImmutable('@' . $now))->setTimezone(new \DateTimeZone(self::subscriberTimezone($timezone)))->format('G');
    return $hour >= 21 || $hour < 8;
  }

  private static function nextQuietOpen(int $now, string $timezone): int {
    if (class_exists(\Drupal\gs_funnel\Mail\QuietHours::class)) {
      return \Drupal\gs_funnel\Mail\QuietHours::nextOpen($now, $timezone);
    }
    return $now + 3600;
  }

  private function stopNurture(int $contactId): void {
    $rows = $this->sql->all(
      "SELECT e.id, c.id AS campaign_id FROM gs_ma_enrollment e INNER JOIN gs_ma_campaign c ON c.id = e.campaign_id WHERE e.contact_id = ? AND e.status = 'active'",
      [$contactId]
    );
    foreach ($rows as $row) {
      $id = (string) $row['campaign_id'];
      if (str_starts_with($id, 'welcome-') || str_starts_with($id, 'digest-') || str_starts_with($id, 'winback-')) {
        $this->sql->exec("UPDATE gs_ma_enrollment SET status = 'exited' WHERE id = ?", [$row['id']]);
      }
    }
  }

  private function touchInterests(int $contactId, string $type, array $in): void {
    $c = $this->sql->one('SELECT interests FROM gs_ma_contact WHERE id = ?', [$contactId]);
    if (!$c) {
      return;
    }
    $interests = json_decode((string) $c['interests'], TRUE) ?: [];
    $add = $type;
    if (!empty($in['meta']['interest'])) {
      $add = preg_replace('/[^a-z0-9_\-]/', '', strtolower((string) $in['meta']['interest'])) ?: $type;
    }
    if (!in_array($add, $interests, TRUE)) {
      $interests[] = $add;
      $this->sql->exec('UPDATE gs_ma_contact SET interests = ? WHERE id = ?', [json_encode(array_values($interests)), $contactId]);
    }
  }

}
