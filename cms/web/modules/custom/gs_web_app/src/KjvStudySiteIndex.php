<?php

declare(strict_types=1);

namespace Drupal\gs_web_app;

use Drupal\Core\Cache\CacheBackendInterface;
use Drupal\Core\Entity\EntityTypeManagerInterface;
use Drupal\Core\Extension\ModuleExtensionList;

/**
  * Data-driven verse-reference index linking KJV chapters/verses to site.
  *
  * Data-driven verse-reference index linking KJV chapters/verses to site layers
  * & studies.
 *
 * Dynamically scans:
 * - Published Drupal gs_wv_bstudy nodes (Salvation Study, Parables, Prophecies,
 *   Battle of the Bibles, Secret Rapture?, State of the Dead?, etc.) when
 * present.
 * - All globalbiblehistory catalog layers and dataset JSON files.
 * - Any seed study JSON files under seed/ that declare layer_id/id + scripture
 * refs.
 */
final class KjvStudySiteIndex {

  private const CACHE_ID = 'gs_web_app:kjv_study_site_index:v1';

  /**
   * Pattern matching scripture references.
   *
   * Pattern matching scripture references (book + chapter, optional
   * :verse[-end]).
   */
  private const REF_PATTERN = '/\b(?P<book>(?:[123]|I{1,3})\s*(?:Sam(?:uel)?|K(?:in)?gs|Chron(?:icles)?|Cor(?:inthians)?|Thess(?:alonians)?|Tim(?:othy)?|Pet(?:er)?|John|Jn|Macc(?:abees)?|Esdras)|Song\s+of\s+(?:Solomon|Songs)|Genesis|Gen|Exodus|Exod|Ex|Leviticus|Lev|Numbers|Num|Deuteronomy|Deut|Joshua|Josh|Judges|Judg|Ruth|Ezra|Nehemiah|Neh|Esther|Esth|Job|Psalms?|Psa?|Proverbs|Prov|Ecclesiastes|Eccl|Isaiah|Isa|Jeremiah|Jer|Lamentations|Lam|Ezekiel|Ezek|Daniel|Dan|Hosea|Hos|Joel|Amos|Obadiah|Obad|Jonah|Micah|Mic|Nahum|Nah|Habakkuk|Hab|Zephaniah|Zeph|Haggai|Hag|Zechariah|Zech|Malachi|Mal|Matthew|Matt|Mt|Mark|Mk|Luke|Lk|John|Jn|Acts|Romans|Rom|Galatians|Gal|Ephesians|Eph|Philippians|Phil|Colossians|Col|Titus|Philemon|Phlm|Hebrews|Heb|James|Jas|Jude|Revelation(?:\s+of\s+John)?|Rev|Tobit|Judith|Wisdom|Sirach|Baruch)\.?\s+(?P<ch>\d{1,3})(?::(?P<v1>\d{1,3})(?:\s*[-–—]\s*(?P<v2>\d{1,3}))?)?\b/iu';

  /**
   * Maps known dataset filenames under assets/globalbiblehistory/ to.
   *
   * Maps known dataset filenames under assets/globalbiblehistory/ to catalog
   * layer IDs.
   *
   * @var array<string, string>
   */
  private const DATASET_LAYER_MAP = [
    'daniel-70-weeks.json' => 'bp-daniel-70-weeks',
    'prophecy-1260.json' => 'bp-1260-prophecy',
    'prophecy-daniel11.json' => 'bp-daniel-11-north-south',
    'prophecy-jesus-fulfilled.json' => 'bp-jesus-fulfilled-prophecies',
    'prophecy-kingdoms-unified.json' => 'bp-nebuchadnezzar-kingdoms',
    'prophecy-kingdoms.json' => 'bp-nebuchadnezzar-kingdoms',
    'messianic-prophecies.json' => 'btl-messianic-prophecies',
    'revelation-ot-roots.json' => 'btl-revelation-ot-roots',
    'seven-churches-compare.json' => 'btl-seven-churches-compare',
    'tabernacle-priesthood.json' => 'btl-tabernacle-priesthood',
    'guided-stories.json' => 'btl-guided-stories',
    'kings-prophets.json' => 'btl-kings-prophets',
    'parallel-timeline.json' => 'btl-parallel-timeline',
    'archaeology.json' => 'ba-archaeology',
    'early-church.json' => 'ba-early-church',
    'nations-languages.json' => 'ba-table-of-nations',
    'natural-events.json' => 'ba-natural-events',
    'battles-campaigns.json' => 'bp-battles-animated',
    'exodus-routes.json' => 'bp-exodus-routes',
    'roads.json' => 'ba-roads',
    'waters.json' => 'ba-waters',
    'boundaries.json' => 'ba-land-bounds',
    'landmarks-3d.json' => 'be-jerusalem-3d',
  ];

  /**
   * The module dir.
   *
   * @var string
   */
  private readonly string $moduleDir;

  /**
   * The index.
   *
   * @var array<string, array{chapter: array<int, array<string, string>>, verses: array<string, array<int, array<string, string>>>}>|null
   */
  private ?array $index = NULL;

  public function __construct(
    private readonly KjvStudyRepository $repository,
    ?ModuleExtensionList $moduleList = NULL,
    private readonly ?CacheBackendInterface $cache = NULL,
    private readonly ?EntityTypeManagerInterface $entityTypeManager = NULL,
    ?string $moduleDir = NULL,
  ) {
    if ($moduleDir !== NULL) {
      $this->moduleDir = rtrim($moduleDir, '/');
    }
    elseif ($moduleList !== NULL) {
      $root = defined('DRUPAL_ROOT') ? DRUPAL_ROOT : dirname(__DIR__, 5);
      $this->moduleDir = $root . '/' . $moduleList->getPath('gs_web_app');
    }
    else {
      $this->moduleDir = dirname(__DIR__);
    }
  }

  /**
   * Returns all site content links matching a canonical book and chapter.
   *
   * @return array{chapter: array<int, array<string, string>>, verses: array<string, array<int, array<string, string>>>}
   *   The requested data.
   */
  public function getForChapter(string $bookName, int $chapter): array {
    $resolved = $this->repository->resolveBookName($bookName) ?? $bookName;
    $idx = $this->getIndex();
    $key = $resolved . ':' . $chapter;
    return $idx[$key] ?? ['chapter' => [], 'verses' => []];
  }

  /**
   * Returns summary counts for diagnostics/tests.
   *
   * @return array{chaptersIndexed: int, totalLinks: int}
   *   The requested data.
   */
  public function stats(): array {
    $idx = $this->getIndex();
    $total = 0;
    foreach ($idx as $entry) {
      $total += count($entry['chapter']);
      foreach ($entry['verses'] as $vlist) {
        $total += count($vlist);
      }
    }
    return [
      'chaptersIndexed' => count($idx),
      'totalLinks' => $total,
    ];
  }

  /**
   * Extracts normalized scripture references from an arbitrary text string.
   *
   * @return array<int, array{book: string, chapter: int, verseStart: int|null, verseEnd: int|null, ref: string}>
   *   The matching data, or NULL if no match is found.
   */
  public function extractReferences(string $text): array {
    if ($text === '' || !preg_match_all(self::REF_PATTERN, $text, $matches, PREG_SET_ORDER)) {
      return [];
    }
    $out = [];
    foreach ($matches as $m) {
      $book = $this->repository->resolveBookName(trim($m['book']));
      if ($book === NULL) {
        continue;
      }
      $meta = $this->repository->findBookMeta($book);
      $ch = (int) $m['ch'];
      if ($meta === NULL || $ch < 1 || $ch > (int) $meta['chapters']) {
        continue;
      }
      $v1 = isset($m['v1']) && $m['v1'] !== '' ? (int) $m['v1'] : NULL;
      $v2 = isset($m['v2']) && $m['v2'] !== '' ? (int) $m['v2'] : NULL;
      if ($v1 !== NULL && $v1 < 1) {
        $v1 = NULL;
      }
      if ($v2 !== NULL && ($v1 === NULL || $v2 < $v1)) {
        $v2 = NULL;
      }
      $out[] = [
        'book' => $book,
        'chapter' => $ch,
        'verseStart' => $v1,
        'verseEnd' => $v2,
        'ref' => trim($m[0]),
      ];
    }
    return $out;
  }

  /**
   * Loads or builds the full verse/chapter site index.
   *
   * @return array<string, array{chapter: array<int, array<string, string>>, verses: array<string, array<int, array<string, string>>>}>
   *   The requested data.
   */
  private function getIndex(): array {
    if ($this->index !== NULL) {
      return $this->index;
    }
    if ($this->cache !== NULL) {
      $cached = $this->cache->get(self::CACHE_ID);
      if ($cached !== FALSE && is_array($cached->data)) {
        $this->index = $cached->data;
        return $this->index;
      }
    }

    $index = [];
    $seen = [];

    $addLink = function (array $refInfo, string $title, string $category, string $layerId, string $href) use (&$index, &$seen): void {
      if ($title === '' || $href === '') {
        return;
      }
      $chKey = $refInfo['book'] . ':' . $refInfo['chapter'];
      if (!isset($index[$chKey])) {
        $index[$chKey] = ['chapter' => [], 'verses' => []];
      }
      $item = [
        'title' => $title,
        'category' => $category,
        'layerId' => $layerId,
        'href' => $href,
        'ref' => $refInfo['ref'],
      ];
      $dedupeId = $layerId . '|' . strtolower($title);

      $v1 = $refInfo['verseStart'];
      $v2 = $refInfo['verseEnd'];
      // Chapter-level reference or very wide range (>15 verses) attaches to
      // chapter.
      if ($v1 === NULL || ($v2 !== NULL && ($v2 - $v1) > 15)) {
        $sk = $chKey . '|ch|' . $dedupeId;
        if (!isset($seen[$sk])) {
          $seen[$sk] = TRUE;
          $index[$chKey]['chapter'][] = $item;
        }
        return;
      }

      $end = $v2 ?? $v1;
      for ($v = $v1; $v <= $end; $v++) {
        $vk = (string) $v;
        $sk = $chKey . '|v' . $vk . '|' . $dedupeId;
        if (!isset($seen[$sk])) {
          $seen[$sk] = TRUE;
          $index[$chKey]['verses'][$vk][] = $item;
        }
      }
    };

    // 1. Load catalog.json for layer titles & category labels.
    $gbhDir = $this->moduleDir . '/assets/globalbiblehistory';
    $catLabels = [];
    $layersMeta = [];
    $catalogPath = $gbhDir . '/data/catalog.json';
    if (is_file($catalogPath)) {
      $catalog = json_decode((string) @file_get_contents($catalogPath), TRUE);
      if (is_array($catalog)) {
        foreach (($catalog['categories'] ?? []) as $cat) {
          if (is_array($cat) && !empty($cat['id'])) {
            $catLabels[(string) $cat['id']] = (string) ($cat['label'] ?? $cat['id']);
          }
        }
        foreach (($catalog['layers'] ?? []) as $lid => $layer) {
          if (!is_array($layer)) {
            continue;
          }
          $layerId = (string) ($layer['id'] ?? $lid);
          if ($layerId === 'btl-kjv-reader') {
            continue;
          }
          $name = (string) ($layer['name'] ?? $layerId);
          $catId = (string) ($layer['category'] ?? '');
          $catLabel = $catLabels[$catId] ?? $catId;
          $layersMeta[$layerId] = ['name' => $name, 'category' => $catLabel, 'catId' => $catId];

          // Index any scripture references directly in the layer's
          // title/sub/desc.
          $metaText = implode(' ', array_filter([
            (string) ($layer['name'] ?? ''),
            (string) ($layer['sub'] ?? ''),
            (string) ($layer['desc'] ?? ''),
          ]));
          foreach ($this->extractReferences($metaText) as $r) {
            $addLink($r, $name, $catLabel ?: 'Bible Study', $layerId, '#layer=' . rawurlencode($layerId));
          }
        }
      }
    }

    // 2. Dynamically index published Drupal gs_wv_bstudy nodes (Salvation
    // Study,
    // Parables, Prophecies, Battle of the Bibles, Secret Rapture?, State of the
    // Dead?, etc.).
    $this->indexDrupalBibleStudies($addLink, $catLabels);

    // 3. Dynamically index seed study JSONs when present on disk.
    $this->indexSeedStudies($addLink, $catLabels);

    // 4. Dynamically index assets/globalbiblehistory dataset JSON files.
    $this->indexGbhDatasets($gbhDir, $layersMeta, $addLink);

    $this->index = $index;
    if ($this->cache !== NULL) {
      $this->cache->set(
        self::CACHE_ID,
        $index,
        CacheBackendInterface::CACHE_PERMANENT,
        ['node_list:gs_wv_bstudy', 'config:gs_web_app.kjv_study']
      );
    }
    return $index;
  }

  /**
   * Scans published Drupal gs_wv_bstudy nodes for scripture references.
   */
  private function indexDrupalBibleStudies(callable $addLink, array $catLabels): void {
    if ($this->entityTypeManager === NULL) {
      return;
    }
    try {
      if (!$this->entityTypeManager->hasDefinition('node')) {
        return;
      }
      $storage = $this->entityTypeManager->getStorage('node');
      $ids = $storage->getQuery()
        ->accessCheck(FALSE)
        ->condition('type', 'gs_wv_bstudy')
        ->condition('status', 1)
        ->execute();
      if (empty($ids)) {
        return;
      }
      $nodes = $storage->loadMultiple($ids);
      foreach ($nodes as $node) {
        $layerId = $node->hasField('field_wvb_id') ? trim((string) $node->get('field_wvb_id')->value) : '';
        if ($layerId === '' || $layerId === 'btl-kjv-reader') {
          continue;
        }
        $title = trim((string) $node->label());
        $catRaw = $node->hasField('field_wvb_category') ? trim((string) $node->get('field_wvb_category')->value) : '';
        $catLabel = $catLabels[$catRaw] ?? ($catRaw !== '' ? ucwords(str_replace(['-', '_'], ' ', $catRaw)) : 'Bible Study');
        $href = '#layer=' . rawurlencode($layerId);

        $chunks = [$title];
        foreach ([
          'field_wvb_passages', 'field_wvb_sub', 'field_wvb_desc',
          'field_wvb_intro', 'field_wvb_meaning', 'field_wvb_view1',
          'field_wvb_view2',
        ] as $fn) {
          if ($node->hasField($fn) && !$node->get($fn)->isEmpty()) {
            foreach ($node->get($fn) as $fv) {
              $chunks[] = (string) ($fv->value ?? '');
            }
          }
        }
        foreach ($this->extractReferences(implode("\n", $chunks)) as $r) {
          $addLink($r, $title, $catLabel, $layerId, $href);
        }
      }
    }
    catch (\Throwable) {
      // Gracefully skip if node/bundle tables are unavailable (e.g. unit test).
    }
  }

  /**
   * Scans seed/* JSON files.
   *
   * Scans seed/* JSON files that declare study cards/layers with scripture
   * references.
   */
  private function indexSeedStudies(callable $addLink, array $catLabels): void {
    $seedDir = $this->moduleDir . '/seed';
    if (!is_dir($seedDir)) {
      return;
    }
    foreach (glob($seedDir . '/*/*.json') ?: [] as $file) {
      $base = basename($file);
      if (in_array($base, ['cross-references.json', 'people.json'], TRUE)) {
        continue;
      }
      $data = json_decode((string) @file_get_contents($file), TRUE);
      if (!is_array($data)) {
        continue;
      }
      // Single-study seed format (e.g. battle_of_bibles/data.json,
      // secret_rapture, state_of_dead).
      if (!empty($data['layer_id']) && !empty($data['title'])) {
        $lid = (string) $data['layer_id'];
        $title = (string) $data['title'];
        $catRaw = (string) ($data['category'] ?? 'Bible Study');
        $catLabel = $catLabels[$catRaw] ?? ucwords(str_replace(['-', '_'], ' ', $catRaw));
        $href = '#layer=' . rawurlencode($lid);
        $texts = $this->collectStrings($data, 4);
        foreach ($this->extractReferences(implode("\n", $texts)) as $r) {
          $addLink($r, $title, $catLabel, $lid, $href);
        }
      }
      // Multi-study seed format (e.g. bible_studies/studies.json).
      if (!empty($data['studies']) && is_array($data['studies'])) {
        foreach ($data['studies'] as $st) {
          if (!is_array($st) || empty($st['id']) || empty($st['title'])) {
            continue;
          }
          $lid = (string) $st['id'];
          $title = (string) $st['title'];
          $catRaw = (string) ($st['category'] ?? 'Bible Study');
          $catLabel = $catLabels[$catRaw] ?? ucwords(str_replace(['-', '_'], ' ', $catRaw));
          $href = '#layer=' . rawurlencode($lid);
          $texts = $this->collectStrings($st, 3);
          foreach ($this->extractReferences(implode("\n", $texts)) as $r) {
            $addLink($r, $title, $catLabel, $lid, $href);
          }
        }
      }
    }
  }

  /**
   * Scans assets/globalbiblehistory JSON datasets.
   *
   * Scans assets/globalbiblehistory JSON datasets and links items to their
   * catalog layer.
   *
   * @param string $gbhDir
   *   The gbh dir.
   * @param array<string, array{name: string, category: string, catId: string}> $layersMeta
   *   The layers meta.
   * @param callable $addLink
   *   The add link.
   */
  private function indexGbhDatasets(string $gbhDir, array $layersMeta, callable $addLink): void {
    if (!is_dir($gbhDir)) {
      return;
    }

    // 4a. Direct layer data files under data/*.json.
    foreach (glob($gbhDir . '/data/*.json') ?: [] as $file) {
      $stem = basename($file, '.json');
      if (!isset($layersMeta[$stem])) {
        continue;
      }
      $raw = (string) @file_get_contents($file);
      if (strlen($raw) < 60) {
        continue;
      }
      $meta = $layersMeta[$stem];
      $data = json_decode($raw, TRUE);
      if (!is_array($data)) {
        continue;
      }
      $entries = $data['entries'] ?? $data['items'] ?? [];
      if (!is_array($entries)) {
        continue;
      }
      foreach ($entries as $entry) {
        if (!is_array($entry)) {
          continue;
        }
        $eTitle = (string) ($entry['name'] ?? $entry['title'] ?? $meta['name']);
        $refText = $this->extractEntryRefText($entry);
        foreach ($this->extractReferences($refText) as $r) {
          $addLink($r, $eTitle, $meta['category'] ?: 'Bible History', $stem, '#layer=' . rawurlencode($stem));
        }
      }
    }

    // 4b. Structured release/tool/atlas datasets mapped to their catalog layer.
    $dirs = [
      $gbhDir . '/bible-atlas/data',
      $gbhDir . '/bible-release3/data',
      $gbhDir . '/bible-release4/data',
      $gbhDir . '/bible-release5/data',
      $gbhDir . '/bible-tools/data',
    ];
    foreach ($dirs as $dir) {
      if (!is_dir($dir)) {
        continue;
      }
      foreach (glob($dir . '/*.json') ?: [] as $file) {
        $base = basename($file);
        if (in_array($base, ['kjv.json', 'gazetteer.json', 'pictures.json', 'genealogy.json', 'cross-refs.json'], TRUE)) {
          continue;
        }
        $data = json_decode((string) @file_get_contents($file), TRUE);
        if (!is_array($data)) {
          continue;
        }

        // Special case: bible-atlas/data/events.json maps event types to
        // ba-ev-* layers.
        if ($base === 'events.json') {
          $typeToLayer = [
            'parable' => 'ba-ev-parables',
            'covenant' => 'ba-ev-covenants',
            'prophecy' => 'ba-ev-prophecies',
            'vision' => 'ba-ev-visions',
            'judgment' => 'ba-ev-judgments',
            'miracle' => 'ba-ev-miracles-battles',
            'battle' => 'ba-ev-miracles-battles',
          ];
          $events = $data['events'] ?? (array_is_list($data) ? $data : []);
          foreach ($events as $ev) {
            if (!is_array($ev)) {
              continue;
            }
            $t = strtolower((string) ($ev['type'] ?? $ev['category'] ?? ''));
            $lid = $typeToLayer[$t] ?? 'ba-ev-miracles-battles';
            $meta = $layersMeta[$lid] ?? ['name' => 'Biblical Events', 'category' => 'Biblical Events'];
            $eTitle = (string) ($ev['name'] ?? $ev['title'] ?? $meta['name']);
            $refText = $this->extractEntryRefText($ev);
            foreach ($this->extractReferences($refText) as $r) {
              $addLink($r, $eTitle, $meta['category'] ?: 'Biblical Events', $lid, '#layer=' . rawurlencode($lid));
            }
          }
          continue;
        }

        $lid = self::DATASET_LAYER_MAP[$base] ?? NULL;
        if ($lid === NULL) {
          continue;
        }
        $meta = $layersMeta[$lid] ?? [
          'name' => ucwords(str_replace('-', ' ', basename($base, '.json'))),
          'category' => 'Bible Study',
        ];
        $items = $this->findDatasetItems($data);
        foreach ($items as $item) {
          if (!is_array($item)) {
            continue;
          }
          $iTitle = (string) ($item['name'] ?? $item['title'] ?? $item['prophecy'] ?? $item['church'] ?? $item['event'] ?? $meta['name']);
          $refText = $this->extractEntryRefText($item);
          foreach ($this->extractReferences($refText) as $r) {
            $addLink($r, $iTitle, $meta['category'] ?: 'Bible Study', $lid, '#layer=' . rawurlencode($lid));
          }
        }
      }
    }
  }

  /**
   * Extracts scripture-bearing fields from a structured dataset item.
   *
   * @param array<string, mixed> $item
   *   The item.
   */
  private function extractEntryRefText(array $item): string {
    $parts = [];
    foreach ([
      'ref', 'refs', 'scripture', 'scriptures', 'verse', 'verses', 'passages',
      'ot', 'nt', 'otRef', 'ntRef', 'fulfillmentRef', 'bibleRef', 'reference',
      'references', 'citation', 'keyVerse',
    ] as $k) {
      if (!isset($item[$k])) {
        continue;
      }
      if (is_string($item[$k])) {
        $parts[] = $item[$k];
      }
      elseif (is_array($item[$k])) {
        foreach ($item[$k] as $sub) {
          if (is_string($sub)) {
            $parts[] = $sub;
          }
        }
      }
    }
    if ($parts === []) {
      foreach (['title', 'name', 'prophecy', 'summary', 'desc'] as $k) {
        if (isset($item[$k]) && is_string($item[$k])) {
          $parts[] = $item[$k];
        }
      }
    }
    return implode(' ; ', $parts);
  }

  /**
   * Finds list-of-item arrays inside heterogeneous dataset JSON structures.
   *
   * @param array<string, mixed> $data
   *   The data.
   *
   * @return array<int, array<string, mixed>>
   *   The requested data.
   */
  private function findDatasetItems(array $data): array {
    if (array_is_list($data)) {
      return array_values(array_filter($data, 'is_array'));
    }
    $items = [];
    foreach ($data as $val) {
      if (is_array($val) && array_is_list($val)) {
        foreach ($val as $sub) {
          if (is_array($sub)) {
            $items[] = $sub;
          }
        }
      }
    }
    return $items;
  }

  /**
   * Recursively collects string values up to a given depth.
   *
   * @return string[]
   *   The requested data.
   */
  private function collectStrings(mixed $val, int $depth): array {
    if ($depth < 0) {
      return [];
    }
    if (is_string($val)) {
      return [$val];
    }
    if (!is_array($val)) {
      return [];
    }
    $out = [];
    foreach ($val as $k => $v) {
      if (in_array((string) $k, ['img', 'image', 'src', 'icon', 'color', 'coords', 'coordinates'], TRUE)) {
        continue;
      }
      foreach ($this->collectStrings($v, $depth - 1) as $s) {
        $out[] = $s;
      }
    }
    return $out;
  }

}
