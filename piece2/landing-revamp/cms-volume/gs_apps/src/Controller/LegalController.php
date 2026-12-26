<?php

declare(strict_types=1);

namespace Drupal\gs_apps\Controller;

use Drupal\Component\Utility\Html;
use Drupal\Core\Site\Settings;
use Drupal\gs_apps\AppCatalog;
use Symfony\Component\HttpFoundation\Response;

/**
 * Brand-aware Privacy Policy and Terms of Service for the app sites.
 *
 * Global Status keeps its own gs_ads legal pages. The route subscriber drops
 * these routes wherever gs_ads already serves /privacy and /terms.
 */
final class LegalController {

  public function privacy(): Response {
    return $this->page('privacy');
  }

  public function terms(): Response {
    return $this->page('terms');
  }

  private function page(string $page): Response {
    $domain = AppCatalog::currentDomain();
    $pack = [];
    $file = dirname(__DIR__, 2) . '/tokens/brands.json';
    if (is_file($file)) {
      $pack = json_decode((string) file_get_contents($file), TRUE) ?: [];
    }
    $brand = $pack['brands'][$domain] ?? ($pack['brands']['globalstatus.app'] ?? []);
    $name = (string) ($brand['name'] ?? (AppCatalog::labelForHost($domain) ?? $domain));
    if ($domain === 'quietearth.app') {
      $name = 'QuietEarth';
    }
    $c = $brand['colors'] ?? [];
    $bg = Html::escape((string) ($c['bg'] ?? '#0B1120'));
    $surface = Html::escape((string) ($c['surface'] ?? '#0F172A'));
    $accent = Html::escape((string) ($c['accent'] ?? '#10B981'));
    $text = Html::escape((string) ($c['text'] ?? '#F8FAFC'));
    $muted = Html::escape((string) ($c['muted'] ?? '#94A3B8'));
    $n = Html::escape($name);
    $d = Html::escape($domain);
    $billing = \Drupal::moduleHandler()->moduleExists('gs_billing');

    if ($page === 'privacy') {
      $title = 'Privacy Policy';
      $sections = [
        ['What we collect', [
          'If you just look around, our servers keep standard request logs (IP address, browser, the page asked for, and time) for security and to keep the site running. Logs are kept for a short time and are not sold.',
          'If you give us your email, for example to start a trial or ask for a preview, we keep the address and the page you sent it from so we can follow up on what you asked for. Every email we send has an unsubscribe link.',
          'If you make an account' . ($billing ? ' or subscribe' : '') . ', we keep your account details' . ($billing ? ' and plan. Card payments are handled by our payment processor; we never see or store your full card number.' : '.'),
          'If you post on a message board, the post and the spot you pinned it to are shown on the map as community content.',
          'We do not sell your personal information.',
        ]],
        ['Cookies', [
          $n . ' uses only the cookies it needs to keep you signed in and to keep forms secure. See the <a href="/terms">Terms of Service</a> for the rules of using the site.',
        ]],
        ['Services we use', [
          'We build on free and open-source software and open data first. To run the site we use Fly.io for hosting' . ($billing ? ', a payment processor for paid plans,' : '') . ' and an email delivery service for messages you ask for. Each handles data under its own privacy policy.',
        ]],
        ['Your choices and rights', [
          'You can ask us to show you, correct, or delete the personal information we hold about you, and you can close your account at any time. Depending on where you live, you may have further rights. We do not sell your personal information.',
        ]],
        ['Children', [
          $n . ' is not directed at children under 13, and we do not knowingly collect their information.',
        ]],
        ['Changes', [
          'If this policy changes, we update the date at the top of this page.',
        ]],
      ];
      $lede = $n . ' tries to collect as little as it can. This page says plainly what we collect, why, and the choices you have.';
    }
    else {
      $title = 'Terms of Service';
      $sections = [
        ['Information, not advice', [
          'The maps, layers, and models on ' . $n . ' draw on public and published sources and can be late, incomplete, or wrong. Simulations and models are schematic and for learning; they are not engineering, medical, legal, or emergency advice. In an emergency, follow official guidance and contact your local emergency services.',
        ]],
        ['Accounts and acceptable use', [
          'Keep your account details safe and do not share your login. Do not try to break, overload, or scrape the service in ways that harm other users, and do not use it for anything unlawful.',
          'Community posts must be lawful and must not expose anyone\'s private information. We may remove posts that break these terms.',
        ]],
      ];
      if ($billing) {
        $sections[] = ['Paid plans', [
          'Paid plans renew until you cancel. You can cancel from your account or your receipt and keep access until the end of the paid period. Prices are shown before you pay.',
        ]];
      }
      $sections[] = ['Data and credits', [
        'Map data, imagery, and feeds belong to their providers and are used under their licences. Open-source parts of ' . $n . ' keep their own licences. See <a href="/methodology/">Methodology &amp; Data Sources</a>.',
      ]];
      $sections[] = ['No warranty', [
        'The service is provided "as is", without warranties of any kind. To the extent the law allows, ' . $n . ' is not liable for losses that come from using or relying on the site.',
      ]];
      $sections[] = ['Changes', [
        'We may update these terms; the date at the top shows the latest version.',
      ]];
      $lede = 'These terms cover your use of ' . $n . ' (' . $d . '). By using the site you agree to them.';
    }

    $body = '';
    foreach ($sections as [$h, $ps]) {
      $body .= '<section><h2>' . Html::escape($h) . '</h2>';
      foreach ($ps as $p) {
        $body .= '<p>' . $p . '</p>';
      }
      $body .= '</section>';
    }
    $other = $page === 'privacy' ? ['/terms', 'Terms of Service'] : ['/privacy', 'Privacy Policy'];
    $t = Html::escape($title);
    $html = <<<HTML
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{$t} | {$n}</title>
<meta name="description" content="{$t} for {$n}.">
<meta name="robots" content="index, follow">
<link rel="canonical" href="https://{$d}/{$page}">
<style>
:root{color-scheme:dark}
body{margin:0;background:{$bg};color:{$text};font:16px/1.6 system-ui,-apple-system,"Segoe UI",sans-serif}
a{color:{$accent}}
header,main,footer{max-width:46rem;margin:0 auto;padding:0 1.25rem}
header{display:flex;justify-content:space-between;align-items:center;padding-top:1.25rem;padding-bottom:1.25rem;border-bottom:1px solid rgba(255,255,255,.12)}
header a{color:{$text};text-decoration:none;font-weight:600}
header nav a{margin-left:1rem;color:{$muted};font-weight:400}
main{padding-top:2.5rem;padding-bottom:2rem}
h1{font-family:Georgia,"Iowan Old Style",Palatino,serif;font-weight:500;font-size:clamp(2rem,4vw,3rem);margin:.2rem 0 .6rem;letter-spacing:-.02em}
h2{font-size:1.15rem;margin:2rem 0 .4rem}
p{color:{$muted}}
.lede{color:{$text}}
.date{color:{$muted};font-size:.9rem;margin:0}
footer{border-top:1px solid rgba(255,255,255,.12);padding-top:1.25rem;padding-bottom:2rem;color:{$muted};font-size:.92rem}
footer a{margin-right:1rem}
</style>
</head>
<body>
<header><a href="/">{$n}</a><nav><a href="/">Home</a><a href="/index.html">Open the map</a></nav></header>
<main>
<h1>{$t}</h1>
<p class="date">Last updated 2026-12-25</p>
<p class="lede">{$lede}</p>
{$body}
</main>
<footer><a href="/">{$n}</a><a href="/index.html">Open the map</a><a href="{$other[0]}">{$other[1]}</a><a href="/methodology/">Methodology</a></footer>
</body>
</html>
HTML;
    $response = new Response($html);
    $response->headers->set('Content-Type', 'text/html; charset=UTF-8');
    $response->setPublic();
    $response->setMaxAge(300);
    return $response;
  }

}
