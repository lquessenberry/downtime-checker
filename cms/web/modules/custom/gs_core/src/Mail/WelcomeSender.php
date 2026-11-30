<?php

declare(strict_types=1);

namespace Drupal\gs_core\Mail;

use Drupal\user\UserInterface;

/**
 * Sends the CMS admin welcome through ResendMailer. Never logs the login URL.
 */
final class WelcomeSender {

  public function __construct(
    private readonly ResendMailer $mailer,
    private readonly WelcomeMail $template = new WelcomeMail(),
  ) {}

  public function isConfigured(): bool {
    return $this->mailer->isConfigured();
  }

  /**
   * Build a 24-hour one-time login URL that opens the first tour.
   *
   * Do not print or log the return value.
   */
  public function oneTimeLoginUrl(UserInterface $user, string $destination = '/admin?tour=1'): string {
    return user_pass_reset_url($user) . '/login?destination=' . rawurlencode($destination);
  }

  public function greetingName(UserInterface $user, string $override = ''): string {
    $override = trim($override);
    if ($override !== '') {
      return $override;
    }
    $display = trim((string) $user->getDisplayName());
    $account = trim((string) $user->getAccountName());
    // A display name that is not just the username is a real given name.
    if ($display !== '' && $account !== '' && strcasecmp($display, $account) !== 0) {
      return $display;
    }
    $mail = (string) $user->getEmail();
    $local = explode('@', $mail, 2)[0] ?? '';
    // first.last@… → "First". A single-token local part is usually a username.
    if (str_contains($local, '.')) {
      $first = explode('.', $local, 2)[0] ?? '';
      $first = preg_replace('/[^A-Za-z-]/', '', $first) ?? '';
      if ($first !== '') {
        return ucfirst(strtolower($first));
      }
    }
    return $display !== '' ? $display : 'there';
  }

  /**
   * @return array{subject: string, text: string, html: string}
   */
  public function render(UserInterface $user, string $loginUrl, string $name = ''): array {
    return $this->template->render($this->greetingName($user, $name), $loginUrl);
  }

  /**
   * @return array{status: string, id: string, error: string}
   */
  public function send(UserInterface $user, string $loginUrl, string $name = ''): array {
    $msg = $this->render($user, $loginUrl, $name);
    return $this->mailer->send($user->getEmail(), $msg['subject'], $msg['text'], [
      'html' => $msg['html'],
    ]);
  }

  /**
   * @param array{subject: string, text: string, html: string} $msg
   */
  public function writePreview(string $pathPrefix, array $msg): void {
    $prefix = preg_replace('/\.(html|txt)$/i', '', $pathPrefix) ?? $pathPrefix;
    $dir = dirname($prefix);
    if ($dir !== '' && $dir !== '.' && !is_dir($dir) && !mkdir($dir, 0777, TRUE) && !is_dir($dir)) {
      throw new \RuntimeException('Could not create preview directory.');
    }
    $text = $msg['text'];
    $html = $msg['html'];
    if (!str_ends_with($text, "\n")) {
      $text .= "\n";
    }
    if (!str_ends_with($html, "\n")) {
      $html .= "\n";
    }
    if (file_put_contents($prefix . '.txt', $text) === FALSE) {
      throw new \RuntimeException('Could not write text preview.');
    }
    if (file_put_contents($prefix . '.html', $html) === FALSE) {
      throw new \RuntimeException('Could not write HTML preview.');
    }
  }

}

