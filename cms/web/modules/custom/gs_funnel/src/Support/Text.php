<?php

declare(strict_types=1);

namespace Drupal\gs_funnel\Support;

/**
 * Small string helpers that work with or without mbstring.
 */
final class Text {

  public static function lower(string $s): string {
    return function_exists('mb_strtolower') ? mb_strtolower($s) : strtolower($s);
  }

  public static function len(string $s): int {
    return function_exists('mb_strlen') ? mb_strlen($s) : strlen($s);
  }

  public static function cut(string $s, int $max): string {
    return function_exists('mb_substr') ? mb_substr($s, 0, $max) : substr($s, 0, $max);
  }

  /**
   * Masks an email for logs: j***@example.com.
   */
  public static function maskEmail(string $email): string {
    $at = strrpos($email, '@');
    if ($at === FALSE || $at < 1) {
      return '***';
    }
    return substr($email, 0, 1) . '***' . substr($email, $at);
  }

  /**
   * Removes unsubscribe tokens from text that is about to be logged.
   */
  public static function scrubLog(string $s): string {
    return (string) preg_replace('#/unsubscribe/\d+/[a-f0-9]{32}#i', '/unsubscribe/…/…', $s);
  }

}
