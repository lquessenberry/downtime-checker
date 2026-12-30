<?php

declare(strict_types=1);

namespace Drupal\gs_dam;

/**
 * Builds small WebP/AVIF derivatives for public images.
 *
 * Originals are never rewritten. Derivatives live in a bounded cache directory
 * so the 3 GB CMS volume is not filled with duplicate masters.
 */
final class VariantBuilder {

  public const WIDTHS = [
    'w640' => 640,
    'w1280' => 1280,
    'w1920' => 1920,
  ];

  public function __construct(
    private readonly string $cacheDir = '',
    private readonly int $maxCacheBytes = 80_000_000,
  ) {}

  private function dir(): string {
    return $this->cacheDir !== '' ? $this->cacheDir : DamPaths::variantDir();
  }

  public function cacheDir(): string {
    return $this->dir();
  }

  /**
   * @return array{path:string,mime:string}|null
   */
  public function build(string $source, string $sha256, string $variant, string $format): ?array {
    if (!isset(self::WIDTHS[$variant]) || !in_array($format, ['webp', 'avif', 'jpg'], TRUE)) {
      return NULL;
    }
    if (!is_file($source) || !function_exists('imagecreatefromstring')) {
      return NULL;
    }
    $ext = $format === 'jpg' ? 'jpg' : $format;
    if ($format === 'avif' && !function_exists('imageavif')) {
      $format = 'webp';
      $ext = 'webp';
    }
    if ($format === 'webp' && !function_exists('imagewebp')) {
      return NULL;
    }
    $destDir = rtrim($this->dir(), '/') . '/' . Policy::hashPrefix($sha256);
    $dest = $destDir . '/' . $variant . '.' . $ext;
    if (is_file($dest)) {
      return ['path' => $dest, 'mime' => $format === 'jpg' ? 'image/jpeg' : 'image/' . $format];
    }
    $raw = @file_get_contents($source);
    if ($raw === FALSE) {
      return NULL;
    }
    $im = @imagecreatefromstring($raw);
    if ($im === FALSE) {
      return NULL;
    }
    $srcW = imagesx($im);
    $srcH = imagesy($im);
    $targetW = min(self::WIDTHS[$variant], $srcW);
    $targetH = (int) max(1, round($srcH * ($targetW / max(1, $srcW))));
    $dst = imagecreatetruecolor($targetW, $targetH);
    if ($dst === FALSE) {
      imagedestroy($im);
      return NULL;
    }
    imagealphablending($dst, FALSE);
    imagesavealpha($dst, TRUE);
    imagecopyresampled($dst, $im, 0, 0, 0, 0, $targetW, $targetH, $srcW, $srcH);
    imagedestroy($im);
    if (!is_dir($destDir) && !@mkdir($destDir, 0775, TRUE) && !is_dir($destDir)) {
      imagedestroy($dst);
      return NULL;
    }
    $ok = FALSE;
    if ($format === 'avif') {
      $ok = @imageavif($dst, $dest, 48);
    }
    elseif ($format === 'webp') {
      $ok = @imagewebp($dst, $dest, 78);
    }
    else {
      $ok = @imagejpeg($dst, $dest, 82);
    }
    imagedestroy($dst);
    if (!$ok || !is_file($dest)) {
      return NULL;
    }
    $this->trimCache();
    return ['path' => $dest, 'mime' => $format === 'jpg' ? 'image/jpeg' : 'image/' . $format];
  }

  public function invalidate(string $sha256): void {
    $dir = rtrim($this->dir(), '/') . '/' . Policy::hashPrefix($sha256);
    if (!is_dir($dir)) {
      return;
    }
    foreach (glob($dir . '/*') ?: [] as $file) {
      @unlink($file);
    }
    @rmdir($dir);
  }

  private function trimCache(): void {
    $total = 0;
    $files = [];
    foreach (glob(rtrim($this->dir(), '/') . '/*/*') ?: [] as $file) {
      $size = (int) @filesize($file);
      $total += $size;
      $files[] = ['path' => $file, 'mtime' => (int) @filemtime($file), 'size' => $size];
    }
    if ($total <= $this->maxCacheBytes) {
      return;
    }
    usort($files, static fn ($a, $b) => $a['mtime'] <=> $b['mtime']);
    foreach ($files as $file) {
      @unlink($file['path']);
      $total -= $file['size'];
      if ($total <= $this->maxCacheBytes) {
        break;
      }
    }
  }

}
