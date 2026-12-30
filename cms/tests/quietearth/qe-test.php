<?php

/**
 * QuietEarth stub checks. Run from cms/ on a local test site (never needs a key; mail stays dry-run):
 *   vendor/bin/drush php:script tests/quietearth/qe-test.php
 * Creates and deletes its own users (qe-t-*). Restores gs_ads.settings ads_enabled when done.
 */

declare(strict_types=1);

use Drupal\Core\Session\AnonymousUserSession;
use Drupal\gs_ads\Ads\AdProviders;
use Drupal\gs_auth\AddonDrip;
use Drupal\gs_auth\Addons;
use Drupal\gs_billing\StripeStub;
use Drupal\gs_quietearth\Controller\QuietEarthController;

$ok = 0; $bad = 0;
$check = function (string $name, bool $cond) use (&$ok, &$bad) { $cond ? $ok++ : $bad++; echo ($cond ? 'PASS ' : 'FAIL ') . $name . "\n"; };
$users = \Drupal::entityTypeManager()->getStorage('user');
$billing = \Drupal::service('gs_billing.billing');
$mk = function (string $name) use ($users) {
  foreach ($users->loadByProperties(['name' => $name]) as $u) { $u->delete(); }
  $u = $users->create(['name' => $name, 'mail' => "$name@example.invalid", 'status' => 1, 'pass' => 'x' . bin2hex(random_bytes(6))]);
  $u->save();
  return $u;
};

// Provider selection.
$check('quietearth path picks altnet', AdProviders::forPath('/quietearth')->id() === 'altnet');
$check('quietearth subpath picks altnet', AdProviders::forPath('/quietearth/x')->id() === 'altnet');
$check('lookalike path is not quietearth', AdProviders::forPath('/quietearthling')->id() === 'adsense');
$check('global status picks adsense', AdProviders::forPath('/wiki')->id() === 'adsense');

// Altnet flag.
putenv('GS_ALTNET_ADS');
$alt = new \Drupal\gs_ads\Ads\AltnetProvider();
$check('altnet off without flag', !$alt->enabled() && $alt->slotHtml('top', 728, 90) === '');
putenv('GS_ALTNET_ADS=1');
$h = $alt->slotHtml('top', 728, 90);
$check('altnet placeholder with flag', $alt->enabled() && str_contains($h, 'Ad (test placeholder)') && str_contains($h, 'width:728px;height:90px'));
$check('altnet loads no third-party script', !str_contains($h, '<script'));

// Page with ads switched ON for Global Status: still no AdSense on QuietEarth.
$cfg = \Drupal::configFactory()->getEditable('gs_ads.settings');
$was = ['ads_enabled' => $cfg->get('ads_enabled'), 'consent_mode' => $cfg->get('consent_mode'), 'allow_paths' => $cfg->get('allow_paths')];
$envWas = getenv(\Drupal\gs_ads\AdsGate::ENV_ENABLED);
putenv(\Drupal\gs_ads\AdsGate::ENV_ENABLED . '=1');
// Worst case: ads on (config and env), consent ready, and even /quietearth on the allowlist.
$cfg->set('ads_enabled', TRUE)->set('consent_mode', 'google_cmp')->set('allow_paths', array_merge((array) $was['allow_paths'], ['/quietearth', '/quietearth/*']))->save();
// Per-domain layer (gs_ads.domains): the localhost entry must be on for the AdSense control check.
$domCfg = \Drupal::configFactory()->getEditable('gs_ads.domains');
$domWas = (bool) $domCfg->get('domains.globalstatus.enabled');
$domCfg->set('domains.globalstatus.enabled', TRUE)->save();
$page = (new QuietEarthController())->home()->getContent();
$check('page has QuietEarth logo text', str_contains($page, 'Quiet<span>Earth</span>'));
$check('page credits QuietEarth.us (inspiration only)', str_contains($page, 'QuietEarth.us') && str_contains($page, 'Inspiration only'));
$check('page frames the same globe', str_contains($page, 'src="/globe?embed=1"') && str_contains($page, 'href="/globe"'));
$check('page has no AdSense even with ads on', !str_contains($page, 'googlesyndication') && !str_contains($page, 'adsbygoogle') && !str_contains($page, 'ca-pub-'));
$check('page shows altnet placeholders with flag', substr_count($page, 'Ad (test placeholder)') === 2);
$check('memorial tone line kept', str_contains($page, 'memorial tone'));
$check('no OSINT in copy', stripos($page, 'osint') === FALSE);
$hooks = \Drupal::classResolver(\Drupal\gs_ads\Hook\AdsHooks::class);
$attach = function (string $path) use ($hooks) {
  $req = \Symfony\Component\HttpFoundation\Request::create($path);
  \Drupal::requestStack()->push($req);
  $a = [];
  try { $hooks->pageAttachments($a); } finally { \Drupal::requestStack()->pop(); }
  return json_encode($a);
};
$check('control: AdsHooks attaches AdSense on /wiki/x when ads on', str_contains($attach('/wiki/x'), 'googlesyndication'));
$check('AdsHooks never attaches AdSense on /quietearth/*', !str_contains($attach('/quietearth/anything'), 'googlesyndication'));
putenv(\Drupal\gs_ads\AdsGate::ENV_ENABLED . ($envWas === FALSE ? '' : '=' . $envWas));
foreach ($was as $k => $v) { $cfg->set($k, $v); }
$cfg->save();
$domCfg->set('domains.globalstatus.enabled', $domWas)->save();
putenv('GS_ALTNET_ADS');
$page = (new QuietEarthController())->home()->getContent();
$check('page has no placeholders without flag', !str_contains($page, 'Ad (test placeholder)'));

// Add-ons: subscribers only.
$free = $mk('qe-t-free'); $sub = $mk('qe-t-sub');
$stub = StripeStub::create();
$stub->purchase((int) $sub->id(), $billing->plan('pkg-radio'));
$check('anon is not a subscriber', !Addons::isSubscriber(new AnonymousUserSession()));
$check('free account sees no add-ons', Addons::entitled($free) === []);
$check('paying subscriber gets add-ons', Addons::entitled($users->load($sub->id())) === array_keys(Addons::all()));
$check('add-ons are ours, not Will layers', array_intersect(array_keys(Addons::all()), array_merge(...array_column(\Drupal\gs_auth\Packages::all(), 'locked'))) === []);

// Drip (dry run).
putenv('GS_RESEND_DRY_RUN=1');
$drip = new AddonDrip();
$drip->reset();
$r1 = $drip->run();
$mine = fn ($r, $uid) => count(array_filter($r['steps'], fn ($s) => str_starts_with($s, "uid $uid ")));
$check('drip day 0 to subscriber', $mine($r1, $sub->id()) === 1);
$check('drip skips free account', $mine($r1, $free->id()) === 0);
$check('drip sends nothing for real', $r1['sent'] === 0);
$r2 = $drip->run();
$check('drip does not repeat a step', $mine($r2, $sub->id()) === 0);
$r3 = $drip->run(\Drupal::time()->getRequestTime() + 8 * 86400);
$check('drip day 3 and 7 later', $mine($r3, $sub->id()) === 2 && $r3['sent'] === 0);
$drip->reset();

// Cleanup.
$stub->reset((int) $sub->id());
foreach ([$free, $sub] as $u) { $users->load($u->id())?->delete(); }
echo "RESULT pass=$ok fail=$bad\n";
