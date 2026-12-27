<?php

declare(strict_types=1);

require_once dirname(__DIR__, 2) . '/web/modules/custom/gs_wiki_front/src/WikiFragmentBuilder.php';

use Drupal\gs_wiki_front\WikiFragmentBuilder;

$fail = 0;
$ok = static function (string $label, bool $cond) use (&$fail): void {
  echo ($cond ? 'PASS' : 'FAIL') . "  $label\n";
  if (!$cond) {
    $fail++;
  }
};

$builder = new WikiFragmentBuilder();
$index = $builder->indexHtml([
  'title' => 'Global Status Wiki',
  'eyebrow' => 'globalstatus.app · Reference Wiki',
  'form_action' => '/wiki',
  'search_domain' => 'globalstatus.app',
  'type_chips' => [['label' => 'All types', 'url' => '/wiki', 'active' => TRUE]],
  'groups' => [[
    'label' => 'Place',
    'items' => [['title' => 'Chicago', 'url' => '/wiki/chicago']],
  ]],
  'pyrate' => [['title' => 'Home', 'url' => '/wiki/pyrateradio-home']],
  'ops' => [],
]);
$ok('index has one h1', substr_count(strtolower($index), '<h1') === 1);
$ok('index keeps PyrateRadio', str_contains($index, 'PyrateRadio') && str_contains($index, '/wiki/pyrateradio-home'));
$ok('index search posts to wiki and names Meilisearch hook', str_contains($index, 'data-wiki-search') && str_contains($index, '/wiki'));
$ok('index has no Cesium', !preg_match('/cesium/i', $index));
$ok('index has a full-width hero', str_contains($index, 'gs-hero') && str_contains($index, 'data-gs-section="wiki-index"'));
$ok('index title sits on the hero', str_contains($index, 'gs-hero__copy') && str_contains($index, '<h1>Global Status Wiki</h1>'));
$ok('index uses listing cards', str_contains($index, 'wiki-card') && str_contains($index, 'Chicago'));
$ok('index keeps the existing trial CTA', str_contains($index, 'Start the trial') && str_contains($index, '/start'));
$ok('index has no duplicate title heading', !str_contains($index, '<h1>Global Status Wiki</h1><h1>'));
$ok('index uses the Atlantic flight-path beauty shot', str_contains($index, 'globalstatus-flight-paths-atlantic-1920x1080.webp'));
$ok('index JSON-LD includes an ImageObject', str_contains($index, '"@type":"ImageObject"') || str_contains($index, '"@type": "ImageObject"'));
$ok('index alt text does not start with Image of', !preg_match('/alt="(Image of|Screenshot of)/i', $index));

$page = $builder->pageHtml([
  'title' => 'Chicago',
  'space_label' => 'App reference',
  'entry_type_label' => 'Place',
  'domains' => [['label' => 'noglobe.app', 'url' => '/wiki/domain/noglobe.app']],
  'body_html' => '<p>Chicago is a geographic location.</p>',
  'map_references' => [[
    'globe_url' => '/go/wiki/chicago?kind=ref',
    'app_domain' => 'noglobe.app',
    'link_title' => 'View Chicago on No Globe',
    'screenshot_url' => '/sites/default/files/wiki-refs/example.webp',
    'screenshot_alt' => 'Chicago on noglobe.app',
  ]],
  'globe_links' => [],
  'coords' => '41.8781, -87.6298',
  'news_digests' => [],
  'wiki_index_url' => '/wiki',
  'news_index_url' => '/news',
]);
$ok('article has one h1', substr_count(strtolower($page), '<h1') === 1);
$ok('article h1 is the page title', str_contains($page, '<h1>Chicago</h1>'));
$ok('article keeps map screenshot', str_contains($page, '/sites/default/files/wiki-refs/example.webp') && str_contains($page, 'Chicago on noglobe.app'));
$ok('article keeps Drupal map wrapper', str_contains($page, '/go/wiki/chicago?kind=ref'));
$ok('article uses semantic figure', str_contains($page, '<figure') && str_contains($page, '<figcaption>'));
$ok('article has no Cesium', !preg_match('/cesium/i', $page));
$ok('article hero prefers the map screenshot', str_contains($page, 'gs-hero') && str_contains($page, '/sites/default/files/wiki-refs/example.webp'));
$ok('article does not autoplay video', !preg_match('/autoplay/i', $page));
$ok('article has no second title', substr_count($page, '<h1>') === 1);

$sim = $builder->pageHtml([
  'title' => 'Earthquake scenario',
  'domain' => 'globalsims.app',
  'space_label' => 'App reference',
  'entry_type_label' => 'Event',
  'body_html' => '<p>Event reference.</p>',
  'map_references' => [[
    'globe_url' => '/go/wiki/quake',
    'app_domain' => 'globalsims.app',
    'link_title' => 'Open on the map',
    'screenshot_url' => '/modules/custom/gs_marketing/assets/landing/global-status-globe-wide.webp',
    'screenshot_alt' => 'Global Status globe',
  ]],
  'wiki_index_url' => '/wiki',
  'news_index_url' => '/news',
]);
$ok('simulation hero uses the earthquake intensity-ring capture', str_contains($sim, 'globalsims-earthquake-intensity-rings-1920x1080.webp'));
preg_match('/<div class="gs-hero[\s\S]*?<\/div><\/div>/', $sim, $heroMatch);
$ok('simulation hero does not keep an unrelated globe', isset($heroMatch[0]) && !str_contains($heroMatch[0], 'global-status-globe-wide'));

$hurricane = $builder->pageHtml([
  'title' => 'Hurricane scenario',
  'domain' => 'globalsims.app',
  'entry_type_label' => 'Event',
  'body_html' => '<p>Event reference.</p>',
  'wiki_index_url' => '/wiki',
  'news_index_url' => '/news',
]);
$ok('hurricane page uses the hurricane capture', str_contains($hurricane, 'globalsims-hurricane-cat5-spiral-gulf-1920x1080.webp'));

$person = $builder->pageHtml([
  'title' => 'Reference person',
  'domain' => 'globalstatus.app',
  'entry_type_label' => 'Person',
  'body_html' => '<p>Person reference.</p>',
  'map_references' => [[
    'globe_url' => '/go/wiki/reference-person?kind=ref',
    'app_domain' => 'globalstatus.app',
    'link_title' => 'Open on the map',
    'screenshot_url' => '/modules/custom/gs_marketing/assets/landing/live-map-us-wide.webp',
    'screenshot_alt' => 'United States population map',
  ]],
  'wiki_index_url' => '/wiki',
  'news_index_url' => '/news',
]);
preg_match('/<div class="gs-hero[\s\S]*?<\/div><\/div>/', $person, $personHero);
$ok('person hero rejects an unrelated population map', isset($personHero[0]) && !str_contains($personHero[0], 'live-map-us-wide.webp') && str_contains($person, 'people-fallback'));
$ok('person page keeps the wiki map screenshot and app link', str_contains($person, 'live-map-us-wide.webp') && str_contains($person, 'Open on the Map'));

$biblePerson = $builder->pageHtml([
  'title' => 'Paul',
  'domain' => 'globalbiblehistory.app',
  'entry_type_label' => 'Person',
  'body_html' => '<p>Person reference.</p>',
  'wiki_index_url' => '/wiki',
  'news_index_url' => '/news',
]);
$ok('Bible history person page uses Will Casey artwork with credit', str_contains($biblePerson, 'paul-mars-hill-athens.jpg') && str_contains($biblePerson, 'Illustration by Will Casey'));
$ok('person hero does not use the composed banner with baked-in lettering', !str_contains($biblePerson, 'section-people-bible-paintings'));

$shotIndex = $builder->indexHtml([
  'title' => 'Global Status Wiki',
  'search_domain' => 'globalstatus.app',
  'groups' => [[
    'label' => 'Place',
    'items' => [
      ['title' => 'Chicago', 'url' => '/wiki/chicago', 'screenshot_url' => '/sites/default/files/wiki-refs/chicago.webp', 'screenshot_alt' => 'Chicago on noglobe.app'],
      ['title' => 'Los Alamos', 'url' => '/wiki/los-alamos', 'screenshot_url' => '/sites/default/files/wiki-refs/los-alamos.webp', 'screenshot_alt' => 'Los Alamos on globalstatus.app'],
    ],
  ]],
]);
$ok('listing cards use each entry screenshot', str_contains($shotIndex, 'wiki-refs/chicago.webp') && str_contains($shotIndex, 'wiki-refs/los-alamos.webp'));

$escaped = $builder->pageHtml([
  'title' => '<script>alert(1)</script>',
  'body_html' => '<p>Safe body</p>',
  'wiki_index_url' => '/wiki',
  'news_index_url' => '/news',
]);
$ok('titles are escaped', !str_contains($escaped, '<script>alert(1)</script>') && str_contains($escaped, '&lt;script&gt;'));

exit($fail === 0 ? 0 : 1);
