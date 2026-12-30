<?php

/**
 * @file
 * gs_preview: tokens, preview API, CORS, caching, drafts, save counter.
 *
 * Run from cms/ on a throwaway site: vendor/bin/drush php:script tests/preview/preview-test.php
 */

declare(strict_types=1);

use Drupal\node\Entity\Node;
use Drupal\user\Entity\Role;
use Drupal\user\Entity\User;
use Symfony\Component\HttpFoundation\Request;

$fails = 0;
$count = 0;
$check = function (string $name, bool $ok, string $detail = '') use (&$fails, &$count): void {
  $count++;
  echo ($ok ? 'ok' : 'not ok') . " $count - $name" . ($ok || $detail === '' ? '' : "  # $detail") . "\n";
  if (!$ok) {
    $fails++;
  }
};

$tokens = \Drupal::service('gs_preview.token');
$ctx = \Drupal::service('gs_preview.context');
$kernel = \Drupal::service('http_kernel');
$appOrigin = $ctx->appOrigin();
$flood = \Drupal::service('flood');
$flood->clearByPrefix('gs_preview.bad_token', '127.0.0.1');

// Editors: one with the permission, one without.
$role = Role::load('gs_preview_test') ?: Role::create(['id' => 'gs_preview_test', 'label' => 'Preview test']);
$role->grantPermission('use gs app preview');
$role->grantPermission('access content');
$role->save();
$name = 'preview_editor_' . bin2hex(random_bytes(3));
$editor = User::create(['name' => $name, 'mail' => $name . '@example.invalid', 'status' => 1, 'roles' => ['gs_preview_test']]);
$editor->save();
$plain = User::create(['name' => $name . '_x', 'mail' => $name . '_x@example.invalid', 'status' => 1]);
$plain->save();

// ---------------------------------------------------------------- tokens
$t = $tokens->issue($editor);
$check('token has the gsp1 prefix and three parts', str_starts_with($t['token'], 'gsp1.') && count(explode('.', $t['token'])) === 3);
$check('token lives 15 minutes by default', $t['ttl'] === 900 && $t['expires'] - time() <= 900 && $t['expires'] - time() >= 898);
$v = $tokens->verify($t['token']);
$check('valid token verifies for the editor', $v['ok'] === TRUE && $v['uid'] === (int) $editor->id());
$parts = explode('.', $t['token']);
$forged = $parts[0] . '.' . rtrim(strtr(base64_encode(json_encode(['v' => 1, 's' => 'app-preview', 'u' => 1, 'i' => time(), 'e' => time() + 900, 'n' => 'x'])), '+/', '-_'), '=') . '.' . $parts[2];
$check('payload swap (uid 1) fails the signature', $tokens->verify($forged)['error'] === 'signature');
$check('truncated signature fails', $tokens->verify(substr($t['token'], 0, -2))['ok'] === FALSE);
$check('garbage is malformed', $tokens->verify('hello')['error'] === 'malformed');
$check('oversized token is malformed', $tokens->verify(str_repeat('a', 2000))['error'] === 'malformed');
$old = $tokens->issue($editor, 60, time() - 61);
$check('expired token is refused', $tokens->verify($old['token'])['error'] === 'expired');
$check('token at exactly its expiry is refused', $tokens->verify($t['token'], $t['expires'])['error'] === 'expired');
$check('token for a user without the permission is refused', $tokens->verify($tokens->issue($plain)['token'])['error'] === 'account');
$notify = \Drupal::configFactory()->getEditable('user.settings');
$notifyWas = [$notify->get('notify.status_blocked'), $notify->get('notify.status_activated')];
$notify->set('notify.status_blocked', FALSE)->set('notify.status_activated', FALSE)->save();
$editor->block()->save();
$check('blocked editor: token stops working at once', $tokens->verify($t['token'])['error'] === 'account');
$editor->activate()->save();
$check('re-activated editor: token works again', $tokens->verify($t['token'])['ok'] === TRUE);
$notify->set('notify.status_blocked', $notifyWas[0])->set('notify.status_activated', $notifyWas[1])->save();

// ---------------------------------------------------------------- HTTP
$post = function (string $path, string $body, ?string $origin) use ($kernel) {
  $r = Request::create($path, 'POST', [], [], [], ['CONTENT_TYPE' => 'text/plain', 'REMOTE_ADDR' => '127.0.0.1'], $body);
  if ($origin !== NULL) {
    $r->headers->set('Origin', $origin);
  }
  $res = $kernel->handle($r);
  return [$res->getStatusCode(), $res->headers, json_decode((string) $res->getContent(), TRUE), (string) $res->getContent()];
};

[$code, $h, $j, $raw] = $post('/gs/preview/v1/snapshot', $t['token'], $appOrigin);
$check('snapshot 200 from the app origin', $code === 200, "got $code");
$check('snapshot: Cache-Control no-store', str_contains((string) $h->get('Cache-Control'), 'no-store'));
$check('snapshot: no ETag', !$h->has('ETag'));
$check('snapshot: CORS allows only the app origin', $h->get('Access-Control-Allow-Origin') === $appOrigin);
$check('snapshot: no credentials over CORS', !$h->has('Access-Control-Allow-Credentials'));
$check('snapshot: the six app files', is_array($j['files'] ?? NULL) && array_keys($j['files']) === ['registry', 'layers', 'groups', 'runtime', 'i18n.en', 'acknowledgement'], json_encode(array_keys($j['files'] ?? [])));
$check('snapshot: token not echoed back', !str_contains($raw, $t['token']));
foreach (['field_secret_ref', 'secret_ref', 'field_notes', 'request_budget', 'mail', 'pass', 'drupal_internal__'] as $needle) {
  $check("snapshot: no '$needle'", !str_contains($raw, '"' . $needle));
}

// Private bundles never appear (CRM contact titles, ticket titles).
$secret = 'PRIVATE-' . bin2hex(random_bytes(4));
$types = \Drupal::entityTypeManager()->getStorage('node_type')->loadMultiple();
$private = NULL;
foreach (['gs_contact', 'gs_ticket', 'gs_organization'] as $b) {
  if (isset($types[$b])) {
    $private = Node::create(['type' => $b, 'title' => $secret, 'status' => 0, 'uid' => 1]);
    $private->save();
    break;
  }
}
[, , , $raw] = $post('/gs/preview/v1/snapshot', $t['token'], $appOrigin);
$check('snapshot: private bundle content never included', $private === NULL || !str_contains($raw, $secret));

// Drafts: an unpublished layer is in the preview (drafts on) but not when drafts are off.
$draftName = 'Draft layer ' . bin2hex(random_bytes(3));
$gids = \Drupal::entityQuery('taxonomy_term')->accessCheck(FALSE)->condition('vid', 'gs_layer_group')->range(0, 1)->execute();
$draft = Node::create(['type' => 'gs_layer', 'title' => $draftName, 'status' => 0, 'uid' => 1, 'field_machine_name' => 'preview-draft-' . bin2hex(random_bytes(3)), 'field_layer_group' => reset($gids)]);
$draft->save();
[, , $j] = $post('/gs/preview/v1/snapshot', $t['token'], $appOrigin);
$names = array_column($j['files']['layers']['items'] ?? [], 'name');
$check('drafts on: unpublished layer is previewed', in_array($draftName, $names, TRUE));
[, , $j] = $post('/gs/preview/v1/snapshot', json_encode(['token' => $t['token'], 'drafts' => FALSE]), $appOrigin);
$names = array_column($j['files']['layers']['items'] ?? [], 'name');
$check('drafts off: unpublished layer is not previewed', !in_array($draftName, $names, TRUE));
$built = \Drupal::service('gs_core.app_exporter')->build();
$check('public export never includes drafts', !in_array($draftName, array_column($built['files']['layers']['items'], 'name'), TRUE));
$check('reader is back to published-only after a preview build', \Drupal::service('gs_core.field_reader')->includesUnpublished() === FALSE);

// Save counter.
[, , $r1] = $post('/gs/preview/v1/rev', $t['token'], $appOrigin);
usleep(5000);
$draft->setTitle($draftName . ' (edited)')->save();
[, , $r2] = $post('/gs/preview/v1/rev', $t['token'], $appOrigin);
$check('rev changes when a catalog item is saved', is_int($r1['rev'] ?? NULL) && ($r2['rev'] ?? 0) > $r1['rev']);
$before = $r2['rev'];
\Drupal::configFactory()->getEditable('gs_core.settings')->set('export.debounce_seconds', \Drupal::config('gs_core.settings')->get('export.debounce_seconds'))->save();
[, , $r3] = $post('/gs/preview/v1/rev', $t['token'], $appOrigin);
$check('rev changes when app config is saved', ($r3['rev'] ?? 0) > $before);

// Refusals.
[$code, $h] = $post('/gs/preview/v1/snapshot', $t['token'], 'https://evil.example');
$check('other origin: 403 and no CORS header', $code === 403 && !$h->has('Access-Control-Allow-Origin'), "got $code");
[$code] = $post('/gs/preview/v1/snapshot', $t['token'], NULL);
$check('no Origin header: 403', $code === 403);
[$code, , $j] = $post('/gs/preview/v1/snapshot', $old['token'], $appOrigin);
$check('expired token: 401 expired', $code === 401 && ($j['error'] ?? '') === 'expired');
[$code, , $j] = $post('/gs/preview/v1/rev', 'nope', $appOrigin);
$check('bad token on rev: 401', $code === 401);
$res = $kernel->handle(Request::create('/gs/preview/v1/snapshot', 'GET'));
$check('GET snapshot is not allowed', in_array($res->getStatusCode(), [405, 404], TRUE), (string) $res->getStatusCode());

// Public API unchanged.
$res = $kernel->handle(Request::create('/jsonapi/layer', 'POST', [], [], [], ['CONTENT_TYPE' => 'application/vnd.api+json'], '{}'));
$check('POST /jsonapi/layer still 405', $res->getStatusCode() === 405, (string) $res->getStatusCode());
$res = $kernel->handle(Request::create('/jsonapi/user/user', 'GET'));
$check('/jsonapi/user/user still 404', $res->getStatusCode() === 404, (string) $res->getStatusCode());
$res = $kernel->handle(Request::create('/admin/gs/preview', 'GET'));
$check('anonymous cannot open the App preview page', in_array($res->getStatusCode(), [403, 302], TRUE), (string) $res->getStatusCode());
$res = $kernel->handle(Request::create('/admin/gs/preview/token', 'POST'));
$check('anonymous cannot mint a token', $res->getStatusCode() !== 200 && !str_contains((string) $res->getContent(), 'gsp1.'), (string) $res->getStatusCode());

// Pane wiring.
$check('layers get the pane', $ctx->isAppBundle('node', 'gs_layer'));
$check('layer groups get the pane', $ctx->isAppBundle('taxonomy_term', 'gs_layer_group'));
$check('UI text gets the pane', $ctx->isAppBundle('node', 'gs_ui_string'));
$check('CRM contacts do not', !$ctx->isAppBundle('node', 'gs_contact'));
$check('tickets do not', !$ctx->isAppBundle('node', 'gs_ticket'));

// Clean up.
$draft->delete();
if ($private) {
  $private->delete();
}
$editor->delete();
$plain->delete();
$role->delete();
$flood->clearByPrefix('gs_preview.bad_token', '127.0.0.1');

echo $fails ? "FAIL: $fails of $count\n" : "PASS: $count checks\n";
