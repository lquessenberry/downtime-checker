<?php

declare(strict_types=1);

namespace Drupal\gs_digest;

use Drupal\Component\Datetime\TimeInterface;
use Drupal\Core\Entity\EntityTypeManagerInterface;
use Drupal\Core\File\FileSystemInterface;

/**
 * Stores fielded gs_wiki_reference entities and deduplicated screenshot files.
 *
 * Strictly respects field_editorial_locked on both gs_wiki_page and
 * gs_wiki_reference entities.
 */
final class WikiReferenceStore {

  /**
   * Cached map of lowercase domain host => gs_app_domain term ID.
   *
   * @var array<string, int>|null
   */
  private ?array $domainTids = NULL;

  public function __construct(
    private readonly EntityTypeManagerInterface $entityTypeManager,
    private readonly FileSystemInterface $fileSystem,
    private readonly TimeInterface $time,
  ) {}

  /**
   * Upsert a gs_wiki_reference node and optionally attach a deduplicated file.
   */
  public function upsertWikiReference(
    array $ref,
    ?int $fileFid = NULL,
    string $alt = '',
    string $status = '',
    string $error = '',
    string $sha256 = '',
    string $captureKey = '',
    string $captureUrl = '',
  ): array {
    $slug = trim((string) ($ref['wiki_slug'] ?? ''));
    $domain = strtolower(trim((string) ($ref['app_domain'] ?? '')));
    $globeUrl = trim((string) ($ref['globe_url'] ?? ''));
    if ($slug === '' || $globeUrl === '') {
      return ['result' => 'skipped', 'reason' => 'missing slug or globe_url'];
    }
    if ($domain === '') {
      $domain = strtolower((string) parse_url($globeUrl, PHP_URL_HOST));
    }
    $storage = $this->entityTypeManager->getStorage('node');

    $wikiNodes = $storage->loadByProperties([
      'type' => 'gs_wiki_page',
      'field_machine_name' => $slug,
    ]);
    $wikiNode = $wikiNodes ? reset($wikiNodes) : NULL;
    $wikiNid = $wikiNode ? (int) $wikiNode->id() : NULL;
    $wikiTitle = $wikiNode ? $wikiNode->label() : $slug;

    $domainTid = $this->domainTid($domain);

    $existing = NULL;
    if ($captureKey !== '') {
      $ids = $storage->getQuery()
        ->accessCheck(FALSE)
        ->condition('type', 'gs_wiki_reference')
        ->condition('status', 1)
        ->condition('field_wiki_slug', $slug)
        ->condition('field_capture_key', $captureKey)
        ->sort('nid', 'ASC')
        ->range(0, 1)
        ->execute();
      if ($ids) {
        $existing = $storage->load(reset($ids));
      }
    }
    if (!$existing) {
      $ids = $storage->getQuery()
        ->accessCheck(FALSE)
        ->condition('type', 'gs_wiki_reference')
        ->condition('status', 1)
        ->condition('field_wiki_slug', $slug)
        ->condition('field_globe_url.uri', $globeUrl)
        ->sort('nid', 'ASC')
        ->range(0, 1)
        ->execute();
      if ($ids) {
        $existing = $storage->load(reset($ids));
      }
    }

    $isNew = ($existing === NULL);
    $locked = !$isNew && $existing->hasField('field_editorial_locked') && (bool) $existing->get('field_editorial_locked')->value;
    if ($locked) {
      return ['result' => 'preserved_locked', 'nid' => (int) $existing->id(), 'wiki_slug' => $slug];
    }

    $node = $existing ?? $storage->create(['type' => 'gs_wiki_reference']);
    if ($isNew) {
      $node->setOwnerId(1);
      $node->set('field_editorial_locked', FALSE);
    }

    $globeUrl = DomainRegistry::withDirectMapParams($globeUrl);
    $linkTitle = DomainRegistry::fixLinkTitleDomain($globeUrl, trim((string) ($ref['link_title'] ?? ('Open on ' . $domain))));
    $node->setTitle(mb_substr($wikiTitle . ' — ' . $domain, 0, 250));
    if ($wikiNid !== NULL) {
      $node->set('field_wiki_page', $wikiNid);
    }
    $node->set('field_wiki_slug', mb_substr($slug, 0, 191));
    if ($domainTid !== NULL) {
      $node->set('field_app_domain', ['target_id' => $domainTid]);
    }
    else {
      $node->set('field_app_domain', NULL);
      \Drupal::logger('gs_digest')->warning('Unknown gs_app_domain host @host for wiki ref @slug', [
        '@host' => $domain,
        '@slug' => $slug,
      ]);
    }
    $node->set('field_globe_url', ['uri' => $globeUrl, 'title' => mb_substr($linkTitle, 0, 255)]);
    $node->set('field_link_title', mb_substr($linkTitle, 0, 255));
    if ($captureUrl !== '') {
      $node->set('field_capture_url', mb_substr($captureUrl, 0, 1024));
    }
    if ($captureKey !== '') {
      $node->set('field_capture_key', mb_substr($captureKey, 0, 64));
    }
    $captureMode = trim((string) ($ref['capture_mode'] ?? 'url'));
    $node->set('field_capture_mode', mb_substr($captureMode, 0, 32));
    $node->set('field_toggle_key', mb_substr(trim((string) ($ref['toggle_key'] ?? '')), 0, 128));
    $node->set('field_sort_delta', (int) ($ref['sort_delta'] ?? 0));

    if ($status !== '') {
      $node->set('field_capture_status', mb_substr($status, 0, 32));
      if ($status === 'captured') {
        $node->set('field_captured_at', $this->time->getRequestTime());
        $node->set('field_capture_error', '');
      }
      elseif ($error !== '') {
        $node->set('field_capture_error', mb_substr($error, 0, 1000));
      }
    }
    if ($sha256 !== '') {
      $node->set('field_screenshot_hash', mb_substr($sha256, 0, 64));
    }
    if ($fileFid !== NULL && $fileFid > 0) {
      $node->set('field_screenshot', [
        'target_id' => $fileFid,
        'alt' => mb_substr($alt !== '' ? $alt : ($wikiTitle . ' on ' . $domain), 0, 512),
      ]);
    }

    $node->setPublished();
    $node->save();

    return [
      'result' => $isNew ? 'created' : 'updated',
      'nid' => (int) $node->id(),
      'wiki_slug' => $slug,
      'app_domain' => $domain,
      'globe_url' => $globeUrl,
    ];
  }

  /**
   * Resolve a lowercase domain host to its gs_app_domain taxonomy term ID.
   */
  public function domainTid(string $domain): ?int {
    if ($this->domainTids === NULL) {
      $this->domainTids = [];
      foreach ($this->entityTypeManager->getStorage('taxonomy_term')->loadByProperties(['vid' => 'gs_app_domain']) as $t) {
        $host = strtolower(trim((string) $t->get('field_domain_host')->value));
        if ($host !== '') {
          $this->domainTids[$host] = (int) $t->id();
        }
      }
    }
    $key = strtolower(trim($domain));
    return $key !== '' ? ($this->domainTids[$key] ?? NULL) : NULL;
  }

  /**
   * Fix broken or bare globe URLs on gs_wiki_page, respecting field_editorial_locked.
   */
  public function applyWikiGlobeUrlFix(string $slug, string $oldUrl, string $newUrl, string $linkTitle = ''): array {
    $storage = $this->entityTypeManager->getStorage('node');
    $nodes = $storage->loadByProperties([
      'type' => 'gs_wiki_page',
      'field_machine_name' => $slug,
    ]);
    if (!$nodes) {
      return ['result' => 'missing', 'slug' => $slug];
    }
    $node = reset($nodes);
    if ($node->hasField('field_editorial_locked') && (bool) $node->get('field_editorial_locked')->value) {
      return ['result' => 'preserved_locked', 'slug' => $slug];
    }
    $vals = $node->get('field_globe_links')->getValue();
    $updated = [];
    $seen = [];
    $changed = FALSE;
    foreach ($vals as $v) {
      $uri = (string) ($v['uri'] ?? '');
      $title = (string) ($v['title'] ?? '');
      if ($uri === $oldUrl) {
        $uri = $newUrl;
        if ($linkTitle !== '' && $title === '') {
          $title = $linkTitle;
        }
        $changed = TRUE;
      }
      if ($uri !== '' && !isset($seen[$uri])) {
        $seen[$uri] = TRUE;
        $updated[] = ['uri' => $uri, 'title' => $title];
      }
    }
    if (!$changed && !isset($seen[$newUrl])) {
      $updated[] = ['uri' => $newUrl, 'title' => $linkTitle ?: 'Open on map'];
      $changed = TRUE;
    }
    if ($changed) {
      $node->set('field_globe_links', $updated);
      $node->save();
      return ['result' => 'updated', 'slug' => $slug];
    }
    return ['result' => 'unchanged', 'slug' => $slug];
  }

  /**
   * Save one deduplicated WebP/PNG screenshot file under public://wiki-refs/ and
   * attach it to every gs_wiki_reference listed in the payload.
   */
  public function uploadReferenceCapture(array $payload): array {
    $captureKey = preg_replace('/[^a-z0-9_-]/i', '', (string) ($payload['capture_key'] ?? '')) ?? '';
    if ($captureKey === '') {
      throw new \InvalidArgumentException('capture_key is required');
    }
    $status = trim((string) ($payload['status'] ?? 'pending'));
    $error = trim((string) ($payload['error'] ?? ''));
    $captureUrl = trim((string) ($payload['capture_url'] ?? ''));
    $alt = trim((string) ($payload['alt'] ?? ''));
    $sha256 = trim((string) ($payload['sha256'] ?? ''));
    $ext = strtolower(preg_replace('/[^a-z0-9]/i', '', (string) ($payload['image_ext'] ?? 'webp')) ?? 'webp');
    if (!in_array($ext, ['webp', 'png', 'jpg', 'jpeg'], TRUE)) {
      $ext = 'webp';
    }

    $fileFid = NULL;
    $fileUri = NULL;
    $b64 = (string) ($payload['image_base64'] ?? '');
    if ($status === 'captured' && $b64 !== '') {
      $bytes = base64_decode($b64, TRUE);
      if ($bytes === FALSE || strlen($bytes) < 200) {
        throw new \InvalidArgumentException('invalid image_base64 bytes');
      }
      if ($sha256 === '') {
        $sha256 = hash('sha256', $bytes);
      }
      $dir = 'public://wiki-refs';
      $this->fileSystem->prepareDirectory($dir, FileSystemInterface::CREATE_DIRECTORY | FileSystemInterface::MODIFY_PERMISSIONS);
      $targetUri = $dir . '/' . $captureKey . '.' . $ext;
      $fileStorage = $this->entityTypeManager->getStorage('file');
      $existingFiles = $fileStorage->loadByProperties(['uri' => $targetUri]);
      $existingFile = $existingFiles ? reset($existingFiles) : NULL;
      $this->fileSystem->saveData($bytes, $targetUri, FileSystemInterface::EXISTS_REPLACE);
      if ($existingFile) {
        $existingFile->setSize(strlen($bytes));
        $existingFile->setPermanent();
        $existingFile->save();
        $fileFid = (int) $existingFile->id();
        $fileUri = $existingFile->getFileUri();
      }
      else {
        $mime = match ($ext) {
          'png' => 'image/png',
          'jpg', 'jpeg' => 'image/jpeg',
          default => 'image/webp',
        };
        $file = $fileStorage->create([
          'uri' => $targetUri,
          'filename' => $captureKey . '.' . $ext,
          'filemime' => $mime,
          'filesize' => strlen($bytes),
          'status' => 1,
          'uid' => 1,
        ]);
        $file->save();
        $fileFid = (int) $file->id();
        $fileUri = $targetUri;
      }
    }

    $refs = is_array($payload['references'] ?? NULL) ? $payload['references'] : [];
    $results = [];
    foreach ($refs as $r) {
      if (!is_array($r)) {
        continue;
      }
      $results[] = $this->upsertWikiReference($r, $fileFid, $alt, $status, $error, $sha256, $captureKey, $captureUrl);
    }

    return [
      'ok' => TRUE,
      'capture_key' => $captureKey,
      'file_fid' => $fileFid,
      'file_uri' => $fileUri,
      'public_url' => $fileUri ? ('/sites/default/files/' . substr($fileUri, strlen('public://'))) : NULL,
      'sha256' => $sha256,
      'status' => $status,
      'updated_refs' => count($results),
      'results' => $results,
    ];
  }

}
