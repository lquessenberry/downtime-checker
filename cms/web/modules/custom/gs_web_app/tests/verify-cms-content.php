<?php

/**
 * @file
 * Checks that Drupal edits drive the globalstatus catalog.
 *
 * Run on a disposable site only: drush php:script <this file>.
 * Everything it changes is restored afterwards.
 */

use Drupal\gs_web_app\WebsiteViewCatalog;
use Drupal\gs_web_app\WebsiteViewSeeder;
use Drupal\node\Entity\Node;

$etm = \Drupal::entityTypeManager();
$catalog = fn () => \Drupal::service('gs_web_app.catalog')->build();
$layer = function (string $key) use ($catalog) {
  foreach ($catalog()['layers'] as $l) {
    if ($l['id'] === $key) {
      return $l;
    }
  }
  return NULL;
};
$fails = 0;
$ok = function (string $name, bool $pass) use (&$fails) {
  echo ($pass ? 'ok ' : 'FAIL ') . $name . "\n";
  $fails += $pass ? 0 : 1;
};
$doc = $catalog();
$ok('catalog comes from Drupal content', $doc['source'] === 'cms' && count($doc['categories']) === 20 && count($doc['layers']) > 500);
$ok('every card has a CMS picture', !array_filter($doc['layers'], fn ($l) => $l['picture'] === '') && $doc['settings']['picture'] !== '');
$ok('simulator ticker hidden', in_array('ticker-nuke-sim', $doc['settings']['hidden_ticker'], TRUE));
$ok('re-running the import adds nothing', str_contains(WebsiteViewSeeder::run(), 'imported 0 categories and 0 layers'));

$nid = fn ($k) => current($etm->getStorage('node')->getQuery()->accessCheck(FALSE)->condition('field_wv_key', $k)->execute());
$node = Node::load($nid('sats'));
$ok('seeded layer validates', count($node->validate()) === 0);
$before = $node->label();
$node->setTitle('Edited in Drupal')->set('field_wv_badge', 'Watch')->save();
$ok('edit shows immediately', ($layer('sats')['name'] ?? '') === 'Edited in Drupal' && $layer('sats')['badge'] === 'Watch');
$node->setUnpublished()->save();
$ok('unpublishing hides the card', $layer('sats') === NULL);
$node->setTitle($before)->set('field_wv_badge', NULL)->setPublished()->save();

$globe = Node::create(['type' => 'gs_layer', 'title' => 'Scratch', 'status' => 1, 'uid' => 1, 'field_machine_name' => 'gs-wv-scratch', 'field_status' => 'active']);
$globe->save();
$term = $etm->getStorage('taxonomy_term')->create(['vid' => WebsiteViewCatalog::VOCAB, 'name' => 'Scratch category', 'field_wv_key' => 'Scratch Category', 'field_wv_color' => 'red;"x', 'weight' => -5]);
$term->save();
$new = Node::create(['type' => WebsiteViewCatalog::BUNDLE, 'title' => 'Scratch card', 'status' => 1, 'uid' => 1, 'field_wv_key' => 'scratch', 'field_wv_category' => $term->id(), 'field_wv_source' => $globe->id()]);
$new->save();
$first = $catalog()['categories'][0];
$ok('new content appears and is cleaned', $first['id'] === 'scratch-category' && $first['color'] === '#60a5fa' && $layer('scratch') !== NULL);
$globe->set('field_status', 'retired')->save();
$ok('retired globe layer hides the card', $layer('scratch') === NULL);
$globe->set('field_status', 'active')->save();
$term->setUnpublished()->save();
$ok('hidden category hides its cards', $layer('scratch') === NULL);
foreach ([$new, $term, $globe] as $e) {
  $e->delete();
}

$c = \Drupal::configFactory()->getEditable(WebsiteViewCatalog::CONFIG);
$saved = $c->get('label');
$c->set('label', 'Edited title')->save();
$export = \Drupal::service('gs_core.app_exporter')->build();
$site = $export['files']['site-catalogs']['sites']['globalstatus'];
$ok('export follows CMS edits', $site['label'] === 'Edited title' && $site['layer_count'] === count($doc['layers']) && ($site['managed_by'] ?? '') === WebsiteViewCatalog::CONFIG);
$c->set('label', $saved)->save();
if ($fails) {
  throw new RuntimeException("$fails checks failed.");
}
