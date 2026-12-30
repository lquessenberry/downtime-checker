<?php

declare(strict_types=1);

namespace Drupal\gs_brand_theme;

use Drupal\Core\Extension\ModuleHandlerInterface;
use Drupal\Core\Session\AccountInterface;
use Drupal\Core\Site\Settings;
use Symfony\Component\HttpFoundation\Request;

/**
 * Canonical 9-domain brand registry aligned 1:1 with the 9 live homepages.
 *
 * When moving from multisite to a single Drupal with drupal/domain, update
 * currentDomain() to read the active Domain entity instead of Settings/Host.
 */
final class BrandCatalog {

  public const PREVIEW_PARAM = 'brand_preview';

  /**
   * Exact live homepage brand specs (colors, nav, CTA, footer, hero copy).
   */
  public const DOMAINS = [
    'globalstatus.app' => [
      'label' => 'Global Status',
      'short' => 'Global Status',
      'theme' => 'gs_brand_globalstatus',
      'fly_host' => 'gsapp-globalstatus.fly.dev',
      'map_mode' => 'globe',
      'map_mode_label' => '3D Globe',
      'map_path' => '/globe',
      'map_cta' => 'Launch the globe',
      'action_mode' => 'signin',
      'action_label' => 'Sign in',
      'action_path' => '/user/login',
      'tagline' => 'Satellites, flights, ships, mesh, disasters, power, and radio. Public layers are on when you arrive.',
      'live_links' => [
        ['title' => 'Live layers', 'hash' => '#layers'],
        ['title' => 'Tools and sims', 'hash' => '#tools'],
        ['title' => 'Radio and mesh', 'hash' => '#radio'],
      ],
      'card_bg' => '#0d1424',
      'btn_bg' => '#0EA5E9',
      'accent_line' => '#10B981',
      'glow' => 'rgba(14, 165, 233, 0.22)',
      'text' => '#F8FAFC',
      'muted' => '#94A3B8',
      'hero_plate' => 'https://globalstatus.app/visuals/hero-globalstatus.jpg',
      'hero_h1_lines' => ['Aircraft, ships,', 'and the grid.'],
      'hero_accent' => 'Live on one globe.',
      'hero_sub' => 'Satellites, flights, ships, mesh, disasters, power, and radio. Public layers are on when you arrive.',
      'card_title' => 'Email, then the globe',
      'card_copy' => 'Public layers are on when you arrive. No card on this step.',
      'footer_note' => '',
    ],
    'noglobe.app' => [
      'label' => 'No Globe',
      'short' => 'No Globe',
      'theme' => 'gs_brand_noglobe',
      'fly_host' => 'gsapp-noglobe.fly.dev',
      'map_mode' => 'flat_map',
      'map_mode_label' => 'Flat Map',
      'map_path' => '/index.html',
      'map_cta' => 'Test the Flat Earth',
      'action_mode' => 'signin',
      'action_label' => 'Sign in',
      'action_path' => '/user/login',
      'tagline' => 'Airline routes, southern flight times, and daylight on The Flat Earth, compared with the real globe.',
      'live_links' => [
        ['title' => '19 tests', 'hash' => '#layers'],
        ['title' => 'Message board', 'hash' => '#board'],
        ['title' => 'Questions', 'hash' => '#faq'],
      ],
      'card_bg' => '#0c0d11',
      'btn_bg' => '#A3E635',
      'accent_line' => '#A3E635',
      'glow' => 'rgba(163, 230, 53, 0.22)',
      'text' => '#FEF9C3',
      'muted' => '#A1A1AA',
      'hero_plate' => 'https://noglobe.app/visuals/hero-noglobe.jpg?v=ng20261225d',
      'hero_h1_lines' => ['The Flat Earth.', 'Compared with'],
      'hero_accent' => 'the real globe.',
      'hero_sub' => 'Airline routes, southern flight times, and daylight draw on The Flat Earth. You compare them with the real globe.',
      'card_title' => 'Run the comparison',
      'card_copy' => 'Email starts a 14-day trial. No card on this step.',
      'footer_note' => '',
    ],
    'quietearth.app' => [
      'label' => 'QuietEarth',
      'short' => 'QuietEarth',
      'theme' => 'gs_brand_quietearth',
      'fly_host' => 'gsapp-quietearth.fly.dev',
      'map_mode' => 'globe',
      'map_mode_label' => '3D Globe',
      'map_path' => '/index.html',
      'map_cta' => 'Enter the aftermath',
      'action_mode' => 'signin',
      'action_label' => 'Sign in',
      'action_path' => '/user/login',
      'tagline' => 'Recovery models for coastlines, biomes, and civil-defense memory.',
      'live_links' => [
        ['title' => '460 layers', 'hash' => '#layers'],
        ['title' => 'Recovery', 'hash' => '#recovery'],
        ['title' => 'Darker tools', 'hash' => '#dark'],
      ],
      'card_bg' => '#0d100e',
      'btn_bg' => '#D97706',
      'accent_line' => '#D97706',
      'glow' => 'rgba(34, 197, 94, 0.22)',
      'text' => '#F8FAFC',
      'muted' => '#94A3B8',
      'hero_plate' => 'https://quietearth.app/visuals/hero-quietearth.jpg',
      'hero_h1_lines' => ['After the craters heal,', 'the world'],
      'hero_accent' => 'goes quiet.',
      'hero_sub' => 'Model the long recovery after nuclear and systemic shocks: shifting coastlines, reclaiming biomes, and civil-defense memory.',
      'card_title' => 'Enter the aftermath',
      'card_copy' => 'Illustrative recovery models.',
      'footer_note' => 'QuietEarth carries no AdSense or advertising scripts. Hiroshima and Nagasaki entries preserve a memorial tone.',
    ],
    'sdr-mesh.app' => [
      'label' => 'SDR Mesh',
      'short' => 'SDR Mesh',
      'theme' => 'gs_brand_sdr_mesh',
      'fly_host' => 'gsapp-sdrmesh.fly.dev',
      'map_mode' => 'globe',
      'map_mode_label' => '3D Globe',
      'map_path' => '/index.html',
      'map_cta' => 'Open the map',
      'action_mode' => 'preview',
      'action_label' => 'Request preview',
      'action_path' => '#ask',
      'tagline' => 'Your SDR waterfall and your Meshtastic or MeshCore node, on one map.',
      'live_links' => [
        ['title' => '44 layers', 'hash' => '#layers'],
        ['title' => 'Mesh relay', 'hash' => '#mesh'],
        ['title' => 'Questions', 'hash' => '#faq'],
      ],
      'card_bg' => '#111827',
      'btn_bg' => '#F59E0B',
      'accent_line' => '#F59E0B',
      'glow' => 'rgba(245, 158, 11, 0.22)',
      'text' => '#F8FAFC',
      'muted' => '#94A3B8',
      'hero_plate' => 'https://sdr-mesh.app/visuals/hero-sdr-mesh.jpg?v=sdr20261225a',
      'hero_h1_lines' => ['Your SDR.', 'Your mesh.'],
      'hero_accent' => 'One map.',
      'hero_sub' => 'Plug in an RTL-SDR, a HackRF, or a PortaPack and watch the waterfall. Or pair a Meshtastic or MeshCore node and see who it hears.',
      'card_title' => 'Explore SDR Mesh',
      'card_copy' => 'Receive-only. The radio stays on your desk.',
      'footer_note' => '',
    ],
    'globalsims.app' => [
      'label' => 'Global Sims',
      'short' => 'Global Sims',
      'theme' => 'gs_brand_globalsims',
      'fly_host' => 'gsapp-sims.fly.dev',
      'map_mode' => 'globe',
      'map_mode_label' => '3D Globe',
      'map_path' => '/index.html',
      'map_cta' => 'Run scenario',
      'action_mode' => 'preview',
      'action_label' => 'Request preview',
      'action_path' => '#ask',
      'tagline' => 'Storm, earth, impact, and high-consequence models. Illustrative only.',
      'live_links' => [
        ['title' => 'The simulators', 'hash' => '#layers'],
        ['title' => 'What they model', 'hash' => '#runs'],
        ['title' => 'Questions', 'hash' => '#faq'],
      ],
      'card_bg' => '#092c2e',
      'btn_bg' => '#F97316',
      'accent_line' => '#F97316',
      'glow' => 'rgba(56, 189, 248, 0.22)',
      'text' => '#F8FAFC',
      'muted' => '#94A3B8',
      'hero_plate' => 'https://globalsims.app/visuals/hero-globalsims.jpg',
      'hero_h1_lines' => ['Every shockwave,', 'modeled before'],
      'hero_accent' => 'it hits.',
      'hero_sub' => 'Toggle natural hazards, impact trajectories, and high-consequence scenarios on one map.',
      'card_title' => 'Explore Global Sims',
      'card_copy' => 'Illustrative models only. Schematic overlays, not engineering advice.',
      'footer_note' => 'Simulations are schematic and illustrative only. Inspiration credits belong solely in methodology notes.',
    ],
    'globalhistory.app' => [
      'label' => 'Global History',
      'short' => 'Global History',
      'theme' => 'gs_brand_globalhistory',
      'fly_host' => 'gsapp-history.fly.dev',
      'map_mode' => 'globe',
      'map_mode_label' => '3D Globe',
      'map_path' => '/index.html',
      'map_cta' => 'Open the map',
      'action_mode' => 'signin',
      'action_label' => 'Sign in',
      'action_path' => '/user/login',
      'tagline' => 'Ruins, wrecks, battles, and journeys, in date order.',
      'live_links' => [
        ['title' => '90 layers', 'hash' => '#layers'],
        ['title' => 'The span', 'hash' => '#span'],
        ['title' => 'Questions', 'hash' => '#faq'],
      ],
      'card_bg' => '#151b24',
      'btn_bg' => '#B45309',
      'accent_line' => '#BA611D',
      'glow' => 'rgba(180, 83, 9, 0.22)',
      'text' => '#FAF8F5',
      'muted' => '#D6D3D1',
      'hero_plate' => 'https://globalhistory.app/visuals/hero-globalhistory.jpg',
      'hero_h1_lines' => ['From ancient ruins', 'to historic'],
      'hero_accent' => 'journeys.',
      'hero_sub' => 'Watch centuries unfold on one map, older to newer.',
      'card_title' => 'Start the timeline',
      'card_copy' => 'Email starts a 14-day trial. No card on this step.',
      'footer_note' => '',
    ],
    'globalbiblehistory.app' => [
      'label' => 'Global Bible History',
      'short' => 'Bible History',
      'theme' => 'gs_brand_globalbiblehistory',
      'fly_host' => 'gsapp-bible.fly.dev',
      'map_mode' => 'globe',
      'map_mode_label' => '3D Globe',
      'map_path' => '/index.html',
      'map_cta' => 'Open the atlas',
      'action_mode' => 'preview',
      'action_label' => 'Request preview',
      'action_path' => '#ask',
      'tagline' => 'Routes, territories, and kingdoms, on the map.',
      'live_links' => [
        ['title' => 'The 131 layers', 'hash' => '#layers'],
        ['title' => 'Timeline', 'hash' => '#timeline'],
        ['title' => 'Study tools', 'hash' => '#study'],
      ],
      'card_bg' => '#131b29',
      'btn_bg' => '#C28E5C',
      'accent_line' => '#C28E5C',
      'glow' => 'rgba(194, 142, 92, 0.22)',
      'text' => '#F8F6F2',
      'muted' => '#E7E5E4',
      'hero_plate' => 'https://globalbiblehistory.app/visuals/hero-globalbiblehistory.jpg',
      'hero_h1_lines' => ['Walk the geography', 'behind'],
      'hero_accent' => 'the text.',
      'hero_sub' => 'Routes, territories, and kingdoms stay on the map. Play and pause is there when you want it.',
      'card_title' => 'Explore Global Bible History',
      'card_copy' => 'The places stay put while the story moves.',
      'footer_note' => '',
    ],
    'globalwarhistory.app' => [
      'label' => 'Global War History',
      'short' => 'War History',
      'theme' => 'gs_brand_globalwarhistory',
      'fly_host' => 'gsapp-war.fly.dev',
      'map_mode' => 'globe',
      'map_mode_label' => '3D Globe',
      'map_path' => '/index.html',
      'map_cta' => 'Open the campaigns',
      'action_mode' => 'preview',
      'action_label' => 'Request preview',
      'action_path' => '#ask',
      'tagline' => 'Campaign maps, terrain, and battle chronologies.',
      'live_links' => [
        ['title' => 'Campaigns', 'hash' => '#layers'],
        ['title' => 'The record', 'hash' => '#record'],
        ['title' => 'Questions', 'hash' => '#faq'],
      ],
      'card_bg' => '#131517',
      'btn_bg' => '#92400E',
      'accent_line' => '#AC6E4A',
      'glow' => 'rgba(146, 64, 14, 0.22)',
      'text' => '#F8FAFC',
      'muted' => '#94A3B8',
      'hero_plate' => 'https://globalwarhistory.app/visuals/hero-globalwarhistory.jpg',
      'hero_h1_lines' => ['Campaign maps.', 'Terrain and'],
      'hero_accent' => 'battle dates.',
      'hero_sub' => 'Follow battles and wars from older to newer, on the ground they were fought.',
      'card_title' => 'Explore Global War History',
      'card_copy' => 'Chronologies on the map, older to newer.',
      'footer_note' => 'Historical entries covering Hiroshima and Nagasaki maintain a memorial tone.',
    ],
    'globalbigfootsightings.app' => [
      'label' => 'Global Bigfoot Sightings',
      'short' => 'Bigfoot',
      'theme' => 'gs_brand_globalbigfootsightings',
      'fly_host' => 'gsapp-bigfoot.fly.dev',
      'map_mode' => 'globe',
      'map_mode_label' => '3D Globe',
      'map_path' => '/index.html',
      'map_cta' => 'Open the map',
      'action_mode' => 'preview',
      'action_label' => 'Request preview',
      'action_path' => '#ask',
      'tagline' => 'Reported tracks, howls, and county hotspots.',
      'live_links' => [
        ['title' => 'The sightings', 'hash' => '#layers'],
        ['title' => 'Message board', 'hash' => '#board'],
        ['title' => 'Questions', 'hash' => '#faq'],
      ],
      'card_bg' => '#0b2415',
      'btn_bg' => '#EA580C',
      'accent_line' => '#EA580C',
      'glow' => 'rgba(234, 88, 12, 0.22)',
      'text' => '#FEF3C7',
      'muted' => '#D6D3D1',
      'hero_plate' => 'https://globalbigfootsightings.app/visuals/hero-globalbigfootsightings.jpg?v=bf20261225a',
      'hero_h1_lines' => ['Every reported track,', 'howl, and county'],
      'hero_accent' => 'hotspot.',
      'hero_sub' => 'The reports sit together on one map.',
      'card_title' => 'Explore Global Bigfoot Sightings',
      'card_copy' => 'County-scale reports. Not a claim about a named person.',
      'footer_note' => '',
    ],
  ];

  public function __construct(private readonly ModuleHandlerInterface $moduleHandler) {}

  public function isValidDomain(string $domain): bool {
    return isset(self::DOMAINS[strtolower($domain)]);
  }

  public function domainFromHost(string $host): ?string {
    $h = strtolower(rtrim((string) preg_replace('/:\d+$/', '', trim($host)), '.'));
    // stage.<domain> and dev.<domain> show the same brand in their tier.
    if (preg_match('/^(?:stage|dev)\.(.+)$/', $h, $m)) {
      return isset(self::DOMAINS[$m[1]]) ? $m[1] : NULL;
    }
    $h = preg_replace('/^www\./', '', $h) ?? $h;
    if (isset(self::DOMAINS[$h])) {
      return $h;
    }
    foreach (self::DOMAINS as $domain => $info) {
      if ($info['fly_host'] === $h) {
        return $domain;
      }
    }
    return NULL;
  }

  /**
   * True only on staging/control-plane host (never on the 9 real domains).
   */
  public function isPreviewAllowed(Request $request): bool {
    $host = strtolower(trim($request->getHost()));
    $env = (string) (getenv('DRUPAL_ENV') ?: 'stage');
    if ($env === 'prod') {
      return FALSE;
    }
    if (in_array($host, ['globalstatus-cms-stage.fly.dev', 'localhost', '127.0.0.1'], TRUE)) {
      return TRUE;
    }
    return FALSE;
  }

  public function previewDomainFromRequest(Request $request): ?string {
    if (!$this->isPreviewAllowed($request)) {
      return NULL;
    }
    $q = strtolower(trim((string) $request->query->get(self::PREVIEW_PARAM, '')));
    return $this->isValidDomain($q) ? $q : NULL;
  }

  /**
   * Resolves the active brand domain for the current request.
   */
  public function resolveDomain(Request $request): string {
    $preview = $this->previewDomainFromRequest($request);
    if ($preview !== NULL) {
      return $preview;
    }
    $fromHost = $this->domainFromHost($request->getHost());
    if ($fromHost !== NULL) {
      return $fromHost;
    }
    $configured = strtolower((string) Settings::get('gs_app_domain', 'globalstatus.app'));
    return $this->isValidDomain($configured) ? $configured : 'globalstatus.app';
  }

  public function info(string $domain): array {
    $d = $this->isValidDomain($domain) ? strtolower($domain) : 'globalstatus.app';
    return self::DOMAINS[$d] + ['domain' => $d];
  }

  public function themeForDomain(string $domain): string {
    return (string) $this->info($domain)['theme'];
  }

  public function appendPreview(string $url, ?string $previewDomain): string {
    if ($previewDomain === NULL || $previewDomain === '' || str_starts_with($url, 'http://') || str_starts_with($url, 'https://') || str_starts_with($url, '#')) {
      return $url;
    }
    $sep = str_contains($url, '?') ? '&' : '?';
    return $url . $sep . self::PREVIEW_PARAM . '=' . rawurlencode($previewDomain);
  }

  /**
   * Builds the Twig context array passed to html/page/node/home templates.
   *
   * @return array<string, mixed>
   */
  public function buildThemeContext(Request $request, AccountInterface $account): array {
    $previewDomain = $this->previewDomainFromRequest($request);
    $isPreview = $previewDomain !== NULL;
    $domain = $this->resolveDomain($request);
    $meta = $this->info($domain);
    $path = $request->getPathInfo();
    $hostDomain = $this->domainFromHost($request->getHost());
    $onRealHost = $hostDomain === $domain && !$isPreview;

    $newsUrl = $isPreview ? '/news/' . $domain : '/news';
    $wikiUrl = $isPreview ? '/wiki/domain/' . $domain : '/wiki';
    if ($hostDomain === NULL && !$isPreview && $domain === 'globalstatus.app') {
      $newsUrl = '/news';
      $wikiUrl = '/wiki';
    }
    $newsUrl = $this->appendPreview($newsUrl, $previewDomain);
    $wikiUrl = $this->appendPreview($wikiUrl, $previewDomain);
    $homeUrl = $this->appendPreview('/', $previewDomain);

    // Carry over the live homepage's own nav items + News & Wiki.
    $navLinks = [];
    foreach ($meta['live_links'] as $l) {
      $href = $onRealHost ? ('/' . $l['hash']) : ('https://' . $domain . '/' . $l['hash']);
      $navLinks[] = ['title' => $l['title'], 'url' => $href, 'active' => FALSE];
    }
    $navLinks[] = [
      'title' => 'News',
      'url' => $newsUrl,
      'active' => str_starts_with($path, '/news'),
    ];
    $navLinks[] = [
      'title' => 'Wiki',
      'url' => $wikiUrl,
      'active' => str_starts_with($path, '/wiki'),
    ];

    $actionUrl = '';
    $actionLabel = '';
    if ($account->isAuthenticated()) {
      $actionLabel = $this->moduleHandler->moduleExists('gs_auth') ? 'Account' : 'Profile';
      $actionUrl = $this->moduleHandler->moduleExists('gs_auth') ? $this->appendPreview('/account', $previewDomain) : '/user';
    }
    elseif ($meta['action_mode'] === 'signin') {
      $actionLabel = $meta['action_label'];
      $actionUrl = $this->appendPreview($meta['action_path'], $previewDomain);
    }
    else {
      $actionLabel = $meta['action_label'];
      $actionUrl = $onRealHost ? ('/' . $meta['action_path']) : ('https://' . $domain . '/' . $meta['action_path']);
    }

    $mapUrl = $onRealHost ? $meta['map_path'] : ($domain === 'globalstatus.app' ? '/globe' : ('https://' . $domain . '/'));

    $footerLinks = [
      ['title' => $meta['map_cta'], 'url' => $mapUrl],
      ['title' => 'News', 'url' => $newsUrl],
      ['title' => 'Wiki', 'url' => $wikiUrl],
    ];
    foreach ($meta['live_links'] as $l) {
      $footerLinks[] = ['title' => $l['title'], 'url' => $onRealHost ? ('/' . $l['hash']) : ('https://' . $domain . '/' . $l['hash'])];
    }
    if ($this->moduleHandler->moduleExists('gs_billing')) {
      $footerLinks[] = ['title' => 'Pricing', 'url' => $this->appendPreview('/pricing', $previewDomain)];
    }
    $footerLinks[] = ['title' => 'Methodology', 'url' => 'https://' . $domain . '/methodology/'];
    $footerLinks[] = ['title' => 'Privacy', 'url' => $this->appendPreview('/privacy', $previewDomain)];
    $footerLinks[] = ['title' => 'Terms', 'url' => $this->appendPreview('/terms', $previewDomain)];
    // Legal links formerly in the separate gs_ads gs-legal-foot footer, which
    // brand themes no longer render; keep them reachable and preview-aware.
    $footerLinks[] = ['title' => 'Cookies', 'url' => $this->appendPreview('/cookies', $previewDomain)];
    $footerLinks[] = ['title' => 'About', 'url' => $this->appendPreview('/about', $previewDomain)];
    $footerLinks[] = ['title' => 'Contact', 'url' => $this->appendPreview('/contact', $previewDomain)];
    if ($this->isPreviewAllowed($request)) {
      $footerLinks[] = ['title' => 'All 9 themes', 'url' => '/_theme-preview'];
    }

    $previewDomains = [];
    if ($this->isPreviewAllowed($request)) {
      foreach (self::DOMAINS as $d => $info) {
        $previewDomains[] = ['domain' => $d, 'label' => $info['label']];
      }
    }

    $exitQuery = $request->query->all();
    unset($exitQuery[self::PREVIEW_PARAM]);
    $exitUrl = $path . ($exitQuery ? ('?' . http_build_query($exitQuery)) : '');

    return [
      'domain' => $domain,
      'label' => $meta['label'],
      'short' => $meta['short'],
      'theme' => $meta['theme'],
      'tagline' => $meta['tagline'],
      'map_url' => $mapUrl,
      'map_mode' => $meta['map_mode'],
      'map_mode_label' => $meta['map_mode_label'],
      'map_cta' => $meta['map_cta'],
      'action_mode' => $meta['action_mode'],
      'action_label' => $actionLabel,
      'action_url' => $actionUrl,
      'home_url' => $homeUrl,
      'nav_links' => $navLinks,
      'footer_links' => $footerLinks,
      'footer_note' => $meta['footer_note'],
      'is_preview' => $isPreview,
      'preview_allowed' => $this->isPreviewAllowed($request),
      'preview_exit_url' => $exitUrl,
      'preview_domains' => $previewDomains,
      'hero_plate' => $meta['hero_plate'],
      'hero_h1_lines' => $meta['hero_h1_lines'],
      'hero_accent' => $meta['hero_accent'],
      'hero_sub' => $meta['hero_sub'],
      'card_title' => $meta['card_title'],
      'card_copy' => $meta['card_copy'],
    ];
  }

  /**
   * @return array<int, array<string, string>>
   */
  public function allForPreview(): array {
    $out = [];
    foreach (self::DOMAINS as $domain => $meta) {
      $out[] = [
        'domain' => $domain,
        'label' => $meta['label'],
        'theme' => $meta['theme'],
        'tagline' => $meta['tagline'],
        'card_bg' => $meta['card_bg'],
        'btn_bg' => $meta['btn_bg'],
        'accent_line' => $meta['accent_line'],
        'glow' => $meta['glow'],
        'text' => $meta['text'],
        'muted' => $meta['muted'],
      ];
    }
    return $out;
  }

}
