<?php

declare(strict_types=1);

namespace Drupal\gs_funnel\Controller;

use Drupal\Core\Controller\ControllerBase;
use Drupal\Core\Site\Settings;
use Drupal\gs_funnel\Lead\LeadValidator;
use Drupal\gs_funnel\Lead\OriginGuard;
use Drupal\gs_funnel\LeadService;
use Drupal\gs_funnel\WelcomeProcessor;
use Symfony\Component\DependencyInjection\ContainerInterface;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * POST /gs/funnel/subscribe: the email capture endpoint behind the persona
 * landing block. Answers JSON to scripts and fetch, and a small HTML page to a
 * plain form post (so the form works without JavaScript).
 */
final class SubscribeController extends ControllerBase {

  public function __construct(
    private readonly LeadService $leads,
    private readonly WelcomeProcessor $processor,
  ) {}

  public static function create(ContainerInterface $container): self {
    return new self($container->get('gs_funnel.leads'), $container->get('gs_funnel.processor'));
  }

  public function subscribe(Request $request): Response {
    $wantsJson = $this->wantsJson($request);
    if (!OriginGuard::allows($request->getHost(), $request->headers->get('Origin'), $request->headers->get('Referer'), $request->headers->get('Sec-Fetch-Site'))) {
      return $this->respond($wantsJson, 403, ['ok' => FALSE, 'error' => 'origin'], '');
    }
    $in = $this->input($request);
    if ($in === NULL) {
      return $this->respond($wantsJson, 400, ['ok' => FALSE, 'error' => 'body'], '');
    }
    $now = \Drupal::time()->getRequestTime();
    $client = self::clientId($request->getClientIp());
    $lists = LeadValidator::requestedLists($in);
    if ($lists === []) {
      return $this->respond($wantsJson, 422, ['ok' => FALSE, 'error' => 'list'], LeadValidator::localPath((string) ($in['source_path'] ?? '')));
    }
    $result = ['http' => 200, 'body' => ['ok' => TRUE], 'lead_id' => NULL];
    foreach ($lists as $list) {
      $payload = $in;
      $payload['list'] = $list;
      $payload['consent'] = $in['consent'] ?? '';
      $one = $this->leads->capture($payload, $client, $now);
      if (($one['http'] ?? 200) >= 400) {
        $result = $one;
        break;
      }
      $result = $one['lead_id'] !== NULL ? $one : $result;
      if ($one['lead_id'] !== NULL && \Drupal::moduleHandler()->moduleExists('gs_ma')) {
        \Drupal\gs_ma\Hook\MaHooks::onFunnelLead($payload);
      }
      if ($one['lead_id'] !== NULL) {
        // The first email is "immediate". Never let a send problem fail the sign-up.
        try {
          $this->processor->processLead($one['lead_id'], $now);
        }
        catch (\Throwable $e) {
          \Drupal::logger('gs_funnel')->error('First welcome email failed: @m', ['@m' => $e->getMessage()]);
        }
      }
    }
    return $this->respond($wantsJson, $result['http'], $result['body'], LeadValidator::localPath((string) ($in['source_path'] ?? '')));
  }

  /**
   * @return array<string, mixed>|null
   */
  private function input(Request $request): ?array {
    if (str_contains((string) $request->headers->get('Content-Type'), 'json')) {
      $d = json_decode((string) $request->getContent(), TRUE);
      return is_array($d) ? $d : NULL;
    }
    return $request->request->all();
  }

  private function wantsJson(Request $request): bool {
    return str_contains((string) $request->headers->get('Accept'), 'application/json')
      || str_contains((string) $request->headers->get('Content-Type'), 'json')
      || $request->query->get('format') === 'json';
  }

  /**
   * Salted, day-scoped hash of the client address. The address itself is
   * never stored.
   */
  public static function clientId(?string $ip): string {
    return 'h:' . substr(hash('sha256', Settings::getHashSalt() . gmdate('Y-m-d') . '|' . (string) $ip), 0, 32);
  }

  /**
   * @param array<string, mixed> $body
   */
  private function respond(bool $json, int $status, array $body, string $back): Response {
    if ($json) {
      $r = new JsonResponse($body, $status);
      $r->headers->set('Cache-Control', 'no-store');
      return $r;
    }
    $ok = !empty($body['ok']);
    $messages = [
      'email' => 'That email address does not look right. Go back and check it.',
      'consent' => 'Tick the box to say you want these emails, then try again.',
      'flood' => 'Too many tries from here. Please try again in an hour.',
      'origin' => 'That request did not come from our site.',
      'body' => 'We could not read that form.',
    ];
    $msg = $ok ? 'Thanks. Check your inbox for your quick-start. You can unsubscribe from any email.' : ($messages[$body['error'] ?? ''] ?? 'Something went wrong. Please try again.');
    $link = $back !== '' ? '<p><a href="' . htmlspecialchars($back, ENT_QUOTES) . '">Back to the page</a></p>' : '<p><a href="/">Back to Global Status</a></p>';
    $html = '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Global Status</title></head>'
      . '<body style="margin:0;background:#050805;color:#d7ffe4;font:16px/1.5 ui-monospace,Menlo,monospace;"><main style="max-width:32rem;margin:15vh auto;padding:0 1.25rem;">'
      . '<h1 style="font-size:1.1rem;letter-spacing:.12em;color:#39f26a;">GLOBAL STATUS</h1><p role="status">' . htmlspecialchars($msg, ENT_QUOTES) . '</p>'
      . '<div style="color:#8fbf9a">' . $link . '</div></main></body></html>';
    $r = new Response($html, $status);
    $r->headers->set('Cache-Control', 'no-store');
    $r->headers->set('X-Robots-Tag', 'noindex');
    return $r;
  }

}
