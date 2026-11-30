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

// Core and module mail go through Resend (system.mail), site mail, no core "activated" mail.
\Drupal::moduleHandler()->loadInclude('gs_core', 'install');
$ok('site mail is noreply@globalstatus.app', \Drupal::config('system.site')->get('mail') === 'noreply@globalstatus.app', (string) \Drupal::config('system.site')->get('mail'));
$ok('system.mail default is gs_resend', \Drupal::config('system.mail')->get('interface.default') === 'gs_resend');
$ok('core account-activated mail is off', \Drupal::config('user.settings')->get('notify.status_activated') === FALSE);
$ok('mail defaults are idempotent', gs_core_apply_mail_defaults(TRUE) === 'Mail already set.');
$pm = \Drupal::service('plugin.manager.mail');
$ok('user password reset mail uses the Resend plugin', $pm->getInstance(['module' => 'user', 'key' => 'password_reset']) instanceof \Drupal\gs_core\Plugin\Mail\ResendMail);
$sent = [];
$stubMailer = new ResendMailer($config, $logger, NULL, 're_test_key_1234567890', static function (array $p) use (&$sent): array {
  $sent[] = $p;
  return ['id' => 're_core_1'];
});
$plugin = new \Drupal\gs_core\Plugin\Mail\ResendMail($stubMailer);
$msg = $plugin->format(['to' => 'Lee <lquessenberry@gmail.com>', 'subject' => 'Reset', 'body' => ['<p>Hello <b>there</b></p>', 'Line two'], 'headers' => ['Reply-to' => 'help@globalstatus.app'], 'reply-to' => 'help@globalstatus.app']);
$ok('format turns HTML body parts into plain text', !str_contains($msg['body'], '<p>') && str_contains($msg['body'], 'Line two'));
$ok('plugin sends through Resend and reports success', $plugin->mail($msg) === TRUE && count($sent) === 1);
$ok('recipient is unwrapped from "Name <addr>"', ($sent[0]['to'] ?? []) === ['lquessenberry@gmail.com'], json_encode($sent[0]['to'] ?? NULL));
$ok('reply-to is passed on', ($sent[0]['reply_to'] ?? '') === 'help@globalstatus.app');
$ok('from line is the Global Status sender', str_contains((string) ($sent[0]['from'] ?? ''), 'noreply@globalstatus.app'));
$off = new \Drupal\gs_core\Plugin\Mail\ResendMail(new ResendMailer($config, $logger, NULL, ''));
$ok('without a key the plugin reports failure instead of using sendmail', $off->mail(['to' => 'x@example-x.org', 'subject' => 'S', 'body' => 'B']) === FALSE);
$acct = User::create(['name' => 'mailtest-' . bin2hex(random_bytes(3)), 'mail' => 'mailtest@example-x.org', 'status' => 0]);
$acct->save();
$ok('activating an account sends no core mail', _user_mail_notify('status_activated', $acct) === NULL);
$acct->delete();

// update.settings / uid 1 example.com leftovers, branded core templates.
gs_core_apply_mail_hygiene();
$notify = \Drupal::config('update.settings')->get('notification.emails') ?? [];
$bad_notify = array_filter(is_array($notify) ? $notify : [], static fn ($e) => is_string($e) && preg_match('/@example\.(com|org|net)$/i', $e));
$ok('update notification emails have no example.com address', $bad_notify === [], json_encode($notify));
$uid1 = User::load(1);
$ok('uid 1 is not on an example.com address', $uid1 && !preg_match('/@example\.(com|org|net)$/i', (string) $uid1->getEmail()), $uid1 ? (string) $uid1->getEmail() : 'missing');
$reset = (string) \Drupal::config('user.mail')->get('password_reset.body');
$ok('password reset template is branded Global Status and keeps the login token', str_contains($reset, 'Global Status') && str_contains($reset, '[user:one-time-login-url]') && str_contains($reset, 'Hi [user:display-name]'));
$blocked = (string) \Drupal::config('user.mail')->get('status_blocked.body');
$canceled = (string) \Drupal::config('user.mail')->get('cancel_confirm.body');
$created = (string) \Drupal::config('user.mail')->get('register_admin_created.body');
$ok('blocked, cancel and admin-created templates are branded Global Status', str_contains($blocked, 'Global Status') && str_contains($canceled, 'Global Status') && str_contains($created, 'Global Status') && str_contains($created, '[user:one-time-login-url]'));
$ok('mail hygiene is idempotent', gs_core_apply_mail_hygiene() === 'Mail hygiene already set.');

echo "$count tests, $fails failed\n";
if ($fails) {
  throw new \RuntimeException("$fails mail test(s) failed");
}
