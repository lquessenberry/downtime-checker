<?php

declare(strict_types=1);

namespace Drupal\gs_demo;

use Drupal\Component\Datetime\TimeInterface;
use Drupal\Core\Cache\CacheBackendInterface;
use Drupal\Core\Lock\LockBackendInterface;
use GuzzleHttp\ClientInterface;

/**
 * Demo data: the poller's own cached feeds, normalised for the demo player.
 *
 * Never scans anything. Each source reads the app's cached /api/* files (the
 * poller already respects the upstream limits), at most once every
 * self::TTL seconds per source, behind a lock. When the app does not answer,
 * the last good copy (up to a day old) is used, then the recorded snapshot
 * committed in snapshots/<source>.json, marked "recorded".
 *
 * Shape: {source, title, updated, live, recorded, recordedAt, legend[3],
 * kinds[], groups[], items[[name, group, kind, status, lat, lon, detail]],
 * summary{up, degraded, down, total, notes[]}, timeline[{t, label}],
 * sources[{name, url, credit, updated}]}. Status: 0 normal, 1 watch, 2 down.
 */
final class DemoData {

  public const TTL = 300;

  /** Sources: app paths read for each. Nothing outside the app is fetched. */
  public const SOURCES = [
    'outages' => ['scan' => 'api/scan-state', 'us' => 'api/outages', 'uk' => 'api/outages-uk', 'ca' => 'api/outages-ca', 'au' => 'api/outages-au', 'ioda' => 'api/internet-outages', 'ripe' => 'api/internet-probes'],
    'hazards' => ['rivers' => 'api/space/rivers', 'coastal' => 'api/space/coastal', 'fires' => 'api/space/wildfires', 'nws' => 'api/space/nws', 'tsunami' => 'api/space/tsunami', 'hurricanes' => 'api/space/hurricanes'],
    'skies' => ['aircraft' => 'api/aircraft', 'mil' => 'api/mil', 'jamming' => 'api/jamming', 'delays' => 'api/flight-delays', 'tfr' => 'api/faa-tfr'],
    'infrastructure' => ['scan' => 'api/scan-state', 'mesh' => 'api/mesh'],
    'nuclear' => [],
    'history' => [],
  ];

  /** Sources baked into the module (documented history): never fetched. */
  public const STATIC = ['nuclear', 'history'];

  public const REGIONS = ['North America', 'Latin America', 'Europe', 'Africa', 'Middle East', 'Asia', 'Oceania'];

  public function __construct(
    private readonly ClientInterface $http,
    private readonly CacheBackendInterface $cache,
    private readonly LockBackendInterface $lock,
    private readonly TimeInterface $time,
  ) {}

  public static function valid(string $source): bool {
    return array_key_exists($source, self::SOURCES);
  }

  /**
   * Fresh-enough data for the endpoint: cache, else one fetch, else last
   * good, else the recorded snapshot.
   *
   * @return array<string, mixed>
   */
  public function get(string $source, string $appUrl): array {
    if (!self::valid($source)) {
      return [];
    }
    $now = $this->time->getRequestTime();
    $hit = $this->cache->get('gs_demo:data:' . $source);
    $good = $hit ? $hit->data : NULL;
    if (is_array($good) && ($now - (int) ($good['_at'] ?? 0)) < self::TTL) {
      return $this->out($good, $now);
    }
    if (!in_array($source, self::STATIC, TRUE) && $appUrl !== '' && $this->lock->acquire('gs_demo:data:' . $source, 20)) {
      try {
        $fresh = $this->fetch($source, $appUrl);
        if ($fresh !== NULL) {
          $fresh['_at'] = $now;
          $this->cache->set('gs_demo:data:' . $source, $fresh, $now + 86400);
          return $this->out($fresh, $now);
        }
      }
      finally {
        $this->lock->release('gs_demo:data:' . $source);
      }
    }
    if (is_array($good)) {
      $good['stale'] = TRUE;
      return $this->out($good, $now);
    }
    return $this->snapshot($source);
  }

  /**
   * What is on hand without any network call (page render, poster).
   *
   * @return array<string, mixed>
   */
  public function peek(string $source): array {
    $hit = $this->cache->get('gs_demo:data:' . $source);
    if ($hit && is_array($hit->data)) {
      return $this->out($hit->data, $this->time->getRequestTime());
    }
    return $this->snapshot($source);
  }

  /**
   * @return array<string, mixed>
   */
  public function snapshot(string $source): array {
    if ($source === 'nuclear') {
      return self::nuclear();
    }
    if ($source === 'history') {
      return self::history();
    }
    $raw = @file_get_contents(dirname(__DIR__) . '/snapshots/' . basename($source) . '.json');
    $d = $raw === FALSE ? NULL : json_decode($raw, TRUE);
    if (!is_array($d)) {
      return [];
    }
    $d['live'] = FALSE;
    $d['recorded'] = TRUE;
    return $d;
  }

  /**
   * @param array<string, mixed> $d
   * @return array<string, mixed>
   */
  private function out(array $d, int $now): array {
    $d['live'] = empty($d['stale']);
    $d['recorded'] = FALSE;
    $d['cachedAgeSec'] = max(0, $now - (int) ($d['_at'] ?? $now));
    unset($d['_at']);
    return $d;
  }

  /**
   * Reads the app's cached feeds and normalises them. NULL when the main feed
   * does not answer.
   *
   * @return array<string, mixed>|null
   */
  public function fetch(string $source, string $appUrl): ?array {
    if ($source === 'nuclear') {
      return self::nuclear();
    }
    if ($source === 'history') {
      return self::history();
    }
    $raw = [];
    foreach (self::SOURCES[$source] as $key => $path) {
      try {
        $res = $this->http->request('GET', rtrim($appUrl, '/') . '/' . $path, [
          'timeout' => 6,
          'connect_timeout' => 3,
          'headers' => ['Accept' => 'application/json', 'User-Agent' => 'GlobalStatus-CMS-demo/1 (reads the poller cache)'],
          'http_errors' => FALSE,
        ]);
        if ($res->getStatusCode() === 200) {
          $j = json_decode((string) $res->getBody(), TRUE);
          if (is_array($j)) {
            $raw[$key] = $j;
          }
        }
      }
      catch (\Throwable) {
      }
    }
    $main = array_key_first(self::SOURCES[$source]);
    if (!isset($raw[$main])) {
      return NULL;
    }
    if ($source === 'skies' && ($acc = $this->fetchAccidents($appUrl))) {
      $raw['accidents'] = $acc;
    }
    return self::normalise($source, $raw);
  }

  /**
   * Latest year file of the baked NTSB aviation history (read from the app,
   * never from NTSB). NULL when it does not answer; the demo then simply has
   * no accident step.
   *
   * @return array<string, mixed>|null
   */
  private function fetchAccidents(string $appUrl): ?array {
    $get = function (string $path) use ($appUrl): ?array {
      try {
        $res = $this->http->request('GET', rtrim($appUrl, '/') . '/' . $path, [
          'timeout' => 8,
          'connect_timeout' => 3,
          'headers' => ['Accept' => 'application/json', 'User-Agent' => 'GlobalStatus-CMS-demo/1 (reads the baked aviation history)'],
          'http_errors' => FALSE,
        ]);
        $j = $res->getStatusCode() === 200 ? json_decode((string) $res->getBody(), TRUE) : NULL;
        return is_array($j) ? $j : NULL;
      }
      catch (\Throwable) {
        return NULL;
      }
    };
    $index = $get('layers-data/aviation/index.json');
    $files = is_array($index['files'] ?? NULL) ? $index['files'] : [];
    if (!$files) {
      return NULL;
    }
    $years = array_map('intval', array_keys($files));
    $latest = max($years);
    $file = (string) ($files[(string) $latest] ?? '');
    if (!preg_match('/^y\d{4}\.json$/', $file)) {
      return NULL;
    }
    $year = $get('layers-data/aviation/' . $file);
    if (!$year || empty($year['r'])) {
      return NULL;
    }
    $year['as_of'] = (string) ($index['as_of'] ?? '');
    return $year;
  }

  /**
   * @param array<string, array<string, mixed>> $raw
   * @return array<string, mixed>
   */
  public static function normalise(string $source, array $raw): array {
    return match ($source) {
      'outages' => self::outages($raw),
      'hazards' => self::hazards($raw),
      'skies' => self::skies($raw),
      'infrastructure' => self::infrastructure($raw),
      default => self::nuclear(),
    };
  }

  public static function region(float $lat, float $lon): int {
    if ($lon < -25) {
      return $lat >= 15 ? 0 : 1;
    }
    if ($lon < 60) {
      if ($lat >= 36 && $lon < 45) {
        return 2;
      }
      if ($lon >= 34 && $lat >= 12) {
        return 4;
      }
      return $lat >= 36 ? 2 : 3;
    }
    if ($lat < -10 || $lon > 165) {
      return 6;
    }
    return 5;
  }

  private static function iso(mixed $v): string {
    if (is_numeric($v)) {
      $n = (float) $v;
      if ($n > 1e12) {
        $n /= 1000;
      }
      return gmdate('Y-m-d\TH:i:s\Z', (int) $n);
    }
    $s = trim((string) $v);
    if ($s === '') {
      return '';
    }
    $t = strtotime($s);
    return $t ? gmdate('Y-m-d\TH:i:s\Z', $t) : '';
  }

  private static function num(mixed $v): string {
    return number_format((int) $v);
  }

  /**
   * @param list<array<int, mixed>> $items
   * @param list<string> $notes
   * @return array<string, int|list<string>>
   */
  private static function count(array $items, array $notes = []): array {
    $c = [0, 0, 0];
    foreach ($items as $i) {
      $c[$i[3]]++;
    }
    return ['up' => $c[0], 'degraded' => $c[1], 'down' => $c[2], 'total' => count($items), 'notes' => $notes];
  }

  /**
   * @return array{0: float, 1: float}|null
   */
  private static function ll(array $p): ?array {
    $lat = $p['lat'] ?? NULL;
    $lon = $p['lon'] ?? ($p['lng'] ?? NULL);
    if (!is_numeric($lat) || !is_numeric($lon) || abs((float) $lat) > 90 || abs((float) $lon) > 180) {
      return NULL;
    }
    return [round((float) $lat, 2), round((float) $lon, 2)];
  }

  /**
   * @param list<array<string, mixed>> $rows
   * @return list<array<string, mixed>>
   */
  private static function rows(mixed $rows): array {
    return is_array($rows) ? array_values(array_filter($rows, 'is_array')) : [];
  }

  /**
   * @param array<string, array<string, mixed>> $raw
   * @return array<string, mixed>
   */
  private static function outages(array $raw): array {
    $items = [];
    $timeline = [];
    $sources = [];
    $scan = $raw['scan'] ?? [];
    foreach (self::rows($scan['results'] ?? []) as $r) {
      if (!($ll = self::ll($r))) {
        continue;
      }
      $ms = is_numeric($r['ms'] ?? NULL) ? (int) $r['ms'] : NULL;
      $down = ($r['status'] ?? '') === 'down';
      $st = $down ? 2 : (($ms !== NULL && $ms >= 1000) ? 1 : 0);
      $detail = (string) ($r['address'] ?? '') . ' · ' . ($down ? 'no reply' : ($ms !== NULL ? $ms . ' ms' : 'up'));
      $items[] = [mb_substr((string) ($r['name'] ?? $r['address'] ?? ''), 0, 60), self::region($ll[0], $ll[1]), 0, $st, $ll[0], $ll[1], $detail];
    }
    if ($scan) {
      $sources[] = ['name' => 'Global Status service check', 'url' => '', 'credit' => 'Ping checks from the downtime-checker scan (Will Casey). Locations are approximate (IP geolocation).', 'updated' => self::iso($scan['finishedAt'] ?? '')];
      if (!empty($scan['startedAt'])) {
        $timeline[] = ['t' => self::iso($scan['startedAt']), 'label' => 'Service check started: ' . self::num($scan['total'] ?? count($items)) . ' sites'];
      }
      if (!empty($scan['finishedAt'])) {
        $timeline[] = ['t' => self::iso($scan['finishedAt']), 'label' => 'Service check finished: ' . self::num($scan['up'] ?? 0) . ' up, ' . self::num($scan['down'] ?? 0) . ' down'];
      }
    }
    $power = ['us' => 'United States', 'uk' => 'United Kingdom', 'ca' => 'Canada', 'au' => 'Australia'];
    foreach ($power as $key => $country) {
      $f = $raw[$key] ?? NULL;
      if (!is_array($f)) {
        continue;
      }
      foreach (self::rows($f['points'] ?? []) as $p) {
        if (!($ll = self::ll($p))) {
          continue;
        }
        $cust = (int) ($p['customers'] ?? 0);
        $who = is_array($p['utilities'] ?? NULL) ? implode(', ', array_slice($p['utilities'], 0, 2)) : (string) ($p['operator'] ?? $p['utility'] ?? '');
        $name = trim((string) ($p['name'] ?? $p['place'] ?? $country) . (isset($p['state']) && $p['state'] !== '' ? ', ' . $p['state'] : ''));
        $items[] = [mb_substr($name, 0, 60), self::region($ll[0], $ll[1]), 1, $cust >= 1000 ? 2 : 1, $ll[0], $ll[1], trim(($cust ? self::num($cust) . ' customers out' : 'Outage reported') . ($who !== '' ? ' · ' . mb_substr($who, 0, 60) : ''))];
      }
      $sources[] = ['name' => 'Power outages, ' . $country, 'url' => (string) ($f['sourceUrl'] ?? ''), 'credit' => mb_substr((string) ($f['source'] ?? ''), 0, 200), 'updated' => self::iso($f['updated'] ?? '')];
      if (!empty($f['updated'])) {
        $timeline[] = ['t' => self::iso($f['updated']), 'label' => $country . ' power feed: ' . self::num($f['customers'] ?? 0) . ' customers out'];
      }
    }
    $ioda = $raw['ioda'] ?? NULL;
    if (is_array($ioda)) {
      $ev = [];
      foreach (['us', 'global'] as $k) {
        foreach (self::rows($ioda[$k] ?? []) as $p) {
          if (!($ll = self::ll($p))) {
            continue;
          }
          $labels = array_values(array_unique(array_map(static fn ($s) => (string) ($s['label'] ?? $s['source'] ?? ''), self::rows($p['signals'] ?? []))));
          $sev = (string) ($p['severity'] ?? '');
          $items[] = [mb_substr((string) ($p['name'] ?? ''), 0, 60), self::region($ll[0], $ll[1]), 2, $sev === 'high' ? 2 : 1, $ll[0], $ll[1], 'Internet outage signal' . ($labels ? ': ' . mb_substr(implode(', ', $labels), 0, 80) : '') . (!empty($p['ongoing']) ? ' · ongoing' : '')];
          if (!empty($p['start'])) {
            $ev[] = ['t' => self::iso($p['start']), 'label' => 'Internet signal drop: ' . (string) ($p['name'] ?? ''), 's' => (float) ($p['score'] ?? 0)];
          }
        }
      }
      usort($ev, static fn ($a, $b) => $b['s'] <=> $a['s']);
      foreach (array_slice($ev, 0, 5) as $e) {
        unset($e['s']);
        $timeline[] = $e;
      }
      $sources[] = ['name' => 'Internet outages', 'url' => 'https://ioda.inetintel.cc.gatech.edu/', 'credit' => 'IODA, Georgia Tech', 'updated' => self::iso($ioda['updated'] ?? '')];
    }
    $ripe = $raw['ripe'] ?? NULL;
    if (is_array($ripe)) {
      foreach (['us', 'global'] as $k) {
        foreach (array_slice(self::rows($ripe[$k] ?? []), 0, 250) as $p) {
          if (!($ll = self::ll($p))) {
            continue;
          }
          $items[] = [mb_substr((string) ($p['near'] ?? $p['country'] ?? 'Probe'), 0, 60), self::region($ll[0], $ll[1]), 3, 1, $ll[0], $ll[1], 'Probe disconnected · ' . mb_substr((string) ($p['network'] ?? ''), 0, 60)];
        }
      }
      $sources[] = ['name' => 'Internet probes', 'url' => 'https://atlas.ripe.net/', 'credit' => 'RIPE Atlas (RIPE NCC)', 'updated' => self::iso($ripe['updated'] ?? '')];
    }
    usort($timeline, static fn ($a, $b) => strcmp($a['t'], $b['t']));
    return [
      'source' => 'outages',
      'title' => 'Outages scan',
      'updated' => self::iso($scan['finishedAt'] ?? ($raw['us']['updated'] ?? '')),
      'legend' => ['Up', 'Degraded', 'Down'],
      'legendNotes' => ['Sites that answered in under 1 second.', 'Sites slower than 1 second, power outages under 1,000 customers, internet signals below high severity, disconnected probes.', 'Sites with no reply, power outages of 1,000 customers or more, high-severity internet outages.'],
      'kinds' => ['Websites and services', 'Power outages', 'Internet outages', 'Internet probes'],
      'groups' => self::REGIONS,
      'items' => $items,
      'summary' => self::count($items, ['Replayed from the poller cache. This demo never runs a new scan.']),
      'timeline' => array_values(array_filter($timeline, static fn ($e) => $e['t'] !== '')),
      'sources' => $sources,
    ];
  }

  /**
   * @param array<string, array<string, mixed>> $raw
   * @return array<string, mixed>
   */
  private static function hazards(array $raw): array {
    $items = [];
    $sources = [];
    $timeline = [];
    $sev = static fn (string $s): int => match (strtolower($s)) {
      'major', 'extreme', 'severe' => 2,
      'moderate', 'minor' => 1,
      default => 0,
    };
    foreach (self::rows($raw['rivers']['points'] ?? []) as $p) {
      if ($ll = self::ll($p)) {
        $items[] = [mb_substr(trim((string) ($p['n'] ?? '') . ', ' . (string) ($p['st'] ?? ''), ', '), 0, 60), self::region($ll[0], $ll[1]), 0, $sev((string) ($p['s'] ?? '')), $ll[0], $ll[1], trim((string) ($p['w'] ?? '') . ' · ' . ucfirst((string) ($p['s'] ?? '')) . ' flood stage')];
      }
    }
    foreach (self::rows($raw['coastal']['points'] ?? []) as $p) {
      if ($ll = self::ll($p)) {
        $items[] = [mb_substr(trim((string) ($p['n'] ?? '') . ', ' . (string) ($p['st'] ?? ''), ', '), 0, 60), self::region($ll[0], $ll[1]), 1, $sev((string) ($p['c'] ?? '')), $ll[0], $ll[1], 'Tide gauge · ' . ((string) ($p['c'] ?? '') !== '' ? ucfirst((string) $p['c']) . ' coastal flooding' : 'normal')];
      }
    }
    $fires = self::rows($raw['fires']['points'] ?? []);
    usort($fires, static fn ($a, $b) => (float) ($b['frp'] ?? 0) <=> (float) ($a['frp'] ?? 0));
    foreach (array_slice($fires, 0, 400) as $p) {
      if ($ll = self::ll($p)) {
        $frp = (float) ($p['frp'] ?? 0);
        $items[] = ['Fire cluster', self::region($ll[0], $ll[1]), 2, $frp >= 1000 ? 2 : 1, $ll[0], $ll[1], self::num($p['n'] ?? 0) . ' detections · ' . self::num($frp) . ' MW radiative power'];
      }
    }
    foreach (self::rows($raw['nws']['points'] ?? []) as $p) {
      if ($ll = self::ll($p)) {
        $items[] = [mb_substr((string) ($p['e'] ?? $p['event'] ?? 'Weather alert'), 0, 60), self::region($ll[0], $ll[1]), 3, $sev((string) ($p['s'] ?? $p['severity'] ?? '')), $ll[0], $ll[1], mb_substr((string) ($p['h'] ?? $p['headline'] ?? ''), 0, 110)];
      }
    }
    foreach (['tsunami' => 4, 'hurricanes' => 5] as $k => $kind) {
      foreach (self::rows($raw[$k]['points'] ?? []) as $p) {
        if ($ll = self::ll($p)) {
          $items[] = [mb_substr((string) ($p['name'] ?? $p['n'] ?? ucfirst($k)), 0, 60), self::region($ll[0], $ll[1]), $kind, 2, $ll[0], $ll[1], mb_substr((string) ($p['cat'] ?? $p['type'] ?? ''), 0, 80)];
        }
      }
    }
    $notes = [];
    if (isset($raw['nws']['alerts']) && is_array($raw['nws']['alerts'])) {
      $notes[] = self::num(count($raw['nws']['alerts'])) . ' US weather alerts in force (' . self::num($raw['nws']['mapped'] ?? 0) . ' mapped).';
    }
    foreach (['hurricanes', 'tsunami'] as $k) {
      if (!empty($raw[$k]['note'])) {
        $notes[] = mb_substr((string) $raw[$k]['note'], 0, 140);
      }
    }
    $meta = ['rivers' => ['River gauges in flood', 'NOAA NWS / NWPS', 'https://water.noaa.gov/'], 'coastal' => ['Coastal flooding', 'NOAA CO-OPS tide gauges', 'https://tidesandcurrents.noaa.gov/'], 'fires' => ['Wildfires (last 24 h)', 'NASA FIRMS', 'https://firms.modaps.eosdis.nasa.gov/'], 'nws' => ['US weather alerts', 'NOAA National Weather Service', 'https://www.weather.gov/'], 'tsunami' => ['Tsunami alerts', 'NOAA Tsunami Warning Centers', 'https://www.tsunami.gov/'], 'hurricanes' => ['Hurricanes', 'NOAA National Hurricane Center', 'https://www.nhc.noaa.gov/']];
    foreach ($meta as $k => [$name, $credit, $url]) {
      if (isset($raw[$k])) {
        $u = self::iso($raw[$k]['updated'] ?? '');
        $sources[] = ['name' => $name, 'url' => $url, 'credit' => $credit, 'updated' => $u];
        if ($u !== '') {
          $timeline[] = ['t' => $u, 'label' => $name . ' updated'];
        }
      }
    }
    usort($timeline, static fn ($a, $b) => strcmp($a['t'], $b['t']));
    return [
      'source' => 'hazards',
      'title' => 'Hazards sweep',
      'updated' => self::iso($raw['rivers']['updated'] ?? ''),
      'legend' => ['Normal', 'Elevated', 'Severe'],
      'legendNotes' => ['Gauges and alerts at normal or action levels.', 'Minor or moderate flooding, moderate alerts, fire clusters under 1,000 MW.', 'Major flooding, severe or extreme alerts, fire clusters of 1,000 MW or more, active storms and tsunami alerts.'],
      'kinds' => ['River gauges', 'Tide gauges', 'Wildfires', 'Weather alerts', 'Tsunami', 'Hurricanes'],
      'groups' => self::REGIONS,
      'items' => $items,
      'summary' => self::count($items, array_merge($notes, ['Replayed from the poller cache. Earthquakes and volcanoes are on the live globe.'])),
      'timeline' => $timeline,
      'sources' => $sources,
    ];
  }

  /**
   * @param array<string, array<string, mixed>> $raw
   * @return array<string, mixed>
   */
  private static function skies(array $raw): array {
    $items = [];
    $ac = self::rows($raw['aircraft']['points'] ?? []);
    $step = max(1, (int) ceil(count($ac) / 700));
    foreach ($ac as $i => $p) {
      $sq = (string) ($p['squawk'] ?? '');
      $emer = in_array($sq, ['7500', '7600', '7700'], TRUE) || (!empty($p['emergency']) && $p['emergency'] !== 'none');
      if (!$emer && $i % $step !== 0) {
        continue;
      }
      if ($ll = self::ll($p)) {
        $items[] = [mb_substr(trim((string) ($p['name'] ?? $p['hex'] ?? 'Aircraft')) ?: 'Aircraft', 0, 40), self::region($ll[0], $ll[1]), 0, $emer ? 2 : 0, $ll[0], $ll[1], trim((string) ($p['t'] ?? '') . ' · ' . (is_numeric($p['alt'] ?? NULL) ? self::num($p['alt']) . ' ft' : 'on ground') . ($emer ? ' · emergency squawk ' . $sq : ''))];
      }
    }
    foreach (self::rows($raw['mil']['points'] ?? []) as $p) {
      if ($ll = self::ll($p)) {
        $items[] = [mb_substr(trim((string) ($p['name'] ?? '')) ?: (string) ($p['hex'] ?? 'Military'), 0, 40), self::region($ll[0], $ll[1]), 1, 1, $ll[0], $ll[1], trim((string) ($p['t'] ?? '') . ' · military · ' . (is_numeric($p['alt'] ?? NULL) ? self::num($p['alt']) . ' ft' : ''), ' ·')];
      }
    }
    foreach (self::rows($raw['jamming']['points'] ?? []) as $p) {
      if ($ll = self::ll($p)) {
        $pct = (float) ($p['pct'] ?? 0);
        $items[] = [mb_substr((string) ($p['name'] ?? 'GPS interference'), 0, 40), self::region($ll[0], $ll[1]), 2, $pct >= 50 ? 2 : 1, $ll[0], $ll[1], round($pct) . '% of aircraft reporting degraded GPS'];
      }
    }
    foreach (self::rows($raw['delays']['airports'] ?? []) as $p) {
      if ($ll = self::ll($p)) {
        $kinds = array_map(static fn ($e) => strtolower((string) ($e['kind'] ?? '')), self::rows($p['events'] ?? []));
        $hard = (bool) array_filter($kinds, static fn ($k) => str_contains($k, 'stop') || str_contains($k, 'ground') || str_contains($k, 'closure'));
        $items[] = [mb_substr((string) ($p['code'] ?? '') . ' ' . (string) ($p['name'] ?? ''), 0, 60), self::region($ll[0], $ll[1]), 3, $hard ? 2 : 1, $ll[0], $ll[1], mb_substr(implode(', ', array_unique(array_filter($kinds))), 0, 80) ?: 'Delay'];
      }
    }
    // NTSB: fatal and serious-injury accidents of the latest year in the baked
    // history, newest first, capped. No operator names (privacy), only recorded fields.
    $acc = $raw['accidents'] ?? [];
    $accRows = [];
    foreach (self::rows($acc['r'] ?? []) as $r) {
      if (is_array($r) && in_array($r[4] ?? '', ['F', 'S'], TRUE) && is_numeric($r[2] ?? NULL) && is_numeric($r[3] ?? NULL)) {
        $accRows[] = $r;
      }
    }
    usort($accRows, static fn ($a, $b) => ((int) $b[1]) <=> ((int) $a[1]));
    $makes = is_array($acc['mk'] ?? NULL) ? $acc['mk'] : [];
    $phases = is_array($acc['ph'] ?? NULL) ? $acc['ph'] : [];
    $accYear = (int) ($acc['y'] ?? 0);
    foreach (array_slice($accRows, 0, 300) as $r) {
      $fatal = $r[4] === 'F';
      $mmdd = (int) $r[1];
      $when = sprintf('%04d-%02d-%02d', $accYear, intdiv($mmdd, 100), $mmdd % 100);
      $what = trim((string) ($makes[$r[6]] ?? '') . ' ' . (string) $r[7]);
      $ph = (string) ($phases[$r[9]] ?? '');
      $hurt = $fatal ? ((int) $r[10] > 0 ? (int) $r[10] . ' killed' : 'fatal') : 'serious injury';
      $items[] = [mb_substr((string) $r[0], 0, 40), self::region((float) $r[2], (float) $r[3]), 4, $fatal ? 2 : 1, (float) $r[2], (float) $r[3], mb_substr(implode(' · ', array_filter([$when, $what, $ph, $hurt])), 0, 120)];
    }
    $notes = [];
    if ($accRows) {
      $notes[] = self::num(count($accRows)) . ' fatal or serious-injury NTSB accidents in ' . $accYear . ' (database as of ' . substr((string) ($acc['as_of'] ?? ''), 0, 10) . '); the newest ' . self::num(min(300, count($accRows))) . ' are drawn.';
    }
    if (isset($raw['aircraft']['count'])) {
      $notes[] = self::num($raw['aircraft']['count']) . ' aircraft in the cached feed; a sample is drawn here.';
    }
    if (isset($raw['tfr']['tfrs']) && is_array($raw['tfr']['tfrs'])) {
      $notes[] = self::num(count($raw['tfr']['tfrs'])) . ' FAA temporary flight restrictions listed.';
    }
    $sources = [];
    $timeline = [];
    $meta = ['aircraft' => ['Aircraft', 'adsb.lol (ODbL 1.0)', 'https://adsb.lol/'], 'mil' => ['Military aircraft', 'adsb.lol (ODbL 1.0)', 'https://adsb.lol/'], 'jamming' => ['GPS interference', 'Derived from ADS-B navigation accuracy reports', ''], 'delays' => ['Airport delays', 'FAA National Airspace System Status', 'https://nasstatus.faa.gov/'], 'tfr' => ['Flight restrictions', 'FAA, tfr.faa.gov', 'https://tfr.faa.gov/'], 'accidents' => ['NTSB accidents', 'National Transportation Safety Board aviation accident database (public domain)', 'https://data.ntsb.gov/avdata']];
    foreach ($meta as $k => [$name, $credit, $url]) {
      if (isset($raw[$k])) {
        $u = self::iso($raw[$k]['updated'] ?? ($raw[$k]['at'] ?? ($raw[$k]['as_of'] ?? '')));
        $sources[] = ['name' => $name, 'url' => $url, 'credit' => $credit, 'updated' => $u];
        if ($u !== '') {
          $timeline[] = ['t' => $u, 'label' => $name . ' updated'];
        }
      }
    }
    usort($timeline, static fn ($a, $b) => strcmp($a['t'], $b['t']));
    return [
      'source' => 'skies',
      'title' => 'Skies sweep',
      'updated' => self::iso($raw['aircraft']['updated'] ?? ''),
      'legend' => ['Normal traffic', 'Watch', 'Disrupted'],
      'legendNotes' => ['Civil aircraft in the sample.', 'Military aircraft, GPS interference under 50%, airport delays, serious-injury accidents.', 'Emergency squawks (7500, 7600, 7700), GPS interference of 50% or more, ground stops, fatal accidents.'],
      'kinds' => ['Aircraft', 'Military aircraft', 'GPS interference', 'Airport delays', 'NTSB accidents'],
      'groups' => self::REGIONS,
      'items' => $items,
      'summary' => self::count($items, array_merge($notes, ['Replayed from the poller cache (aircraft every 3 minutes, military and jamming every 15).'])),
      'timeline' => $timeline,
      'sources' => $sources,
    ];
  }

  /**
   * @param array<string, array<string, mixed>> $raw
   * @return array<string, mixed>
   */
  private static function infrastructure(array $raw): array {
    $sectors = ['utilities' => 'Utilities', 'communications' => 'Communications', 'medical' => 'Medical', 'banks' => 'Banks', 'exchanges' => 'Exchanges', 'government' => 'Government', 'transportation' => 'Transportation', 'shipping' => 'Shipping', 'weather' => 'Weather'];
    $keys = array_keys($sectors);
    $items = [];
    foreach (self::rows($raw['scan']['results'] ?? []) as $r) {
      $kinds = array_values(array_intersect($keys, (array) ($r['kinds'] ?? [])));
      if (!$kinds || !($ll = self::ll($r))) {
        continue;
      }
      $ms = is_numeric($r['ms'] ?? NULL) ? (int) $r['ms'] : NULL;
      $down = ($r['status'] ?? '') === 'down';
      $items[] = [mb_substr((string) ($r['name'] ?? ''), 0, 60), array_search($kinds[0], $keys, TRUE), 0, $down ? 2 : (($ms !== NULL && $ms >= 1000) ? 1 : 0), $ll[0], $ll[1], (string) ($r['address'] ?? '') . ' · ' . (string) ($r['country'] ?? '') . ' · ' . ($down ? 'no reply' : ($ms !== NULL ? $ms . ' ms' : 'up'))];
    }
    $mesh = self::rows($raw['mesh']['points'] ?? []);
    $step = max(1, (int) ceil(count($mesh) / 900));
    foreach ($mesh as $i => $p) {
      if ($i % $step === 0 && ($ll = self::ll($p))) {
        $items[] = [mb_substr((string) ($p['name'] ?? 'Mesh node'), 0, 40), count($keys), 1, 0, $ll[0], $ll[1], trim('Meshtastic node · ' . (string) ($p['hw'] ?? ''), ' ·')];
      }
    }
    $groups = array_values($sectors);
    $groups[] = 'Mesh radio';
    $notes = ['Sector websites from the cached service check; mesh nodes from meshmap.net.'];
    if (isset($raw['mesh']['count'])) {
      $notes[] = self::num($raw['mesh']['count']) . ' mesh radio nodes in the cached feed; a sample is drawn here.';
    }
    $sources = [];
    if (isset($raw['scan'])) {
      $sources[] = ['name' => 'Global Status service check', 'url' => '', 'credit' => 'Ping checks from the downtime-checker scan (Will Casey). Locations are approximate.', 'updated' => self::iso($raw['scan']['finishedAt'] ?? '')];
    }
    if (isset($raw['mesh'])) {
      $sources[] = ['name' => 'Mesh radio nodes', 'url' => 'https://meshmap.net/', 'credit' => 'meshmap.net', 'updated' => self::iso($raw['mesh']['updated'] ?? '')];
    }
    $timeline = [];
    foreach ($sources as $s) {
      if ($s['updated'] !== '') {
        $timeline[] = ['t' => $s['updated'], 'label' => $s['name'] . ' updated'];
      }
    }
    return [
      'source' => 'infrastructure',
      'title' => 'Infrastructure check',
      'updated' => self::iso($raw['scan']['finishedAt'] ?? ''),
      'legend' => ['Up', 'Slow', 'Down'],
      'legendNotes' => ['Answered in under 1 second; mesh nodes heard on the map.', 'Answered, but slower than 1 second.', 'No reply to the check.'],
      'kinds' => ['Sector websites', 'Mesh radio nodes'],
      'groups' => $groups,
      'items' => $items,
      'summary' => self::count($items, array_merge($notes, ['Replayed from the poller cache. This demo never runs a new scan.'])),
      'timeline' => $timeline,
      'sources' => $sources,
    ];
  }

  /**
   * Hiroshima and Nagasaki from the landing's documented replay data.
   *
   * @return array<string, mixed>
   */
  public static function nuclear(): array {
    $rep = \Drupal\gs_marketing\Landing::replays();
    $where = [];
    foreach (\Drupal\gs_marketing\Landing::tour('nuclear') as $b) {
      $where[$b['id']] = [(float) $b['target']['lat'], (float) $b['target']['lon']];
    }
    $items = [];
    $timeline = [];
    $groups = [];
    $cited = [];
    foreach (($rep['replays'] ?? []) as $id => $r) {
      if (!is_array($r) || !isset($where[$id])) {
        continue;
      }
      $g = count($groups);
      $groups[] = (string) ($r['city'] ?? $id);
      [$lat, $lon] = $where[$id];
      foreach (($r['zones'] ?? []) as $z) {
        $items[] = [mb_substr((string) ($z['name'] ?? ''), 0, 60), $g, 0, 2, round($lat, 4), round($lon, 4), mb_substr(trim((string) ($z['dist'] ?? '') . ' · ' . (string) ($z['detail'] ?? '') . ' (' . (string) ($z['source'] ?? '') . ')'), 0, 220)];
        $cited[(string) ($z['source'] ?? '')] = TRUE;
      }
      foreach ((array) ($r['cite'] ?? []) as $c) {
        $cited[(string) $c] = TRUE;
      }
      foreach ((array) ($r['totals_cite'] ?? []) as $c) {
        $cited[(string) $c] = TRUE;
      }
      $timeline[] = ['t' => '', 'label' => (string) ($r['when'] ?? '') . ': ' . (string) ($r['city'] ?? '') . ', ' . (string) ($r['device'] ?? '') . ', ' . (string) ($r['yield'] ?? '')];
      if (!empty($r['totals'])) {
        $timeline[] = ['t' => '', 'label' => (string) $r['city'] . ': ' . (string) $r['totals']];
      }
    }
    $sources = [];
    foreach (($rep['sources'] ?? []) as $key => $s) {
      if (isset($cited[$key])) {
        $sources[] = ['name' => (string) ($s['label'] ?? $key), 'url' => (string) ($s['url'] ?? ''), 'credit' => (string) $key, 'updated' => ''];
      }
    }
    $notes = array_values(array_filter([(string) ($rep['note'] ?? ''), (string) ($rep['memorial'] ?? '')]));
    return [
      'source' => 'nuclear',
      'title' => 'Historic replay',
      'updated' => '',
      'live' => FALSE,
      'recorded' => FALSE,
      'history' => TRUE,
      'legend' => ['', '', 'Documented damage zone'],
      'legendNotes' => ['', '', 'Documented distances and figures, cited below. History, not a forecast.'],
      'kinds' => ['Damage zones'],
      'groups' => $groups,
      'items' => $items,
      'summary' => self::count($items, $notes),
      'timeline' => $timeline,
      'sources' => $sources,
    ];
  }

  /**
   * Historic events from the simulators' presets (data/history.json): name,
   * place, date and documented toll only. No simulator settings or formulas.
   *
   * @return array<string, mixed>
   */
  public static function history(): array {
    $raw = @file_get_contents(dirname(__DIR__) . '/data/history.json');
    $d = $raw === FALSE ? NULL : json_decode($raw, TRUE);
    if (!is_array($d) || !is_array($d['items'] ?? NULL)) {
      return [];
    }
    $items = [];
    foreach ($d['items'] as $i) {
      if (!is_array($i) || count($i) < 7 || !is_numeric($i[4]) || !is_numeric($i[5])) {
        continue;
      }
      $items[] = [mb_substr((string) $i[0], 0, 60), (int) $i[1], (int) $i[2], 2, round((float) $i[4], 4), round((float) $i[5], 4), mb_substr((string) $i[6], 0, 220)];
    }
    return [
      'source' => 'history',
      'title' => 'Historic events',
      'updated' => '',
      'live' => FALSE,
      'recorded' => FALSE,
      'history' => TRUE,
      'unit' => 'documented events',
      'legend' => ['', '', 'Documented event'],
      'legendNotes' => ['', '', 'Dates, places and tolls from published records; tolls are estimates and vary between sources. Scenarios are marked and are not forecasts.'],
      'kinds' => array_values(array_map('strval', (array) ($d['kinds'] ?? []))),
      'groups' => array_values(array_map('strval', (array) ($d['groups'] ?? []))),
      'items' => $items,
      'summary' => self::count($items, ['Historic presets from the Global Status simulators on globalstatus.app. History, not a forecast.']),
      'timeline' => [],
      'sources' => [
        ['name' => 'US Geological Survey (USGS)', 'url' => 'https://www.usgs.gov/programs/earthquake-hazards', 'credit' => 'Earthquakes and scenario probabilities', 'updated' => ''],
        ['name' => 'Smithsonian Global Volcanism Program', 'url' => 'https://volcano.si.edu/', 'credit' => 'Volcanic eruptions', 'updated' => ''],
        ['name' => 'NOAA National Hurricane Center and IBTrACS', 'url' => 'https://www.nhc.noaa.gov/', 'credit' => 'Hurricanes, cyclones and typhoons', 'updated' => ''],
        ['name' => 'NOAA Storm Prediction Center', 'url' => 'https://www.spc.noaa.gov/', 'credit' => 'Tornadoes', 'updated' => ''],
        ['name' => 'Earth Impact Database (University of New Brunswick)', 'url' => 'http://www.passc.net/EarthImpactDatabase/', 'credit' => 'Impact craters', 'updated' => ''],
        ['name' => 'Global Status simulators (Will Casey)', 'url' => '', 'credit' => 'Historic presets with photos and full citations in the app', 'updated' => ''],
      ],
    ];
  }

}
