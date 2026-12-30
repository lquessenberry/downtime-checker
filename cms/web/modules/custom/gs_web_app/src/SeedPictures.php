<?php

declare(strict_types=1);

namespace Drupal\gs_web_app;

use Drupal\Core\Cache\Cache;
use Drupal\Core\File\FileExists;

/**
 * Keeps seeded Website View pictures tied to the files committed in git.
 *
 * The importer copies seed pictures into public://gs/, which lives on each
 * environment's files volume. While a stored copy is still the untouched
 * seed picture, or that copy is missing, the committed module file is served.
 * A picture an editor replaced keeps its public file URL.
 */
final class SeedPictures {

  public const DIR = 'public://gs/website-view/';

  /**
   * Card pictures replaced in the seed => SHA-256 of the picture first shipped.
   */
  public const REPLACED = [
    'c:health' => '5ba924cd675e8cb7e898b5f672052ae0b7962d50cd9549cce6231c85dbd15ccc',
    'l:cp-fracking-cavern-field-etzel' => 'c5dbc0a13dc679831eb04634f1b010e9f769db6e186b2ab4efec7c4f48d25e34',
    'l:cp-global-waste-to-energy-plants' => 'b4b4c89c5f2fc0a10fd722a7b75f638f3b7b37ccac8f0b0930440c400d90d94d',
    'l:gibs-smap-l1-passive-enhanced-brightness-temp-aft-h-rfi' => '5e5e3e064f95008e7f729af25c9a7e784b5f1584ff57ad70bfc70d07ee4530d8',
    'l:gibs-smap-l1-passive-enhanced-brightness-temp-aft-v-rfi' => 'ea510e88a237ba4e1930bf1e1d80d76043304884668105c188577b612ac3ba40',
    'l:gibs-smap-l1-passive-enhanced-brightness-temp-fore-h-rfi' => '70e64740a362836a844faa6e6984a85b44660cf2d6e12f4979f0191491ccaf24',
    'l:gibs-smap-l1-passive-enhanced-brightness-temp-fore-v-rfi' => '41110188862d0151279c37707a5dae6788f44ff654f6c46a31a412553605cb10',
    'l:gibs-smap-l3-passive-day-soil-moisture' => 'a4bbdaa59f3d25ee92eb18839e2f24d28b36cff40565bd17d508da4d309db447',
    'l:gibs-smap-l3-passive-enhanced-day-soil-moisture' => '4a4cb6425ba49ecdb7d792f8702e6083af263ca1dff49c879a492f3f09bce7c4',
    'l:nc-tropical-cyclone-observed-track' => '322e25ae88e896de1e978de328714734c0845ed410f93e6d70d928cf2eb262d9',
    'l:usgs-1-0-week' => '602354b35acbc52c7fa6cce4bd9cfd7e06eb90c17f054f2bcb54b94fc5eb774a',
    'l:usgs-2-5-month' => '02a3b624110b984f1925255b088f09fec8fcddba638483aca80482f377ecff5c',
    'l:usgs-4-5-month' => 'ef526c25419b6063a8fd104a9a3229b48c9d9a64ff045b2cc741874d980fe13c',
    'l:usgs-4-5-week' => '9a2f7247ea74e65f7821d351ded6c2bb04cd3ed3de8ddbc65352a745035609b6',
    'c:livecams' => 'e54b274c391d26fc63e2796b80127b8e8fe371aad29ada91a351d85082b2bcd7',
  ];

  /**
   * Module-relative seed file for a seeded Website View picture URI, or NULL.
   */
  public static function seedPath(string $uri): ?string {
    if (!preg_match('#^public://gs/website-view/(overview|category-[a-z0-9_-]+|layer-[a-z0-9_-]+)\.webp$#D', $uri, $m)) {
      return NULL;
    }
    $name = $m[1];
    if ($name === 'overview') {
      return 'seed/globalstatus/img/overview.webp';
    }
    return str_starts_with($name, 'category-')
      ? 'seed/globalstatus/img/' . substr($name, 9) . '.webp'
      : 'seed/globalstatus/img/layers/' . substr($name, 6) . '.webp';
  }

  /**
   * Whether the committed seed file should be served instead of the copy.
   */
  public static function useSeed(string $seed, string|false $copy): bool {
    if (!is_file($seed)) {
      return FALSE;
    }
    if (!is_string($copy) || !is_file($copy)) {
      return TRUE;
    }
    return filesize($copy) === filesize($seed) && hash_file('sha256', $copy) === hash_file('sha256', $seed);
  }

  /**
   * The URL to serve for a stored file.
   *
   * @param string $module
   *   The module path below the web root.
   */
  public static function url(string $uri, ?string $seedRel, string $url, string $module): string {
    if ($seedRel === NULL || $url === '') {
      return $url;
    }
    $module = trim($module, '/');
    $copy = \Drupal::service('file_system')->realpath($uri);
    return self::useSeed(DRUPAL_ROOT . '/' . $module . '/' . $seedRel, $copy) ? base_path() . $module . '/' . $seedRel : $url;
  }

  /**
   * Decides what a refresh does with one stored copy.
   *
   * @return string
   *   'update', 'current', or the reason it is skipped.
   */
  public static function decide(?string $stored, string $old, string $new): string {
    if ($stored === NULL) {
      return 'the stored image file is missing';
    }
    if ($stored === $new) {
      return 'current';
    }
    return $stored === $old ? 'update' : 'the stored image was edited';
  }

  /**
   * Refreshes stored copies of replaced seed pictures. Safe to re-run.
   *
   * A copy is replaced only while the card still uses the seeded file and
   * that file is byte for byte the one first shipped. Anything an editor
   * changed or removed is left alone and logged.
   */
  public static function refresh(): string {
    if (!WebsiteViewSeeder::wanted() || !\Drupal::state()->get(WebsiteViewCatalog::STATE_SEEDED, FALSE)) {
      Cache::invalidateTags(ScriptureConnections::tags());
      return 'Website View pictures: nothing to refresh on this site.';
    }
    $etm = \Drupal::entityTypeManager();
    $fs = \Drupal::service('file_system');
    $log = \Drupal::logger('gs_web_app');
    $base = DRUPAL_ROOT . '/' . \Drupal::service('extension.list.module')->getPath('gs_web_app') . '/';
    $n = ['updated' => 0, 'current' => 0, 'skipped' => 0];
    $skip = static function (string $key, string $why) use ($log, &$n): void {
      $n['skipped']++;
      $log->notice('Skipped refreshing the Website View picture for @key: @why.', ['@key' => $key, '@why' => $why]);
    };
    foreach (self::REPLACED as $key => $old) {
      [$kind, $id] = explode(':', $key, 2);
      $uri = self::DIR . ($kind === 'c' ? 'category-' : 'layer-') . $id . '.webp';
      $src = $base . self::seedPath($uri);
      $found = $kind === 'c'
        ? $etm->getStorage('taxonomy_term')->loadByProperties(['vid' => WebsiteViewCatalog::VOCAB, 'field_wv_key' => $id])
        : $etm->getStorage('node')->loadByProperties(['type' => WebsiteViewCatalog::BUNDLE, 'field_wv_key' => $id]);
      $entity = reset($found);
      if (!$entity) {
        $skip($key, 'the card was removed');
        continue;
      }
      $media = $entity->get('field_wv_picture')->entity;
      $file = $media && $media->hasField('field_media_gs_image') ? $media->get('field_media_gs_image')->entity : NULL;
      if (!$file || $file->getFileUri() !== $uri) {
        $skip($key, 'an editor changed or removed the picture');
        continue;
      }
      if (!is_file($src)) {
        $skip($key, 'the seed image is missing');
        continue;
      }
      $path = $fs->realpath($uri);
      $stored = is_string($path) && is_file($path) ? (string) hash_file('sha256', $path) : NULL;
      $action = self::decide($stored, $old, (string) hash_file('sha256', $src));
      if ($action === 'current') {
        $n['current']++;
        continue;
      }
      if ($action !== 'update') {
        $skip($key, $action);
        continue;
      }
      try {
        $fs->copy($src, $uri, FileExists::Replace);
      }
      catch (\Drupal\Core\File\Exception\FileException $e) {
        $skip($key, 'the stored image could not be replaced');
        continue;
      }
      clearstatcache(TRUE, $path);
      $file->setSize(filesize($path));
      $file->save();
      if (function_exists('image_path_flush')) {
        image_path_flush($uri);
      }
      if ($size = getimagesize($path)) {
        $media->get('field_media_gs_image')->width = $size[0];
        $media->get('field_media_gs_image')->height = $size[1];
        $media->save();
      }
      $n['updated']++;
    }
    Cache::invalidateTags(array_merge([WebsiteViewCatalog::CACHE_TAG], ScriptureConnections::tags()));
    \Drupal::service('gs_core.export_scheduler')->markDirty();
    return "Website View pictures: {$n['updated']} refreshed, {$n['current']} already current, {$n['skipped']} skipped.";
  }

}
