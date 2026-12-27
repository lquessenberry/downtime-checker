<?php

declare(strict_types=1);

namespace Drupal\gs_explore;

/**
 * Homepage brand navigation and labels for campaign pages.
 *
 * Staging hosts are not the live domains, so homepage hash links point at the
 * owning brand. Campaign links stay on this host.
 */
final class BrandChrome {

  /**
   * @var array<string, array<string, mixed>>
   */
  public const BRANDS = [
    'globalstatus' => [
      'domain' => 'globalstatus.app',
      'label' => 'Global Status',
      'map_cta' => 'Launch the globe',
      'action' => 'Sign in',
      'action_url' => '/user/login',
      'links' => [['Live layers', '#layers'], ['Tools and sims', '#tools'], ['Radio and mesh', '#radio']],
    ],
    'noglobe' => [
      'domain' => 'noglobe.app',
      'label' => 'No Globe',
      'map_cta' => 'Test the Flat Earth',
      'action' => 'Sign in',
      'action_url' => '/user/login',
      'links' => [['The tests', '#layers'], ['Message board', '#board'], ['Questions', '#faq']],
    ],
    'quietearth' => [
      'domain' => 'quietearth.app',
      'label' => 'QuietEarth',
      'map_cta' => 'Enter the aftermath',
      'action' => 'Sign in',
      'action_url' => '/user/login',
      'links' => [['The catalog', '#layers'], ['Recovery', '#recovery'], ['Darker tools', '#dark']],
    ],
    'sdr-mesh' => [
      'domain' => 'sdr-mesh.app',
      'label' => 'SDR Mesh',
      'map_cta' => 'Open the map',
      'action' => 'Request preview',
      'action_url' => '#ask',
      'links' => [['The 44 layers', '#layers'], ['Mesh relay', '#mesh'], ['Questions', '#faq']],
    ],
    'globalsims' => [
      'domain' => 'globalsims.app',
      'label' => 'Global Sims',
      'map_cta' => 'Run scenario',
      'action' => 'Request preview',
      'action_url' => '#ask',
      'links' => [['The simulators', '#layers'], ['What they model', '#runs'], ['Questions', '#faq']],
    ],
    'globalhistory' => [
      'domain' => 'globalhistory.app',
      'label' => 'Global History',
      'map_cta' => 'Open the map',
      'action' => 'Sign in',
      'action_url' => '/user/login',
      'links' => [['The 90 layers', '#layers'], ['The span', '#span'], ['Questions', '#faq']],
    ],
    'globalbiblehistory' => [
      'domain' => 'globalbiblehistory.app',
      'label' => 'Global Bible History',
      'map_cta' => 'Open the atlas',
      'action' => 'Request preview',
      'action_url' => '#ask',
      'links' => [['The 106 layers', '#layers'], ['Timeline', '#timeline'], ['Study tools', '#study']],
    ],
    'globalwarhistory' => [
      'domain' => 'globalwarhistory.app',
      'label' => 'Global War History',
      'map_cta' => 'Open the campaigns',
      'action' => 'Request preview',
      'action_url' => '#ask',
      'links' => [['Campaigns', '#layers'], ['The record', '#record'], ['Questions', '#faq']],
    ],
    'globalbigfootsightings' => [
      'domain' => 'globalbigfootsightings.app',
      'label' => 'Global Bigfoot Sightings',
      'map_cta' => 'Open the map',
      'action' => 'Request preview',
      'action_url' => '#ask',
      'links' => [['The sightings', '#layers'], ['Message board', '#board'], ['Questions', '#faq']],
    ],
  ];

  public static function key(string $domain): string {
    $domain = strtolower(trim($domain));
    $domain = str_replace('.app', '', $domain);
    return isset(self::BRANDS[$domain]) ? $domain : 'globalstatus';
  }

  /**
   * @return array<string, mixed>
   */
  public static function brand(string $domain): array {
    return self::BRANDS[self::key($domain)];
  }

  public static function header(string $domain, bool $quiet = FALSE): string {
    $b = self::brand($domain);
    $home = 'https://' . $b['domain'] . '/';
    $nav = '';
    foreach ($b['links'] as [$title, $hash]) {
      $nav .= '<a href="' . Html::e($home . $hash) . '">' . Html::e($title) . '</a>';
    }
    $nav .= '<a href="/news">News</a><a href="/wiki">Wiki</a>';
    $nav .= '<a href="/explore">Explore</a><a href="/explore/tours">Tours</a><a href="/explore/quiz">Quiz</a>';
    $nav .= '<a href="/articles">Articles</a>';
    if ($quiet || self::key($domain) === 'quietearth') {
      $nav .= '<a href="/terminal">Terminal</a><a href="/explore/posters">Directives</a><a href="/puzzles">Puzzles</a>';
    }
    else {
      $nav .= '<a href="/explore/replay">Replays</a><a href="/explore/journeys">Journeys</a>';
    }
    $nav .= '<a href="/app/">Open the map</a>';
    $nav .= '<a href="' . Html::e((string) $b['action_url']) . '">' . Html::e((string) $b['action']) . '</a>';
    $class = $quiet ? 'qe-top' : 'gsx-top';
    $logo = $quiet ? 'qe-logo' : 'gsx-brand';
    return '<header class="' . $class . '"><a class="' . $logo . '" href="' . Html::e($home) . '">' . Html::e((string) $b['label']) . '</a><nav>' . $nav . '</nav></header>';
  }

  public static function footer(string $domain, bool $quiet = FALSE): string {
    $b = self::brand($domain);
    $home = 'https://' . $b['domain'] . '/';
    $links = '<a href="/app/">' . Html::e((string) $b['map_cta']) . '</a>';
    $links .= ' · <a href="/news">News</a> · <a href="/wiki">Wiki</a>';
    foreach ($b['links'] as [$title, $hash]) {
      $links .= ' · <a href="' . Html::e($home . $hash) . '">' . Html::e($title) . '</a>';
    }
    $links .= ' · <a href="/pricing">Pricing</a> · <a href="' . Html::e($home . 'methodology/') . '">Methodology</a>';
    $links .= ' · <a href="/privacy">Privacy</a> · <a href="/terms">Terms</a> · <a href="/cookies">Cookies</a>';
    $links .= ' · <a href="/about">About</a> · <a href="/contact">Contact</a>';
    $links .= ' · <a href="/wiki/pyrateradio-home">PyrateRadio guides</a>';
    $class = $quiet ? 'qe-foot' : 'gsx-foot';
    $note = $quiet
      ? 'QuietEarth campaign pages. County-level public records only. Mesh notes describe an internet relay over MQTT.'
      : Html::e((string) $b['label']) . ' campaign pages. Map links open the live view.';
    return '<footer class="' . $class . '"><p>' . $note . '</p><p>' . $links . '</p></footer>';
  }

}
