<?php

declare(strict_types=1);

namespace Drupal\gs_core\Drush\Commands;

use Drupal\Core\Entity\EntityTypeManagerInterface;
use Drupal\gs_core\Mail\WelcomeMail;
use Drupal\gs_core\Mail\WelcomeSender;
use Drupal\user\UserInterface;
use Drush\Attributes as CLI;
use Drush\Commands\AutowireTrait;
use Drush\Commands\DrushCommands;
use Symfony\Component\DependencyInjection\Attribute\Autowire;

/**
 * drush gs:welcome: preview or send the CMS admin welcome email.
 */
final class GsWelcomeCommands extends DrushCommands {

  use AutowireTrait;

  public function __construct(
    #[Autowire(service: 'gs_core.welcome_sender')]
    private readonly WelcomeSender $sender,
    private readonly EntityTypeManagerInterface $entityTypeManager,
  ) {
    parent::__construct();
  }

  /**
   * @param array{dry-run: bool, send: bool, out: string, name: string} $options
   */
  #[CLI\Command(name: 'gs:welcome', aliases: ['gs-welcome'])]
  #[CLI\Argument(name: 'uid', description: 'User id of the admin to welcome.')]
  #[CLI\Option(name: 'dry-run', description: 'Render the email with the [[ONE_TIME_LOGIN]] placeholder and write .txt and .html. Does not unblock or send.')]
  #[CLI\Option(name: 'send', description: 'Unblock the user, generate a 24-hour login link, and send. Never prints the link.')]
  #[CLI\Option(name: 'out', description: 'Path prefix for --dry-run files (writes PREFIX.txt and PREFIX.html).')]
  #[CLI\Option(name: 'name', description: 'Greeting name (defaults to the first part of the email local-part).')]
  #[CLI\Usage(name: 'drush gs:welcome 2 --dry-run --out=/tmp/will-welcome-preview', description: 'Write a preview with the login placeholder, leave the account blocked.')]
  #[CLI\Usage(name: 'drush gs:welcome 2 --send --uri=https://globalstatus-cms-stage.fly.dev', description: 'Unblock, generate a one-time login, and send. Does not print the link.')]
  public function welcome(string $uid, array $options = [
    'dry-run' => FALSE,
    'send' => FALSE,
    'out' => '',
    'name' => '',
  ]): void {
    $dry = (bool) $options['dry-run'];
    $send = (bool) $options['send'];
    if ($dry === $send) {
      throw new \InvalidArgumentException('Pass exactly one of --dry-run or --send.');
    }
    if ($dry && trim((string) $options['out']) === '') {
      throw new \InvalidArgumentException('--dry-run requires --out=PATH (writes PATH.txt and PATH.html).');
    }

    $user = $this->loadUser((int) $uid);
    $name = (string) $options['name'];

    if ($dry) {
      $msg = $this->sender->render($user, WelcomeMail::PLACEHOLDER, $name);
      if (str_contains($msg['text'], 'user/reset') || str_contains($msg['html'], 'user/reset')) {
        throw new \RuntimeException('Dry run refused: a login path leaked into the preview.');
      }
      if (!str_contains($msg['text'], WelcomeMail::PLACEHOLDER) || !str_contains($msg['html'], WelcomeMail::PLACEHOLDER)) {
        throw new \RuntimeException('Dry run refused: placeholder missing from the preview.');
      }
      $this->sender->writePreview((string) $options['out'], $msg);
      $prefix = preg_replace('/\.(html|txt)$/i', '', (string) $options['out']);
      $this->output()->writeln(sprintf(
        'dry-run uid=%d status=%s role=%s files=%s.txt %s.html',
        $user->id(),
        $user->isActive() ? 'active' : 'blocked',
        implode(',', $user->getRoles(TRUE)) ?: '(none)',
        $prefix,
        $prefix,
      ));
      return;
    }

    if (!$this->sender->isConfigured()) {
      throw new \RuntimeException('Resend is not configured (no RESEND_API_KEY); refused to unblock or send.');
    }

    $was_blocked = !$user->isActive();
    if ($was_blocked) {
      $user->activate();
      $user->save();
    }

    try {
      $login = $this->sender->oneTimeLoginUrl($user);
      $result = $this->sender->send($user, $login, $name);
    }
    catch (\Throwable $e) {
      if ($was_blocked) {
        $user->block();
        $user->save();
      }
      throw $e;
    }

    if (($result['status'] ?? '') !== 'sent') {
      if ($was_blocked) {
        $user->block();
        $user->save();
      }
      $this->logger()->error('Welcome mail was not sent (status @s): @e', [
        '@s' => $result['status'] ?? 'unknown',
        '@e' => $result['error'] ?? '',
      ]);
      throw new \RuntimeException('Welcome mail was not sent; the account was left blocked. Status: ' . ($result['status'] ?? 'unknown'));
    }

    // Confirm the current status without printing any URL.
    $fresh = $this->loadUser((int) $user->id());
    $this->output()->writeln(sprintf(
      'sent uid=%d status=%s role=%s id=%s',
      $fresh->id(),
      $fresh->isActive() ? 'active' : 'blocked',
      implode(',', $fresh->getRoles(TRUE)) ?: '(none)',
      $result['id'],
    ));
  }

  private function loadUser(int $uid): UserInterface {
    if ($uid < 1) {
      throw new \InvalidArgumentException('uid must be a positive integer.');
    }
    $user = $this->entityTypeManager->getStorage('user')->load($uid);
    if (!$user instanceof UserInterface) {
      throw new \InvalidArgumentException("No user with uid $uid.");
    }
    return $user;
  }

}

