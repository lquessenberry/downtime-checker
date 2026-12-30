<?php

declare(strict_types=1);

namespace Drupal\gs_billing;

use Symfony\Component\HttpFoundation\Request;

/**
 * Keeps an anonymous donation session after the CSRF seed is created.
 *
 * Drupal discards a session whose only data is the metadata bag, and the CSRF
 * seed lives in that bag. Without a stored value the next POST has a new seed,
 * so the form token fails and Drupal reports the form as outdated.
 */
final class DonateSession {

  public static function keep(Request $request): void {
    $session = $request->getSession();
    if (!$session->isStarted()) {
      $session->start();
    }
    if (!$session->has('gs_donate_form')) {
      $session->set('gs_donate_form', 1);
    }
  }

}
