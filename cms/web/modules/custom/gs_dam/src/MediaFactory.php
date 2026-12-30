<?php

declare(strict_types=1);

namespace Drupal\gs_dam;

use Drupal\Core\Entity\EntityTypeManagerInterface;
use Drupal\file\FileInterface;
use Drupal\media\MediaInterface;

/**
 * Creates reusable Drupal media that points at existing files (no copies).
 */
final class MediaFactory {

  public function __construct(
    private readonly EntityTypeManagerInterface $etm,
  ) {}

  /**
   * @param array<string, mixed> $asset
   * @return array{media_id:int,file_id:int}
   */
  public function ensure(array $asset, ?string $localPath): array {
    $bundle = $this->bundleFor((string) $asset['kind']);
    $uri = $this->uriFor($asset, $localPath);
    $file = $this->ensureFile($uri, (string) $asset['mime'], (int) $asset['bytes'], (int) ($asset['file_id'] ?? 0));
    $media = $this->ensureMedia($bundle, $file, $asset);
    $this->applyMetadata($media, $asset);
    return ['media_id' => (int) $media->id(), 'file_id' => (int) $file->id()];
  }

  public function bundleFor(string $kind): string {
    return match ($kind) {
      'video' => 'gs_video',
      'audio' => 'gs_audio',
      'icon' => 'gs_icon',
      'font' => 'gs_font',
      'document', 'file' => 'gs_document',
      default => 'gs_image',
    };
  }

  /**
   * @param array<string, mixed> $asset
   */
  private function uriFor(array $asset, ?string $localPath): string {
    if ($localPath) {
      $path = (string) $asset['path'];
      return 'gsdam://' . ltrim($path !== '' ? $path : basename($localPath), '/');
    }
    $remote = (string) ($asset['remote_url'] ?? '');
    if ($remote !== '') {
      return 'gsdam://remote/' . Policy::hashPrefix((string) $asset['sha256']);
    }
    return 'gsdam://missing/' . Policy::hashPrefix((string) $asset['sha256']);
  }

  private function ensureFile(string $uri, string $mime, int $bytes, int $fileId = 0): FileInterface {
    $storage = $this->etm->getStorage('file');
    if ($fileId > 0) {
      $loaded = $storage->load($fileId);
      if ($loaded instanceof FileInterface) {
        return $loaded;
      }
    }
    $existing = $storage->loadByProperties(['uri' => $uri]);
    if ($existing) {
      /** @var \Drupal\file\FileInterface $file */
      $file = reset($existing);
      return $file;
    }
    /** @var \Drupal\file\FileInterface $file */
    $file = $storage->create([
      'uri' => $uri,
      'filename' => basename(parse_url($uri, PHP_URL_PATH) ?: $uri),
      'filemime' => $mime,
      'filesize' => $bytes,
      'status' => 1,
    ]);
    $file->save();
    return $file;
  }

  /**
   * @param array<string, mixed> $asset
   */
  private function ensureMedia(string $bundle, FileInterface $file, array $asset): MediaInterface {
    $storage = $this->etm->getStorage('media');
    if (!empty($asset['media_id'])) {
      $loaded = $storage->load((int) $asset['media_id']);
      if ($loaded instanceof MediaInterface) {
        return $loaded;
      }
    }
    $sourceField = match ($bundle) {
      'gs_video' => 'field_media_video_file',
      'gs_icon' => 'field_media_image',
      'gs_audio' => 'field_media_gs_audio',
      'gs_font' => 'field_media_gs_file',
      'gs_document' => 'field_media_gs_file',
      default => 'field_media_gs_image',
    };
    $values = [
      'bundle' => $bundle,
      'name' => mb_substr((string) ($asset['alt'] ?: basename((string) $asset['path'] ?: $asset['remote_url'])), 0, 255),
      'status' => ($asset['visibility'] ?? '') === 'public' ? 1 : 0,
    ];
    if ($sourceField === 'field_media_image' || $sourceField === 'field_media_gs_image') {
      $values[$sourceField] = [
        'target_id' => $file->id(),
        'alt' => (string) ($asset['alt'] ?: 'Media asset'),
      ];
    }
    else {
      $values[$sourceField] = ['target_id' => $file->id()];
    }
    /** @var \Drupal\media\MediaInterface $media */
    $media = $storage->create($values);
    $media->save();
    return $media;
  }

  /**
   * @param array<string, mixed> $asset
   */
  private function applyMetadata(MediaInterface $media, array $asset): void {
    $map = [
      'field_dam_sha256' => (string) $asset['sha256'],
      'field_dam_domains' => implode(', ', $asset['domains'] ?? []),
      'field_dam_section' => (string) ($asset['section'] ?? ''),
      'field_dam_feature' => (string) ($asset['feature'] ?? ''),
      'field_dam_tags' => implode(', ', $asset['tags'] ?? []),
      'field_dam_credit' => (string) ($asset['credit'] ?? ''),
      'field_dam_source' => (string) ($asset['source'] ?? ''),
      'field_dam_license' => (string) ($asset['license'] ?? ''),
      'field_dam_visibility' => (string) ($asset['visibility'] ?? 'staff'),
      'field_dam_focal' => ((int) ($asset['focal_x'] ?? 50)) . ',' . ((int) ($asset['focal_y'] ?? 50)),
    ];
    $changed = FALSE;
    foreach ($map as $field => $value) {
      if (!$media->hasField($field)) {
        continue;
      }
      $current = trim((string) $media->get($field)->value);
      if ($value === '' && $current !== '') {
        continue;
      }
      if ($current === $value) {
        continue;
      }
      $media->set($field, $value);
      $changed = TRUE;
    }
    if ($changed) {
      $media->save();
    }
  }

}
