<?php

/**
 * @file
 * gs_funnel dry-run test. Needs only PHP: no Drupal, no database, no network.
 *
 * Run from cms/:  php tests/funnel/funnel-dryrun-test.php
 *
 * Covers lead validation, the origin (CSRF) guard, lead capture with rate
 * limits, welcome email rendering for all 19 personas, the Resend payload
 * builder, the dry-run default, and the processor sequence. Every transport in
 * this file is a stub: any call to the "live" stub in dry-run mode fails the
 * test, and nothing here opens a socket.
 */

declare(strict_types=1);

namespace Psr\Log {
  if (!interface_exists(LoggerInterface::class)) {
    interface LoggerInterface {
      public function emergency(string|\Stringable $message, array $context = []): void;
      public function alert(string|\Stringable $message, array $context = []): void;
      public function critical(string|\Stringable $message, array $context = []): void;
      public function error(string|\Stringable $message, array $context = []): void;
      public function warning(string|\Stringable $message, array $context = []): void;
      public function notice(string|\Stringable $message, array $context = []): void;
      public function info(string|\Stringable $message, array $context = []): void;
      public function debug(string|\Stringable $message, array $context = []): void;
      public function log($level, string|\Stringable $message, array $context = []): void;
    }
  }
}

namespace {

use Drupal\gs_funnel\CrmBridge;
use Drupal\gs_funnel\Lead\LeadValidator;
use Drupal\gs_funnel\Lead\OriginGuard;
use Drupal\gs_funnel\LeadRepositoryInterface;
use Drupal\gs_funnel\LeadService;
use Drupal\gs_funnel\Mail\ResendConfig;
use Drupal\gs_funnel\Mail\ResendPayloadBuilder;
use Drupal\gs_funnel\Mail\ResendSender;
use Drupal\gs_funnel\Mail\TemplateRenderer;
use Drupal\gs_funnel\Mail\WelcomeComposer;
use Drupal\gs_funnel\Persona\PersonaCatalog;
use Drupal\gs_funnel\RateLimiterInterface;
use Drupal\gs_funnel\WelcomeProcessor;
use Psr\Log\LoggerInterface;

$mods = dirname(__DIR__, 2) . '/web/modules/custom';
spl_autoload_register(static function (string $c) use ($mods): void {
  if (str_starts_with($c, 'Drupal\\gs_funnel\\')) {
    $f = $mods . '/gs_funnel/src/' . str_replace('\\', '/', substr($c, strlen('Drupal\\gs_funnel\\'))) . '.php';
    if (is_file($f)) {
      require $f;
    }
  }
});

$fails = 0;
$count = 0;
$ok = static function (string $name, bool $pass, string $detail = '') use (&$fails, &$count): void {
  $count++;
  echo ($pass ? 'ok' : 'not ok') . " $count - $name" . ($pass || $detail === '' ? '' : "\n#   $detail") . "\n";
  if (!$pass) {
    $fails++;
  }
};

/** Collects log lines. */
final class MemLog implements LoggerInterface {
  /** @var list<string> */
  public array $lines = [];
  private function add(string $level, string|\Stringable $m, array $ctx): void {
    $this->lines[] = $level . ': ' . strtr((string) $m, array_map('strval', $ctx));
  }
  public function emergency(string|\Stringable $m, array $c = []): void { $this->add('emergency', $m, $c); }
  public function alert(string|\Stringable $m, array $c = []): void { $this->add('alert', $m, $c); }
  public function critical(string|\Stringable $m, array $c = []): void { $this->add('critical', $m, $c); }
  public function error(string|\Stringable $m, array $c = []): void { $this->add('error', $m, $c); }
  public function warning(string|\Stringable $m, array $c = []): void { $this->add('warning', $m, $c); }
  public function notice(string|\Stringable $m, array $c = []): void { $this->add('notice', $m, $c); }
  public function info(string|\Stringable $m, array $c = []): void { $this->add('info', $m, $c); }
  public function debug(string|\Stringable $m, array $c = []): void { $this->add('debug', $m, $c); }
  public function log($level, string|\Stringable $m, array $c = []): void { $this->add((string) $level, $m, $c); }
}

final class MemRepo implements LeadRepositoryInterface {
  /** @var array<int, array<string, mixed>> */
  public array $rows = [];
  private int $seq = 0;
  public function findByEmail(string $email): ?array {
    foreach ($this->rows as $r) { if ($r['email'] === $email) { return $r; } }
    return NULL;
  }
  public function findByEmailAndList(string $email, string $list): ?array {
    foreach ($this->rows as $r) {
      if ($r['email'] === $email && (($r['list'] ?? 'globalstatus') === $list)) { return $r; }
    }
    return NULL;
  }
  public function get(int $id): ?array { return $this->rows[$id] ?? NULL; }
  public function insert(array $row): int { $id = ++$this->seq; $this->rows[$id] = ['id' => $id, 'last_sent_at' => NULL] + $row; return $id; }
  public function dueIds(int $now, int $limit, bool $dryRun = FALSE): array {
    $ids = [];
    foreach ($this->rows as $id => $r) {
      if ($r['status'] === 'active' && $r['next_send_at'] !== NULL && $r['next_send_at'] <= $now && (!$dryRun || $r['dry_run_step'] < 3)) { $ids[] = $id; }
    }
    return array_slice($ids, 0, $limit);
  }
  public function claim(int $id, int $expectStep, int $now, int $holdUntil): bool {
    $r = &$this->rows[$id];
    if ($r['status'] !== 'active' || $r['welcome_step'] !== $expectStep || $r['next_send_at'] === NULL || $r['next_send_at'] > $now) { return FALSE; }
    $r['next_send_at'] = $holdUntil;
    return TRUE;
  }
  public function markSent(int $id, int $step, int $now, ?int $next): void {
    $r = &$this->rows[$id];
    $r['welcome_step'] = $step; $r['last_sent_at'] = $now; $r['attempts'] = 0;
    $r['next_send_at'] = $step >= 3 ? NULL : $next; $r['status'] = $step >= 3 ? 'done' : 'active';
  }
  public function markFailedAttempt(int $id, int $retryAt, bool $giveUp): void {
    $r = &$this->rows[$id]; $r['attempts']++;
    if ($giveUp) { $r['next_send_at'] = NULL; $r['status'] = 'failed'; } else { $r['next_send_at'] = $retryAt; }
  }
  public function setStatus(int $id, string $status): void { $this->rows[$id]['status'] = $status; $this->rows[$id]['next_send_at'] = NULL; }
  public function recordDryRun(int $id, int $step): void { if ($this->rows[$id]['dry_run_step'] < $step) { $this->rows[$id]['dry_run_step'] = $step; } }
}

final class FakeCrm implements CrmBridge {
  /** @var array<int, bool> */
  public array $unsub = [];
  public int $seq = 100;
  public int $records = 0;
  public function recordLead(array $lead, int $now): ?int { $this->records++; return ++$this->seq; }
  public function isUnsubscribed(int $contactNid, string $list = ''): bool { return $this->unsub[$contactNid] ?? FALSE; }
  public function unsubscribeUrl(int $contactNid, string $email, string $siteUrl, string $list = ''): string {
    return $siteUrl . '/unsubscribe/' . $contactNid . '/' . substr(hash('sha256', $contactNid . $email . $list), 0, 32);
  }
}

final class MemLimiter implements RateLimiterInterface {
  /** @var array<string, list<int>> */
  public array $hits = [];
  public function allowed(string $bucket, string $id, int $limit, int $window): bool { return count($this->hits[$bucket . '|' . $id] ?? []) < $limit; }
  public function hit(string $bucket, string $id, int $window): void { $this->hits[$bucket . '|' . $id][] = 1; }
}

/** Minimal reader for the config YAML subset (maps, single-quoted scalars, block scalars). */
function read_settings(string $file): array {
  $lines = preg_split('/\R/', (string) file_get_contents($file)) ?: [];
  $i = 0;
  $parse = static function (int $indent) use (&$parse, &$i, $lines): array {
    $out = [];
    while ($i < count($lines)) {
      $line = $lines[$i];
      if (trim($line) === '') { $i++; continue; }
      $cur = strlen($line) - strlen(ltrim($line, ' '));
      if ($cur < $indent) { break; }
      if (!preg_match('/^ *([A-Za-z0-9_]+):(?: (.*))?$/', $line, $m)) { throw new \RuntimeException('yaml line ' . ($i + 1)); }
      $key = $m[1]; $val = $m[2] ?? ''; $i++;
      if ($val === '|-' || $val === '|') {
        $buf = [];
        while ($i < count($lines) && (trim($lines[$i]) === '' || strlen($lines[$i]) - strlen(ltrim($lines[$i], ' ')) > $cur)) {
          $buf[] = trim($lines[$i]) === '' ? '' : substr($lines[$i], $cur + 2);
          $i++;
        }
        $out[$key] = rtrim(implode("\n", $buf), "\n");
      }
      elseif ($val === '') { $out[$key] = $parse($cur + 2); }
      else {
        $out[$key] = preg_match("/^'(.*)'$/", $val, $q) ? str_replace("''", "'", $q[1]) : (ctype_digit($val) ? (int) $val : $val);
      }
    }
    return $out;
  };
  return $parse(0);
}

$settings = read_settings($mods . '/gs_funnel/config/install/gs_funnel.settings.yml');
$catalog = new PersonaCatalog($mods . '/gs_persona/seed/personas.json', $mods . '/gs_core/seed/layers.json', $mods . '/gs_marketing/seed/scenarios.json');
$composer = new WelcomeComposer($catalog);
$urls = ['site' => 'https://cms.example.test', 'app' => 'https://app.example.test', 'unsubscribe' => 'https://cms.example.test/unsubscribe/101/0123456789abcdef0123456789abcdef'];
$forbidden = strtolower('O' . 'SINT');

echo "# settings and personas\n";
$ok('settings parsed with 3 emails', isset($settings['emails']['step1'], $settings['emails']['step2'], $settings['emails']['step3']));
$ok('delays are 0, 2 and 5 days', [$settings['emails']['step1']['delay_days'], $settings['emails']['step2']['delay_days'], $settings['emails']['step3']['delay_days']] === [0, 2, 5]);
$slugs = $catalog->slugs();
$ok('19 personas load', count($slugs) === 19, (string) count($slugs));

echo "# validator\n";
$v = LeadValidator::validate(['email' => '  Storm.Spotter@Example.COM ', 'consent' => '1', 'persona_slug' => 'storm-spotter', 'source_path' => '/l/for-storm-spotter?x=1#y', 'utm_source' => 'Landing', 'utm_medium' => 'cta<script>', 'utm_campaign' => str_repeat('a', 150)], $slugs);
$ok('valid lead accepted and normalised', $v['ok'] && $v['lead']['email'] === 'storm.spotter@example.com' && $v['lead']['source_path'] === '/l/for-storm-spotter' && $v['lead']['utm_source'] === 'landing' && $v['lead']['utm_medium'] === 'ctascript' && strlen($v['lead']['utm_campaign']) === 100);
$ok('persona taken from the path when not sent', LeadValidator::validate(['email' => 'a@b.co', 'consent' => 'on', 'source_path' => '/l/for-otr-trucker'], $slugs)['lead']['persona_slug'] === 'otr-trucker');
$ok('unknown persona is dropped', LeadValidator::validate(['email' => 'a@b.co', 'consent' => '1', 'persona_slug' => 'made-up'], $slugs)['lead']['persona_slug'] === '');
foreach (['', 'nope', 'a@b', "a@b.co\nBcc: x@y.z", 'a b@c.de', '<a@b.co>', str_repeat('x', 250) . '@b.co', 'a@b.co, c@d.ef'] as $bad) {
  $r = LeadValidator::validate(['email' => $bad, 'consent' => '1'], $slugs);
  $ok('rejects email ' . var_export(substr($bad, 0, 20), TRUE), !$r['ok'] && in_array('email', $r['errors'], TRUE));
}
$ok('consent is required', in_array('consent', LeadValidator::validate(['email' => 'a@b.co'], $slugs)['errors'], TRUE));
$ok('unchecked consent values are refused', !LeadValidator::validate(['email' => 'a@b.co', 'consent' => '0'], $slugs)['ok'] && !LeadValidator::validate(['email' => 'a@b.co', 'consent' => ''], $slugs)['ok']);
$ok('honeypot is flagged as a bot', LeadValidator::validate(['email' => 'a@b.co', 'consent' => '1', 'website' => 'http://spam'], $slugs)['bot'] === TRUE);
foreach (['//evil.example/x', 'http://evil.example', '/ok/../x"onmouseover', 'javascript:alert(1)', '\\evil'] as $p) {
  $ok('source_path ' . var_export($p, TRUE) . ' is cleared', LeadValidator::localPath($p) === '');
}
$ok('a normal local path is kept', LeadValidator::localPath('/l/for-ham-operator?utm_source=x') === '/l/for-ham-operator');

echo "# origin guard (CSRF)\n";
$ok('same-origin Origin allowed', OriginGuard::allows('cms.test', 'https://cms.test', NULL, 'same-origin'));
$ok('same-host Referer allowed', OriginGuard::allows('cms.test', NULL, 'https://cms.test/l/for-x', NULL));
$ok('other Origin refused', !OriginGuard::allows('cms.test', 'https://evil.test', NULL, NULL));
$ok('Origin null refused', !OriginGuard::allows('cms.test', 'null', NULL, NULL));
$ok('cross-site fetch metadata refused even with same Origin', !OriginGuard::allows('cms.test', 'https://cms.test', NULL, 'cross-site'));
$ok('no Origin, no Referer refused', !OriginGuard::allows('cms.test', NULL, NULL, NULL));
$ok('Origin wins over a forged same-host Referer', !OriginGuard::allows('cms.test', 'https://evil.test', 'https://cms.test/x', NULL));

echo "# lead capture\n";
$repo = new MemRepo(); $crm = new FakeCrm(); $lim = new MemLimiter();
$svc = new LeadService($repo, $crm, $lim, $catalog);
// 15:00 America/Chicago, outside quiet hours.
$t0 = 1_800_046_800;
$in = ['email' => 'Ham@Example.com', 'consent' => '1', 'persona_slug' => 'ham-operator', 'source_path' => '/l/for-ham-operator', 'utm_source' => 'x', 'utm_medium' => 'y', 'utm_campaign' => 'z'];
$res = $svc->capture($in, 'h:client1', $t0);
$row = $repo->rows[$res['lead_id']] ?? [];
$ok('new lead stored with 200', $res['http'] === 200 && $res['lead_id'] === 1 && $row['email'] === 'ham@example.com');
$ok('row holds persona, source, utm, consent time, step 0, due now', ($row['persona_slug'] ?? '') === 'ham-operator' && $row['source_path'] === '/l/for-ham-operator' && $row['utm_campaign'] === 'z' && $row['consented_at'] === $t0 && $row['welcome_step'] === 0 && $row['next_send_at'] === $t0 && $row['status'] === 'active');
$ok('CRM contact recorded once', $crm->records === 1 && $row['crm_nid'] === 101);
$again = $svc->capture($in, 'h:client1', $t0 + 5);
$ok('repeat sign-up looks the same and does not restart', $again['http'] === 200 && $again['lead_id'] === NULL && count($repo->rows) === 1 && $repo->rows[1]['welcome_step'] === 0 && $crm->records === 1);
$bot = $svc->capture(['email' => 'bot@x.io', 'consent' => '1', 'website' => 'spam'], 'h:client2', $t0);
$ok('honeypot gets a quiet 200 and stores nothing', $bot['http'] === 200 && $bot['lead_id'] === NULL && $repo->findByEmail('bot@x.io') === NULL);
$ok('bad email gives 400, no consent gives 422', $svc->capture(['email' => 'x', 'consent' => '1'], 'h:c3', $t0)['http'] === 400 && $svc->capture(['email' => 'ok@x.io'], 'h:c4', $t0)['http'] === 422);
$flood = NULL;
for ($n = 0; $n < 8; $n++) { $flood = $svc->capture(['email' => "u$n@x.io", 'consent' => '1'], 'h:busy', $t0); }
$ok('per-client rate limit returns 429 after ' . LeadService::LIMIT_CLIENT . ' tries', $flood['http'] === 429 && $flood['body']['error'] === 'flood');
$e = NULL;
for ($n = 0; $n < 5; $n++) { $e = $svc->capture(['email' => 'same@x.io', 'consent' => '1'], 'h:ip' . $n, $t0); }
$ok('per-address rate limit returns 429', $e['http'] === 429);
$crm2 = new FakeCrm(); $crm2->unsub[101] = TRUE; $repo2 = new MemRepo();
$sup = (new LeadService($repo2, $crm2, new MemLimiter(), $catalog))->capture(['email' => 'gone@x.io', 'consent' => '1'], 'h:z', $t0);
$ok('an already-unsubscribed address is suppressed, never queued', $sup['lead_id'] === NULL && $repo2->rows[1]['status'] === 'suppressed' && $repo2->rows[1]['next_send_at'] === NULL);
$repo3 = new MemRepo(); $crm3 = new FakeCrm();
$svc3 = new LeadService($repo3, $crm3, new MemLimiter(), $catalog);
$gs = $svc3->capture(['email' => 'both@x.io', 'consent' => '1', 'list' => 'globalstatus'], 'h:list1', $t0);
$qe = $svc3->capture(['email' => 'both@x.io', 'consent' => '1', 'list' => 'quietearth'], 'h:list2', $t0);
$ok('same address can join Global Status and QuietEarth as separate lists', $gs['lead_id'] !== NULL && $qe['lead_id'] !== NULL && count($repo3->rows) === 2 && ($repo3->rows[$gs['lead_id']]['list'] ?? '') === 'globalstatus' && ($repo3->rows[$qe['lead_id']]['list'] ?? '') === 'quietearth');
$ok('QuietEarth leads are not queued for the Global Status welcome series', array_key_exists('next_send_at', $repo3->rows[$qe['lead_id']]) && $repo3->rows[$qe['lead_id']]['next_send_at'] === NULL);
$ok('quiz list choice without consent is refused', $svc3->capture(['email' => 'quiz@x.io', 'list' => 'quietearth'], 'h:list3', $t0)['http'] === 422);

echo "# template renderer\n";
$ok('tokens fill and unknown ones are empty', TemplateRenderer::fill('Hi {{ a }} {{b}} {{ zzz }}!', ['a' => 'A', 'b' => 'B']) === 'Hi A B !');
$ok('unknown tokens are reported', TemplateRenderer::unknownTokens('{{ a }} {{ nope }}', ['a' => '']) === ['nope']);
$html = TemplateRenderer::toHtml("Hello <script>alert(1)<\/script> **bold**\n\n- one\n- [two](https://x.test/?a=1&b=2)\n\n## Head");
$ok('markup is escaped, links and lists are built', !str_contains($html, '<script>') && str_contains($html, '&lt;script&gt;') && str_contains($html, '<strong>bold</strong>') && str_contains($html, '<ul') && str_contains($html, 'href="https://x.test/?a=1&amp;b=2"') && str_contains($html, '<h2'));
$ok('a heading straight above a list still becomes a heading and a list', (function () { $h = TemplateRenderer::toHtml("## Start here\n- [a](https://x.test/a)\n- [b](https://x.test/b)\nafter"); return str_contains($h, '<h2') && substr_count($h, '<li') === 2 && !str_contains($h, '## ') && !str_contains($h, '<br>- '); })());
$ok('javascript: links are not made', !str_contains(TemplateRenderer::toHtml('[x](javascript:alert(1))'), '<a '));

echo "# welcome emails for all 19 personas\n";
$allOk = TRUE; $why = [];
$crimeKeys = '/crime|alpr|flock|offender|nsopw|splc|adl|militia|firearm|surveil|cctv|gang|arrest/i';
$sig = [];
foreach ($slugs as $slug) {
  foreach ([1, 2, 3] as $step) {
    $m = $composer->compose($step, ['persona_slug' => $slug], $settings, $urls);
    $blob = strtolower($m['subject'] . $m['text'] . $m['html']);
    $checks = [
      'no unknown tokens' => $m['unknown_tokens'] === [],
      'subject' => $m['subject'] !== '' && !str_contains($m['subject'], '{{'),
      'no leftover braces' => !str_contains($m['text'], '{{') && !str_contains($m['html'], '{{'),
      'unsubscribe link' => str_contains($m['text'], $urls['unsubscribe']) && str_contains($m['html'], 'href="' . $urls['unsubscribe'] . '"'),
      'no forbidden word' => !str_contains($blob, $forbidden),
      'html layout' => str_starts_with($m['html'], '<!doctype html>') && !str_contains($m['html'], '## ') && !str_contains($m['html'], '<br>- '),
    ];
    if ($step === 1) {
      $checks['globe link'] = str_contains($m['text'], 'https://cms.example.test/app/?') && str_contains($m['text'], 'on=');
      $checks['persona demo'] = str_contains($m['text'], '/demo/for-' . $slug . '?');
      $checks['persona page'] = str_contains($m['text'], '/l/for-' . $slug . '?');
      $checks['persona name'] = str_contains($m['text'], $catalog->archetype($slug));
      $keys = $catalog->safeLayerKeys($slug, 5);
      $checks['layers listed'] = count($keys) >= 1;
      foreach ($keys as $k) { if (preg_match($crimeKeys, $k)) { $checks['no crime layer ' . $k] = FALSE; } }
      $sig[$slug] = implode(',', $keys);
    }
    if ($step === 2) {
      $checks['simulators'] = str_contains($m['text'], 'Nuke Simulator') && str_contains($m['text'], '/l/nuclear?');
      $checks['tools'] = str_contains($m['text'], '/demo/hazards?');
      $checks['persona page'] = str_contains($m['text'], '/l/for-' . $slug . '?');
      $checks['dark layout'] = str_contains($m['html'], 'background:#050805') && !str_contains($m['html'], 'background:#f3f6f4');
    }
    if ($step === 3) {
      $checks['pricing link'] = str_contains($m['text'], '/pricing?utm_source=welcome');
      $checks['no ads copy'] = str_contains($m['text'], 'No ads');
      $checks['wiki'] = str_contains($m['text'], '/wiki?');
      $checks['PyrateRadio kept'] = str_contains($m['text'], 'PyrateRadio') && str_contains($m['text'], '/wiki/pyrateradio-home');
      $checks['persona page'] = str_contains($m['text'], '/l/for-' . $slug . '?');
    }
    foreach ($checks as $name => $pass) { if (!$pass) { $allOk = FALSE; $why[] = "$slug step $step: $name"; } }
  }
}
$ok('all 19 personas x 3 emails render with every check passing', $allOk, implode('; ', array_slice($why, 0, 8)));
$ok('quick-start layers differ between personas (matched, not generic)', count(array_unique($sig)) > 5, (string) count(array_unique($sig)) . ' distinct sets');
$ok('storm-spotter and otr-trucker get different layer lists', $sig['storm-spotter'] !== $sig['otr-trucker']);
$none = $composer->compose(1, ['persona_slug' => ''], $settings, $urls);
$ok('a lead with no persona still gets a general quick-start', $none['unknown_tokens'] === [] && str_contains($none['text'], 'Open the live globe') && str_contains($none['text'], 'Layers worth turning on first') && str_contains($none['text'], '/demo/live-map?'));
$blockedLayers = 0;
foreach ($slugs as $slug) { foreach ((array) $catalog->get($slug)['layers'] as $k) { if (preg_match($crimeKeys, $k) && $catalog->isSafeLayer($k)) { $blockedLayers++; } } }
$ok('crime or surveillance layers are never offered, even when a persona lists them', $blockedLayers === 0 && !$catalog->isSafeLayer('alpr-cameras'));
$ok('the seed itself lists a surveillance layer that the funnel filtered out', in_array('alpr-cameras', array_merge(...array_map(static fn ($s) => (array) $catalog->get($s)['layers'], $slugs)), TRUE));

echo "# Resend config and dry-run default\n";
foreach ([[], ['GS_RESEND_DRY_RUN' => ''], ['GS_RESEND_DRY_RUN' => '1'], ['GS_RESEND_DRY_RUN' => 'true'], ['GS_RESEND_DRY_RUN' => 'banana'], ['GS_RESEND_DRY_RUN' => 'OFFISH']] as $env) {
  $ok('dry run stays ON for ' . json_encode($env), ResendConfig::fromEnv($env + ['RESEND_API_KEY' => 're_' . str_repeat('x', 30), 'RESEND_FROM_EMAIL' => 'hi@example.test'])->isDryRun() === TRUE);
}
foreach (['0', 'false', 'No', ' off '] as $off) {
  $ok('dry run turns off only for explicit ' . var_export($off, TRUE), ResendConfig::fromEnv(['GS_RESEND_DRY_RUN' => $off])->isDryRun() === FALSE);
}
$fakeKey = 're_' . bin2hex(random_bytes(12));
$cfg = ResendConfig::fromEnv(['RESEND_API_KEY' => $fakeKey, 'RESEND_FROM_EMAIL' => 'Global Status <hello@globalstatus.example>', 'GS_RESEND_DRY_RUN' => '0']);
$ok('from line accepts "Name <addr>"', $cfg->fromLine() === 'Global Status <hello@globalstatus.example>' && $cfg->canSendLive());
$ok('bare address gets the Global Status name', ResendConfig::fromEnv(['RESEND_FROM_EMAIL' => 'hello@globalstatus.example'])->fromLine() === 'Global Status <hello@globalstatus.example>');
$ok('missing or bad from address is empty', ResendConfig::fromEnv([])->fromLine() === '' && ResendConfig::fromEnv(['RESEND_FROM_EMAIL' => 'nope'])->fromLine() === '');
$dump = json_encode($cfg->describe()) . print_r($cfg, TRUE) . var_export($cfg->describe(), TRUE);
ob_start(); var_dump($cfg); $dump .= ob_get_clean();
$ok('the key never shows in describe, print_r or var_dump', !str_contains($dump, $fakeKey) && !str_contains($dump, substr($fakeKey, 3)));
$ok('live sending needs the key and the from address', !ResendConfig::fromEnv(['GS_RESEND_DRY_RUN' => '0', 'RESEND_FROM_EMAIL' => 'a@b.co'])->canSendLive() && !ResendConfig::fromEnv(['GS_RESEND_DRY_RUN' => '0', 'RESEND_API_KEY' => $fakeKey])->canSendLive());

echo "# payload builder\n";
$m1 = $composer->compose(1, ['persona_slug' => 'storm-spotter'], $settings, $urls);
$pl = ResendPayloadBuilder::build('Global Status <hello@globalstatus.example>', 'ham@example.com', $m1, 1, 'storm-spotter', 7);
$ok('payload has from, to, subject, text, html', $pl['from'] === 'Global Status <hello@globalstatus.example>' && $pl['to'] === ['ham@example.com'] && $pl['subject'] === $m1['subject'] && $pl['text'] !== '' && $pl['html'] !== '');
$ok('payload tags are Resend-safe and the unsubscribe header is set', $pl['tags'] === [['name' => 'gs_funnel_step', 'value' => '1'], ['name' => 'gs_persona', 'value' => 'storm-spotter']] && $pl['headers']['List-Unsubscribe'] === '<' . $urls['unsubscribe'] . '>');
$ok('idempotency key is stable per lead and step', ResendPayloadBuilder::idempotencyKey(7, 2) === 'gs-funnel-welcome-7-2' && ResendPayloadBuilder::idempotencyKey(7, 2) !== ResendPayloadBuilder::idempotencyKey(7, 3));
$line = ResendSender::logLine($pl);
$ok('log line masks the recipient and scrubs the unsubscribe token', !str_contains($line, 'ham@example.com') && str_contains($line, 'h***@example.com') && !str_contains($line, '0123456789abcdef0123456789abcdef'));

echo "# processor: dry run sends nothing, ever\n";
$liveCalls = 0;
$boom = static function (array $payload, string $key) use (&$liveCalls): array { $liveCalls++; throw new \LogicException('LIVE SEND ATTEMPTED IN DRY RUN'); };
$log = new MemLog();
$dryCfg = ResendConfig::fromEnv(['RESEND_API_KEY' => $fakeKey, 'RESEND_FROM_EMAIL' => 'hello@globalstatus.example']);
$sender = new ResendSender($dryCfg, $log, NULL, $boom);
$repo = new MemRepo(); $crm = new FakeCrm();
$proc = new WelcomeProcessor($repo, $crm, $composer, $sender, $log, static fn () => $settings, static fn () => $urls);
$svc = new LeadService($repo, $crm, new MemLimiter(), $catalog);
$r = $svc->capture(['email' => 'dry@example.com', 'consent' => '1', 'persona_slug' => 'otr-trucker', 'source_path' => '/l/for-otr-trucker'], 'h:a', $t0);
$ok('sign-up queues the lead', $r['lead_id'] === 1);
$ok('step 1 is logged straight away (dry_run)', $proc->processLead(1, $t0) === 'dry_run');
$ok('step 1 is not logged twice', $proc->processLead(1, $t0 + 60) === 'skipped');
$nothingNew = static fn (array $c): bool => !isset($c['dry_run']) && !isset($c['sent']);
$ok('day 1: nothing new is previewed', $nothingNew($proc->processDue($t0 + 86400)));
$ok('day 2: email 2 is previewed', $proc->processDue($t0 + 2 * 86400) === ['dry_run' => 1]);
$ok('day 4: nothing new is previewed', $nothingNew($proc->processDue($t0 + 4 * 86400)));
$ok('day 5: email 3 is previewed', $proc->processDue($t0 + 5 * 86400) === ['dry_run' => 1]);
$ok('after email 3 the lead is left alone', $proc->processDue($t0 + 30 * 86400) === [] && $repo->dueIds($t0 + 30 * 86400, 10, TRUE) === []);
$ok('ZERO sends: the live transport was never called', $liveCalls === 0);
$ok('real state did not move, so turning dry run off later still sends everything', $repo->rows[1]['welcome_step'] === 0 && $repo->rows[1]['status'] === 'active' && $repo->rows[1]['dry_run_step'] === 3);
$dryLines = array_values(array_filter($log->lines, static fn ($l) => str_contains($l, 'DRY RUN, nothing sent')));
$ok('three dry-run log lines, one per email', count($dryLines) === 3);
$joined = implode("\n", $log->lines);
$ok('logs hold no raw address and no key', !str_contains($joined, 'dry@example.com') && !str_contains($joined, $fakeKey) && str_contains($joined, 'd***@example.com'));
$ok('log subjects are the three subjects', str_contains($dryLines[0], 'Welcome to Global Status') && str_contains($dryLines[1], 'Run a disaster') && str_contains($dryLines[2], 'Go ad-free with Member'));
$ok('dry-run payloads carry persona-matched tags', str_contains($dryLines[0], '"gs_persona","value":"otr-trucker"') || str_contains($dryLines[0], 'otr-trucker'));

echo "# processor: dry run off but Resend not configured\n";
$log2 = new MemLog(); $calls2 = 0;
$s2 = new ResendSender(ResendConfig::fromEnv(['GS_RESEND_DRY_RUN' => '0']), $log2, NULL, static function () use (&$calls2): array { $calls2++; return ['id' => 'x']; });
$repo3 = new MemRepo(); $repo3->insert(['email' => 'q@example.com', 'persona_slug' => '', 'source_path' => '', 'utm_source' => '', 'utm_medium' => '', 'utm_campaign' => '', 'consented_at' => $t0, 'created' => $t0, 'welcome_step' => 0, 'next_send_at' => $t0, 'attempts' => 0, 'dry_run_step' => 0, 'crm_nid' => 101, 'status' => 'active']);
$p3 = new WelcomeProcessor($repo3, new FakeCrm(), $composer, $s2, $log2, static fn () => $settings, static fn () => $urls);
$ok('no key: the lead stays queued, nothing is sent', $p3->processDue($t0) === ['disabled' => 1] && $calls2 === 0 && $repo3->rows[1]['welcome_step'] === 0 && $repo3->rows[1]['next_send_at'] === $t0);
$ok('a warning explains why', count(array_filter($log2->lines, static fn ($l) => str_starts_with($l, 'warning:') && str_contains($l, 'not ready'))) === 1);

echo "# processor: sequencing with a stub transport (no network; stub only)\n";
$log3 = new MemLog(); $sent = [];
$stub = static function (array $payload, string $key) use (&$sent): array { $sent[] = [$payload, $key]; return ['id' => 'stub_' . count($sent)]; };
$liveCfg = ResendConfig::fromEnv(['RESEND_API_KEY' => $fakeKey, 'RESEND_FROM_EMAIL' => 'hello@globalstatus.example', 'GS_RESEND_DRY_RUN' => '0']);
$repo4 = new MemRepo(); $crm4 = new FakeCrm();
$p4 = new WelcomeProcessor($repo4, $crm4, $composer, new ResendSender($liveCfg, $log3, NULL, $stub), $log3, static fn () => $settings, static fn () => $urls);
$svc4 = new LeadService($repo4, $crm4, new MemLimiter(), $catalog);
$svc4->capture(['email' => 'seq@example.com', 'consent' => '1', 'persona_slug' => 'storm-spotter', 'source_path' => '/l/for-storm-spotter'], 'h:s', $t0);
$ok('email 1 goes out immediately', $p4->processLead(1, $t0) === 'sent' && count($sent) === 1 && $sent[0][1] === 'gs-funnel-welcome-1-1');
$ok('email 1 payload is addressed to the lead from the env sender', $sent[0][0]['to'] === ['seq@example.com'] && $sent[0][0]['from'] === 'Global Status <hello@globalstatus.example>');
$ok('step is 1, email 2 due on day 2', $repo4->rows[1]['welcome_step'] === 1 && $repo4->rows[1]['next_send_at'] === $t0 + 2 * 86400);
$ok('nothing at day 1', $p4->processDue($t0 + 86400) === [] && count($sent) === 1);
$ok('email 2 at day 2', $p4->processDue($t0 + 2 * 86400) === ['sent' => 1] && count($sent) === 2 && $sent[1][1] === 'gs-funnel-welcome-1-2');
$ok('email 3 due on day 5', $repo4->rows[1]['next_send_at'] === $t0 + 5 * 86400);
$ok('email 3 at day 5, then the lead is done', $p4->processDue($t0 + 5 * 86400) === ['sent' => 1] && count($sent) === 3 && $repo4->rows[1]['status'] === 'done' && $repo4->rows[1]['next_send_at'] === NULL);
$ok('no fourth email', $p4->processDue($t0 + 90 * 86400) === [] && count($sent) === 3);
$ok('a double claim sends once', (function () use ($p4, $repo4, $t0) { return $p4->processLead(1, $t0 + 99 * 86400) === 'skipped'; })());
$late = new MemRepo(); $late->insert(['email' => 'late@example.com', 'persona_slug' => 'ham-operator', 'source_path' => '', 'utm_source' => '', 'utm_medium' => '', 'utm_campaign' => '', 'consented_at' => $t0, 'created' => $t0, 'welcome_step' => 0, 'next_send_at' => $t0, 'attempts' => 0, 'dry_run_step' => 3, 'crm_nid' => 101, 'status' => 'active']);
$sent = [];
$pl2 = new WelcomeProcessor($late, new FakeCrm(), $composer, new ResendSender($liveCfg, new MemLog(), NULL, $stub), new MemLog(), static fn () => $settings, static fn () => $urls);
$pl2->processLead(1, $t0 + 10 * 86400);
$ok('catching up after dry run: email 2 waits at least 24 hours after email 1', $late->rows[1]['next_send_at'] === $t0 + 10 * 86400 + 86400 && count($sent) === 1);
$crm5 = new FakeCrm(); $crm5->unsub[101] = TRUE; $repo5 = new MemRepo(); $sent = [];
$repo5->insert(['email' => 'u@example.com', 'persona_slug' => '', 'source_path' => '', 'utm_source' => '', 'utm_medium' => '', 'utm_campaign' => '', 'consented_at' => $t0, 'created' => $t0, 'welcome_step' => 1, 'next_send_at' => $t0, 'attempts' => 0, 'dry_run_step' => 0, 'crm_nid' => 101, 'status' => 'active']);
$p5 = new WelcomeProcessor($repo5, $crm5, $composer, new ResendSender($liveCfg, new MemLog(), NULL, $stub), new MemLog(), static fn () => $settings, static fn () => $urls);
$ok('an unsubscribe stops the sequence', $p5->processLead(1, $t0 + 3 * 86400) === 'skipped' && $sent === [] && $repo5->rows[1]['status'] === 'unsubscribed');
$fail = static function (): array { return ['_error' => 'resend_down']; };
$repo6 = new MemRepo(); $sent = [];
$repo6->insert(['email' => 'f@example.com', 'persona_slug' => '', 'source_path' => '', 'utm_source' => '', 'utm_medium' => '', 'utm_campaign' => '', 'consented_at' => $t0, 'created' => $t0, 'welcome_step' => 0, 'next_send_at' => $t0, 'attempts' => 0, 'dry_run_step' => 0, 'crm_nid' => 101, 'status' => 'active']);
$p6 = new WelcomeProcessor($repo6, new FakeCrm(), $composer, new ResendSender($liveCfg, new MemLog(), NULL, $fail), new MemLog(), static fn () => array_replace_recursive($settings, ['max_attempts' => 2]), static fn () => $urls);
$a = $p6->processLead(1, $t0); $b = $repo6->rows[1]['next_send_at'];
$ok('a failed send backs off and keeps the step', $a === 'failed' && $repo6->rows[1]['welcome_step'] === 0 && $repo6->rows[1]['attempts'] === 1 && $b > $t0);
$p6->processLead(1, $b);
$ok('after max attempts the lead is marked failed', $repo6->rows[1]['status'] === 'failed' && $repo6->rows[1]['next_send_at'] === NULL);

echo "# quiet hours\n";
$night = 1_800_000_000; // 02:00 America/Chicago
$ok('default zone is America/Chicago', \Drupal\gs_funnel\Mail\QuietHours::timezone('') === 'America/Chicago');
$ok('2 AM Chicago is quiet', \Drupal\gs_funnel\Mail\QuietHours::isQuiet($night, ''));
$ok('3 PM Chicago is open', !\Drupal\gs_funnel\Mail\QuietHours::isQuiet($t0, 'America/Chicago'));
$ok('quiet hours end at 8 AM Chicago', \Drupal\gs_funnel\Mail\QuietHours::nextOpen($night, 'America/Chicago') === $night + 6 * 3600);
$repoNight = new MemRepo();
$repoNight->insert(['email' => 'night@example.com', 'persona_slug' => '', 'list' => 'globalstatus', 'source_path' => '', 'utm_source' => '', 'utm_medium' => '', 'utm_campaign' => '', 'consented_at' => $night, 'created' => $night, 'welcome_step' => 0, 'next_send_at' => $night, 'attempts' => 0, 'dry_run_step' => 0, 'crm_nid' => 101, 'timezone' => 'America/Chicago', 'status' => 'active']);
$pNight = new WelcomeProcessor($repoNight, new FakeCrm(), $composer, $sender, $log, static fn () => $settings, static fn () => $urls);
$ok('welcome email waits during quiet hours', $pNight->processLead(1, $night) === 'skipped' && $repoNight->rows[1]['welcome_step'] === 0);
$qeLead = LeadValidator::validate(['email' => 'qe@example.com', 'consent' => '1', 'list' => 'quietearth', 'timezone' => 'America/Denver'], $slugs);
$ok('QuietEarth signup keeps its list and time zone', $qeLead['ok'] && $qeLead['lead']['list'] === 'quietearth' && $qeLead['lead']['timezone'] === 'America/Denver');

echo "# repo hygiene\n";
$files = new RecursiveIteratorIterator(new RecursiveDirectoryIterator($mods . '/gs_funnel', FilesystemIterator::SKIP_DOTS));
$bad = [];
foreach ($files as $f) {
  if (!$f->isFile() || !preg_match('/\.(php|yml|twig|js|css|install)$/', $f->getFilename())) { continue; }
  $text = strtolower((string) file_get_contents($f->getPathname()));
  if (str_contains($text, $forbidden)) { $bad[] = 'forbidden word: ' . $f->getFilename(); }
  if (preg_match('/re_[A-Za-z0-9]{20,}|sk_(live|test)_|api[_-]?key\s*[:=]\s*[\'"][A-Za-z0-9]{16,}/', (string) file_get_contents($f->getPathname()))) { $bad[] = 'secret-looking text: ' . $f->getFilename(); }
}
$ok('no forbidden word and no key-looking text in gs_funnel', $bad === [], implode('; ', $bad));

echo "\n1.." . $count . "\n";
echo $fails === 0 ? "ALL $count PASSED\n" : "$fails FAILED of $count\n";
exit($fails === 0 ? 0 : 1);

}
