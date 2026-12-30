<?php

declare(strict_types=1);

namespace Drupal\gs_explore;

/**
 * Five-question matcher. Answers never subscribe anyone. Q5 only preselects
 * a mailing list on the results form.
 */
final class Quiz {

  public const QUESTIONS = ['q1', 'q2', 'q3', 'q4', 'q5'];

  /**
   * @param array<string, mixed> $content
   * @param array<string, string> $answers
   *
   * @return array{domain: string, persona: string, list: string, answers: array<string, string>}
   */
  public static function score(array $content, array $answers): array {
    $clean = [];
    foreach (self::QUESTIONS as $q) {
      $v = strtolower(trim((string) ($answers[$q] ?? '')));
      $clean[$q] = in_array($v, ['a', 'b', 'c', 'd'], TRUE) ? $v : '';
    }
    $scores = [
      'globalstatus' => 0,
      'globalsims' => 0,
      'globalbiblehistory' => 0,
      'globalhistory' => 0,
      'globalwarhistory' => 0,
      'sdr-mesh' => 0,
      'globalbigfootsightings' => 0,
      'noglobe' => 0,
      'quietearth' => 0,
    ];
    $map = [
      'q1' => ['a' => 'globalstatus', 'b' => 'globalsims', 'c' => 'globalbiblehistory', 'd' => 'sdr-mesh'],
      'q2' => ['a' => 'globalstatus', 'b' => 'globalhistory', 'c' => 'quietearth', 'd' => 'globalbigfootsightings'],
      'q3' => ['a' => 'globalstatus', 'b' => 'noglobe', 'c' => 'globalhistory', 'd' => 'quietearth'],
      'q4' => ['a' => 'quietearth', 'b' => 'globalwarhistory', 'c' => 'sdr-mesh', 'd' => 'globalbigfootsightings'],
    ];
    foreach ($map as $q => $opts) {
      $pick = $clean[$q];
      if ($pick !== '' && isset($opts[$pick])) {
        $scores[$opts[$pick]] += ($q === 'q1' || $q === 'q2') ? 3 : 2;
      }
    }
    if ($clean['q2'] === 'b' && $clean['q4'] === 'b') {
      $scores['globalwarhistory'] += 2;
    }
    if ($clean['q2'] === 'b' && $clean['q4'] !== 'b') {
      $scores['globalhistory'] += 1;
    }
    if ($clean['q3'] === 'b') {
      $scores['noglobe'] += 5;
    }
    arsort($scores);
    $domain = (string) array_key_first($scores);
    $list = $clean['q5'] === 'b' ? 'quietearth' : 'globalstatus';
    if ($list === 'quietearth') {
      $domain = 'quietearth';
    }
    $personas = (array) ($content['personas'] ?? []);
    $persona = (string) ($personas[$domain] ?? 'prepared-household');
    if ($clean['q4'] === 'c') {
      $persona = 'radio-mesh-operator';
    }
    elseif ($clean['q1'] === 'a' && $clean['q4'] === 'a') {
      $persona = 'prepared-household';
    }
    elseif ($clean['q1'] === 'b') {
      $persona = 'storm-spotter';
    }
    elseif ($clean['q1'] === 'c') {
      $persona = 'civics-geography-teacher';
    }
    return [
      'domain' => $domain,
      'persona' => $persona,
      'list' => $list,
      'answers' => $clean,
    ];
  }

  /**
   * @param array<string, string> $answers
   */
  public static function encode(array $answers): string {
    $out = '';
    foreach (self::QUESTIONS as $q) {
      $v = strtolower((string) ($answers[$q] ?? ''));
      $out .= in_array($v, ['a', 'b', 'c', 'd'], TRUE) ? $v : 'a';
    }
    return $out;
  }

  /**
   * @return array<string, string>
   */
  public static function decode(string $code): array {
    $code = strtolower(preg_replace('/[^a-d]/', '', $code) ?? '');
    $out = [];
    foreach (self::QUESTIONS as $i => $q) {
      $out[$q] = $code[$i] ?? '';
    }
    return $out;
  }

}
