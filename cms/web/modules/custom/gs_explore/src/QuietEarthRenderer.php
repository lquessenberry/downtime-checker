<?php

declare(strict_types=1);

namespace Drupal\gs_explore;

use Drupal\Core\Render\HtmlResponse;
use Symfony\Component\HttpFoundation\Request;

/**
 * QuietEarth BUREAU 1984 campaign pages: posters, terminal, puzzles.
 */
final class QuietEarthRenderer {

  public function __construct(private readonly ContentStore $store) {}

  public function terminal(Request $request): HtmlResponse {
    $c = $this->store->all();
    $qe = (array) ($c['quietearth'] ?? []);
    $code = strtoupper(trim((string) $request->query->get('code', '')));
    $welcome = (string) ($qe['terminal_welcome'] ?? '');
    $cmds = '';
    foreach ((array) ($qe['commands'] ?? []) as $name => $text) {
      $cmds .= '<button type="button" class="qe-cmd" data-cmd="' . Html::e((string) $name) . '">' . Html::e((string) $name) . '</button>';
    }
    $files = '';
    foreach ((array) ($qe['files'] ?? []) as $file) {
      if (is_array($file)) {
        $files .= '<li><a href="' . Html::e((string) $file['href']) . '">' . Html::e((string) $file['label']) . '</a></li>';
      }
    }
    $codeNote = '';
    foreach ((array) ($qe['posters'] ?? []) as $p) {
      if (is_array($p) && strtoupper((string) ($p['code'] ?? '')) === $code) {
        $codeNote = '<p class="qe-stamp">CODE ' . Html::e($code) . ' ACCEPTED. ' . Html::e((string) ($p['reveal'] ?? '')) . '</p>';
      }
    }
    $payload = htmlspecialchars(json_encode($qe['commands'] ?? [], JSON_UNESCAPED_UNICODE) ?: '{}', ENT_QUOTES);
    $body = BrandChrome::header('quietearth', TRUE)
      . '<header class="qe-hero" style="--hero:url(' . Html::e(Media::capture('quietearth-power-plants-europe-1920x1080.webp')) . ')">'
      . '<p class="qe-stamp">QuietEarth</p>'
      . '<h1>' . Html::e((string) ($qe['campaign'] ?? '')) . '</h1>'
      . '<p>Survival, self-reliance, and community preparedness. Public maps and county-level records only.</p></header>'
      . '<main class="qe-wrap">'
      . $codeNote
      . '<section class="qe-terminal" data-qe-terminal data-commands="' . $payload . '">'
      . '<p class="qe-prompt">' . Html::e($welcome) . '</p>'
      . '<div class="qe-screen" data-qe-screen role="log" aria-live="polite"></div>'
      . '<form class="qe-form" data-qe-form><label>QUERY&gt; <input name="cmd" autocomplete="off" spellcheck="false"></label> <button type="submit">RUN</button></form>'
      . '<p class="qe-cmds">' . $cmds . '</p>'
      . '</section>'
      . '<section class="qe-card"><h2>FILES</h2><ul>' . $files . '</ul></section>'
      . $this->qeForm($c)
      . '</main>'
      . BrandChrome::footer('quietearth', TRUE);
    return Html::document('QuietEarth Terminal', $body, [
      'description' => 'Interactive QuietEarth terminal. Type HELP, MAP, GRID, SIGNALS, COUNTY, or FILES.',
      'canonical' => Html::abs('/terminal'),
      'image' => Html::abs(Media::capture('quietearth-power-plants-europe-1920x1080.webp')),
      'jsonld' => ['@context' => 'https://schema.org', '@type' => 'WebApplication', 'name' => 'QuietEarth terminal', 'url' => Html::abs('/terminal')],
    ], 'quietearth', TRUE);
  }

  public function posters(Request $request): HtmlResponse {
    $c = $this->store->all();
    $qe = (array) ($c['quietearth'] ?? []);
    $cards = '';
    foreach ((array) ($qe['posters'] ?? []) as $p) {
      if (!is_array($p)) {
        continue;
      }
      $cards .= '<article class="qe-poster qe-poster--' . Html::e((string) ($p['tone'] ?? 'red')) . '">'
        . '<img src="' . Html::e(Media::capture((string) $p['shot'])) . '" alt="' . Html::e((string) $p['alt']) . '" width="800" height="450">'
        . '<p class="qe-stamp">DIRECTIVE</p>'
        . '<h2>' . Html::e((string) $p['headline']) . '</h2>'
        . '<p>Code: <a href="/terminal?code=' . Html::e((string) $p['code']) . '">' . Html::e((string) $p['code']) . '</a></p>'
        . '<p>' . Html::e((string) ($p['teaser'] ?? '')) . '</p></article>';
    }
    $body = BrandChrome::header('quietearth', TRUE)
      . '<main class="qe-wrap"><h1>DIRECTIVES</h1><p>Share a poster. The code opens the terminal.</p><div class="qe-posters">' . $cards . '</div></main>'
      . BrandChrome::footer('quietearth', TRUE);
    return Html::document('QuietEarth Directives | BUREAU 1984', $body, [
      'description' => 'Shareable QuietEarth poster series. Each directive carries a short code for the terminal.',
      'canonical' => Html::abs('/explore/posters'),
      'image' => Html::abs(Media::capture('quietearth-world-population-1920x1080.webp')),
      'jsonld' => ['@context' => 'https://schema.org', '@type' => 'CollectionPage', 'name' => 'QuietEarth directives'],
    ], 'quietearth', TRUE);
  }

  public function code(string $code): HtmlResponse {
    $c = $this->store->all();
    foreach ((array) (($c['quietearth']['posters'] ?? [])) as $p) {
      if (is_array($p) && strcasecmp((string) $p['code'], $code) === 0) {
        $body = BrandChrome::header('quietearth', TRUE) . '<main class="qe-wrap"><p class="qe-stamp">CODE ' . Html::e((string) $p['code']) . '</p><h1>' . Html::e((string) $p['headline']) . '</h1>'
          . '<p>' . Html::e((string) ($p['reveal'] ?? '')) . '</p>'
          . '<p><a class="qe-btn" href="/terminal?code=' . Html::e((string) $p['code']) . '">Open the terminal</a> '
          . '<a href="' . Html::e((string) ($p['href'] ?? '/terminal')) . '">Open the public page</a></p></main>' . BrandChrome::footer('quietearth', TRUE);
        return Html::document('Code ' . $p['code'] . ' | QuietEarth', $body, [
          'description' => (string) ($p['teaser'] ?? ''),
          'canonical' => Html::abs('/explore/code/' . $p['code']),
          'image' => Html::abs(Media::capture((string) $p['shot'])),
          'jsonld' => ['@context' => 'https://schema.org', '@type' => 'WebPage', 'name' => (string) $p['code']],
        ], 'quietearth', TRUE);
      }
    }
    throw new \Symfony\Component\HttpKernel\Exception\NotFoundHttpException();
  }

  public function puzzles(Request $request): HtmlResponse {
    $c = $this->store->all();
    $qe = (array) ($c['quietearth'] ?? []);
    $items = '';
    foreach ((array) ($qe['puzzles'] ?? []) as $p) {
      if (is_array($p)) {
        $items .= '<li><a href="/puzzles/' . Html::e((string) $p['slug']) . '">' . Html::e((string) $p['title']) . '</a></li>';
      }
    }
    $body = BrandChrome::header('quietearth', TRUE)
      . '<main class="qe-wrap"><h1>Archive puzzles</h1><p>' . Html::e((string) ($qe['puzzle_intro'] ?? '')) . '</p><ul>' . $items . '</ul>'
      . '<p><a href="/puzzles/grid-cipher?print=1">Printable puzzle sheet</a></p></main>'
      . BrandChrome::footer('quietearth', TRUE);
    return Html::document('QuietEarth Puzzles | BUREAU 1984', $body, [
      'description' => (string) ($qe['puzzle_intro'] ?? ''),
      'canonical' => Html::abs('/puzzles'),
      'image' => Html::abs(Media::capture('quietearth-ships-atlantic-africa-1920x1080.webp')),
      'jsonld' => ['@context' => 'https://schema.org', '@type' => 'CollectionPage', 'name' => 'QuietEarth puzzles'],
    ], 'quietearth', TRUE);
  }

  public function puzzle(string $slug, Request $request): HtmlResponse {
    $c = $this->store->all();
    $qe = (array) ($c['quietearth'] ?? []);
    $puzzle = NULL;
    foreach ((array) ($qe['puzzles'] ?? []) as $p) {
      if (is_array($p) && ($p['slug'] ?? '') === $slug) {
        $puzzle = $p;
        break;
      }
    }
    if (!$puzzle) {
      throw new \Symfony\Component\HttpKernel\Exception\NotFoundHttpException();
    }
    $guess = (string) $request->query->get('guess', '');
    $solved = $guess !== '' && Puzzle::solved($puzzle, $guess);
    $result = '';
    if ($guess !== '') {
      $result = $solved
        ? '<p class="qe-stamp">' . Html::e((string) ($qe['puzzle_complete'] ?? 'Sector verified.')) . '</p>'
          . '<p><a href="' . Html::e((string) $puzzle['href']) . '">Open the recovery view</a> · <a href="/puzzles/' . Html::e($slug) . '?guess=' . rawurlencode($guess) . '">Share this solution</a></p>'
        : '<p>Not yet. Check the shift and try again.</p>';
    }
    $print = $request->query->get('print') ? '<p>Print this sheet. The cipher is a Caesar shift of 3.</p>' : '';
    $body = BrandChrome::header('quietearth', TRUE)
      . '<main class="qe-wrap"><h1>' . Html::e((string) $puzzle['title']) . '</h1>'
      . $print
      . '<p>' . Html::e((string) ($qe['puzzle_intro'] ?? '')) . '</p>'
      . '<p class="qe-cipher">' . Html::e((string) $puzzle['cipher']) . '</p>'
      . '<p>' . Html::e((string) $puzzle['hint']) . '</p>'
      . '<form method="get" action="/puzzles/' . Html::e($slug) . '"><label>Answer <input name="guess" value="' . Html::e($guess) . '"></label> <button class="qe-btn" type="submit">Verify</button></form>'
      . $result
      . '</main>'
      . BrandChrome::footer('quietearth', TRUE);
    return Html::document((string) $puzzle['title'] . ' | QuietEarth', $body, [
      'description' => (string) ($qe['puzzle_intro'] ?? ''),
      'canonical' => Html::abs('/puzzles/' . $slug),
      'image' => Html::abs(Media::capture('quietearth-power-plants-europe-1920x1080.webp')),
      'jsonld' => ['@context' => 'https://schema.org', '@type' => 'WebPage', 'name' => (string) $puzzle['title']],
    ], 'quietearth', TRUE);
  }

  /**
   * @param array<string, mixed> $c
   */
  private function qeForm(array $c): string {
    $copy = (array) (($c['forms']['quietearth'] ?? []));
    return '<section class="qe-card qe-signup"><h2>' . Html::e((string) ($copy['headline'] ?? 'Request QuietEarth Dispatches')) . '</h2>'
      . '<form class="qe-signup__form" method="post" action="/gs/funnel/subscribe">'
      . '<label class="qe-signup__label">Email <input type="email" name="email" required maxlength="254" autocomplete="email"></label>'
      . '<input type="hidden" name="list" value="quietearth">'
      . '<input type="hidden" name="persona_slug" value="prepared-household">'
      . '<input type="hidden" name="source_path" value="/terminal">'
      . '<input type="hidden" name="utm_campaign" value="c8-quietearth">'
      . '<label class="qe-signup__check"><input type="checkbox" name="consent" value="1" required> ' . Html::e((string) ($copy['consent'] ?? '')) . '</label>'
      . '<label class="qe-signup__check"><input type="checkbox" name="also_consent" value="1"> Also email me Global Status updates. I can unsubscribe any time.</label>'
      . '<input type="hidden" name="also_list" value="globalstatus">'
      . '<div class="gsx-trap" aria-hidden="true"><input type="text" name="website" tabindex="-1"></div>'
      . '<button class="qe-btn" type="submit">' . Html::e((string) ($c['quietearth']['signup'] ?? 'Request QuietEarth Dispatches')) . '</button>'
      . '</form></section>';
  }

}
