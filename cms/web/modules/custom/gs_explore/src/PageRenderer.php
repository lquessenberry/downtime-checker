<?php

declare(strict_types=1);

namespace Drupal\gs_explore;

use Drupal\Core\Render\HtmlResponse;
use Symfony\Component\HttpFoundation\Request;

/**
 * Server-rendered campaign pages. Interaction is added by small JS files.
 */
final class PageRenderer {

  public function __construct(private readonly ContentStore $store) {}

  public function hub(Request $request): HtmlResponse {
    $c = $this->store->all();
    $hub = (array) ($c['hub'] ?? []);
    $hero = Media::capture('globalstatus-flight-paths-atlantic-1920x1080.webp');
    $cards = '';
    foreach ((array) ($c['domains'] ?? []) as $d) {
      if (!is_array($d)) {
        continue;
      }
      $cards .= '<a class="gsx-card gsx-card--' . Html::e((string) $d['id']) . '" href="/explore/tour/' . Html::e((string) $d['id']) . '">'
        . '<img src="' . Html::e(Media::capture((string) $d['shot'])) . '" alt="' . Html::e((string) $d['alt']) . '" width="640" height="360" loading="lazy">'
        . '<div class="gsx-card__body"><p class="gsx-kicker">' . Html::e((string) $d['label']) . '</p>'
        . '<h2>' . Html::e((string) $d['tour_name']) . '</h2>'
        . '<p>' . Html::e((string) $d['blurb']) . '</p>'
        . '<span class="gsx-card__go">Start the tour</span></div></a>';
    }
    $body = $this->chrome($c, 'hub', 'globalstatus')
      . '<header class="gsx-hero" style="--hero:url(' . Html::e($hero) . ')">'
      . '<div class="gsx-hero__copy"><p class="gsx-kicker">Nine domains</p>'
      . '<h1>' . Html::e((string) ($hub['headline'] ?? '')) . '</h1>'
      . '<p class="gsx-lead">' . Html::e((string) ($hub['subhead'] ?? '')) . '</p>'
      . '<p class="gsx-actions"><a class="gsx-btn" href="/explore/quiz">' . Html::e((string) ($hub['cta_primary'] ?? '')) . '</a>'
      . '<a class="gsx-btn gsx-btn--ghost" href="/explore/tours">' . Html::e((string) ($hub['cta_secondary'] ?? '')) . '</a>'
      . '<a class="gsx-btn gsx-btn--ghost" href="/app/">Open the map</a></p></div></header>'
      . '<main class="gsx-wrap">'
      . '<section class="gsx-section"><h2>Pick a world</h2><div class="gsx-grid">' . $cards . '</div></section>'
      . '<section class="gsx-section gsx-split">'
      . '<a class="gsx-panel" href="/explore/replay"><h2>Historic replay explorer</h2><p>Pick a hazard, then a documented event, and open the matching simulator.</p></a>'
      . '<a class="gsx-panel" href="/explore/journeys"><h2>Bible journeys explorer</h2><p>Follow Paul, the Exodus routes, and the tribal territories stop by stop.</p></a>'
      . '<a class="gsx-panel" href="/articles"><h2>Articles</h2><p>Source-linked reading for each cluster, including separate History and War History paths.</p></a>'
      . '</section>'
      . $this->articleStrip($c)
      . '</main>' . $this->footer($c, 'globalstatus');
    return Html::document((string) $hub['seo_title'], $body, $this->seo($hub, '/explore', $hero, [
      '@type' => 'WebSite',
      'name' => (string) $hub['headline'],
      'url' => Html::abs('/explore'),
    ]), 'globalstatus');
  }

  public function tours(Request $request): HtmlResponse {
    $c = $this->store->all();
    $hub = (array) ($c['hub'] ?? []);
    $items = '';
    $list = [];
    $i = 1;
    foreach ((array) ($c['tours'] ?? []) as $id => $tour) {
      if (!is_array($tour)) {
        continue;
      }
      $items .= '<li><a href="/explore/tour/' . Html::e((string) $id) . '"><strong>' . Html::e((string) $tour['name']) . '</strong> — ' . Html::e((string) $tour['headline']) . '</a></li>';
      $list[] = ['@type' => 'ListItem', 'position' => $i++, 'url' => Html::abs('/explore/tour/' . $id), 'name' => (string) $tour['name']];
    }
    $body = $this->chrome($c, 'tours', 'globalstatus')
      . '<main class="gsx-wrap"><h1>Browse Domain Tours</h1><p class="gsx-lead">Nine click-through tours. Nothing advances until you press Next.</p><ol class="gsx-list">' . $items . '</ol></main>'
      . $this->footer($c, 'globalstatus');
    return Html::document('Domain Tours | Global Status Hub', $body, $this->seo([
      'seo_title' => 'Domain Tours | Global Status Hub',
      'meta' => 'Open a guided map tour for any of the nine Global Status domains.',
    ], '/explore/tours', Media::composed('section-wiki-wildfire-2560x1080.webp'), [
      '@type' => 'ItemList',
      'name' => 'Domain tours',
      'itemListElement' => $list,
    ]));
  }

  public function tour(string $domain, Request $request): HtmlResponse {
    $c = $this->store->all();
    $tour = $this->store->tour($domain);
    if (!$tour) {
      throw new \Symfony\Component\HttpKernel\Exception\NotFoundHttpException();
    }
    $stops = (array) ($tour['stops'] ?? []);
    $step = max(0, min(count($stops) - 1, (int) $request->query->get('stop', 0)));
    $stop = (array) ($stops[$step] ?? []);
    $total = count($stops);
    $pct = $total ? (int) round((($step + 1) / $total) * 100) : 0;
    $img = $this->stopImage($stop);
    $compare = '';
    if (!empty($stop['compare']) && is_array($stop['compare'])) {
      $compare = '<div class="gsx-compare">';
      foreach ($stop['compare'] as $side) {
        if (!is_array($side)) {
          continue;
        }
        $compare .= '<figure><img src="' . Html::e($this->stopImage($side)) . '" alt="' . Html::e((string) ($side['alt'] ?? '')) . '" width="800" height="450">'
          . '<figcaption>' . Html::e((string) ($side['caption'] ?? '')) . '</figcaption></figure>';
      }
      $compare .= '</div>';
    }
    $map = Html::mapLink((string) ($stop['wiki'] ?? ''), (string) ($stop['globe'] ?? ''));
    $prev = $step > 0 ? '/explore/tour/' . rawurlencode($domain) . '?stop=' . ($step - 1) : '';
    $next = $step < $total - 1 ? '/explore/tour/' . rawurlencode($domain) . '?stop=' . ($step + 1) : '';
    $end = $step === $total - 1;
    $form = $end ? $this->leadForm($c, 'tour', (string) ($tour['persona'] ?? ''), (string) ($tour['list'] ?? 'globalstatus'), (string) ($tour['campaign'] ?? ''), '/explore/tour/' . $domain) : '';
    $body = $this->chrome($c, 'tour', $domain, $domain === 'quietearth')
      . '<header class="gsx-hero gsx-hero--short" style="--hero:url(' . Html::e(Media::capture((string) $tour['hero'])) . ')">'
      . '<div class="gsx-hero__copy"><p class="gsx-kicker">' . Html::e((string) $tour['name']) . '</p>'
      . '<h1>' . Html::e((string) $tour['headline']) . '</h1>'
      . '<p>' . Html::e((string) ($tour['intro'] ?? '')) . '</p></div></header>'
      . '<main class="gsx-wrap" data-gsx-tour data-domain="' . Html::e($domain) . '">'
      . '<div class="gsx-progress" role="progressbar" aria-valuemin="1" aria-valuemax="' . $total . '" aria-valuenow="' . ($step + 1) . '"><span style="width:' . $pct . '%"></span></div>'
      . '<p class="gsx-kicker">Stop ' . ($step + 1) . ' of ' . $total . '</p>'
      . '<article class="gsx-stop"><h2>' . Html::e((string) ($stop['title'] ?? '')) . '</h2>'
      . ($compare !== '' ? $compare : '<img class="gsx-stop__img" src="' . Html::e($img) . '" alt="' . Html::e((string) ($stop['alt'] ?? '')) . '" width="1200" height="675">')
      . '<p>' . Html::e((string) ($stop['caption'] ?? '')) . '</p>'
      . '<p class="gsx-actions"><a class="gsx-btn" href="' . Html::e($map) . '" data-gsx-map>See it on the map</a>'
      . '<a class="gsx-btn gsx-btn--ghost" href="/app/">Open the map</a></p>'
      . (!empty($stop['wiki']) ? '<p><a href="/wiki/' . Html::e((string) $stop['wiki']) . '">Read the wiki page</a></p>' : '')
      . '</article>'
      . '<p class="gsx-actions">'
      . ($prev !== '' ? '<a class="gsx-btn gsx-btn--ghost" href="' . Html::e($prev) . '">Back</a>' : '')
      . ($next !== '' ? '<a class="gsx-btn" href="' . Html::e($next) . '">Next</a>' : '<a class="gsx-btn" href="/explore/your-map?domain=' . Html::e($domain) . '">See your map</a>')
      . '</p>'
      . ($end ? '<p class="gsx-endcta">' . Html::e((string) ($tour['end_cta'] ?? '')) . '</p>' : '')
      . $form
      . '<p><a href="/explore/print/' . Html::e($domain) . '">Printable tour sheet</a> · <a href="/articles">Related articles</a></p>'
      . '</main>' . $this->footer($c, $domain, $domain === 'quietearth');
    return Html::document((string) $tour['seo_title'], $body, $this->seo($tour, '/explore/tour/' . $domain, Media::capture((string) $tour['hero']), [
      '@type' => 'ItemList',
      'name' => (string) $tour['name'],
      'numberOfItems' => $total,
    ]), $domain, $domain === 'quietearth');
  }

  public function quiz(Request $request): HtmlResponse {
    $c = $this->store->all();
    $quiz = (array) ($c['quiz'] ?? []);
    $fields = '';
    foreach ((array) ($quiz['questions'] ?? []) as $q) {
      if (!is_array($q)) {
        continue;
      }
      $fields .= '<fieldset class="gsx-q"><legend>' . Html::e((string) $q['prompt']) . '</legend>';
      foreach ((array) ($q['options'] ?? []) as $opt) {
        if (!is_array($opt)) {
          continue;
        }
        $id = Html::e((string) $q['id'] . '-' . $opt['id']);
        $fields .= '<label class="gsx-opt"><input type="radio" name="' . Html::e((string) $q['id']) . '" value="' . Html::e((string) $opt['id']) . '" required> '
          . Html::e((string) $opt['label']) . '</label>';
      }
      $fields .= '</fieldset>';
    }
    $body = $this->chrome($c, 'quiz', 'globalstatus')
      . '<header class="gsx-hero gsx-hero--short" style="--hero:url(' . Html::e(Media::composed('section-simulations-earthquake-rings-2560x1080.webp')) . ')">'
      . '<div class="gsx-hero__copy"><h1>' . Html::e((string) ($quiz['name'] ?? '')) . '</h1>'
      . '<p class="gsx-lead">' . Html::e((string) ($quiz['intro'] ?? '')) . '</p></div></header>'
      . '<main class="gsx-wrap"><form class="gsx-quiz" method="get" action="/explore/your-map" data-gsx-quiz>'
      . $fields
      . '<p class="gsx-note">The last question helps pick a starting world. You still choose the email list on the next page, and nothing is subscribed until you tick consent and send the form.</p>'
      . '<button class="gsx-btn" type="submit">' . Html::e((string) ($quiz['results_cta'] ?? 'Open Your Map & Tour')) . '</button>'
      . '</form></main>' . $this->footer($c, 'globalstatus');
    return Html::document((string) ($quiz['name'] ?? 'Quiz') . ' | Global Status', $body, $this->seo([
      'seo_title' => (string) ($quiz['name'] ?? 'Quiz'),
      'meta' => (string) ($quiz['intro'] ?? ''),
    ], '/explore/quiz', Media::composed('section-simulations-earthquake-rings-2560x1080.webp'), [
      '@type' => 'Quiz',
      'name' => (string) ($quiz['name'] ?? ''),
    ]));
  }

  public function yourMap(Request $request): HtmlResponse {
    $c = $this->store->all();
    $answers = [];
    foreach (Quiz::QUESTIONS as $q) {
      $answers[$q] = (string) $request->query->get($q, '');
    }
    $code = (string) $request->query->get('r', '');
    if ($code !== '') {
      $answers = Quiz::decode($code);
    }
    $domainHint = (string) $request->query->get('domain', '');
    $score = Quiz::score($c, $answers);
    if ($domainHint !== '' && $this->store->tour($domainHint) && $code === '' && ($answers['q1'] ?? '') === '') {
      $score['domain'] = $domainHint;
      $tour = $this->store->tour($domainHint);
      $score['persona'] = (string) ($tour['persona'] ?? $score['persona']);
      $score['list'] = (string) ($tour['list'] ?? $score['list']);
    }
    $domain = $score['domain'];
    $tour = $this->store->tour($domain) ?? [];
    $pack = (array) (($c['results'][$domain] ?? []) ?: []);
    $share = Quiz::encode($score['answers']);
    $shareUrl = '/explore/your-map?r=' . $share;
    $headline = str_replace('[Domain]', (string) ($tour['label'] ?? $domain), (string) (($c['your_map']['headline'] ?? 'Built for Your Route: [Domain]')));
    $wiki = '';
    foreach ((array) ($pack['wiki'] ?? []) as $slug) {
      $wiki .= '<li><a href="/wiki/' . Html::e((string) $slug) . '">' . Html::e(Html::wikiLabel((string) $slug, $c)) . '</a></li>';
    }
    $shareText = str_replace('[Domain]', (string) ($tour['label'] ?? $domain), (string) ($c['your_map']['share'] ?? ''));
    $body = $this->chrome($c, 'results', $domain, $domain === 'quietearth')
      . '<header class="gsx-hero gsx-hero--short" style="--hero:url(' . Html::e(Media::capture((string) ($tour['hero'] ?? 'globalstatus-flight-paths-atlantic-1920x1080.webp'))) . ')">'
      . '<div class="gsx-hero__copy"><p class="gsx-kicker">' . Html::e((string) (($c['quiz']['results_headline'] ?? ''))) . '</p>'
      . '<h1>' . Html::e($headline) . '</h1></div></header>'
      . '<main class="gsx-wrap" data-gsx-results>'
      . '<section class="gsx-section"><h2>Recommended tour</h2><p><a class="gsx-btn" href="/explore/tour/' . Html::e($domain) . '">' . Html::e((string) ($tour['name'] ?? 'Open the tour')) . '</a></p></section>'
      . '<section class="gsx-section"><h2>Wiki pages</h2><ul>' . $wiki . '</ul></section>'
      . '<section class="gsx-section"><h2>Tool or demo</h2><p><a href="' . Html::e((string) ($pack['tool'] ?? '/tools')) . '">' . Html::e((string) ($pack['tool_label'] ?? 'Open the tool')) . '</a></p></section>'
      . '<section class="gsx-section"><h2>Article</h2><p><a href="/articles/' . Html::e((string) ($pack['article'] ?? '')) . '">Read the matching article</a></p></section>'
      . '<section class="gsx-section"><h2>Persona path</h2><p><a href="/l/for-' . Html::e($score['persona']) . '">Open the matching persona page</a></p></section>'
      . '<section class="gsx-section"><h2>Share this route</h2><p>' . Html::e($shareText) . '</p>'
      . '<p><a class="gsx-btn gsx-btn--ghost" href="' . Html::e($shareUrl) . '" data-gsx-share>Copy share link</a> <code>' . Html::e($shareUrl) . '</code></p></section>'
      . $this->leadForm($c, 'results', $score['persona'], '', (string) ($tour['campaign'] ?? 'quiz'), '/explore/your-map')
      . '</main>' . $this->footer($c, $domain, $domain === 'quietearth');
    return Html::document($headline, $body, $this->seo([
      'seo_title' => $headline,
      'meta' => (string) ($c['quiz']['results_headline'] ?? ''),
    ], '/explore/your-map', Media::capture((string) ($tour['hero'] ?? 'globalstatus-flight-paths-atlantic-1920x1080.webp')), [
      '@type' => 'WebPage',
      'name' => $headline,
    ]), $domain, $domain === 'quietearth');
  }

  public function replay(Request $request): HtmlResponse {
    $c = $this->store->all();
    $replay = (array) ($c['replay'] ?? []);
    $hazard = (string) $request->query->get('hazard', '');
    $event = (string) $request->query->get('event', '');
    $hazards = '';
    foreach ((array) ($replay['hazards'] ?? []) as $h) {
      if (!is_array($h)) {
        continue;
      }
      $hazards .= '<a class="gsx-chip' . ($hazard === $h['id'] ? ' is-on' : '') . '" href="/explore/replay?hazard=' . Html::e((string) $h['id']) . '">' . Html::e((string) $h['label']) . '</a>';
    }
    $detail = '';
    if ($hazard !== '') {
      foreach ((array) ($replay['hazards'] ?? []) as $h) {
        if (!is_array($h) || ($h['id'] ?? '') !== $hazard) {
          continue;
        }
        $detail .= '<h2>' . Html::e((string) $h['label']) . '</h2><div class="gsx-grid">';
        foreach ((array) ($h['events'] ?? []) as $ev) {
          if (!is_array($ev)) {
            continue;
          }
          $detail .= '<a class="gsx-card" href="/explore/replay?hazard=' . Html::e($hazard) . '&event=' . Html::e((string) $ev['id']) . '">'
            . '<img src="' . Html::e(Media::capture((string) $ev['shot'])) . '" alt="' . Html::e((string) $ev['alt']) . '" width="640" height="360" loading="lazy">'
            . '<div class="gsx-card__body"><h3>' . Html::e((string) $ev['name']) . '</h3><p>' . Html::e((string) $ev['fact']) . '</p></div></a>';
        }
        $detail .= '</div>';
        if ($event !== '') {
          foreach ((array) ($h['events'] ?? []) as $ev) {
            if (!is_array($ev) || ($ev['id'] ?? '') !== $event) {
              continue;
            }
            $detail .= '<article class="gsx-stop"><h2>' . Html::e((string) $ev['name']) . '</h2>'
              . '<img class="gsx-stop__img" src="' . Html::e(Media::capture((string) $ev['shot'])) . '" alt="' . Html::e((string) $ev['alt']) . '">'
              . '<p>' . Html::e((string) $ev['fact']) . '</p>'
              . '<p><a class="gsx-btn" href="' . Html::e((string) $ev['demo']) . '">Open the historic replay</a> '
              . '<a class="gsx-btn gsx-btn--ghost" href="' . Html::e((string) $ev['tool']) . '">Open the simulator notes</a></p></article>';
          }
        }
      }
    }
    $body = $this->chrome($c, 'replay', 'globalsims')
      . '<header class="gsx-hero gsx-hero--short" style="--hero:url(' . Html::e(Media::capture('globalsims-tornado-el-reno-damage-path-1920x1080.webp')) . ')">'
      . '<div class="gsx-hero__copy"><h1>' . Html::e((string) ($replay['headline'] ?? 'Historic replay explorer')) . '</h1>'
      . '<p>' . Html::e((string) ($replay['intro'] ?? '')) . '</p></div></header>'
      . '<main class="gsx-wrap"><p class="gsx-chips">' . $hazards . '</p>' . $detail
      . '<p><a href="/explore/tour/globalsims">Global Sims tour</a> · <a href="/articles/historic-tornadoes-replayed">Tornado article</a></p></main>'
      . $this->footer($c, 'globalsims');
    return Html::document('Historic Replay Explorer | Global Sims', $body, $this->seo([
      'seo_title' => 'Historic Replay Explorer | Global Sims',
      'meta' => (string) ($replay['intro'] ?? ''),
    ], '/explore/replay', Media::capture('globalsims-tornado-el-reno-damage-path-1920x1080.webp'), [
      '@type' => 'CollectionPage',
      'name' => 'Historic replay explorer',
    ]), 'globalsims');
  }

  public function journeys(Request $request): HtmlResponse {
    $c = $this->store->all();
    $j = (array) ($c['journeys'] ?? []);
    $route = (string) $request->query->get('route', 'paul');
    $stopN = max(0, (int) $request->query->get('stop', 0));
    $nav = '';
    $current = NULL;
    foreach ((array) ($j['routes'] ?? []) as $r) {
      if (!is_array($r)) {
        continue;
      }
      $nav .= '<a class="gsx-chip' . ($route === $r['id'] ? ' is-on' : '') . '" href="/explore/journeys?route=' . Html::e((string) $r['id']) . '">' . Html::e((string) $r['label']) . '</a>';
      if (($r['id'] ?? '') === $route) {
        $current = $r;
      }
    }
    $panel = '';
    if (is_array($current)) {
      $stops = (array) ($current['stops'] ?? []);
      $stopN = min($stopN, max(0, count($stops) - 1));
      $stop = (array) ($stops[$stopN] ?? []);
      $img = !empty($stop['will']) ? Media::will((string) $stop['will']) : Media::capture((string) ($stop['shot'] ?? $current['hero']));
      $panel = '<article class="gsx-stop"><p class="gsx-kicker">Stop ' . ($stopN + 1) . ' of ' . count($stops) . '</p>'
        . '<h2>' . Html::e((string) ($stop['title'] ?? '')) . '</h2>'
        . '<img class="gsx-stop__img" src="' . Html::e($img) . '" alt="' . Html::e((string) ($stop['alt'] ?? '')) . '">'
        . '<p class="gsx-credit">' . Html::e((string) ($stop['credit'] ?? 'Illustration by Will Casey for Global Bible History.')) . '</p>'
        . '<p>' . Html::e((string) ($stop['caption'] ?? '')) . '</p>'
        . '<p><a class="gsx-btn" href="' . Html::e(Html::mapLink((string) ($stop['wiki'] ?? ''))) . '">See it on the map</a></p>'
        . '<p class="gsx-actions">'
        . ($stopN > 0 ? '<a class="gsx-btn gsx-btn--ghost" href="/explore/journeys?route=' . Html::e($route) . '&stop=' . ($stopN - 1) . '">Back</a>' : '')
        . ($stopN < count($stops) - 1 ? '<a class="gsx-btn" href="/explore/journeys?route=' . Html::e($route) . '&stop=' . ($stopN + 1) . '">Next</a>' : '')
        . '</p></article>';
    }
    $body = $this->chrome($c, 'journeys', 'globalbiblehistory')
      . '<header class="gsx-hero gsx-hero--short" style="--hero:url(' . Html::e(Media::capture('globalbiblehistory-paul-journeys-mediterranean-1920x1080.webp')) . ')">'
      . '<div class="gsx-hero__copy"><h1>' . Html::e((string) ($j['headline'] ?? 'Bible journeys explorer')) . '</h1>'
      . '<p>' . Html::e((string) ($j['intro'] ?? '')) . '</p></div></header>'
      . '<main class="gsx-wrap"><p class="gsx-chips">' . $nav . '</p>' . $panel
      . '<p><a href="/explore/tour/globalbiblehistory">Bible History tour</a> · <a href="/articles/following-pauls-journeys">Paul article</a></p></main>'
      . $this->footer($c, 'globalbiblehistory');
    return Html::document('Bible Journeys Explorer | Bible History', $body, $this->seo([
      'seo_title' => 'Bible Journeys Explorer | Bible History',
      'meta' => (string) ($j['intro'] ?? ''),
    ], '/explore/journeys', Media::capture('globalbiblehistory-paul-journeys-mediterranean-1920x1080.webp'), [
      '@type' => 'CollectionPage',
      'name' => 'Bible journeys explorer',
    ]), 'globalbiblehistory');
  }

  public function articles(Request $request): HtmlResponse {
    $c = $this->store->all();
    $items = '';
    foreach ((array) ($c['articles'] ?? []) as $a) {
      if (!is_array($a)) {
        continue;
      }
      $items .= '<a class="gsx-card" href="/articles/' . Html::e((string) $a['slug']) . '">'
        . '<img src="' . Html::e($this->articleImage($a)) . '" alt="' . Html::e((string) ($a['alt'] ?? $a['title'])) . '" width="640" height="360" loading="lazy">'
        . '<div class="gsx-card__body"><p class="gsx-kicker">' . Html::e((string) ($a['cluster'] ?? '')) . '</p>'
        . '<h2>' . Html::e((string) $a['title']) . '</h2><p>' . Html::e((string) $a['meta']) . '</p></div></a>';
    }
    $body = $this->chrome($c, 'articles', 'globalstatus') . '<main class="gsx-wrap"><h1>Articles</h1><div class="gsx-grid">' . $items . '</div></main>' . $this->footer($c, 'globalstatus');
    return Html::document('Articles | Global Status', $body, $this->seo([
      'seo_title' => 'Articles | Global Status',
      'meta' => 'Source-linked articles for live maps, simulators, Bible geography, history, radio, cryptids, flat-disk views, and QuietEarth.',
    ], '/articles', Media::composed('section-wiki-wildfire-2560x1080.webp'), ['@type' => 'CollectionPage', 'name' => 'Articles']));
  }

  public function article(string $slug, Request $request): HtmlResponse {
    $c = $this->store->all();
    $a = $this->store->article($slug);
    if (!$a) {
      throw new \Symfony\Component\HttpKernel\Exception\NotFoundHttpException();
    }
    $paras = '';
    foreach ((array) ($a['body'] ?? []) as $p) {
      $paras .= '<p>' . Html::e((string) $p) . '</p>';
    }
    $links = '';
    foreach ((array) ($a['links'] ?? []) as $link) {
      if (is_array($link)) {
        $links .= '<li><a href="' . Html::e((string) $link['href']) . '">' . Html::e((string) $link['label']) . '</a></li>';
      }
    }
    $siblings = '';
    foreach ((array) ($a['siblings'] ?? []) as $sib) {
      $sibArticle = $this->store->article((string) $sib);
      $label = is_array($sibArticle) ? (string) $sibArticle['title'] : (string) $sib;
      $siblings .= '<li><a href="/articles/' . Html::e((string) $sib) . '">' . Html::e($label) . '</a></li>';
    }
    $quiet = (($a['list'] ?? '') === 'quietearth');
    $img = $this->articleImage($a);
    $body = $this->chrome($c, 'article', (string) ($a['domain'] ?? 'globalstatus'), $quiet)
      . '<header class="gsx-hero gsx-hero--short" style="--hero:url(' . Html::e($img) . ')">'
      . '<div class="gsx-hero__copy"><p class="gsx-kicker">' . Html::e((string) ($a['cluster'] ?? '')) . '</p>'
      . '<h1>' . Html::e((string) $a['title']) . '</h1></div></header>'
      . '<main class="gsx-wrap gsx-article"><img class="gsx-stop__img" src="' . Html::e($img) . '" alt="' . Html::e((string) ($a['alt'] ?? $a['title'])) . '">'
      . '<p class="gsx-credit">' . Html::e((string) ($a['credit'] ?? 'Global Status map capture.')) . '</p>'
      . $paras
      . '<h2>Keep reading</h2><ul>' . $links . '</ul>'
      . '<h2>Related articles</h2><ul>' . $siblings . '</ul>'
      . '<p><a href="' . Html::e((string) ($a['pillar'] ?? '/explore')) . '">Back to the campaign tour</a></p>'
      . $this->leadForm($c, 'article', (string) ($a['persona'] ?? ''), (string) ($a['list'] ?? 'globalstatus'), (string) ($a['campaign'] ?? ''), '/articles/' . $slug)
      . '</main>' . $this->footer($c, (string) ($a['domain'] ?? 'globalstatus'), $quiet);
    return Html::document((string) $a['seo_title'], $body, $this->seo($a, '/articles/' . $slug, $img, [
      '@type' => 'Article',
      'headline' => (string) $a['title'],
      'description' => (string) $a['meta'],
      'image' => Html::abs($img),
    ]), (string) ($a['domain'] ?? 'globalstatus'), $quiet);
  }

  public function printTour(string $domain): HtmlResponse {
    $tour = $this->store->tour($domain);
    if (!$tour) {
      throw new \Symfony\Component\HttpKernel\Exception\NotFoundHttpException();
    }
    $stops = '';
    foreach ((array) ($tour['stops'] ?? []) as $i => $stop) {
      if (!is_array($stop)) {
        continue;
      }
      $stops .= '<li><strong>' . Html::e((string) $stop['title']) . '</strong> — ' . Html::e((string) $stop['caption']) . '</li>';
    }
    $body = '<main class="gsx-wrap"><h1>' . Html::e((string) $tour['name']) . '</h1><ol>' . $stops . '</ol><p><a href="/explore/tour/' . Html::e($domain) . '">Back to the tour</a></p></main>';
    return Html::document('Printable tour sheet | ' . (string) $tour['name'], $body, $this->seo($tour, '/explore/print/' . $domain, '', ['@type' => 'WebPage']));
  }

  /**
   * @param array<string, mixed> $c
   */
  private function chrome(array $c, string $here, string $domain = 'globalstatus', bool $quiet = FALSE): string {
    return BrandChrome::header($quiet ? 'quietearth' : $domain, $quiet);
  }

  /**
   * @param array<string, mixed> $c
   */
  private function footer(array $c, string $domain = 'globalstatus', bool $quiet = FALSE): string {
    return BrandChrome::footer($quiet ? 'quietearth' : $domain, $quiet);
  }

  /**
   * @param array<string, mixed> $c
   */
  private function leadForm(array $c, string $kind, string $persona, string $list, string $campaign, string $source): string {
    $copy = (array) (($c['forms'][$kind] ?? $c['forms']['article'] ?? []));
    $consent = (string) ($copy['consent'] ?? '');
    $requireList = $kind === 'results' || $list === '';
    $gsChecked = !$requireList && $list !== 'quietearth' ? ' checked' : '';
    $qeChecked = !$requireList && $list === 'quietearth' ? ' checked' : '';
    $listField = '<fieldset class="gsx-listpick"><legend>Inbox</legend>'
      . '<label><input type="checkbox" name="list_globalstatus" value="1"' . $gsChecked . '> Global Status daily brief</label>'
      . '<label><input type="checkbox" name="list_quietearth" value="1"' . $qeChecked . '> QuietEarth dispatches</label>'
      . '</fieldset>'
      . '<input type="hidden" name="list_choice" value="1">';
    $button = $list === 'quietearth' ? (string) (($c['quietearth']['signup'] ?? 'Request QuietEarth Dispatches')) : (string) ($copy['button'] ?? 'Send my quick-start');
    return '<section class="gsx-lead" data-gsx-form>'
      . '<h2>' . Html::e((string) ($copy['headline'] ?? '')) . '</h2>'
      . '<p>' . Html::e((string) ($copy['helper'] ?? '')) . '</p>'
      . '<form method="post" action="/gs/funnel/subscribe" data-gs-funnel-form>'
      . '<label>Email <input type="email" name="email" required maxlength="254" autocomplete="email"></label>'
      . $listField
      . '<label class="gsx-check"><input type="checkbox" name="consent" value="1" required> ' . Html::e($consent) . '</label>'
      . '<div class="gsx-trap" aria-hidden="true"><label>Leave empty <input type="text" name="website" tabindex="-1" autocomplete="off"></label></div>'
      . '<input type="hidden" name="persona_slug" value="' . Html::e($persona) . '">'
      . '<input type="hidden" name="source_path" value="' . Html::e($source) . '">'
      . '<input type="hidden" name="utm_source" value="explore">'
      . '<input type="hidden" name="utm_medium" value="campaign">'
      . '<input type="hidden" name="utm_campaign" value="' . Html::e($campaign) . '">'
      . '<button class="gsx-btn" type="submit">' . Html::e($button) . '</button>'
      . '<p class="gsx-status" role="status" aria-live="polite"></p>'
      . '</form></section>';
  }

  /**
   * @param array<string, mixed> $c
   */
  private function articleStrip(array $c): string {
    $html = '<section class="gsx-section"><h2>Start with an article</h2><div class="gsx-grid">';
    $n = 0;
    foreach ((array) ($c['articles'] ?? []) as $a) {
      if (!is_array($a) || $n >= 6) {
        continue;
      }
      $html .= '<a class="gsx-card" href="/articles/' . Html::e((string) $a['slug']) . '"><div class="gsx-card__body"><h3>' . Html::e((string) $a['title']) . '</h3></div></a>';
      $n++;
    }
    return $html . '</div></section>';
  }

  /**
   * @param array<string, mixed> $stop
   */
  private function stopImage(array $stop): string {
    if (!empty($stop['will'])) {
      return Media::will((string) $stop['will']);
    }
    if (!empty($stop['composed'])) {
      return Media::composed((string) $stop['composed']);
    }
    return Media::capture((string) ($stop['shot'] ?? 'globalstatus-flight-paths-atlantic-1920x1080.webp'));
  }

  /**
   * @param array<string, mixed> $a
   */
  private function articleImage(array $a): string {
    if (!empty($a['will'])) {
      return Media::will((string) $a['will']);
    }
    return Media::capture((string) ($a['shot'] ?? 'globalstatus-flight-paths-atlantic-1920x1080.webp'));
  }

  /**
   * @param array<string, mixed> $page
   * @param array<string, mixed> $jsonld
   *
   * @return array<string, mixed>
   */
  private function seo(array $page, string $path, string $image, array $jsonld): array {
    $crumbs = [
      '@type' => 'BreadcrumbList',
      'itemListElement' => [
        ['@type' => 'ListItem', 'position' => 1, 'name' => 'Explore', 'item' => Html::abs('/explore')],
        ['@type' => 'ListItem', 'position' => 2, 'name' => (string) ($page['seo_title'] ?? $page['title'] ?? 'Page'), 'item' => Html::abs($path)],
      ],
    ];
    return [
      'description' => (string) ($page['meta'] ?? $page['description'] ?? ''),
      'canonical' => Html::abs($path),
      'image' => $image !== '' ? Html::abs($image) : '',
      'og_type' => (($jsonld['@type'] ?? '') === 'Article') ? 'article' : 'website',
      'jsonld' => ['@context' => 'https://schema.org', '@graph' => [$jsonld + ['url' => Html::abs($path)], $crumbs]],
    ];
  }

}
