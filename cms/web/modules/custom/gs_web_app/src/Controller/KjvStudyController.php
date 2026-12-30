<?php

declare(strict_types=1);

namespace Drupal\gs_web_app\Controller;

use Drupal\Core\Controller\ControllerBase;
use Drupal\gs_web_app\KjvStudyRepository;
use Drupal\gs_web_app\KjvStudySiteIndex;
use Symfony\Component\DependencyInjection\ContainerInterface;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;

/**
 * JSON API controller for the KJV Study Reader SDC on globalbiblehistory.app.
 */
final class KjvStudyController extends ControllerBase {

  public function __construct(
    private readonly KjvStudyRepository $repository,
    private readonly KjvStudySiteIndex $siteIndex,
  ) {}

  /**
   * {@inheritdoc}
   */
  public static function create(ContainerInterface $container): static {
    return new static(
      $container->get('gs_web_app.kjv_study'),
      $container->get('gs_web_app.kjv_study_site_index'),
    );
  }

  /**
   * Lists all 80 canonical books (OT, Apocrypha, NT).
   */
  public function books(): JsonResponse {
    return $this->cachedJson(['books' => $this->repository->listBooks()], 3600);
  }

  /**
   * Returns a chapter by book/chapter or parsed scripture reference.
   */
  public function chapter(Request $request): JsonResponse {
    $refParam = trim((string) $request->query->get('ref', ''));
    $highlightVerse = NULL;

    if ($refParam !== '') {
      $parsed = $this->repository->parseScriptureReference($refParam);
      if ($parsed === NULL) {
        return new JsonResponse([
          'error' => sprintf('Could not recognize scripture reference "%s". Try e.g. John 3:16, 1 John 1:1, Ps 23:1, or Rev 1.', $refParam),
        ], 400);
      }
      $book = $parsed['book'];
      $chapterNum = $parsed['chapter'];
      $highlightVerse = $parsed['verse'];
    }
    else {
      $book = trim((string) $request->query->get('book', 'Genesis'));
      $chapterNum = max(1, (int) $request->query->get('chapter', 1));
      $v = (int) $request->query->get('verse', 0);
      if ($v > 0) {
        $highlightVerse = $v;
      }
    }

    $data = $this->repository->getChapter($book, $chapterNum);
    if ($data === NULL) {
      return new JsonResponse([
        'error' => sprintf('Chapter not found: %s %d.', $book, $chapterNum),
      ], 404);
    }
    if ($highlightVerse !== NULL) {
      $data['highlightVerse'] = $highlightVerse;
    }
    $data['siteLinks'] = $this->siteIndex->getForChapter((string) $data['book'], (int) $data['chapter']);
    return $this->cachedJson($data, 300);
  }

  /**
   * Searches KJV + Apocrypha verses using exact token rules.
   */
  public function search(Request $request): JsonResponse {
    $q = (string) $request->query->get('q', '');
    $mode = (string) $request->query->get('mode', 'all');
    $sectionsRaw = trim((string) $request->query->get('sections', 'OT,APOC,NT'));
    $sections = $sectionsRaw === '' ? [] : array_filter(array_map('trim', explode(',', $sectionsRaw)));
    $wholeWord = $request->query->get('whole_word', '1') !== '0';
    $caseSensitive = $request->query->get('case_sensitive', '0') === '1';
    $proximity = (int) $request->query->get('proximity', 5);
    $book = trim((string) $request->query->get('book', ''));

    $result = $this->repository->search($q, [
      'mode' => $mode,
      'sections' => $sections,
      'whole_word' => $wholeWord,
      'case_sensitive' => $caseSensitive,
      'proximity' => $proximity,
      'book' => $book !== '' ? $book : NULL,
    ]);
    return $this->cachedJson($result, 300);
  }

  /**
   * Returns ±2 context verses within the same chapter.
   */
  public function context(Request $request): JsonResponse {
    $book = trim((string) $request->query->get('book', ''));
    $chapter = max(1, (int) $request->query->get('chapter', 1));
    $verse = max(1, (int) $request->query->get('verse', 1));
    $verses = $this->repository->getContext($book, $chapter, $verse, 2, 2);
    $meta = $this->repository->findBookMeta($book);
    return $this->cachedJson([
      'book' => $meta['name'] ?? $book,
      'section' => $meta['section'] ?? 'OT',
      'hasCommentary' => (bool) ($meta['hasCommentary'] ?? FALSE),
      'chapter' => $chapter,
      'verse' => $verse,
      'verses' => $verses,
    ], 3600);
  }

  /**
   * Click-a-word lookup: Webster 1828 + Strong's Hebrew/Greek.
   */
  public function word(Request $request): JsonResponse {
    $word = (string) $request->query->get('word', '');
    $section = $request->query->get('section');
    $data = $this->repository->dictionaryForEnglishWord(
      $word,
      is_string($section) ? $section : NULL,
      12
    );
    return $this->cachedJson($data, 3600);
  }

  /**
   * Dedicated Dictionary search (Strong's ID, bare digits, or English word).
   */
  public function dictionary(Request $request): JsonResponse {
    $q = (string) $request->query->get('q', '');
    $lang = $request->query->get('language');
    $data = $this->repository->searchDictionary(
      $q,
      is_string($lang) ? $lang : NULL,
      25,
      60
    );
    return $this->cachedJson($data, 3600);
  }

  /**
   * Matthew Henry commentary for a book and chapter.
   */
  public function commentary(Request $request): JsonResponse {
    $book = trim((string) $request->query->get('book', 'Genesis'));
    $chapter = max(1, (int) $request->query->get('chapter', 1));
    $data = $this->repository->getCommentary($book, $chapter);
    return $this->cachedJson($data, 3600);
  }

  /**
   * Returns site content links ("On this site") for a book and chapter.
   */
  public function siteLinks(Request $request): JsonResponse {
    $book = trim((string) $request->query->get('book', 'Genesis'));
    $chapter = max(1, (int) $request->query->get('chapter', 1));
    return $this->cachedJson($this->siteIndex->getForChapter($book, $chapter), 300);
  }

  /**
   * Cached json.
   *
   * @param array<string, mixed> $payload
   *   The payload.
   * @param int $maxAge
   *   The max age.
   */
  private function cachedJson(array $payload, int $maxAge): JsonResponse {
    $response = new JsonResponse($payload);
    $response->headers->set('Cache-Control', sprintf('public, max-age=%d, stale-while-revalidate=%d', $maxAge, $maxAge * 2));
    return $response;
  }

}
