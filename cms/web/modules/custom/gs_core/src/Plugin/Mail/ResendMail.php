<?php

declare(strict_types=1);

namespace Drupal\gs_core\Plugin\Mail;

use Drupal\Core\Mail\Attribute\Mail;
use Drupal\Core\Mail\MailFormatHelper;
use Drupal\Core\Mail\MailInterface;
use Drupal\Core\Plugin\ContainerFactoryPluginInterface;
use Drupal\Core\StringTranslation\TranslatableMarkup;
use Drupal\gs_core\Mail\ResendMailer;
use Symfony\Component\DependencyInjection\ContainerInterface;

/**
 * Drupal mail backend that hands every core and module mail to ResendMailer.
 *
 * Set as system.mail interface.default so password resets, contact mails and
 * the rest never touch local sendmail (absent on Fly). Without a Resend key it
 * logs and reports failure; it never prints the key or a message body.
 */
#[Mail(
  id: 'gs_resend',
  label: new TranslatableMarkup('Resend (Global Status)'),
  description: new TranslatableMarkup('Sends mail through the Resend API using the CMS mail settings.'),
)]
final class ResendMail implements MailInterface, ContainerFactoryPluginInterface {

  public function __construct(private readonly ResendMailer $mailer) {}

  public static function create(ContainerInterface $container, array $configuration, $plugin_id, $plugin_definition): static {
    return new static($container->get('gs_core.mail'));
  }

  /**
   * Joins the body parts and converts any HTML to plain text (like core PhpMail).
   */
  public function format(array $message) {
    $body = implode("\n\n", array_map('strval', (array) $message['body']));
    $message['body'] = MailFormatHelper::wrapMail(MailFormatHelper::htmlToText($body));
    return $message;
  }

  public function mail(array $message) {
    $to = array_values(array_filter(array_map('trim', explode(',', (string) ($message['to'] ?? '')))));
    $to = array_map(static fn (string $a): string => preg_match('/<([^>]+)>/', $a, $m) ? $m[1] : $a, $to);
    $opts = [];
    $reply = (string) ($message['reply-to'] ?? $message['headers']['Reply-to'] ?? $message['headers']['Reply-To'] ?? '');
    if ($reply !== '' && preg_match('/<([^>]+)>/', $reply, $m)) {
      $reply = $m[1];
    }
    $site = (string) \Drupal::config('system.site')->get('mail');
    if ($reply !== '' && strcasecmp($reply, $site) !== 0) {
      $opts['reply_to'] = $reply;
    }
    $r = $this->mailer->send($to, (string) ($message['subject'] ?? ''), (string) ($message['body'] ?? ''), $opts);
    return $r['status'] === 'sent';
  }

}
