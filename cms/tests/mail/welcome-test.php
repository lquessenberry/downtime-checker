<?php

/**
 * @file
 * CMS admin welcome mail: placeholder previews, greeting, stubbed send, login URL shape.
 *
 * Run from cms/ on a test install: vendor/bin/drush php:script tests/mail/welcome-test.php
 * Never prints a one-time login URL.
 */

declare(strict_types=1);

use Drupal\Core\Session\AnonymousUserSession;
use Drupal\gs_core\Mail\ResendMailer;
use Drupal\gs_core\Mail\WelcomeMail;
use Drupal\gs_core\Mail\WelcomeSender;
use Drupal\user\Entity\Role;
use Drupal\user\Entity\User;

$fails = 0;
$count = 0;
$ok = static function (string $name, bool $pass, string $detail = '') use (&$fails, &$count): void {
  $count++;
  echo ($pass ? 'ok' : 'not ok') . " $count - $name" . ($pass || $detail === '' ? '' : "\n#   $detail") . "\n";
  if (!$pass) {
    $fails++;
  }
};

$mail = new WelcomeMail();
$preview = $mail->render('Will', WelcomeMail::PLACEHOLDER);
$ok('Subject is the welcome subject', $preview['subject'] === WelcomeMail::SUBJECT);
$ok('Dry-run text has the placeholder', str_contains($preview['text'], WelcomeMail::PLACEHOLDER));
$ok('Dry-run HTML has the placeholder', str_contains($preview['html'], WelcomeMail::PLACEHOLDER));
$ok('Dry-run text does not contain a reset path', !str_contains($preview['text'], 'user/reset') && !str_contains($preview['html'], 'user/reset'));
$ok('Body is in a Global Status voice and names the CMS areas', str_contains($preview['text'], 'A Drupal administrator account is ready for you') && !str_contains($preview['text'], 'Lee here') && str_ends_with(rtrim($preview['text']), 'Global Status') && str_contains($preview['html'], 'Global Status') && !str_contains($preview['html'], 'Lee here') && str_contains($preview['text'], 'layers and categories') && str_contains($preview['text'], 'Nuke Simulator catalog') && str_contains($preview['text'], 'licences') && str_contains($preview['text'], 'CRM'));
$ok('Body explains how to start tours', str_contains($preview['text'], 'Start tour') && str_contains($preview['text'], 'Alt+T') && str_contains($preview['text'], '?tour=1'));
$ok('Body lists the first and last recommended tours', str_contains($preview['text'], 'Admin dashboard and toolbar') && str_contains($preview['text'], 'Reports'));
$ok('Body links the walkthrough docs', str_contains($preview['text'], WelcomeMail::WALKTHROUGH) && str_contains($preview['html'], WelcomeMail::WALKTHROUGH));
$ok('Greeting uses the given name', str_starts_with($preview['text'], "Hi Will,") && str_contains($preview['html'], 'Hi Will,'));

$config = \Drupal::configFactory();
$logger = \Drupal::logger('gs_core');
$calls = [];
$transport = static function (array $payload) use (&$calls): array {
  $calls[] = $payload;
  return ['id' => 're_welcome_test_1'];
};
$resend = new ResendMailer($config, $logger, NULL, 're_test_1234567890abcd', $transport);
$sender = new WelcomeSender($resend, $mail);

$fake_user = User::create([
  'name' => 'willcasey_test_' . uniqid(),
  'mail' => 'will.c.casey.test@example-x.org',
  'status' => 0,
]);
$fake_user->save();
$ok('Greeting defaults to Will from will.c.casey… email', $sender->greetingName($fake_user) === 'Will');
$ok('Greeting override wins', $sender->greetingName($fake_user, 'William') === 'William');

$lee_user = User::create([
  'name' => 'lquessenberry_test_' . uniqid(),
  'mail' => 'someone.local-part@example-x.org',
  'status' => 0,
]);
$lee_user->save();
$ok('Greeting override can be a first name such as Lee', $sender->greetingName($lee_user, 'Lee') === 'Lee');
$single = User::create([
  'name' => 'singlelocal_test_' . uniqid(),
  'mail' => 'singlelocalpart@example-x.org',
  'status' => 0,
]);
$single->save();
$ok('A single-token email local part is not treated as a given name', $sender->greetingName($single) !== 'Singlelocalpart');
$lee_preview = $mail->render('Lee', WelcomeMail::PLACEHOLDER);
$ok('Hi Lee greeting works with the generic signature', str_starts_with($lee_preview['text'], "Hi Lee,") && str_contains($lee_preview['html'], 'Hi Lee,') && str_contains($lee_preview['text'], 'Global Status') && !str_contains($lee_preview['text'], 'Lee here'));

$dir = sys_get_temp_dir() . '/gs-welcome-' . uniqid();
$sender->writePreview($dir . '/preview', $sender->render($fake_user, WelcomeMail::PLACEHOLDER));
$txt = file_get_contents($dir . '/preview.txt');
$html = file_get_contents($dir . '/preview.html');
$ok('writePreview writes txt and html with the placeholder', is_string($txt) && is_string($html) && str_contains($txt, WelcomeMail::PLACEHOLDER) && str_contains($html, WelcomeMail::PLACEHOLDER));
$ok('writePreview files have no reset path', !str_contains((string) $txt, 'user/reset') && !str_contains((string) $html, 'user/reset'));
array_map('unlink', glob($dir . '/*') ?: []);
@rmdir($dir);

$login = $sender->oneTimeLoginUrl($fake_user);
$dest = rawurlencode('/admin?tour=1');
$ok('one-time login URL uses /login and the tour destination', str_contains($login, '/user/reset/' . $fake_user->id() . '/') && str_contains($login, '/login?destination=') && str_contains($login, $dest) && !str_contains($login, '/login?destination=/admin?tour=1'));
// Do not print $login.

$sent_msg = $sender->render($fake_user, $login);
$ok('Send-time render replaces the placeholder with the login URL', !str_contains($sent_msg['text'], WelcomeMail::PLACEHOLDER) && str_contains($sent_msg['text'], $login) && str_contains($sent_msg['html'], htmlspecialchars($login, ENT_QUOTES | ENT_HTML5, 'UTF-8')));

$sent = $sender->send($fake_user, $login);
$ok('Stubbed welcome send returns an id', $sent['status'] === 'sent' && $sent['id'] === 're_welcome_test_1');
$ok('Stubbed payload is from the default Global Status address and includes HTML', isset($calls[0]['from'], $calls[0]['to'], $calls[0]['subject'], $calls[0]['text'], $calls[0]['html']) && $calls[0]['to'] === ['will.c.casey.test@example-x.org'] && str_contains((string) $calls[0]['from'], 'noreply@globalstatus.app') && $calls[0]['subject'] === WelcomeMail::SUBJECT);
$ok('Stubbed payload does not include the API key header', !isset($calls[0]['Authorization']));

$role = Role::load('administrator');
$ok('Administrator role is installed from gs_core config and is_admin', $role && $role->isAdmin() && $role->label() === 'Administrator');

$fake_user->delete();
$lee_user->delete();
$single->delete();

// Anonymous visitors still cannot open mail settings (unchanged).
$k = \Drupal::service('http_kernel');
$switcher = \Drupal::service('account_switcher');
$switcher->switchTo(new AnonymousUserSession());
$c = $k->handle(\Symfony\Component\HttpFoundation\Request::create('/admin/config/services/gs-mail', 'GET'))->getStatusCode();
$ok('Mail settings stay closed to anonymous users', $c === 403, (string) $c);
$switcher->switchBack();

echo "$count tests, $fails failed\n";
if ($fails) {
  throw new \RuntimeException("$fails welcome test(s) failed");
}
