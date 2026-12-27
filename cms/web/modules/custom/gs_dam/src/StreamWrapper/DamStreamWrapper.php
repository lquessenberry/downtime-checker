<?php

declare(strict_types=1);

namespace Drupal\gs_dam\StreamWrapper;

use Drupal\Core\StreamWrapper\StreamWrapperInterface;
use Drupal\gs_dam\Policy;

/**
 * Read-only stream wrapper so Drupal media can reuse files in place.
 */
final class DamStreamWrapper implements StreamWrapperInterface {

  protected string $uri = '';

  /** @var resource|null */
  protected $handle = NULL;

  public function setUri($uri) {
    $this->uri = $uri;
  }

  public function getUri() {
    return $this->uri;
  }

  public function getTarget($uri = NULL) {
    $uri = $uri ?? $this->uri;
    $target = preg_replace('/^gsdam:\/\//', '', $uri) ?? '';
    return ltrim($target, '/');
  }

  public function getExternalUrl() {
    $target = $this->getTarget();
    if (str_starts_with($target, 'remote/')) {
      return '';
    }
    return '/' . $target;
  }

  public function realpath() {
    $target = $this->getTarget();
    if ($target === '' || str_contains($target, '..') || str_starts_with($target, 'remote/') || str_starts_with($target, 'missing/')) {
      return FALSE;
    }
    $repo = self::repoRoot();
    $cms = DRUPAL_ROOT ? dirname(DRUPAL_ROOT) : $repo . '/cms';
    foreach ([$repo . '/' . $target, $cms . '/' . preg_replace('#^cms/#', '', $target)] as $path) {
      if (is_file($path)) {
        return $path;
      }
    }
    return FALSE;
  }

  public static function getType() {
    return StreamWrapperInterface::READ_VISIBLE;
  }

  public function getName() {
    return 'Global Status DAM';
  }

  public function getDescription() {
    return 'Referenced media files that stay in their original location.';
  }

  public function dirname($uri = NULL) {
    $path = $this->realpath();
    return $path ? dirname($path) : FALSE;
  }

  public function stream_open($path, $mode, $options, &$opened_path) {
    if (str_contains($mode, 'w') || str_contains($mode, 'a') || str_contains($mode, '+')) {
      return FALSE;
    }
    $real = $this->realpath();
    if (!$real) {
      return FALSE;
    }
    $this->handle = fopen($real, 'rb');
    return (bool) $this->handle;
  }

  public function stream_close() {
    if (is_resource($this->handle)) {
      fclose($this->handle);
    }
    $this->handle = NULL;
  }

  public function stream_read($count) {
    return $this->handle ? fread($this->handle, $count) : FALSE;
  }

  public function stream_write($data) {
    return FALSE;
  }

  public function stream_eof() {
    return $this->handle ? feof($this->handle) : TRUE;
  }

  public function stream_seek($offset, $whence = SEEK_SET) {
    return $this->handle ? fseek($this->handle, $offset, $whence) === 0 : FALSE;
  }

  public function stream_tell() {
    return $this->handle ? ftell($this->handle) : FALSE;
  }

  public function stream_stat() {
    $real = $this->realpath();
    return $real ? stat($real) : FALSE;
  }

  public function stream_flush() {
    return TRUE;
  }

  public function stream_lock($operation) {
    return FALSE;
  }

  public function stream_metadata($path, $option, $value) {
    return FALSE;
  }

  public function stream_truncate($new_size) {
    return FALSE;
  }

  public function stream_cast($cast_as) {
    return $this->handle ?: FALSE;
  }

  public function stream_set_option($option, $arg1, $arg2) {
    return FALSE;
  }

  public function unlink($uri) {
    return FALSE;
  }

  public function rename($from_uri, $to_uri) {
    return FALSE;
  }

  public function mkdir($uri, $mode, $options) {
    return FALSE;
  }

  public function rmdir($uri, $options) {
    return FALSE;
  }

  public function url_stat($path, $flags) {
    $this->setUri($path);
    $real = $this->realpath();
    return $real ? stat($real) : FALSE;
  }

  public function dir_opendir($path, $options) {
    return FALSE;
  }

  public function dir_readdir() {
    return FALSE;
  }

  public function dir_rewinddir() {
    return FALSE;
  }

  public function dir_closedir() {
    return FALSE;
  }

  public static function repoRoot(): string {
    $env = getenv('GS_DAM_REPO_ROOT');
    if (is_string($env) && $env !== '' && is_dir($env)) {
      return rtrim($env, '/');
    }
    $drupal = defined('DRUPAL_ROOT') ? DRUPAL_ROOT : '';
    if ($drupal !== '') {
      $cms = dirname($drupal);
      $repo = dirname($cms);
      if (is_dir($repo . '/cms')) {
        return $repo;
      }
      return $cms;
    }
    return getcwd() ?: '.';
  }

}
