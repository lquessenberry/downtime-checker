<?php

/**
 * @file
 * Resend mail transport: disabled without a key, stubbed sends, settings form.
 *
 * Run from cms/ on a test install: vendor/bin/drush php:script tests/mail/mail-test.php
 */

declare(strict_types=1);

use Drupal\Core\Session\AnonymousUserSession;
use Drupal\gs_core\Mail\ResendMailer;
use Drupal\user\Entity\User;
use Symfony\Component\HttpFoundation\Request;

$fails = 0;
$count = 0;
$ok = static function (string $name, bool $pass, string $detail = '') use (&$fails, &$count): void {
  $count++;
  echo ($pass ? 'ok' : 'not ok') . " $count - $name" . ($pass || $detail === '' ? '' : "\n#   $detail") . "\n";
  if (!$pass) {
    $fails++;
  }
};

$config = \Drupal::configFactory();
$logger = \Drupal::logger('gs_core');
$disabled = new ResendMailer($config, $logger, NULL, '');
$ok('Resend without a key is disabled', !$disabled->isConfigured() && $disabled->modeLabel() === 'disabled');
$r = $disabled->send('dev@example-x.org', 'Hello', 'Body text');
$ok('Send without a key is disabled and is not handed to Resend', $r['status'] === 'disabled' && $r['error'] === 'not_configured' && $r['id'] === '');
$ok('Invalid recipients are refused', $disabled->send('not-an-email', 'Hello', 'Body')['status'] === 'failed');
$ok('Empty subject or body is refused', $disabled->send('dev@example-x.org', '', 'Body')['status'] === 'failed');
$ok('Default from-line uses Global Status and noreply@globalstatus.app', str_contains($disabled->fromLine(), 'Global Status') && str_contains($disabled->fromLine(), 'noreply@globalstatus.app'));

$calls = [];
$transport = static function (array $payload) use (&$calls): array {
  $calls[] = $payload;
  return ['id' => 're_test_msg_1'];
};
$ready = new ResendMailer($config, $logger, NULL, 're_test_1234567890abcd', $transport);
$ok('A re_ test key configures the mailer', $ready->isConfigured() && $ready->modeLabel() === 'ready');
$sent = $ready->send('robin@example-x.org', 'Your subscription is active (test)', 'Plan: Supporter (test)');
$ok('Stubbed Resend send returns an id', $sent['status'] === 'sent' && $sent['id'] === 're_test_msg_1');
$ok('Stubbed payload has from, to, subject and text only (no key)', isset($calls[0]['from'], $calls[0]['to'], $calls[0]['subject'], $calls[0]['text']) && !isset($calls[0]['Authorization']) && $calls[0]['to'] === ['robin@example-x.org']);

$k = \Drupal::service('http_kernel');
$get = static function (string $path) use ($k) {
  $r = $k->handle(Request::create($path, 'GET'));
  return [$r->getStatusCode(), (string) $r->getContent()];
};
$switcher = \Drupal::service('account_switcher');
$switcher->switchTo(new AnonymousUserSession());
[$c] = $get('/admin/config/services/gs-mail');
$ok('Mail settings are not public', $c === 403, (string) $c);
$switcher->switchBack();
$admin = User::load(1);
if ($admin) {
  $switcher->switchTo($admin);
  [$c, $html] = $get('/admin/config/services/gs-mail');
  $ok('Site admins open Mail (Resend) settings', $c === 200 && str_contains($html, 'RESEND_API_KEY') && str_contains($html, 'not set') && str_contains($html, 'From email'), (string) $c);
  $switcher->switchBack();
}
else {
  $ok('Site admins open Mail (Resend) settings (no uid 1)', FALSE);
}

echo "$count tests, $fails failed\n";
if ($fails) {
  throw new \RuntimeException("$fails mail test(s) failed");
}
