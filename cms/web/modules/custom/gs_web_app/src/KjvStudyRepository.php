<?php

declare(strict_types=1);

namespace Drupal\gs_web_app;

use Drupal\Core\Extension\ModuleExtensionList;

/**
  * KJV Study Reader repository.
  *
  * KJV Study Reader repository: KJV+Apocrypha, Strong's, Webster 1828, Matthew
  * Henry.
 *
 * Ports the exact search, reference parsing, morphological candidate expansion,
 * Strong's gloss scoring, Webster 1828 lookup, and Matthew Henry commentary
 * rules from the desktop KJV Bible Search reference engine.
 */
final class KjvStudyRepository {

  /**
   * Maximum verses returned by a full-Bible search.
   */
  public const MAX_SEARCH_HITS = 1000;

  /**
   * Default character limit for Webster 1828 definitions.
   *
   * Default character limit for Webster 1828 definitions in the compact word
   * panel.
   */
  public const WORD_PANEL_WEBSTER_LIMIT = 2200;

  /**
   * Book aliases matching reference/search_engine.py.
   *
   * @var array<string, string>
   */
  private const BOOK_ALIASES = [
    // Old Testament.
    'gen' => 'Genesis',
    'genesis' => 'Genesis',
    'ex' => 'Exodus',
    'exo' => 'Exodus',
    'exod' => 'Exodus',
    'exodus' => 'Exodus',
    'lev' => 'Leviticus',
    'leviticus' => 'Leviticus',
    'num' => 'Numbers',
    'numbers' => 'Numbers',
    'deut' => 'Deuteronomy',
    'deuteronomy' => 'Deuteronomy',
    'josh' => 'Joshua',
    'joshua' => 'Joshua',
    'judg' => 'Judges',
    'judges' => 'Judges',
    'ruth' => 'Ruth',
    '1 sam' => 'I Samuel',
    '1sam' => 'I Samuel',
    '1 samuel' => 'I Samuel',
    'i samuel' => 'I Samuel',
    '2 sam' => 'II Samuel',
    '2sam' => 'II Samuel',
    '2 samuel' => 'II Samuel',
    'ii samuel' => 'II Samuel',
    '1 kgs' => 'I Kings',
    '1ki' => 'I Kings',
    '1 kings' => 'I Kings',
    'i kings' => 'I Kings',
    '2 kgs' => 'II Kings',
    '2ki' => 'II Kings',
    '2 kings' => 'II Kings',
    'ii kings' => 'II Kings',
    '1 chr' => 'I Chronicles',
    '1ch' => 'I Chronicles',
    '1 chronicles' => 'I Chronicles',
    'i chronicles' => 'I Chronicles',
    '2 chr' => 'II Chronicles',
    '2ch' => 'II Chronicles',
    '2 chronicles' => 'II Chronicles',
    'ii chronicles' => 'II Chronicles',
    'ezra' => 'Ezra',
    'neh' => 'Nehemiah',
    'nehemiah' => 'Nehemiah',
    'esth' => 'Esther',
    'esther' => 'Esther',
    'job' => 'Job',
    'ps' => 'Psalms',
    'psa' => 'Psalms',
    'psalm' => 'Psalms',
    'psalms' => 'Psalms',
    'prov' => 'Proverbs',
    'proverbs' => 'Proverbs',
    'eccl' => 'Ecclesiastes',
    'eccles' => 'Ecclesiastes',
    'ecclesiastes' => 'Ecclesiastes',
    'song' => 'Song of Solomon',
    'sos' => 'Song of Solomon',
    'ss' => 'Song of Solomon',
    'song of songs' => 'Song of Solomon',
    'song of solomon' => 'Song of Solomon',
    'canticles' => 'Song of Solomon',
    'isa' => 'Isaiah',
    'isaiah' => 'Isaiah',
    'jer' => 'Jeremiah',
    'jeremiah' => 'Jeremiah',
    'lam' => 'Lamentations',
    'lamentations' => 'Lamentations',
    'ezek' => 'Ezekiel',
    'ezekiel' => 'Ezekiel',
    'dan' => 'Daniel',
    'daniel' => 'Daniel',
    'hos' => 'Hosea',
    'hosea' => 'Hosea',
    'joel' => 'Joel',
    'amos' => 'Amos',
    'obad' => 'Obadiah',
    'obadiah' => 'Obadiah',
    'jonah' => 'Jonah',
    'mic' => 'Micah',
    'micah' => 'Micah',
    'nah' => 'Nahum',
    'nahum' => 'Nahum',
    'hab' => 'Habakkuk',
    'habakkuk' => 'Habakkuk',
    'zeph' => 'Zephaniah',
    'zephaniah' => 'Zephaniah',
    'hag' => 'Haggai',
    'haggai' => 'Haggai',
    'zech' => 'Zechariah',
    'zechariah' => 'Zechariah',
    'mal' => 'Malachi',
    'malachi' => 'Malachi',
    // New Testament.
    'matt' => 'Matthew',
    'mt' => 'Matthew',
    'matthew' => 'Matthew',
    'mark' => 'Mark',
    'mk' => 'Mark',
    'luke' => 'Luke',
    'lk' => 'Luke',
    'john' => 'John',
    'jn' => 'John',
    'jhn' => 'John',
    'acts' => 'Acts',
    'rom' => 'Romans',
    'romans' => 'Romans',
    '1 cor' => 'I Corinthians',
    '1cor' => 'I Corinthians',
    '1 corinthians' => 'I Corinthians',
    'i corinthians' => 'I Corinthians',
    '2 cor' => 'II Corinthians',
    '2cor' => 'II Corinthians',
    '2 corinthians' => 'II Corinthians',
    'ii corinthians' => 'II Corinthians',
    'gal' => 'Galatians',
    'galatians' => 'Galatians',
    'eph' => 'Ephesians',
    'ephesians' => 'Ephesians',
    'phil' => 'Philippians',
    'php' => 'Philippians',
    'philippians' => 'Philippians',
    'col' => 'Colossians',
    'colossians' => 'Colossians',
    '1 thess' => 'I Thessalonians',
    '1th' => 'I Thessalonians',
    '1 thessalonians' => 'I Thessalonians',
    'i thessalonians' => 'I Thessalonians',
    '2 thess' => 'II Thessalonians',
    '2th' => 'II Thessalonians',
    '2 thessalonians' => 'II Thessalonians',
    'ii thessalonians' => 'II Thessalonians',
    '1 tim' => 'I Timothy',
    '1ti' => 'I Timothy',
    '1 timothy' => 'I Timothy',
    'i timothy' => 'I Timothy',
    '2 tim' => 'II Timothy',
    '2ti' => 'II Timothy',
    '2 timothy' => 'II Timothy',
    'ii timothy' => 'II Timothy',
    'titus' => 'Titus',
    'phlm' => 'Philemon',
    'philemon' => 'Philemon',
    'heb' => 'Hebrews',
    'hebrews' => 'Hebrews',
    'jas' => 'James',
    'james' => 'James',
    '1 pet' => 'I Peter',
    '1pe' => 'I Peter',
    '1 peter' => 'I Peter',
    'i peter' => 'I Peter',
    '2 pet' => 'II Peter',
    '2pe' => 'II Peter',
    '2 peter' => 'II Peter',
    'ii peter' => 'II Peter',
    '1 john' => 'I John',
    '1jn' => 'I John',
    '1 jn' => 'I John',
    'i john' => 'I John',
    '2 john' => 'II John',
    '2jn' => 'II John',
    '2 jn' => 'II John',
    'ii john' => 'II John',
    '3 john' => 'III John',
    '3jn' => 'III John',
    '3 jn' => 'III John',
    'iii john' => 'III John',
    'jude' => 'Jude',
    'rev' => 'Revelation of John',
    'revelation' => 'Revelation of John',
    'revelations' => 'Revelation of John',
    'revelation of john' => 'Revelation of John',
    'apocalypse' => 'Revelation of John',
    // Apocrypha.
    'tobit' => 'Tobit',
    'judith' => 'Judith',
    'wisdom' => 'Wisdom',
    'wisdom of solomon' => 'Wisdom',
    'sirach' => 'Sirach',
    'ecclesiasticus' => 'Sirach',
    'baruch' => 'Baruch',
    '1 macc' => 'I Maccabees',
    '1 maccabees' => 'I Maccabees',
    'i maccabees' => 'I Maccabees',
    '2 macc' => 'II Maccabees',
    '2 maccabees' => 'II Maccabees',
    'ii maccabees' => 'II Maccabees',
    '1 esdras' => 'I Esdras',
    'i esdras' => 'I Esdras',
    '2 esdras' => 'II Esdras',
    'ii esdras' => 'II Esdras',
  ];

  private const ORDINAL_MAP = [
    '1' => '1',
    '2' => '2',
    '3' => '3',
    'i' => '1',
    'ii' => '2',
    'iii' => '3',
    'first' => '1',
    'second' => '2',
    'third' => '3',
    '1st' => '1',
    '2nd' => '2',
    '3rd' => '3',
  ];

  /**
   * The data dir.
   *
   * @var string
   */
  private readonly string $dataDir;

  /**
   * The books.
   *
   * @var array<int, array<string, mixed>>|null
   */
  private ?array $books = NULL;

  /**
   * The book cache.
   *
   * @var array<string, array<string, mixed>>
   */
  private array $bookCache = [];

  /**
   * The strongs cache.
   *
   * @var array<string, array<string, mixed>>
   */
  private array $strongsCache = [];

  /**
   * The english index cache.
   *
   * @var array<string, array<string, array<int, array<int, string>>>>
   */
  private array $englishIndexCache = [];

  /**
   * The webster cache.
   *
   * @var array<string, array<string, string>>
   */
  private array $websterCache = [];

  /**
   * The commentary cache.
   *
   * @var array<string, array<string, mixed>>
   */
  private array $commentaryCache = [];

  public function __construct(?ModuleExtensionList $moduleList = NULL, ?string $dataDir = NULL) {
    if ($dataDir !== NULL) {
      $this->dataDir = rtrim($dataDir, '/');
    }
    elseif ($moduleList !== NULL) {
      $root = defined('DRUPAL_ROOT') ? DRUPAL_ROOT : dirname(__DIR__, 5);
      $this->dataDir = $root . '/' . $moduleList->getPath('gs_web_app') . '/data/kjv_study';
    }
    else {
      $this->dataDir = dirname(__DIR__) . '/data/kjv_study';
    }
  }

  /**
   * Lists all 80 books in canonical order (OT, APOC, NT).
   *
   * @param string[]|null $sections
   *   Optional filter subset of ['OT', 'APOC', 'NT'].
   *
   * @return array<int, array<string, mixed>>
   *   The requested data.
   */
  public function listBooks(?array $sections = NULL): array {
    if ($this->books === NULL) {
      $raw = @file_get_contents($this->dataDir . '/books.json');
      $decoded = $raw !== FALSE ? json_decode($raw, TRUE) : [];
      $this->books = is_array($decoded) ? $decoded : [];
    }
    if ($sections === NULL) {
      return $this->books;
    }
    $allowed = array_flip(array_map('strtoupper', $sections));
    return array_values(array_filter(
      $this->books,
      static fn(array $b): bool => isset($allowed[strtoupper((string) ($b['section'] ?? ''))])
    ));
  }

  /**
   * Finds book metadata by canonical name or slug.
   *
   * @return array<string, mixed>|null
   *   The matching data, or NULL if no match is found.
   */
  public function findBookMeta(string $bookOrSlug): ?array {
    $books = $this->listBooks();
    foreach ($books as $b) {
      if ($b['name'] === $bookOrSlug || $b['slug'] === $bookOrSlug) {
        return $b;
      }
    }
    $resolved = $this->resolveBookName($bookOrSlug);
    if ($resolved !== NULL) {
      foreach ($books as $b) {
        if ($b['name'] === $resolved) {
          return $b;
        }
      }
    }
    return NULL;
  }

  /**
   * Normalizes a book name string for alias / prefix lookup.
   */
  public static function normalizeBookKey(string $name): string {
    $s = strtolower(trim($name));
    $s = str_replace('.', ' ', $s);
    $s = (string) preg_replace('/\s+/', ' ', $s);
    $s = (string) preg_replace('/^iii\b/', '3', $s);
    $s = (string) preg_replace('/^ii\b/', '2', $s);
    $s = (string) preg_replace('/^i\b/', '1', $s);
    if (preg_match('/^(first|second|third|1st|2nd|3rd)\s+(.+)$/', $s, $m)) {
      $num = self::ORDINAL_MAP[$m[1]] ?? $m[1];
      $s = $num . ' ' . $m[2];
    }
    return trim($s);
  }

  /**
   * Resolves a user book query to a canonical book name from books.json.
   */
  public function resolveBookName(string $query): ?string {
    $key = self::normalizeBookKey($query);
    if ($key === '') {
      return NULL;
    }
    $bookNames = array_map(static fn(array $b): string => (string) $b['name'], $this->listBooks());
    $bookSet = array_flip($bookNames);

    // Direct alias match.
    if (isset(self::BOOK_ALIASES[$key]) && isset($bookSet[self::BOOK_ALIASES[$key]])) {
      return self::BOOK_ALIASES[$key];
    }

    // Exact normalized match against canonical book names.
    $byNorm = [];
    foreach ($bookNames as $n) {
      $byNorm[self::normalizeBookKey($n)] = $n;
    }
    if (isset($byNorm[$key])) {
      return $byNorm[$key];
    }

    // Compact match without spaces (e.g. "1john", "songofsolomon").
    $compact = str_replace(' ', '', $key);
    $compactMap = [];
    foreach ($bookNames as $n) {
      $compactMap[str_replace(' ', '', self::normalizeBookKey($n))] = $n;
    }
    foreach (self::BOOK_ALIASES as $ak => $av) {
      $compactMap[str_replace(' ', '', $ak)] = $av;
    }
    if (isset($compactMap[$compact]) && isset($bookSet[$compactMap[$compact]])) {
      return $compactMap[$compact];
    }

    // Unique prefix match on full normalized book names.
    $matches = [];
    foreach ($bookNames as $n) {
      if (str_starts_with(self::normalizeBookKey($n), $key)) {
        $matches[] = $n;
      }
    }
    if (count($matches) === 1) {
      return $matches[0];
    }

    // Unique prefix on last word (rejects ambiguous queries like
    // "corinthians").
    if (!str_contains($key, ' ')) {
      $tail = [];
      foreach ($bookNames as $n) {
        $parts = explode(' ', self::normalizeBookKey($n));
        $last = end($parts);
        if (is_string($last) && str_starts_with($last, $key)) {
          $tail[] = $n;
        }
      }
      if (count($tail) === 1) {
        return $tail[0];
      }
    }

    return NULL;
  }

  /**
   * Parses scripture references such as "John 3.
   *
   * Parses scripture references such as "John 3:16", "1 John 1:1", "Ps 23:1",
   * "John 3:16-18".
   *
   * @return array{book: string, chapter: int, verse: int}|null
   *   The matching data, or NULL if no match is found.
   */
  public function parseScriptureReference(string $text): ?array {
    $raw = trim($text);
    if ($raw === '') {
      return NULL;
    }
    $pattern = '/^\s*(?P<book>.+?)\s+(?P<chapter>\d{1,3})(?:\s*[:.\s]\s*(?P<verse>\d{1,3})(?:\s*[-–—]\s*\d{1,3})?)?\s*$/u';
    if (!preg_match($pattern, $raw, $m)) {
      return NULL;
    }
    $book = $this->resolveBookName(trim($m['book']));
    if ($book === NULL) {
      return NULL;
    }
    $chapter = (int) $m['chapter'];
    $verse = isset($m['verse']) && $m['verse'] !== '' ? (int) $m['verse'] : 1;
    if ($chapter < 1 || $verse < 1) {
      return NULL;
    }
    $meta = $this->findBookMeta($book);
    if ($meta === NULL || $chapter > (int) $meta['chapters']) {
      return NULL;
    }
    return [
      'book' => $book,
      'chapter' => $chapter,
      'verse' => $verse,
    ];
  }

  /**
   * Loads a single book's chapter/verse data.
   *
   * @return array<string, mixed>|null
   *   The matching data, or NULL if no match is found.
   */
  private function loadBook(string $bookName): ?array {
    $meta = $this->findBookMeta($bookName);
    if ($meta === NULL) {
      return NULL;
    }
    $slug = (string) $meta['slug'];
    if (!isset($this->bookCache[$slug])) {
      $data = $this->readGzJson($this->dataDir . '/books/' . $slug . '.json.gz');
      if (!is_array($data)) {
        return NULL;
      }
      $this->bookCache[$slug] = $data;
    }
    return $this->bookCache[$slug];
  }

  /**
   * Returns all verses for a chapter.
   *
   * @return array<string, mixed>|null
   *   The matching data, or NULL if no match is found.
   */
  public function getChapter(string $bookName, int $chapter): ?array {
    $book = $this->loadBook($bookName);
    if ($book === NULL) {
      return NULL;
    }
    $chapters = $book['chapters'] ?? [];
    if ($chapter < 1 || $chapter > count($chapters)) {
      return NULL;
    }
    $verses = [];
    foreach ($chapters[$chapter - 1] as $idx => $text) {
      $verses[] = [
        'verse' => $idx + 1,
        'text' => (string) $text,
      ];
    }
    return [
      'book' => (string) $book['name'],
      'slug' => (string) $book['slug'],
      'order' => (int) $book['order'],
      'section' => (string) $book['section'],
      'chapter' => $chapter,
      'chapterCount' => count($chapters),
      'hasCommentary' => (bool) ($book['hasCommentary'] ?? FALSE),
      'verses' => $verses,
    ];
  }

  /**
   * Returns verses surrounding a target verse within the SAME chapter only.
   *
   * @return array<int, array{verse: int, text: string, target: bool}>
   *   The requested data.
   */
  public function getContext(string $bookName, int $chapter, int $verse, int $before = 2, int $after = 2): array {
    $ch = $this->getChapter($bookName, $chapter);
    if ($ch === NULL) {
      return [];
    }
    $lo = max(1, $verse - $before);
    $hi = $verse + $after;
    $out = [];
    foreach ($ch['verses'] as $v) {
      $vn = (int) $v['verse'];
      if ($vn >= $lo && $vn <= $hi) {
        $out[] = [
          'verse' => $vn,
          'text' => (string) $v['text'],
          'target' => $vn === $verse,
        ];
      }
    }
    return $out;
  }

  /**
   * Searches verses using the exact token rules.
   *
   * Searches verses using the exact token rules from
   * reference/search_engine.py.
   *
   * @param string $query
   *   User search query.
   * @param array<string, mixed> $options
   *   Keys: mode (single|all|any|phrase|proximity), sections (string[]),
   *   whole_word (bool), case_sensitive (bool), proximity (int 1..50),
   *   book (string|null), limit (int).
   *
   * @return array<string, mixed>
   *   The requested data.
   */
  public function search(string $query, array $options = []): array {
    $raw = trim($query);
    if ($raw === '') {
      return [
        'error' => 'Please enter one or more words to search.',
        'hits' => [],
        'total' => 0,
        'truncated' => FALSE,
      ];
    }

    $sections = $options['sections'] ?? ['OT', 'APOC', 'NT'];
    if (!is_array($sections)) {
      $sections = [];
    }
    $sections = array_values(array_intersect(array_map('strtoupper', $sections), ['OT', 'APOC', 'NT']));
    if ($sections === []) {
      return [
        'error' => 'Please select at least one Bible section (Old Testament, New Testament, or Apocrypha).',
        'hits' => [],
        'total' => 0,
        'truncated' => FALSE,
      ];
    }

    $mode = strtolower((string) ($options['mode'] ?? 'all'));
    if (!in_array($mode, ['single', 'all', 'any', 'phrase', 'proximity'], TRUE)) {
      $mode = 'all';
    }

    // Double-quoted query always forces exact phrase mode.
    if (strlen($raw) >= 2 && $raw[0] === '"' && $raw[strlen($raw) - 1] === '"') {
      $mode = 'phrase';
      $raw = trim(substr($raw, 1, -1));
    }

    $wholeWord = array_key_exists('whole_word', $options) ? (bool) $options['whole_word'] : TRUE;
    $caseSensitive = (bool) ($options['case_sensitive'] ?? FALSE);
    $proximity = max(1, min(50, (int) ($options['proximity'] ?? 5)));
    $limit = max(1, min(self::MAX_SEARCH_HITS, (int) ($options['limit'] ?? self::MAX_SEARCH_HITS)));

    $bookFilter = NULL;
    if (!empty($options['book']) && is_string($options['book']) && strtolower(trim($options['book'])) !== 'all') {
      $bookFilter = $this->resolveBookName($options['book']) ?? $options['book'];
    }

    preg_match_all("/[A-Za-z']+/", $raw, $tm);
    $terms = $tm[0];
    if ($terms === []) {
      return [
        'error' => 'Please enter at least one English word to search.',
        'hits' => [],
        'total' => 0,
        'truncated' => FALSE,
      ];
    }
    if ($mode === 'single') {
      $terms = [$terms[0]];
    }

    $cmpTerms = $caseSensitive ? $terms : array_map('strtolower', $terms);
    $lowerTerms = array_map('strtolower', $terms);
    $phraseNeedle = $caseSensitive ? trim((string) preg_replace('/\s+/', ' ', $raw)) : strtolower(trim((string) preg_replace('/\s+/', ' ', $raw)));

    $corpus = $this->readGzJson($this->dataDir . '/search-corpus.json.gz');
    if (!is_array($corpus)) {
      return [
        'error' => 'Bible search corpus is unavailable.',
        'hits' => [],
        'total' => 0,
        'truncated' => FALSE,
      ];
    }

    $sectionSet = array_flip($sections);
    $hits = [];
    $truncated = FALSE;

    foreach ($corpus as $bookRow) {
      [$bookOrder, $bookName, $bookSlug, $section, $chapters] = $bookRow;
      if (!isset($sectionSet[$section])) {
        continue;
      }
      if ($bookFilter !== NULL && $bookName !== $bookFilter) {
        continue;
      }
      foreach ($chapters as $chIdx => $verses) {
        $chNum = $chIdx + 1;
        foreach ($verses as $vIdx => $text) {
          $textStr = (string) $text;
          $textLower = strtolower($textStr);

          // Fast substring prefilter matching BibleDB._candidate_verses.
          if ($mode === 'any') {
            $anyPre = FALSE;
            foreach ($lowerTerms as $lt) {
              if (str_contains($textLower, $lt)) {
                $anyPre = TRUE;
                break;
              }
            }
            if (!$anyPre) {
              continue;
            }
          }
          else {
            $allPre = TRUE;
            foreach ($lowerTerms as $lt) {
              if (!str_contains($textLower, $lt)) {
                $allPre = FALSE;
                break;
              }
            }
            if (!$allPre) {
              continue;
            }
          }

          if (!$this->matchVerse($textStr, $textLower, $mode, $cmpTerms, $phraseNeedle, $wholeWord, $caseSensitive, $proximity)) {
            continue;
          }

          if (count($hits) >= $limit) {
            $truncated = TRUE;
            break 3;
          }

          $vNum = $vIdx + 1;
          $snippet = strlen($textStr) > 76 ? substr($textStr, 0, 73) . '...' : $textStr;
          $hits[] = [
            'book' => (string) $bookName,
            'slug' => (string) $bookSlug,
            'bookOrder' => (int) $bookOrder,
            'section' => (string) $section,
            'chapter' => $chNum,
            'verse' => $vNum,
            'ref' => $bookName . ' ' . $chNum . ':' . $vNum,
            'snippet' => $snippet,
            'text' => $textStr,
          ];
        }
      }
    }

    return [
      'query' => $raw,
      'mode' => $mode,
      'terms' => $terms,
      'hits' => $hits,
      'total' => count($hits),
      'truncated' => $truncated,
      'limit' => $limit,
    ];
  }

  /**
   * Exact token matcher ported from BibleDB._match_verse.
   *
   * @param string $text
   *   The text.
   * @param string $textLower
   *   The text lower.
   * @param string $mode
   *   The mode.
   * @param string[] $cmpTerms
   *   The cmp terms.
   * @param string $phraseNeedle
   *   The phrase needle.
   * @param bool $wholeWord
   *   The whole word.
   * @param bool $caseSensitive
   *   The case sensitive.
   * @param int $proximity
   *   The proximity.
   */
  private function matchVerse(
    string $text,
    string $textLower,
    string $mode,
    array $cmpTerms,
    string $phraseNeedle,
    bool $wholeWord,
    bool $caseSensitive,
    int $proximity,
  ): bool {
    $hay = $caseSensitive ? $text : $textLower;

    if ($mode === 'phrase') {
      if ($wholeWord) {
        preg_match_all("/[A-Za-z']+/", $hay, $hm);
        $tokens = $hm[0];
        $tc = count($cmpTerms);
        $hc = count($tokens);
        if ($tc === 0 || $hc < $tc) {
          return FALSE;
        }
        for ($i = 0; $i <= $hc - $tc; $i++) {
          $ok = TRUE;
          for ($j = 0; $j < $tc; $j++) {
            if ($tokens[$i + $j] !== $cmpTerms[$j]) {
              $ok = FALSE;
              break;
            }
          }
          if ($ok) {
            return TRUE;
          }
        }
        return FALSE;
      }
      return str_contains($hay, $phraseNeedle);
    }

    preg_match_all("/[A-Za-z']+/", $hay, $hm);
    $tokens = $hm[0];
    if ($tokens === []) {
      return FALSE;
    }

    $tokenMatch = static function (string $tok, string $term) use ($wholeWord): bool {
      return $wholeWord ? ($tok === $term) : str_contains($tok, $term);
    };

    if ($mode === 'single' || $mode === 'any') {
      foreach ($cmpTerms as $term) {
        foreach ($tokens as $tok) {
          if ($tokenMatch($tok, $term)) {
            return TRUE;
          }
        }
      }
      return FALSE;
    }

    if ($mode === 'all') {
      foreach ($cmpTerms as $term) {
        $found = FALSE;
        foreach ($tokens as $tok) {
          if ($tokenMatch($tok, $term)) {
            $found = TRUE;
            break;
          }
        }
        if (!$found) {
          return FALSE;
        }
      }
      return TRUE;
    }

    // Proximity mode: every term must occur, with some span of indices
    // covering all terms where (last_index - first_index) <= proximity.
    $uniqueTerms = array_values(array_unique($cmpTerms));
    $positions = [];
    foreach ($uniqueTerms as $term) {
      $pos = [];
      foreach ($tokens as $idx => $tok) {
        if ($tokenMatch($tok, $term)) {
          $pos[] = $idx;
        }
      }
      if ($pos === []) {
        return FALSE;
      }
      $positions[] = $pos;
    }
    if (count($positions) === 1) {
      return TRUE;
    }

    // Sliding-pointer minimum window across sorted position lists.
    $k = count($positions);
    $ptrs = array_fill(0, $k, 0);
    while (TRUE) {
      $minVal = PHP_INT_MAX;
      $maxVal = -1;
      $minIdx = 0;
      for ($i = 0; $i < $k; $i++) {
        $val = $positions[$i][$ptrs[$i]];
        if ($val < $minVal) {
          $minVal = $val;
          $minIdx = $i;
        }
        if ($val > $maxVal) {
          $maxVal = $val;
        }
      }
      if (($maxVal - $minVal) <= $proximity) {
        return TRUE;
      }
      $ptrs[$minIdx]++;
      if ($ptrs[$minIdx] >= count($positions[$minIdx])) {
        break;
      }
    }
    return FALSE;
  }

  /**
   * Morphological candidates ported from english_word_candidates().
   *
   * @return string[]
   *   The requested data.
   */
  public static function englishWordCandidates(string $word): array {
    $w = trim(strtolower($word), ".,;:!?'()[]\"");
    if ($w === '') {
      return [];
    }
    $candidates = [];
    $seen = [];
    $add = static function (string $c) use (&$candidates, &$seen): void {
      $c = strtolower(trim($c, "'"));
      if ($c !== '' && !isset($seen[$c]) && strlen($c) > 1) {
        $seen[$c] = TRUE;
        $candidates[] = $c;
      }
    };

    $add($w);
    $len = strlen($w);
    if (str_ends_with($w, 'ies') && $len > 4) {
      $add(substr($w, 0, -3) . 'y');
    }
    if (str_ends_with($w, 'es') && $len > 3) {
      $add(substr($w, 0, -2));
    }
    if (str_ends_with($w, 's') && $len > 3 && !str_ends_with($w, 'ss')) {
      $add(substr($w, 0, -1));
    }
    if (str_ends_with($w, 'ied') && $len > 4) {
      $add(substr($w, 0, -3) . 'y');
    }
    if (str_ends_with($w, 'ed') && $len > 4) {
      $add(substr($w, 0, -1));
      $stem = substr($w, 0, -2);
      $add($stem);
      if (strlen($stem) >= 3 && $stem[strlen($stem) - 1] === $stem[strlen($stem) - 2]) {
        $add(substr($stem, 0, -1));
      }
    }
    if (str_ends_with($w, 'ing') && $len > 5) {
      $stem = substr($w, 0, -3);
      $add($stem);
      $add($stem . 'e');
      if (strlen($stem) >= 3 && $stem[strlen($stem) - 1] === $stem[strlen($stem) - 2]) {
        $add(substr($stem, 0, -1));
      }
    }
    return $candidates;
  }

  /**
   * Scores Strong's entry relevance for an English word.
   *
   * Scores Strong's entry relevance for an English word (exact port of
   * _gloss_relevance).
   *
   * @param string $word
   *   The word.
   * @param array<string, mixed> $entry
   *   The entry.
   */
  public static function glossRelevance(string $word, array $entry): int {
    $w = strtolower($word);
    $score = 0;
    $kjv = strtolower((string) ($entry['kjv_def'] ?? ''));
    $sdef = strtolower((string) ($entry['strongs_def'] ?? ''));
    $quoted = preg_quote($w, '/');

    if (preg_match('/\b' . $quoted . '\b/', $kjv)) {
      $score += 10;
      $idx = strpos($kjv, $w);
      if ($idx !== FALSE && $idx < 40) {
        $score += 5;
      }
    }
    if (preg_match('/\b' . $quoted . '\b/', $sdef)) {
      $score += 8;
    }
    foreach (preg_split('/[,;]/', $kjv) ?: [] as $part) {
      if (preg_match_all("/[a-z']+/", trim($part), $m) && !empty($m[0]) && $m[0][0] === $w) {
        $score += 6;
        break;
      }
    }
    return $score;
  }

  /**
   * Preferred original language for a Bible section.
   *
   * Preferred original language for a Bible section (OT -> hebrew, NT/APOC ->
   * greek).
   */
  public static function languageForSection(?string $section): ?string {
    $sec = strtoupper(trim((string) $section));
    return match ($sec) {
      'OT' => 'hebrew',
      'NT', 'APOC' => 'greek',
      default => NULL,
    };
  }

  /**
   * Looks up a single Strong's entry by ID (e.g. H430, G26).
   *
   * @return array<string, mixed>|null
   *   The matching data, or NULL if no match is found.
   */
  public function lookupStrongs(string $strongsId): ?array {
    $id = strtoupper(trim($strongsId));
    if (!preg_match('/^([HG])0*(\d+)$/', $id, $m)) {
      return NULL;
    }
    $normId = $m[1] . (int) $m[2];
    $lang = $m[1] === 'H' ? 'hebrew' : 'greek';
    $dict = $this->loadStrongs($lang);
    return $dict[$normId] ?? NULL;
  }

  /**
   * Looks up Webster's 1828 exact headword across morphological candidates.
   *
   * @return array{word: string, definition: string}|null
   *   The matching data, or NULL if no match is found.
   */
  public function lookupWebster(string $word): ?array {
    $candidates = self::englishWordCandidates($word);
    if ($candidates === []) {
      $w = strtolower(trim($word));
      if ($w !== '') {
        $candidates = [$w];
      }
    }
    foreach ($candidates as $cand) {
      $bucket = $this->loadWebsterBucket($cand[0]);
      if (isset($bucket[$cand])) {
        return [
          'word' => $cand,
          'definition' => $bucket[$cand],
        ];
      }
    }
    return NULL;
  }

  /**
   * Searches Webster's 1828 headwords: exact match first, then prefix matches.
   *
   * @return array<int, array{word: string, definition: string}>
   *   The requested data.
   */
  public function searchWebster(string $query, int $limit = 25): array {
    $q = strtolower(trim($query));
    if ($q === '') {
      return [];
    }
    $bucket = $this->loadWebsterBucket($q[0]);
    if ($bucket === []) {
      return [];
    }
    $out = [];
    if (isset($bucket[$q])) {
      $out[] = ['word' => $q, 'definition' => $bucket[$q]];
    }
    foreach ($bucket as $headword => $def) {
      if ($headword === $q) {
        continue;
      }
      if (str_starts_with((string) $headword, $q)) {
        $out[] = ['word' => (string) $headword, 'definition' => (string) $def];
        if (count($out) >= $limit) {
          break;
        }
      }
    }
    return $out;
  }

  /**
   * Click-a-word study lookup: Webster 1828 + scored Strong's.
   *
   * Click-a-word study lookup: Webster 1828 (truncated ~2200 chars) + scored
   * Strong's.
   *
   * @return array<string, mixed>
   *   The requested data.
   */
  public function dictionaryForEnglishWord(string $word, ?string $section = NULL, int $limit = 12): array {
    $clean = trim($word, " \t\n\r\0\x0B.,;:!?'()[]\"");
    $candidates = self::englishWordCandidates($clean);
    $preferredLang = self::languageForSection($section);

    $webster = $this->lookupWebster($clean);
    $websterTruncated = FALSE;
    if ($webster !== NULL && strlen($webster['definition']) > self::WORD_PANEL_WEBSTER_LIMIT) {
      $webster['definition'] = rtrim(substr($webster['definition'], 0, self::WORD_PANEL_WEBSTER_LIMIT)) . '…';
      $websterTruncated = TRUE;
    }

    $strongs = $this->lookupStrongsForCandidates($candidates, $preferredLang, $limit);
    $usedFallback = FALSE;
    if ($strongs === [] && $preferredLang !== NULL) {
      $strongs = $this->lookupStrongsForCandidates($candidates, NULL, $limit);
      $usedFallback = $strongs !== [];
    }

    return [
      'word' => $clean,
      'candidates' => $candidates,
      'preferredLanguage' => $preferredLang,
      'usedFallback' => $usedFallback,
      'webster' => $webster,
      'websterTruncated' => $websterTruncated,
      'strongs' => $strongs,
      'note' => 'Dictionary match on the English word (not a word-tagged interlinear). One English word may correspond to several Strong\'s numbers.',
    ];
  }

  /**
   * Dedicated Dictionary search.
   *
   * Dedicated Dictionary search: Strong's ID, bare digits, or English
   * word/phrase.
   *
   * @return array<string, mixed>
   *   The requested data.
   */
  public function searchDictionary(string $query, ?string $language = NULL, int $websterLimit = 25, int $strongsLimit = 60): array {
    $raw = trim($query);
    if ($raw === '') {
      return [
        'error' => 'Enter an English word (e.g. faith) or a Strong\'s number (e.g. H430, G26).',
        'webster' => [],
        'strongs' => [],
      ];
    }

    $lang = strtolower(trim((string) $language));
    if (!in_array($lang, ['hebrew', 'greek'], TRUE)) {
      $lang = NULL;
    }

    // Direct Strong's ID: H430 or G26.
    if (preg_match('/^[HG]\d+$/i', $raw)) {
      $entry = $this->lookupStrongs($raw);
      $strongs = [];
      if ($entry !== NULL && ($lang === NULL || $entry['language'] === $lang)) {
        $strongs[] = $entry;
      }
      return [
        'query' => $raw,
        'language' => $lang ?? 'both',
        'webster' => [],
        'strongs' => $strongs,
      ];
    }

    // Bare digits: try H{n} then G{n}.
    if (preg_match('/^\d+$/', $raw)) {
      $num = (int) $raw;
      $strongs = [];
      if ($lang === NULL || $lang === 'hebrew') {
        $h = $this->lookupStrongs('H' . $num);
        if ($h !== NULL) {
          $strongs[] = $h;
        }
      }
      if ($lang === NULL || $lang === 'greek') {
        $g = $this->lookupStrongs('G' . $num);
        if ($g !== NULL) {
          $strongs[] = $g;
        }
      }
      return [
        'query' => $raw,
        'language' => $lang ?? 'both',
        'webster' => [],
        'strongs' => $strongs,
      ];
    }

    // Non-ID query: Webster exact + prefix matches first (not filtered by
    // language).
    $webster = $this->searchWebster($raw, $websterLimit);

    // Strong's: English index hits first, then substring search across fields.
    $strongsById = [];
    preg_match_all("/[A-Za-z']+/", $raw, $wm);
    foreach ($wm[0] as $w) {
      $cands = self::englishWordCandidates($w);
      foreach ($this->lookupStrongsForCandidates($cands, $lang, $strongsLimit) as $entry) {
        $strongsById[$entry['id']] = $entry;
        if (count($strongsById) >= $strongsLimit) {
          break 2;
        }
      }
    }

    if (count($strongsById) < $strongsLimit) {
      $needle = strtolower($raw);
      $langsToScan = $lang !== NULL ? [$lang] : ['hebrew', 'greek'];
      foreach ($langsToScan as $l) {
        foreach ($this->loadStrongs($l) as $id => $entry) {
          if (isset($strongsById[$id])) {
            continue;
          }
          if (
            str_contains(strtolower((string) $entry['id']), $needle) ||
            str_contains(strtolower((string) $entry['lemma']), $needle) ||
            str_contains(strtolower((string) $entry['translit']), $needle) ||
            str_contains(strtolower((string) $entry['strongs_def']), $needle) ||
            str_contains(strtolower((string) $entry['kjv_def']), $needle)
          ) {
            $strongsById[$id] = $entry;
            if (count($strongsById) >= $strongsLimit) {
              break 2;
            }
          }
        }
      }
    }

    return [
      'query' => $raw,
      'language' => $lang ?? 'both',
      'webster' => $webster,
      'strongs' => array_values($strongsById),
    ];
  }

  /**
   * Returns Matthew Henry's commentary for a book and chapter.
   *
   * @return array<string, mixed>
   *   The requested data.
   */
  public function getCommentary(string $bookName, int $chapter): array {
    $meta = $this->findBookMeta($bookName);
    if ($meta === NULL) {
      return [
        'hasCommentary' => FALSE,
        'book' => $bookName,
        'chapter' => $chapter,
        'message' => 'Unknown book.',
      ];
    }
    $canonical = (string) $meta['name'];
    $slug = (string) $meta['slug'];
    if (empty($meta['hasCommentary'])) {
      return [
        'hasCommentary' => FALSE,
        'book' => $canonical,
        'chapter' => $chapter,
        'message' => sprintf(
          'Matthew Henry did not write commentary on %s (his commentary covers the 66 Old and New Testament books, not the Apocrypha).',
          $canonical
        ),
      ];
    }

    if (!isset($this->commentaryCache[$slug])) {
      $data = $this->readGzJson($this->dataDir . '/commentary/' . $slug . '.json.gz');
      $this->commentaryCache[$slug] = is_array($data) ? $data : [];
    }
    $bookComm = $this->commentaryCache[$slug];
    $chapters = $bookComm['chapters'] ?? [];
    $key = (string) $chapter;
    if (!isset($chapters[$key]) || $chapters[$key] === '') {
      return [
        'hasCommentary' => FALSE,
        'book' => $canonical,
        'chapter' => $chapter,
        'message' => sprintf('No Matthew Henry commentary file was found for %s %d.', $canonical, $chapter),
      ];
    }

    $intro = ($chapter === 1 && !empty($bookComm['intro'])) ? (string) $bookComm['intro'] : '';
    $body = (string) $chapters[$key];
    $combined = $intro !== '' ? ($intro . "\n\n---\n\n" . $body) : $body;

    return [
      'hasCommentary' => TRUE,
      'book' => $canonical,
      'slug' => $slug,
      'chapter' => $chapter,
      'hasIntro' => $intro !== '',
      'intro' => $intro,
      'markdown' => $combined,
      'html' => self::renderMarkdownSafe($combined),
    ];
  }

  /**
   * Renders cleaned Matthew Henry markdown to safe HTML.
   *
   * Renders cleaned Matthew Henry markdown to safe HTML (headings, paragraphs,
   * bold, italic, hr).
   */
  public static function renderMarkdownSafe(string $markdown): string {
    $lines = preg_split('/\r?\n/', str_replace("\r\n", "\n", $markdown)) ?: [];
    $html = [];
    $para = [];

    $flushPara = static function () use (&$para, &$html): void {
      if ($para === []) {
        return;
      }
      $joined = trim(implode(' ', $para));
      $para = [];
      if ($joined !== '') {
        $html[] = '<p>' . self::formatInlineMarkdown($joined) . '</p>';
      }
    };

    foreach ($lines as $rawLine) {
      $line = trim($rawLine);
      if ($line === '') {
        $flushPara();
        continue;
      }
      if (preg_match('/^-{3,}$/', $line)) {
        $flushPara();
        $html[] = '<hr class="kjv-comm-rule">';
        continue;
      }
      if (preg_match('/^(#{1,4})\s+(.+)$/', $line, $m)) {
        $flushPara();
        $level = min(5, strlen($m[1]) + 2);
        $html[] = '<h' . $level . '>' . self::formatInlineMarkdown(trim($m[2])) . '</h' . $level . '>';
        continue;
      }
      $para[] = $line;
    }
    $flushPara();
    return implode("\n", $html);
  }

  /**
   * {@inheritdoc}
   */
  private static function formatInlineMarkdown(string $text): string {
    $safe = htmlspecialchars($text, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
    $safe = (string) preg_replace('/\*\*(.+?)\*\*/', '<strong>$1</strong>', $safe);
    $safe = (string) preg_replace('/__(.+?)__/', '<strong>$1</strong>', $safe);
    $safe = (string) preg_replace('/(?<!\*)\*(?!\*)(.+?)(?<!\*)\*(?!\*)/', '<em>$1</em>', $safe);
    $safe = (string) preg_replace('/(?<!_)_(?!_)(.+?)(?<!_)_(?!_)/', '<em>$1</em>', $safe);
    return $safe;
  }

  /**
   * Queries english_index for candidate words and ranks Strong's entries by.
   *
   * Queries english_index for candidate words and ranks Strong's entries by
   * gloss relevance.
   *
   * @param string[] $candidates
   *   The candidates.
   * @param ?string $language
   *   The language.
   * @param int $limit
   *   The limit.
   *
   * @return array<int, array<string, mixed>>
   *   The requested data.
   */
  private function lookupStrongsForCandidates(array $candidates, ?string $language, int $limit): array {
    $scored = [];
    foreach ($candidates as $cand) {
      if ($cand === '') {
        continue;
      }
      $bucket = $this->loadEnglishIndexBucket($cand[0]);
      $pairs = $bucket[$cand] ?? [];
      foreach ($pairs as [$sid, $entryLang]) {
        if ($language !== NULL && $entryLang !== $language) {
          continue;
        }
        $dict = $this->loadStrongs($entryLang);
        $entry = $dict[$sid] ?? NULL;
        if ($entry === NULL) {
          continue;
        }
        $score = self::glossRelevance($cand, $entry);
        if ($score <= 0) {
          continue;
        }
        if (!isset($scored[$sid]) || $score > $scored[$sid]['score']) {
          $scored[$sid] = ['score' => $score, 'entry' => $entry];
        }
      }
    }

    uasort($scored, static function (array $a, array $b): int {
      if ($a['score'] !== $b['score']) {
        return $b['score'] <=> $a['score'];
      }
      return strcmp((string) $a['entry']['id'], (string) $b['entry']['id']);
    });

    $out = [];
    foreach (array_slice(array_values($scored), 0, $limit) as $item) {
      $out[] = $item['entry'];
    }
    return $out;
  }

  /**
   * Load strongs.
   *
   * @return array<string, array<string, mixed>>
   *   The requested data.
   */
  private function loadStrongs(string $language): array {
    $lang = $language === 'hebrew' ? 'hebrew' : 'greek';
    if (!isset($this->strongsCache[$lang])) {
      $data = $this->readGzJson($this->dataDir . '/strongs/' . $lang . '.json.gz');
      $this->strongsCache[$lang] = is_array($data) ? $data : [];
    }
    return $this->strongsCache[$lang];
  }

  /**
   * Load english index bucket.
   *
   * @return array<string, array<int, array<int, string>>>
   *   The requested data.
   */
  private function loadEnglishIndexBucket(string $firstChar): array {
    $b = ($firstChar >= 'a' && $firstChar <= 'z') ? $firstChar : '_';
    if (!isset($this->englishIndexCache[$b])) {
      $data = $this->readGzJson($this->dataDir . '/strongs/english-index/' . $b . '.json.gz');
      $this->englishIndexCache[$b] = is_array($data) ? $data : [];
    }
    return $this->englishIndexCache[$b];
  }

  /**
   * Load webster bucket.
   *
   * @return array<string, string>
   *   The requested data.
   */
  private function loadWebsterBucket(string $firstChar): array {
    $b = ($firstChar >= 'a' && $firstChar <= 'z') ? $firstChar : '_';
    if (!isset($this->websterCache[$b])) {
      $data = $this->readGzJson($this->dataDir . '/webster/' . $b . '.json.gz');
      $this->websterCache[$b] = is_array($data) ? $data : [];
    }
    return $this->websterCache[$b];
  }

  /**
   * Reads and decodes a gzipped JSON file.
   */
  private function readGzJson(string $path): mixed {
    if (!is_file($path)) {
      return NULL;
    }
    $raw = @file_get_contents($path);
    if ($raw === FALSE) {
      return NULL;
    }
    $json = @gzdecode($raw);
    if ($json === FALSE) {
      return NULL;
    }
    return json_decode($json, TRUE);
  }

}
