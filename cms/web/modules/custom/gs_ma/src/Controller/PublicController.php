<?php

declare(strict_types=1);

namespace Drupal\gs_ma\Controller;

use Drupal\Core\Controller\ControllerBase;
use Drupal\gs_funnel\FunnelCronAuth;
use Drupal\gs_funnel\Lead\OriginGuard;
use Drupal\gs_ma\Engine\Automation;
use Drupal\gs_ma\Engine\Copy;
use Drupal\gs_ma\Engine\Flag;
use Symfony\Component\DependencyInjection\ContainerInterface;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Exception\AccessDeniedHttpException;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

/**
 * Public tracking, forms, landing pages, open/click and unsubscribe.
 * All of these 404 while GS_MA_ENABLED is off, so live domains stay unchanged.
 */
final class PublicController extends ControllerBase {

  public function __construct(private readonly Automation $engine) {}

  public static function create(ContainerInterface $container): self {
    return new self($container->get('gs_ma.engine'));
  }

  private function guard(): void {
    if (!Flag::enabled()) {
      throw new NotFoundHttpException();
    }
  }

  public function track(Request $request): JsonResponse {
    $this->guard();
    if (!OriginGuard::allows($request->getHost(), $request->headers->get('Origin'), $request->headers->get('Referer'), $request->headers->get('Sec-Fetch-Site'))) {
      return new JsonResponse(['ok' => FALSE, 'error' => 'origin'], 403);
    }
    $in = json_decode((string) $request->getContent(), TRUE);
    if (!is_array($in)) {
      $in = $request->request->all();
    }
    // Public tracking never accepts an email or a conversion. Those events
    // come from consented forms and billing webhooks.
    unset($in['email'], $in['value_cents']);
    $type = strtolower((string) ($in['type'] ?? 'visit'));
    if (!in_array($type, ['visit', 'wiki', 'map', 'tour', 'quiz'], TRUE)) {
      $in['type'] = 'visit';
    }
    $in['domain'] = $request->getHost();
    $in['visitor_id'] = substr(preg_replace('/[^a-zA-Z0-9_-]/', '', (string) ($in['visitor_id'] ?? '')) ?? '', 0, 64);
    if ($in['visitor_id'] === '') {
      return new JsonResponse(['ok' => FALSE, 'error' => 'visitor'], 422);
    }
    $result = $this->engine->track($in, \Drupal::time()->getRequestTime());
    $r = new JsonResponse($result);
    $r->headers->set('Cache-Control', 'no-store, private');
    return $r;
  }

  public function form(Request $request, string $id): Response {
    $this->guard();
    if (!OriginGuard::allows($request->getHost(), $request->headers->get('Origin'), $request->headers->get('Referer'), $request->headers->get('Sec-Fetch-Site'))) {
      return new JsonResponse(['ok' => FALSE, 'error' => 'origin'], 403);
    }
    $in = str_contains((string) $request->headers->get('Content-Type'), 'json')
      ? (json_decode((string) $request->getContent(), TRUE) ?: [])
      : $request->request->all();
    $form = \Drupal::database()->query('SELECT * FROM {gs_ma_form} WHERE id = :id', [':id' => $id])->fetchAssoc();
    if (!$form) {
      throw new NotFoundHttpException();
    }
    $in['domain'] = $form['domain'];
    $in['list'] = $form['list'];
    $now = \Drupal::time()->getRequestTime();
    $primary = !empty($in['consent']);
    $also = strtolower(trim((string) ($in['also_list'] ?? '')));
    $alsoOn = !empty($in['also_consent']) && in_array($also, ['globalstatus', 'quietearth'], TRUE) && $also !== $form['list'];
    $result = ['ok' => FALSE, 'error' => 'consent'];
    if ($primary) {
      $result = $this->engine->signup($in, $now);
      $this->syncCrm($in, $result);
    }
    if ($alsoOn) {
      $second = $in;
      $second['list'] = $also;
      $second['consent'] = 1;
      $other = $this->engine->signup($second, $now);
      $this->syncCrm($second, $other);
      if (!$primary) {
        $result = $other;
      }
    }
    if ($request->headers->get('Accept') === 'application/json' || str_contains((string) $request->headers->get('Content-Type'), 'json')) {
      $r = new JsonResponse($result, !empty($result['ok']) ? 200 : 422);
      $r->headers->set('Cache-Control', 'no-store, private');
      return $r;
    }
    $msg = !empty($result['ok']) ? 'Thanks. Check your inbox. You can unsubscribe from any email.' : 'Please check the form and try again.';
    return $this->darkPage('Signup', '<p>' . htmlspecialchars($msg, ENT_QUOTES) . '</p>');
  }

  public function landingTitle(string $slug): string {
    $page = $this->page($slug);
    return $page['seo_title'] ?? 'Global Status';
  }

  public function landing(string $slug): Response {
    $this->guard();
    $page = $this->page($slug);
    if (!$page) {
      throw new NotFoundHttpException();
    }
    $copy = Copy::domains()[$page['domain']] ?? Copy::domains()['globalstatus.app'];
    $formId = 'signup-' . str_replace('.', '-', $page['domain']);
    $primaryConsent = $page['list'] === 'quietearth' ? 'Email me QuietEarth dispatches. I can unsubscribe any time.' : Copy::consentExisting();
    $otherList = $page['list'] === 'quietearth' ? 'globalstatus' : 'quietearth';
    $otherConsent = $otherList === 'quietearth'
      ? 'Also email me QuietEarth dispatches. I can unsubscribe any time.'
      : 'Also email me Global Status updates. I can unsubscribe any time.';
    $html = '<p class="benefit">' . htmlspecialchars($copy['benefit'], ENT_QUOTES) . '</p>'
      . '<p>Read the wiki, open the map, and ask for the digest if you want the notes by email.</p>'
      . '<form method="post" action="/gs/ma/form/' . htmlspecialchars($formId, ENT_QUOTES) . '">'
      . '<label>Email <input type="email" name="email" required></label>'
      . '<label><input type="checkbox" name="consent" value="1"> '
      . htmlspecialchars($primaryConsent, ENT_QUOTES)
      . '</label>'
      . '<label><input type="checkbox" name="also_consent" value="1"> '
      . htmlspecialchars($otherConsent, ENT_QUOTES)
      . '</label>'
      . '<input type="hidden" name="also_list" value="' . htmlspecialchars($otherList, ENT_QUOTES) . '">'
      . '<button type="submit">' . htmlspecialchars($page['cta'], ENT_QUOTES) . '</button>'
      . '</form>'
      . '<p><a href="/wiki">Wiki</a> · <a href="/globe">Map</a></p>';
    $response = $this->darkPage($page['headline'], $html, $page['seo_description'], FALSE);
    $response->headers->set('Cache-Control', 'public, max-age=60');
    return $response;
  }

  public function open(string $token): Response {
    $this->guard();
    $this->engine->open($token, \Drupal::time()->getRequestTime());
    $gif = base64_decode('R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==');
    $r = new Response($gif, 200, ['Content-Type' => 'image/gif']);
    $r->headers->set('Cache-Control', 'no-store, private');
    return $r;
  }

  public function click(Request $request, string $token): Response {
    $this->guard();
    $this->engine->click($token, \Drupal::time()->getRequestTime());
    $u = (string) $request->query->get('u', '/');
    if ($u === '' || $u[0] !== '/' || str_starts_with($u, '//')) {
      $u = '/';
    }
    return new Response('', 302, ['Location' => $u, 'Cache-Control' => 'no-store, private']);
  }

  public function unsubscribe(Request $request): Response {
    $this->guard();
    $token = (string) ($request->query->get('token') ?: $request->request->get('token'));
    if ($token === '' || !$this->engine->unsubscribeByToken($token, \Drupal::time()->getRequestTime())) {
      throw new AccessDeniedHttpException();
    }
    return $this->darkPage('Unsubscribe', '<p>' . htmlspecialchars(Copy::unsubscribeConfirm(), ENT_QUOTES) . '</p>');
  }

  public function bounce(Request $request): JsonResponse {
    $this->guard();
    $secret = FunnelCronAuth::secret();
    $body = (string) $request->getContent();
    if ($secret === '' || !FunnelCronAuth::verifyHmac($body, (string) $request->headers->get('X-GS-Signature', ''), $secret)) {
      return new JsonResponse(['ok' => FALSE, 'error' => 'signature'], 401);
    }
    $in = json_decode($body, TRUE) ?: [];
    $email = (string) ($in['email'] ?? $in['data']['email'] ?? '');
    $ok = $email !== '' && $this->engine->bounce($email, \Drupal::time()->getRequestTime());
    $r = new JsonResponse(['ok' => $ok]);
    $r->headers->set('Cache-Control', 'no-store, private');
    return $r;
  }

  /**
   * @return array<string, mixed>|null
   */
  private function page(string $slug): ?array {
    $row = \Drupal::database()->query('SELECT * FROM {gs_ma_page} WHERE slug = :s', [':s' => $slug])->fetchAssoc();
    return $row ?: NULL;
  }

  private function darkPage(string $title, string $body, string $desc = '', bool $noindex = TRUE): Response {
    $meta = $desc !== '' ? '<meta name="description" content="' . htmlspecialchars($desc, ENT_QUOTES) . '">' : '';
    if ($noindex) {
      $meta .= '<meta name="robots" content="noindex">';
    }
    $html = '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
      . $meta . '<title>' . htmlspecialchars($title, ENT_QUOTES) . '</title>'
      . '<style>body{margin:0;background:#04070d;color:#d7f6ff;font:16px/1.5 ui-sans-serif,system-ui,sans-serif}main{max-width:40rem;margin:12vh auto;padding:0 1.25rem}h1{color:#3cf0ff;letter-spacing:.04em}a{color:#3dff9a}button{background:#3cf0ff;color:#04070d;border:0;padding:.7rem 1rem;font-weight:700}input[type=email]{width:100%;padding:.6rem;background:#060e18;color:#d7f6ff;border:1px solid #3cf0ff}</style>'
      . '</head><body><main><h1>' . htmlspecialchars($title, ENT_QUOTES) . '</h1>' . $body . '</main></body></html>';
    $r = new Response($html);
    if ($noindex) {
      $r->headers->set('X-Robots-Tag', 'noindex');
    }
    return $r;
  }

  /**
   * @param array<string, mixed> $in
   * @param array<string, mixed> $result
   */
  private function syncCrm(array $in, array $result): void {
    if (empty($result['ok']) || empty($result['contact_id']) || !\Drupal::moduleHandler()->moduleExists('gs_crm')) {
      return;
    }
    try {
      $crm = \Drupal::service('gs_crm.crm');
      $contact = $crm->upsertContact((string) $in['email'], [
        'lifecycle' => 'lead',
        'consent' => TRUE,
        'consent_source' => 'gs_ma:' . ($in['domain'] ?? '') . ':' . ($in['list'] ?? ''),
      ]);
      $crm->touch('form', $contact, $in, ['path' => (string) ($in['path'] ?? '/')]);
      \Drupal::database()->update('gs_ma_contact')->fields(['crm_nid' => $contact->id()])->condition('id', $result['contact_id'])->execute();
    }
    catch (\Throwable $e) {
      \Drupal::logger('gs_ma')->error('CRM sync failed: @m', ['@m' => $e->getMessage()]);
    }
  }

}
