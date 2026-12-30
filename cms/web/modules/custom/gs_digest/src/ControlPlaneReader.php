<?php

declare(strict_types=1);

namespace Drupal\gs_digest;

use Drupal\Component\Utility\Unicode;
use Drupal\Core\Database\Connection;
use Drupal\Core\Entity\EntityTypeManagerInterface;
use Drupal\Core\Extension\ModuleHandlerInterface;
use Symfony\Component\HttpFoundation\RequestStack;

/**
 * Reads canonical fielded digest & wiki data on both control plane and brand multisites.
 *
 * On the control plane (sites/default), queries Drupal's active database.
 * On the 8 brand multisites, opens /data/db/gs.sqlite read-only (zero DB duplication!).
 */
final class ControlPlaneReader {

  private ?\PDO $roPdo = NULL;

  public function __construct(
    private readonly EntityTypeManagerInterface $entityTypeManager,
    private readonly Connection $database,
    private readonly ModuleHandlerInterface $moduleHandler,
    private readonly RequestStack $requests,
  ) {}

  private function pdo(): \PDO {
    if ($this->roPdo !== NULL) {
      return $this->roPdo;
    }
    $path = DomainRegistry::isControlPlane()
      ? (getenv('DRUPAL_SQLITE_PATH') ?: '/data/db/gs.sqlite')
      : (is_readable('/data/db/gs.sqlite') ? '/data/db/gs.sqlite' : (getenv('GS_CONTROL_SQLITE') ?: '/data/db/gs.sqlite'));
    if (!is_readable($path)) {
      throw new \RuntimeException('Control plane SQLite database not readable: ' . $path);
    }
    $opts = [
      \PDO::ATTR_ERRMODE => \PDO::ERRMODE_EXCEPTION,
      \PDO::ATTR_DEFAULT_FETCH_MODE => \PDO::FETCH_ASSOC,
    ];
    if (defined('PDO::SQLITE_ATTR_OPEN_FLAGS') && defined('PDO::SQLITE_OPEN_READONLY')) {
      $opts[\PDO::SQLITE_ATTR_OPEN_FLAGS] = \PDO::SQLITE_OPEN_READONLY;
    }
    $pdo = new \PDO('sqlite:' . $path, NULL, NULL, $opts);
    // Match Drupal's SQLite driver so COLLATE NOCASE_UTF8 columns work on raw PDO.
    if (method_exists($pdo, 'createCollation')) {
      $pdo->createCollation('NOCASE_UTF8', [Unicode::class, 'strcasecmp']);
    }
    elseif (method_exists($pdo, 'sqliteCreateCollation')) {
      $pdo->sqliteCreateCollation('NOCASE_UTF8', [Unicode::class, 'strcasecmp']);
    }
    $this->roPdo = $pdo;
    return $pdo;
  }

  public function available(): bool {
    try {
      $stmt = $this->pdo()->query("SELECT COUNT(*) FROM sqlite_master WHERE type='table' AND name='node_field_data'");
      return ((int) $stmt->fetchColumn()) > 0;
    }
    catch (\Throwable $e) {
      \Drupal::logger('gs_digest')->warning('Control plane check failed: @msg', ['@msg' => $e->getMessage()]);
      return FALSE;
    }
  }

  /** @return array<string, int> domain_host => digest_count */
  public function digestCountsByDomain(): array {
    $out = array_fill_keys(array_keys(DomainRegistry::DOMAINS), 0);
    try {
      $rows = $this->pdo()->query(
        "SELECT dh.field_domain_host_value domain, COUNT(DISTINCT n.nid) c
         FROM node_field_data n
         INNER JOIN node__field_app_domain ad ON ad.entity_id = n.nid
         INNER JOIN taxonomy_term__field_domain_host dh ON dh.entity_id = ad.field_app_domain_target_id
         WHERE n.type = 'gs_news_digest' AND n.status = 1
         GROUP BY dh.field_domain_host_value"
      )->fetchAll();
      foreach ($rows as $r) {
        if (isset($out[$r['domain']])) {
          $out[$r['domain']] = (int) $r['c'];
        }
      }
    }
    catch (\Throwable $e) {
      \Drupal::logger('gs_digest')->warning('Control plane query failed: @msg', ['@msg' => $e->getMessage()]);
    }
    return $out;
  }

  /** @return array<string, int> domain_host => wiki_count */
  public function wikiCountsByDomain(): array {
    $out = array_fill_keys(array_keys(DomainRegistry::DOMAINS), 0);
    try {
      $rows = $this->pdo()->query(
        "SELECT dh.field_domain_host_value domain, COUNT(DISTINCT n.nid) c
         FROM node_field_data n
         INNER JOIN node__field_wiki_space ws ON ws.entity_id = n.nid AND ws.field_wiki_space_value = 'app_reference'
         INNER JOIN node__field_app_domains ad ON ad.entity_id = n.nid
         INNER JOIN taxonomy_term__field_domain_host dh ON dh.entity_id = ad.field_app_domains_target_id
         WHERE n.type = 'gs_wiki_page' AND n.status = 1
         GROUP BY dh.field_domain_host_value"
      )->fetchAll();
      foreach ($rows as $r) {
        if (isset($out[$r['domain']])) {
          $out[$r['domain']] = (int) $r['c'];
        }
      }
    }
    catch (\Throwable $e) {
      \Drupal::logger('gs_digest')->warning('Control plane query failed: @msg', ['@msg' => $e->getMessage()]);
    }
    return $out;
  }

  /** @return list<array<string, mixed>> */
  public function listDigests(?string $domain = NULL, int $limit = 100): array {
    $params = [];
    $where = "n.type = 'gs_news_digest' AND n.status = 1";
    if ($domain !== NULL && DomainRegistry::isValidDomain($domain)) {
      $where .= ' AND dh.field_domain_host_value = :d';
      $params[':d'] = $domain;
    }
    $sql = "SELECT n.nid, n.title,
        m.field_machine_name_value slug,
        dh.field_domain_host_value domain,
        dd.field_digest_date_value digest_date,
        h.field_headline_value headline,
        dk.field_deck_value deck,
        ps.field_publication_state_value pub_state,
        uc.field_update_count_value update_count,
        lk.field_editorial_locked_value locked
      FROM node_field_data n
      LEFT JOIN node__field_machine_name m ON m.entity_id = n.nid
      LEFT JOIN node__field_app_domain ad ON ad.entity_id = n.nid
      LEFT JOIN taxonomy_term__field_domain_host dh ON dh.entity_id = ad.field_app_domain_target_id
      LEFT JOIN node__field_digest_date dd ON dd.entity_id = n.nid
      LEFT JOIN node__field_headline h ON h.entity_id = n.nid
      LEFT JOIN node__field_deck dk ON dk.entity_id = n.nid
      LEFT JOIN node__field_publication_state ps ON ps.entity_id = n.nid
      LEFT JOIN node__field_update_count uc ON uc.entity_id = n.nid
      LEFT JOIN node__field_editorial_locked lk ON lk.entity_id = n.nid
      WHERE $where
      ORDER BY dd.field_digest_date_value DESC, n.nid DESC
      LIMIT " . max(1, min(500, $limit));
    try {
      $st = $this->pdo()->prepare($sql);
      $st->execute($params);
      return $st->fetchAll();
    }
    catch (\Throwable $e) {
      \Drupal::logger('gs_digest')->warning('Control plane query failed: @msg', ['@msg' => $e->getMessage()]);
      return [];
    }
  }

  /** @return array<string, mixed>|null */
  public function loadDigest(?string $domain, ?string $date = NULL, ?string $slug = NULL): ?array {
    $params = [];
    if ($slug !== NULL) {
      $where = "n.type = 'gs_news_digest' AND n.status = 1 AND m.field_machine_name_value = :slug";
      $params[':slug'] = $slug;
    }
    else {
      $where = "n.type = 'gs_news_digest' AND n.status = 1 AND dh.field_domain_host_value = :d AND dd.field_digest_date_value = :dt";
      $params[':d'] = (string) $domain;
      $params[':dt'] = (string) $date;
    }
    $sql = "SELECT n.nid, n.title,
        m.field_machine_name_value slug,
        dh.field_domain_host_value domain,
        dd.field_digest_date_value digest_date,
        h.field_headline_value headline,
        dk.field_deck_value deck,
        en.field_editorial_notes_value editorial_notes,
        ps.field_publication_state_value pub_state,
        uc.field_update_count_value update_count,
        lk.field_editorial_locked_value locked
      FROM node_field_data n
      LEFT JOIN node__field_machine_name m ON m.entity_id = n.nid
      LEFT JOIN node__field_app_domain ad ON ad.entity_id = n.nid
      LEFT JOIN taxonomy_term__field_domain_host dh ON dh.entity_id = ad.field_app_domain_target_id
      LEFT JOIN node__field_digest_date dd ON dd.entity_id = n.nid
      LEFT JOIN node__field_headline h ON h.entity_id = n.nid
      LEFT JOIN node__field_deck dk ON dk.entity_id = n.nid
      LEFT JOIN node__field_editorial_notes en ON en.entity_id = n.nid
      LEFT JOIN node__field_publication_state ps ON ps.entity_id = n.nid
      LEFT JOIN node__field_update_count uc ON uc.entity_id = n.nid
      LEFT JOIN node__field_editorial_locked lk ON lk.entity_id = n.nid
      WHERE $where
      LIMIT 1";
    $st = $this->pdo()->prepare($sql);
    $st->execute($params);
    $row = $st->fetch();
    if (!$row) {
      return NULL;
    }
    $nid = (int) $row['nid'];
    $row['entries'] = $this->fetchDigestEntries($nid);
    $row['wiki_entries'] = $this->fetchReferencedWiki($nid, 'node__field_wiki_entries', 'field_wiki_entries_target_id');
    $row['layers'] = $this->fetchReferencedNodes($nid, 'node__field_layers', 'field_layers_target_id');
    $row['pins'] = $this->fetchReferencedNodes($nid, 'node__field_pins', 'field_pins_target_id');
    $row['globe_links'] = $this->fetchLinks($nid, 'node__field_globe_links', 'field_globe_links');
    $row['content_items'] = $this->fetchReferencedNodes($nid, 'node__field_content_item', 'field_content_item_target_id', FALSE);
    $row['neighbors'] = $this->fetchDigestNeighbors((string) $row['domain'], (string) $row['digest_date']);
    return $row;
  }

  private function fetchDigestEntries(int $digestNid): array {
    $sql = "SELECT n.nid, n.title,
        pr.field_pr_number_value pr,
        sh.field_commit_sha_value sha,
        ca.field_committed_at_value committed_at,
        uk.field_update_kind_value kind,
        sm.field_summary_value summary,
        fn.field_framing_note_value framing_note,
        su.field_source_url_uri source_uri,
        su.field_source_url_title source_title,
        lk.field_editorial_locked_value locked
      FROM node__field_digest_entries de
      INNER JOIN node_field_data n ON n.nid = de.field_digest_entries_target_id AND n.status = 1
      LEFT JOIN node__field_pr_number pr ON pr.entity_id = n.nid
      LEFT JOIN node__field_commit_sha sh ON sh.entity_id = n.nid
      LEFT JOIN node__field_committed_at ca ON ca.entity_id = n.nid
      LEFT JOIN node__field_update_kind uk ON uk.entity_id = n.nid
      LEFT JOIN node__field_summary sm ON sm.entity_id = n.nid
      LEFT JOIN node__field_framing_note fn ON fn.entity_id = n.nid
      LEFT JOIN node__field_source_url su ON su.entity_id = n.nid
      LEFT JOIN node__field_editorial_locked lk ON lk.entity_id = n.nid
      WHERE de.entity_id = :nid
      ORDER BY de.delta ASC";
    $st = $this->pdo()->prepare($sql);
    $st->execute([':nid' => $digestNid]);
    $entries = $st->fetchAll();
    foreach ($entries as &$e) {
      $enid = (int) $e['nid'];
      $e['wiki_entries'] = $this->fetchReferencedWiki($enid, 'node__field_wiki_entries', 'field_wiki_entries_target_id');
      $e['layers'] = $this->fetchReferencedNodes($enid, 'node__field_layers', 'field_layers_target_id');
      $e['pins'] = $this->fetchReferencedNodes($enid, 'node__field_pins', 'field_pins_target_id');
      $e['globe_links'] = $this->fetchLinks($enid, 'node__field_globe_links', 'field_globe_links');
    }
    return $entries;
  }

  private function fetchDigestNeighbors(string $domain, string $date): array {
    $prev = $this->pdo()->prepare(
      "SELECT dd.field_digest_date_value d, n.title
       FROM node_field_data n
       INNER JOIN node__field_app_domain ad ON ad.entity_id = n.nid
       INNER JOIN taxonomy_term__field_domain_host dh ON dh.entity_id = ad.field_app_domain_target_id
       INNER JOIN node__field_digest_date dd ON dd.entity_id = n.nid
       WHERE n.type='gs_news_digest' AND n.status=1 AND dh.field_domain_host_value=:dom AND dd.field_digest_date_value < :dt
       ORDER BY dd.field_digest_date_value DESC LIMIT 1"
    );
    $prev->execute([':dom' => $domain, ':dt' => $date]);
    $next = $this->pdo()->prepare(
      "SELECT dd.field_digest_date_value d, n.title
       FROM node_field_data n
       INNER JOIN node__field_app_domain ad ON ad.entity_id = n.nid
       INNER JOIN taxonomy_term__field_domain_host dh ON dh.entity_id = ad.field_app_domain_target_id
       INNER JOIN node__field_digest_date dd ON dd.entity_id = n.nid
       WHERE n.type='gs_news_digest' AND n.status=1 AND dh.field_domain_host_value=:dom AND dd.field_digest_date_value > :dt
       ORDER BY dd.field_digest_date_value ASC LIMIT 1"
    );
    $next->execute([':dom' => $domain, ':dt' => $date]);
    return ['prev' => $prev->fetch() ?: NULL, 'next' => $next->fetch() ?: NULL];
  }

  /** @return list<array<string, mixed>> */
  public function listWikiPages(?string $domain = NULL, ?string $space = NULL, ?string $search = NULL, ?string $typeFilter = NULL, int $limit = 400): array {
    $params = [];
    $where = "n.type = 'gs_wiki_page' AND n.status = 1";
    if ($space !== NULL && $space !== '') {
      $where .= ' AND ws.field_wiki_space_value = :space';
      $params[':space'] = $space;
    }
    if ($domain !== NULL && DomainRegistry::isValidDomain($domain)) {
      $where .= ' AND EXISTS (
        SELECT 1 FROM node__field_app_domains fad
        INNER JOIN taxonomy_term__field_domain_host fdh ON fdh.entity_id = fad.field_app_domains_target_id
        WHERE fad.entity_id = n.nid AND fdh.field_domain_host_value = :dom
      )';
      $params[':dom'] = $domain;
    }
    if ($typeFilter !== NULL && isset(DomainRegistry::ENTRY_TYPES[$typeFilter])) {
      $where .= ' AND ttd.description__value = :etype';
      $params[':etype'] = $typeFilter;
    }
    if ($search !== NULL && trim($search) !== '') {
      $where .= ' AND (n.title LIKE :q OR m.field_machine_name_value LIKE :q OR b.field_body_md_value LIKE :q)';
      $params[':q'] = '%' . trim($search) . '%';
    }
    $sql = "SELECT n.nid, n.title,
        m.field_machine_name_value slug,
        ws.field_wiki_space_value space,
        au.field_audience_value audience,
        ttd.name entry_type_label,
        ttd.description__value entry_type_slug,
        lp.field_link_precision_value link_precision,
        lk.field_editorial_locked_value locked
      FROM node_field_data n
      LEFT JOIN node__field_machine_name m ON m.entity_id = n.nid
      LEFT JOIN node__field_wiki_space ws ON ws.entity_id = n.nid
      LEFT JOIN node__field_audience au ON au.entity_id = n.nid
      LEFT JOIN node__field_body_md b ON b.entity_id = n.nid
      LEFT JOIN node__field_wiki_entry_type et ON et.entity_id = n.nid
      LEFT JOIN taxonomy_term_field_data ttd ON ttd.tid = et.field_wiki_entry_type_target_id
      LEFT JOIN node__field_link_precision lp ON lp.entity_id = n.nid
      LEFT JOIN node__field_editorial_locked lk ON lk.entity_id = n.nid
      WHERE $where
      ORDER BY ws.field_wiki_space_value ASC, n.title ASC
      LIMIT " . max(1, min(5000, $limit));
    try {
      $st = $this->pdo()->prepare($sql);
      $st->execute($params);
      return $st->fetchAll();
    }
    catch (\Throwable $e) {
      \Drupal::logger('gs_digest')->warning('Control plane query failed: @msg', ['@msg' => $e->getMessage()]);
      return [];
    }
  }

  /** @return array<string, mixed>|null */
  public function loadWikiPage(string $slug): ?array {
    $sql = "SELECT n.nid, n.title,
        m.field_machine_name_value slug,
        ws.field_wiki_space_value space,
        au.field_audience_value audience,
        b.field_body_md_value body_md,
        u.field_url_uri source_uri,
        ttd.name entry_type_label,
        ttd.description__value entry_type_slug,
        lp.field_link_precision_value link_precision,
        fn.field_framing_note_value framing_note,
        lat.field_geo_lat_value lat,
        lon.field_geo_lon_value lon,
        lk.field_editorial_locked_value locked
      FROM node_field_data n
      INNER JOIN node__field_machine_name m ON m.entity_id = n.nid AND m.field_machine_name_value = :slug
      LEFT JOIN node__field_wiki_space ws ON ws.entity_id = n.nid
      LEFT JOIN node__field_audience au ON au.entity_id = n.nid
      LEFT JOIN node__field_body_md b ON b.entity_id = n.nid
      LEFT JOIN node__field_url u ON u.entity_id = n.nid
      LEFT JOIN node__field_wiki_entry_type et ON et.entity_id = n.nid
      LEFT JOIN taxonomy_term_field_data ttd ON ttd.tid = et.field_wiki_entry_type_target_id
      LEFT JOIN node__field_link_precision lp ON lp.entity_id = n.nid
      LEFT JOIN node__field_framing_note fn ON fn.entity_id = n.nid
      LEFT JOIN node__field_geo_lat lat ON lat.entity_id = n.nid
      LEFT JOIN node__field_geo_lon lon ON lon.entity_id = n.nid
      LEFT JOIN node__field_editorial_locked lk ON lk.entity_id = n.nid
      WHERE n.type = 'gs_wiki_page' AND n.status = 1
      LIMIT 1";
    $st = $this->pdo()->prepare($sql);
    $st->execute([':slug' => $slug]);
    $row = $st->fetch();
    if (!$row) {
      return NULL;
    }
    $nid = (int) $row['nid'];
    $row['domains'] = $this->fetchWikiDomains($nid);
    $row['globe_links'] = $this->fetchLinks($nid, 'node__field_globe_links', 'field_globe_links');
    $row['map_references'] = $this->fetchWikiReferences($nid, (string) ($row['slug'] ?? ''));
    $row['layers'] = $this->fetchReferencedNodes($nid, 'node__field_layers', 'field_layers_target_id');
    $row['pins'] = $this->fetchReferencedNodes($nid, 'node__field_pins', 'field_pins_target_id');
    $row['news_digests'] = $this->fetchWikiDigests($nid);
    $row['source_commits'] = $this->fetchMultiString($nid, 'node__field_source_commits', 'field_source_commits_value');
    return $row;
  }

  public function stats(): array {
    $out = [
      'digests' => 0,
      'entries' => 0,
      'wiki_app_ref' => 0,
      'wiki_pyrateradio' => 0,
      'wiki_operations' => 0,
      'locked_digests' => 0,
      'locked_wiki' => 0,
      'by_domain' => [],
      'by_entry_type' => [],
    ];
    try {
      $pdo = $this->pdo();
      $out['digests'] = (int) $pdo->query("SELECT COUNT(*) FROM node_field_data WHERE type='gs_news_digest' AND status=1")->fetchColumn();
      $out['entries'] = (int) $pdo->query("SELECT COUNT(*) FROM node_field_data WHERE type='gs_digest_entry' AND status=1")->fetchColumn();
      $out['wiki_app_ref'] = (int) $pdo->query("SELECT COUNT(*) FROM node_field_data n INNER JOIN node__field_wiki_space s ON s.entity_id=n.nid WHERE n.type='gs_wiki_page' AND s.field_wiki_space_value='app_reference'")->fetchColumn();
      $out['wiki_pyrateradio'] = (int) $pdo->query("SELECT COUNT(*) FROM node_field_data n INNER JOIN node__field_wiki_space s ON s.entity_id=n.nid WHERE n.type='gs_wiki_page' AND s.field_wiki_space_value='pyrateradio'")->fetchColumn();
      $out['wiki_operations'] = (int) $pdo->query("SELECT COUNT(*) FROM node_field_data n INNER JOIN node__field_wiki_space s ON s.entity_id=n.nid WHERE n.type='gs_wiki_page' AND s.field_wiki_space_value='operations'")->fetchColumn();
      $out['locked_digests'] = (int) $pdo->query("SELECT COUNT(*) FROM node__field_editorial_locked WHERE bundle='gs_news_digest' AND field_editorial_locked_value=1")->fetchColumn();
      $out['locked_wiki'] = (int) $pdo->query("SELECT COUNT(*) FROM node__field_editorial_locked WHERE bundle='gs_wiki_page' AND field_editorial_locked_value=1")->fetchColumn();

      $dCounts = $this->digestCountsByDomain();
      $wCounts = $this->wikiCountsByDomain();
      $ranges = [];
      foreach ($pdo->query(
        "SELECT dh.field_domain_host_value dom, MIN(dd.field_digest_date_value) min_d, MAX(dd.field_digest_date_value) max_d, SUM(COALESCE(uc.field_update_count_value,0)) updates
         FROM node_field_data n
         INNER JOIN node__field_app_domain ad ON ad.entity_id=n.nid
         INNER JOIN taxonomy_term__field_domain_host dh ON dh.entity_id=ad.field_app_domain_target_id
         LEFT JOIN node__field_digest_date dd ON dd.entity_id=n.nid
         LEFT JOIN node__field_update_count uc ON uc.entity_id=n.nid
         WHERE n.type='gs_news_digest' AND n.status=1
         GROUP BY dh.field_domain_host_value"
      )->fetchAll() as $r) {
        $ranges[$r['dom']] = $r;
      }
      foreach (DomainRegistry::DOMAINS as $dom => $meta) {
        $out['by_domain'][$dom] = [
          'label' => $meta['label'],
          'digests' => $dCounts[$dom] ?? 0,
          'updates' => (int) ($ranges[$dom]['updates'] ?? 0),
          'wiki' => $wCounts[$dom] ?? 0,
          'min_date' => $ranges[$dom]['min_d'] ?? NULL,
          'max_date' => $ranges[$dom]['max_d'] ?? NULL,
        ];
      }
      foreach ($pdo->query(
        "SELECT COALESCE(ttd.name,'Reference') label, COUNT(DISTINCT n.nid) c
         FROM node_field_data n
         INNER JOIN node__field_wiki_space s ON s.entity_id=n.nid AND s.field_wiki_space_value='app_reference'
         LEFT JOIN node__field_wiki_entry_type et ON et.entity_id=n.nid
         LEFT JOIN taxonomy_term_field_data ttd ON ttd.tid=et.field_wiki_entry_type_target_id
         GROUP BY label ORDER BY c DESC"
      )->fetchAll() as $r) {
        $out['by_entry_type'][$r['label']] = (int) $r['c'];
      }
    }
    catch (\Throwable $e) {
      \Drupal::logger('gs_digest')->warning('Control plane query failed: @msg', ['@msg' => $e->getMessage()]);
    }
    return $out;
  }

  private function fetchWikiDomains(int $nid): array {
    $st = $this->pdo()->prepare(
      "SELECT dh.field_domain_host_value domain
       FROM node__field_app_domains ad
       INNER JOIN taxonomy_term__field_domain_host dh ON dh.entity_id = ad.field_app_domains_target_id
       WHERE ad.entity_id = :nid ORDER BY dh.field_domain_host_value"
    );
    $st->execute([':nid' => $nid]);
    return array_column($st->fetchAll(), 'domain');
  }

  private function fetchWikiDigests(int $nid): array {
    $st = $this->pdo()->prepare(
      "SELECT n.nid, n.title, dh.field_domain_host_value domain, dd.field_digest_date_value digest_date, m.field_machine_name_value slug
       FROM node__field_news_digests nd
       INNER JOIN node_field_data n ON n.nid = nd.field_news_digests_target_id AND n.status = 1
       LEFT JOIN node__field_app_domain ad ON ad.entity_id = n.nid
       LEFT JOIN taxonomy_term__field_domain_host dh ON dh.entity_id = ad.field_app_domain_target_id
       LEFT JOIN node__field_digest_date dd ON dd.entity_id = n.nid
       LEFT JOIN node__field_machine_name m ON m.entity_id = n.nid
       WHERE nd.entity_id = :nid
       ORDER BY dd.field_digest_date_value DESC"
    );
    $st->execute([':nid' => $nid]);
    return $st->fetchAll();
  }

  private function fetchReferencedWiki(int $nid, string $table, string $col): array {
    $st = $this->pdo()->prepare(
      "SELECT n.nid, n.title, m.field_machine_name_value slug, ttd.name entry_type_label, ttd.description__value entry_type_slug
       FROM $table r
       INNER JOIN node_field_data n ON n.nid = r.$col AND n.status = 1
       LEFT JOIN node__field_machine_name m ON m.entity_id = n.nid
       LEFT JOIN node__field_wiki_entry_type et ON et.entity_id = n.nid
       LEFT JOIN taxonomy_term_field_data ttd ON ttd.tid = et.field_wiki_entry_type_target_id
       WHERE r.entity_id = :nid
       ORDER BY n.title ASC"
    );
    $st->execute([':nid' => $nid]);
    return $st->fetchAll();
  }

  private function fetchReferencedNodes(int $nid, string $table, string $col, bool $publishedOnly = TRUE): array {
    $cond = $publishedOnly ? ' AND n.status = 1' : '';
    $st = $this->pdo()->prepare(
      "SELECT n.nid, n.title, n.status, m.field_machine_name_value slug
       FROM $table r
       INNER JOIN node_field_data n ON n.nid = r.$col$cond
       LEFT JOIN node__field_machine_name m ON m.entity_id = n.nid
       WHERE r.entity_id = :nid
       ORDER BY n.title ASC"
    );
    $st->execute([':nid' => $nid]);
    return $st->fetchAll();
  }

  private function fetchLinks(int $nid, string $table, string $prefix): array {
    $st = $this->pdo()->prepare("SELECT {$prefix}_uri uri, {$prefix}_title title FROM $table WHERE entity_id = :nid ORDER BY delta ASC");
    $st->execute([':nid' => $nid]);
    return $st->fetchAll();
  }

  private function fetchMultiString(int $nid, string $table, string $col): array {
    $st = $this->pdo()->prepare("SELECT $col val FROM $table WHERE entity_id = :nid ORDER BY delta ASC");
    $st->execute([':nid' => $nid]);
    return array_column($st->fetchAll(), 'val');
  }


  public function fetchWikiReferences(int $nid, string $slug = ''): array {
    try {
      $sql = "SELECT n.nid,
          gu.field_globe_url_uri globe_url,
          gu.field_globe_url_title globe_title,
          dh.field_domain_host_value app_domain,
          lt.field_link_title_value link_title,
          cs.field_capture_status_value capture_status,
          cm.field_capture_mode_value capture_mode,
          tk.field_toggle_key_value toggle_key,
          ck.field_capture_key_value capture_key,
          sd.field_sort_delta_value sort_delta,
          sh.field_screenshot_alt screenshot_alt,
          fm.uri screenshot_uri
        FROM node_field_data n
        LEFT JOIN node__field_wiki_page wp ON wp.entity_id = n.nid
        LEFT JOIN node__field_wiki_slug ws ON ws.entity_id = n.nid
        LEFT JOIN node__field_globe_url gu ON gu.entity_id = n.nid
        LEFT JOIN node__field_app_domain ad ON ad.entity_id = n.nid
        LEFT JOIN taxonomy_term__field_domain_host dh ON dh.entity_id = ad.field_app_domain_target_id
        LEFT JOIN node__field_link_title lt ON lt.entity_id = n.nid
        LEFT JOIN node__field_capture_status cs ON cs.entity_id = n.nid
        LEFT JOIN node__field_capture_mode cm ON cm.entity_id = n.nid
        LEFT JOIN node__field_toggle_key tk ON tk.entity_id = n.nid
        LEFT JOIN node__field_capture_key ck ON ck.entity_id = n.nid
        LEFT JOIN node__field_sort_delta sd ON sd.entity_id = n.nid
        LEFT JOIN node__field_screenshot sh ON sh.entity_id = n.nid
        LEFT JOIN file_managed fm ON fm.fid = sh.field_screenshot_target_id
        WHERE n.type = 'gs_wiki_reference' AND n.status = 1
          AND (wp.field_wiki_page_target_id = :nid OR (:slug <> '' AND ws.field_wiki_slug_value = :slug))
        ORDER BY COALESCE(sd.field_sort_delta_value, 0) ASC, n.nid ASC";
      $st = $this->pdo()->prepare($sql);
      $st->execute([':nid' => $nid, ':slug' => $slug]);
      $rows = $st->fetchAll();
      foreach ($rows as &$r) {
        $dom = strtolower(trim((string) ($r['app_domain'] ?? '')));
        if ($dom === '') {
          $dom = strtolower((string) parse_url((string) ($r['globe_url'] ?? ''), PHP_URL_HOST));
        }
        $r['app_domain'] = $dom;
        $uri = (string) ($r['screenshot_uri'] ?? '');
        $r['screenshot_url'] = str_starts_with($uri, 'public://')
          ? ('/sites/default/files/' . substr($uri, strlen('public://')))
          : '';
      }
      return $rows;
    }
    catch (\Throwable $e) {
      \Drupal::logger('gs_digest')->error('fetchWikiReferences failed for nid=@nid slug=@slug: @msg', [
        '@nid' => $nid,
        '@slug' => $slug,
        '@msg' => $e->getMessage(),
      ]);
      return [];
    }
  }

  /**
   * First stored wiki screenshot for each page, used by listing cards.
   *
   * @param list<int> $nids
   * @return array<int, array{screenshot_url:string, screenshot_alt:string}>
   */
  public function wikiListingShots(array $nids): array {
    $nids = array_values(array_unique(array_filter(array_map('intval', $nids))));
    if ($nids === []) {
      return [];
    }
    $marks = implode(',', array_fill(0, count($nids), '?'));
    $sql = "SELECT wp.field_wiki_page_target_id AS nid,
        n.title AS ref_title,
        fm.uri AS screenshot_uri
      FROM node_field_data n
      INNER JOIN node__field_wiki_page wp ON wp.entity_id = n.nid
      LEFT JOIN node__field_sort_delta sd ON sd.entity_id = n.nid
      LEFT JOIN node__field_screenshot sh ON sh.entity_id = n.nid
      LEFT JOIN file_managed fm ON fm.fid = sh.field_screenshot_target_id
      WHERE n.type = 'gs_wiki_reference' AND n.status = 1
        AND wp.field_wiki_page_target_id IN ($marks)
      ORDER BY COALESCE(sd.field_sort_delta_value, 0) ASC, n.nid ASC";
    try {
      $st = $this->pdo()->prepare($sql);
      $st->execute($nids);
      $out = [];
      foreach ($st->fetchAll() as $row) {
        $nid = (int) ($row['nid'] ?? 0);
        if ($nid < 1 || isset($out[$nid])) {
          continue;
        }
        $uri = (string) ($row['screenshot_uri'] ?? '');
        if (!str_starts_with($uri, 'public://')) {
          continue;
        }
        $out[$nid] = [
          'screenshot_url' => '/sites/default/files/' . substr($uri, strlen('public://')),
          'screenshot_alt' => (string) ($row['ref_title'] ?? ''),
        ];
      }
      return $out;
    }
    catch (\Throwable $e) {
      \Drupal::logger('gs_digest')->error('wikiListingShots failed: @msg', ['@msg' => $e->getMessage()]);
      return [];
    }
  }

  public function listWikiPagesForReferences(bool $includePyrateradio = TRUE, int $limit = 1000): array {
    $limit = max(1, min(2000, $limit));
    $spaces = $includePyrateradio ? "('app_reference', 'pyrateradio')" : "('app_reference')";
    $sql = "SELECT n.nid, n.title,
        m.field_machine_name_value slug,
        ws.field_wiki_space_value space,
        lk.field_editorial_locked_value locked
      FROM node_field_data n
      LEFT JOIN node__field_machine_name m ON m.entity_id = n.nid
      INNER JOIN node__field_wiki_space ws ON ws.entity_id = n.nid AND ws.field_wiki_space_value IN $spaces
      LEFT JOIN node__field_editorial_locked lk ON lk.entity_id = n.nid
      WHERE n.type = 'gs_wiki_page' AND n.status = 1
      ORDER BY n.nid ASC
      LIMIT $limit";
    $pages = $this->pdo()->query($sql)->fetchAll();
    foreach ($pages as &$p) {
      $p['locked'] = !empty($p['locked']);
      $p['globe_links'] = $this->fetchLinks((int) $p['nid'], 'node__field_globe_links', 'field_globe_links');
      $p['existing_refs'] = $this->fetchWikiReferences((int) $p['nid'], (string) ($p['slug'] ?? ''));
    }
    return $pages;
  }

}
