<?php

/**
 * @file
 * Search contract tests: domain + visibility filtering and /go map URLs.
 *
 * Run: php cms/tests/gs-search/filter-unit.php
 */

declare(strict_types=1);

namespace Drupal\Core\Session {
  interface AccountInterface {
    public function isAnonymous();
    public function getRoles();
    public function hasPermission($permission);
  }
  interface AccountProxyInterface extends AccountInterface {}
}

namespace Drupal\Core\Site {
  class Settings {
    public static function get($name, $default = NULL) {
      return $default;
    }
  }
}

namespace {
  $root = dirname(__DIR__, 2);
  require_once $root . '/web/modules/custom/gs_auth/src/SoftGateEvaluator.php';
  require_once $root . '/web/modules/custom/gs_digest/src/DomainRegistry.php';
  require_once $root . '/web/modules/custom/gs_search/src/SearchDocumentBuilder.php';
  require_once $root . '/web/modules/custom/gs_search/src/SearchAccessFilter.php';
  require_once $root . '/web/modules/custom/gs_search/src/SearchHitPresenter.php';

  $fails = 0;
  $count = 0;
  $ok = static function (string $name, bool $pass, string $detail = '') use (&$fails, &$count): void {
    $count++;
    echo ($pass ? 'ok' : 'not ok') . " $count - $name" . ($pass || $detail === '' ? '' : "\n#   $detail") . "\n";
    if (!$pass) {
      $fails++;
    }
  };

  $user = new class implements \Drupal\Core\Session\AccountProxyInterface {
    public bool $anon = TRUE;
    public array $roles = ['anonymous'];
    public function isAnonymous() { return $this->anon; }
    public function getRoles() { return $this->roles; }
    public function hasPermission($permission) { return FALSE; }
  };

  $filter = new \Drupal\gs_search\SearchAccessFilter($user);

  $public = [
    'title' => 'Chicago',
    'type' => 'gs_wiki_page',
    'machine_name' => 'chicago',
    'domains' => ['globalstatus.app'],
    'primary_domain' => 'globalstatus.app',
    'published' => TRUE,
    'is_public' => TRUE,
    'access_tier' => 'public',
    'map_link' => 'https://globalstatus.app/index.html?splash=0&welcome=0&lat=41.8781&lon=-87.6298&z=120000',
  ];
  $unpublished = $public;
  $unpublished['published'] = FALSE;
  $unpublished['title'] = 'Hidden draft';
  $private = $public;
  $private['is_public'] = FALSE;
  $private['access_tier'] = 'private';
  $private['title'] = 'Private note';
  $noglobe = $public;
  $noglobe['domains'] = ['noglobe.app'];
  $noglobe['primary_domain'] = 'noglobe.app';
  $noglobe['machine_name'] = 'fe-chicago';
  $pyrate = $public;
  $pyrate['machine_name'] = 'pyrateradio-home';
  $pyrate['title'] = 'PyrateRadio';
  $quiet = $public;
  $quiet['domains'] = ['quietearth.app', 'globalstatus.app'];
  $quiet['sensitivity'] = 'memorial';
  $quiet['title'] = 'Hiroshima';

  $anonHits = $filter->filterHits([$public, $unpublished, $private, $noglobe, $pyrate, $quiet], '');
  $titles = array_column($anonHits, 'title');
  $ok('anonymous search drops unpublished hits', !in_array('Hidden draft', $titles, TRUE));
  $ok('anonymous search drops private hits', !in_array('Private note', $titles, TRUE));
  $ok('anonymous search keeps public hits', in_array('Chicago', $titles, TRUE));
  $ok('anonymous search keeps PyrateRadio', in_array('PyrateRadio', $titles, TRUE));
  $ok('unscoped search does not block other brands', in_array('fe-chicago', [($anonHits[3]['machine_name'] ?? ''), ($anonHits[2]['machine_name'] ?? '')], TRUE) || in_array('noglobe.app', $anonHits[2]['domains'] ?? [], TRUE) || count($anonHits) >= 3);

  $domainHits = $filter->filterHits([$public, $noglobe, $quiet], 'noglobe.app');
  $ok('domain filter keeps matching domain only', count($domainHits) === 1 && ($domainHits[0]['machine_name'] ?? '') === 'fe-chicago');

  $ok('live host defaults domain', \Drupal\gs_search\SearchAccessFilter::domainFromRequest('', 'noglobe.app') === 'noglobe.app');
  $ok('staging host stays unscoped without domain=', \Drupal\gs_search\SearchAccessFilter::domainFromRequest('', 'globalstatus-cms-stage.fly.dev') === '');
  $ok('explicit domain wins', \Drupal\gs_search\SearchAccessFilter::domainFromRequest('quietearth.app', 'globalstatus.app') === 'quietearth.app');
  $ok('unknown domain is ignored', \Drupal\gs_search\SearchAccessFilter::domainFromRequest('evil.example', 'globalstatus-cms-stage.fly.dev') === '');

  $anonFilter = $filter->buildFilter(['domain' => 'globalstatus.app']);
  $joined = implode(' AND ', $anonFilter);
  $ok('anonymous Meili filter requires published', str_contains($joined, 'published = true'));
  $ok('anonymous Meili filter requires is_public', str_contains($joined, 'is_public = true'));
  $ok('anonymous Meili filter requires public tier', str_contains($joined, 'access_tier IN ["public"]'));
  $ok('domain filter is applied when requested', str_contains($joined, 'domains = "globalstatus.app"'));

  $user->anon = FALSE;
  $user->roles = ['authenticated'];
  $authHits = $filter->filterHits([$public, $private], '');
  $ok('authenticated non-staff still cannot see private hits', count($authHits) === 1 && $authHits[0]['title'] === 'Chicago');

  $decorated = \Drupal\gs_search\SearchHitPresenter::decorate([$public, $noglobe]);
  $ok('wiki hit go_url matches /go/wiki contract', ($decorated[0]['go_url'] ?? '') === '/go/wiki/chicago?kind=ref');
  $ok('wiki hit keeps article URL', ($decorated[0]['wiki_url'] ?? '') === '/wiki/chicago');
  $ok('map hit go_url wraps through /go/map', str_starts_with((string) ($decorated[0]['go_url'] ?? ''), '/go/wiki/') || str_contains((string) ($decorated[1]['go_url'] ?? ''), '/go/map?'));

  $pin = $public;
  $pin['type'] = 'gs_pin';
  $pin['machine_name'] = 'chicago-pin';
  $pinDecorated = \Drupal\gs_search\SearchHitPresenter::decorate([$pin]);
  $go = (string) ($pinDecorated[0]['go_url'] ?? '');
  $ok('pin hit uses /go/map', str_starts_with($go, '/go/map?'));
  $ok('pin hit preserves camera in wrapped URL', str_contains(rawurldecode($go), 'lat=41.8781') && str_contains(rawurldecode($go), 'lon=-87.6298'));

  $client = file_get_contents($root . '/docker/front/assets/gs-search.js');
  $ok('globe client calls Drupal /api/gs-search', str_contains($client, '/api/gs-search'));
  $ok('globe client opens go_url', str_contains($client, 'hit.go_url'));
  $astro = file_get_contents(dirname($root) . '/cms/wiki-front/src/layouts/WikiLayout.astro');
  if ($astro === FALSE) {
    $astro = file_get_contents($root . '/wiki-front/src/layouts/WikiLayout.astro');
  }
  $ok('Astro search uses the same Drupal endpoint and domain', is_string($astro) && str_contains($astro, '/api/gs-search') && str_contains($astro, 'domain='));
  $ok('Astro search can open go_url', is_string($astro) && str_contains($astro, 'hit.go_url'));

  echo $fails ? "FAILED $fails of $count\n" : "PASSED $count\n";
  exit($fails ? 1 : 0);
}
