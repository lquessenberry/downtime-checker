<?php

declare(strict_types=1);

namespace Drupal\gs_dam;

/**
 * Public-media policy: visibility, memorial tone, and forbidden copy.
 */
final class Policy {

  public static function cleanText(string $value): string {
    $value = trim(preg_replace('/\s+/', ' ', $value) ?? $value);
    $value = preg_replace('/\bOSINT\b/i', '', $value) ?? $value;
    $value = preg_replace('/\bNUKEMAP\b/i', '', $value) ?? $value;
    return trim($value);
  }

  /**
   * @param array<string, mixed> $asset
   */
  public static function isPubliclyCacheable(array $asset): bool {
    return ($asset['visibility'] ?? '') === 'public';
  }

  /**
   * @param array<string, mixed> $asset
   */
  public static function isSearchIndexable(array $asset, bool $staff = FALSE): bool {
    $visibility = (string) ($asset['visibility'] ?? 'staff');
    if ($visibility === 'public') {
      return TRUE;
    }
    return $staff && in_array($visibility, ['staff', 'subscriber'], TRUE);
  }

  /**
   * Anonymous visitors never receive staff, subscriber, or restricted bytes.
   *
   * @param array<string, mixed> $asset
   */
  public static function mayServe(array $asset, bool $authenticatedStaff): bool {
    $visibility = (string) ($asset['visibility'] ?? 'staff');
    if ($visibility === 'public') {
      return TRUE;
    }
    return $authenticatedStaff;
  }

  public static function hashPrefix(string $sha256): string {
    return substr(strtolower($sha256), 0, 16);
  }

  public static function publicUrl(string $sha256, string $variant = 'orig', string $ext = ''): string {
    $hash = self::hashPrefix($sha256);
    $variant = preg_replace('/[^a-z0-9_-]/', '', strtolower($variant)) ?: 'orig';
    $ext = preg_replace('/[^a-z0-9]/', '', strtolower($ext));
    $name = $variant === 'orig' ? 'orig' : $variant;
    if ($ext !== '') {
      $name .= '.' . $ext;
    }
    return '/media/dam/' . $hash . '/' . $name;
  }

}
