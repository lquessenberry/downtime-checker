<?php

declare(strict_types=1);

namespace Drupal\Tests\gs_web_app\Unit;

use Drupal\gs_web_app\KjvStudyRepository;
use Drupal\gs_web_app\KjvStudySiteIndex;
use Drupal\Tests\UnitTestCase;

/**
 * Unit tests for KjvStudyRepository covering all KJV Bible Search checks.
 *
 * @group gs_web_app
 */
final class KjvStudyRepositoryTest extends UnitTestCase {

  /**
   * Repository under test.
   */
  private KjvStudyRepository $repo;

  /**
   * {@inheritdoc}
   */
  protected function setUp(): void {
    parent::setUp();
    $this->repo = new KjvStudyRepository();
  }

  /**
   * Verifies 80 books in OT / APOC / NT order and Genesis 1:1 / Tobit 1:1.
   */
  public function testBooksAndChapters(): void {
    $books = $this->repo->listBooks();
    $this->assertCount(80, $books);
    $this->assertSame('Genesis', $books[0]['name']);
    $this->assertSame('OT', $books[0]['section']);
    $this->assertSame('Revelation of John', $books[79]['name']);
    $this->assertSame('NT', $books[79]['section']);

    $gen1 = $this->repo->getChapter('Genesis', 1);
    $this->assertNotNull($gen1);
    $this->assertSame('In the beginning God created the heaven and the earth.', $gen1['verses'][0]['text']);

    $tobit1 = $this->repo->getChapter('Tobit', 1);
    $this->assertNotNull($tobit1);
    $this->assertStringStartsWith('The book of the words of Tobit, son of Tobiel,', $tobit1['verses'][0]['text']);
  }

  /**
   * Verifies reference parsing including abbreviations, ordinals, and ranges.
   */
  public function testReferenceParsing(): void {
    $j316 = $this->repo->parseScriptureReference('John 3:16');
    $this->assertSame(['book' => 'John', 'chapter' => 3, 'verse' => 16], $j316);

    $ps23 = $this->repo->parseScriptureReference('Ps 23:1');
    $this->assertSame(['book' => 'Psalms', 'chapter' => 23, 'verse' => 1], $ps23);

    $iJohn = $this->repo->parseScriptureReference('1 John 1:1');
    $this->assertSame(['book' => 'I John', 'chapter' => 1, 'verse' => 1], $iJohn);

    $rev1 = $this->repo->parseScriptureReference('Rev 1');
    $this->assertSame(['book' => 'Revelation of John', 'chapter' => 1, 'verse' => 1], $rev1);

    $range = $this->repo->parseScriptureReference('John 3:16-18');
    $this->assertSame(['book' => 'John', 'chapter' => 3, 'verse' => 16], $range);

    $this->assertNull($this->repo->resolveBookName('corinthians'));
    $this->assertSame('Philemon', $this->repo->resolveBookName('Philem'));
  }

  /**
   * Verifies search modes, whole-word rules, quoted phrases, proximity, errors.
   */
  public function testSearchModesAndValidation(): void {
    $all = $this->repo->search('begotten son', [
      'mode' => 'all',
      'sections' => ['NT'],
      'whole_word' => TRUE,
    ]);
    $this->assertContains('John 3:16', array_column($all['hits'], 'ref'));

    $phrase = $this->repo->search('"only begotten"', [
      'mode' => 'all',
      'sections' => ['OT', 'APOC', 'NT'],
      'whole_word' => TRUE,
    ]);
    $this->assertSame('phrase', $phrase['mode']);
    $this->assertContains('John 3:16', array_column($phrase['hits'], 'ref'));

    $whole = $this->repo->search('love', [
      'mode' => 'all',
      'sections' => ['NT'],
      'whole_word' => TRUE,
    ]);
    $this->assertNotContains('John 3:16', array_column($whole['hits'], 'ref'));

    $prox = $this->repo->search('God world', [
      'mode' => 'proximity',
      'proximity' => 5,
      'sections' => ['NT'],
      'book' => 'John',
    ]);
    $this->assertContains('John 3:16', array_column($prox['hits'], 'ref'));

    $empty = $this->repo->search('', ['sections' => ['OT']]);
    $this->assertNotEmpty($empty['error']);

    $noSec = $this->repo->search('love', ['sections' => []]);
    $this->assertNotEmpty($noSec['error']);
  }

  /**
   * Verifies Webster 1828, Strong's ID lookup, and click-a-word preferences.
   */
  public function testDictionaryAndWordStudy(): void {
    $h430 = $this->repo->searchDictionary('H430');
    $this->assertSame('H430', $h430['strongs'][0]['id']);
    $this->assertSame('hebrew', $h430['strongs'][0]['language']);
    $this->assertNotEmpty($h430['strongs'][0]['lemma']);

    $g26 = $this->repo->searchDictionary('G26');
    $this->assertSame('G26', $g26['strongs'][0]['id']);
    $this->assertSame('greek', $g26['strongs'][0]['language']);
    $this->assertStringContainsString('love', strtolower((string) $g26['strongs'][0]['kjv_def']));

    $faith = $this->repo->searchDictionary('faith');
    $this->assertSame('faith', $faith['webster'][0]['word']);
    $this->assertNotEmpty($faith['strongs']);

    $lovedNt = $this->repo->dictionaryForEnglishWord('loved', 'NT');
    $this->assertNotEmpty($lovedNt['strongs']);
    $this->assertSame('greek', $lovedNt['strongs'][0]['language']);

    $createdOt = $this->repo->dictionaryForEnglishWord('created', 'OT');
    $this->assertNotEmpty($createdOt['strongs']);
    $this->assertSame('hebrew', $createdOt['strongs'][0]['language']);
  }

  /**
   * Verifies Matthew Henry commentary, chapter 1 intro, Psalm 23, and.
   *
   * Verifies Matthew Henry commentary, chapter 1 intro, Psalm 23, and
   * Apocrypha.
   */
  public function testMatthewHenryCommentary(): void {
    $gen1 = $this->repo->getCommentary('Genesis', 1);
    $this->assertTrue($gen1['hasCommentary']);
    $this->assertTrue($gen1['hasIntro']);
    $this->assertStringContainsString('<p>', (string) $gen1['html']);

    $ps23 = $this->repo->getCommentary('Psalms', 23);
    $this->assertTrue($ps23['hasCommentary']);
    $this->assertGreaterThan(200, strlen((string) $ps23['html']));

    $tobit = $this->repo->getCommentary('Tobit', 1);
    $this->assertFalse($tobit['hasCommentary']);
    $this->assertStringContainsString('Apocrypha', (string) $tobit['message']);
  }

  /**
   * Verifies data-driven "On this site" verse/chapter cross-reference index.
   */
  public function testSiteLinksIndex(): void {
    $idx = new KjvStudySiteIndex($this->repo);
    $stats = $idx->stats();
    $this->assertGreaterThan(100, $stats['chaptersIndexed']);
    $this->assertGreaterThan(500, $stats['totalLinks']);

    $dan2 = $idx->getForChapter('Daniel', 2);
    $this->assertNotEmpty($dan2['chapter']);
    $this->assertNotEmpty($dan2['verses']);

    $gen3 = $idx->getForChapter('Genesis', 3);
    $this->assertNotEmpty($gen3['verses']['15'] ?? []);
  }

  /**
   * Verifies replacement dictionaries and graceful handling.
   *
   * Verifies replacement dictionaries and graceful handling of missing Webster
   * entries.
   */
  public function testPublicDomainDictionaries(): void {
    $h430 = $this->repo->lookupStrongs('H430');
    $this->assertNotNull($h430);
    $this->assertMatchesRegularExpression('/^א.*ל.*ה.*י.*ם.*$/u', $h430['lemma']);
    $h8483 = $this->repo->lookupStrongs('H8483');
    $this->assertNotNull($h8483);
    $this->assertSame('', $h8483['lemma']);
    $this->assertNotSame('', $h8483['translit']);

    $g26 = $this->repo->lookupStrongs('G26');
    $this->assertNotNull($g26);
    $this->assertSame('ἀγάπη', $g26['lemma']);

    $this->assertSame('iron', $this->repo->lookupWebster('iron')['word'] ?? NULL);
    $father = $this->repo->lookupWebster('father');
    $this->assertSame('father', $father['word'] ?? NULL);
    $this->assertStringContainsString('This word signifies the begetter', $father['definition']);
    $missing = $this->repo->dictionaryForEnglishWord('altar', 'OT');
    $this->assertNull($missing['webster']);
    $this->assertNotEmpty($missing['strongs']);
    $this->assertSame([], $this->repo->searchWebster('zzqxv'));
  }

}
