<?php

declare(strict_types=1);

namespace Drupal\gs_quietearth\Controller;

use Drupal\Component\Utility\Html;
use Drupal\Core\Controller\ControllerBase;
use Drupal\gs_ads\Ads\AdProviders;
use Drupal\gs_auth\Addons;
use Symfony\Component\HttpFoundation\Response;

/**
 * QuietEarth stub front. A standalone page (no Drupal theme, no AdSense hooks) around
 * the same globe at /globe, which is framed as-is in its own embed mode.
 */
final class QuietEarthController extends ControllerBase {

  public const NAME = 'QuietEarth';

  public function home(): Response {
    $provider = AdProviders::forPath('/quietearth');
    $ad = fn (string $slot, int $w, int $h) => $provider->slotHtml($slot, $w, $h);
    $account = $this->currentUser();
    $subscriber = Addons::isSubscriber($account);
    $who = $account->isAuthenticated()
      ? '<a href="/account">' . Html::escape($account->getDisplayName()) . '</a> · <a href="/user/logout/confirm?destination=/quietearth">Sign out</a>'
      : '<a href="/user/login?destination=/quietearth">Sign in</a> · <a href="/user/register?destination=/quietearth">Sign up</a>';
    $addons = '';
    if ($subscriber) {
      $items = '';
      foreach (Addons::all() as $a) {
        $items .= '<li><strong>' . Html::escape($a['label']) . '</strong>: ' . Html::escape($a['teaser']) . '</li>';
      }
      $addons = '<section class="qe-card"><h2>Your subscriber add-ons</h2><ul>' . $items . '</ul><p class="qe-small">Shown to current subscribers only.</p></section>';
    }
    $html = '<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
      . '<title>' . self::NAME . ' (staging stub)</title><meta name="robots" content="noindex,nofollow">'
      . '<style>' . self::css() . '</style></head><body>'
      . '<header class="qe-top"><div class="qe-logo" aria-label="QuietEarth">Quiet<span>Earth</span></div><nav>' . $who . ' · <a href="/pricing">Plans</a></nav></header>'
      . '<div class="qe-banner">STAGING STUB · placeholder brand and copy</div>'
      . '<main class="qe-main"><section class="qe-hero"><h1>The world, after the lights go quiet.</h1>'
      . '<p>The same live globe, seen through a darker lens: outages, storms, fires and the long silence between signals. Dry humour allowed. Nothing here is real advice.</p>'
      . '<p><a class="qe-btn" href="/globe">Open the full globe</a></p></section>'
      . $ad('top', 728, 90)
      . '<div class="qe-grid"><section class="qe-frame"><iframe title="Live globe" src="/globe?embed=1" loading="lazy" allow="fullscreen"></iframe></section>'
      . '<aside>' . $ad('side', 300, 250) . '<section class="qe-card"><h2>Field notes</h2><ul><li>Same data, same layers, same sources as Global Status.</li><li>Hiroshima and Nagasaki pages keep their memorial tone and carry no ads, here too.</li><li>Surveillance layers show county-level totals only. They never identify people and are never targeted by race.</li></ul></section>' . $addons . '</aside></div>'
      . '</main><footer class="qe-foot"><p>QuietEarth is a working codename and a nod to <em>QuietEarth.us</em>, the late dystopian movie review site. Inspiration only: no affiliation and no content or logos taken from it.</p><p><a href="/">Global Status home</a> · <a href="/privacy">Privacy</a> · <a href="/terms">Terms</a></p></footer>'
      . '</body></html>';
    return new Response($html, 200, ['Content-Type' => 'text/html; charset=UTF-8', 'Cache-Control' => 'no-store, private', 'X-Robots-Tag' => 'noindex, nofollow']);
  }

  public static function css(): string {
    return 'html,body{margin:0;background:#07080a;color:#c9cfc7;font:15px/1.55 ui-monospace,Menlo,Consolas,monospace}'
      . 'a{color:#9fd3a8}a:hover{color:#e2f5e4}.qe-top{display:flex;justify-content:space-between;align-items:center;padding:14px 22px;border-bottom:1px solid #1d2420;background:#0b0e0c}'
      . '.qe-logo{font:700 22px/1 Georgia,serif;letter-spacing:.18em;text-transform:uppercase;color:#d7ddd5}.qe-logo span{color:#6f8f78}'
      . '.qe-banner{background:#2a0f0f;color:#f0c9c9;text-align:center;font-size:12px;letter-spacing:.2em;padding:4px}'
      . '.qe-main{max-width:1180px;margin:0 auto;padding:22px}.qe-hero h1{font:400 34px/1.2 Georgia,serif;color:#e6ebe4;margin:.2em 0}.qe-hero p{max-width:720px;color:#9aa49b}'
      . '.qe-btn{display:inline-block;border:1px solid #6f8f78;padding:8px 14px;text-decoration:none;letter-spacing:.08em}'
      . '.qe-grid{display:grid;grid-template-columns:1fr 320px;gap:18px;margin-top:18px}@media(max-width:900px){.qe-grid{grid-template-columns:1fr}}'
      . '.qe-frame iframe{width:100%;height:560px;border:1px solid #1d2420;background:#000}.qe-card{border:1px solid #1d2420;background:#0b0e0c;padding:12px 14px;margin-bottom:14px}'
      . '.qe-card h2{font:400 17px Georgia,serif;margin:0 0 6px;color:#e6ebe4}.qe-small{font-size:12px;color:#7d867e}'
      . '.qe-foot{border-top:1px solid #1d2420;padding:18px 22px;color:#7d867e;font-size:13px;text-align:center}'
      . AdProviders::placeholderCss();
  }

}
