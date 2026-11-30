<?php

declare(strict_types=1);

namespace Drupal\gs_core\Mail;

/**
 * Welcome email for a new CMS admin. Dry runs must use PLACEHOLDER; a real
 * one-time login URL is substituted only at send time and is never logged.
 */
final class WelcomeMail {

  public const PLACEHOLDER = '[[ONE_TIME_LOGIN]]';
  public const SUBJECT = 'Your Global Status CMS admin account';
  public const WALKTHROUGH = 'https://github.com/lquessenberry/downtime-checker/blob/stage/cms/cms/docs/walkthrough/index.md';

  /**
   * Recommended tour order, starting with the dashboard tour the login opens.
   *
   * @var list<string>
   */
  public const TOUR_ORDER = [
    'Admin dashboard and toolbar (opens with your sign-in link)',
    'Content listing',
    'Layers and wiring',
    'Data sources',
    'Pins',
    'Runtime, flags and labels',
    'CRM and funnel',
    'Support and wiki',
    'Licences',
    'Billing and pricing',
    'Marketing',
    'Mail settings',
    'People and roles',
    'Reports',
  ];

  /**
   * @return array{subject: string, text: string, html: string}
   */
  public function render(string $name, string $loginUrl): array {
    $name = trim($name) !== '' ? trim($name) : 'there';
    $loginUrl = trim($loginUrl) !== '' ? trim($loginUrl) : self::PLACEHOLDER;
    return [
      'subject' => self::SUBJECT,
      'text' => $this->text($name, $loginUrl),
      'html' => $this->html($name, $loginUrl),
    ];
  }

  public function text(string $name, string $loginUrl): string {
    $tours = '';
    foreach (self::TOUR_ORDER as $i => $label) {
      $tours .= ($i + 1) . '. ' . $label . "\n";
    }
    $walk = $this->walkthrough();
    return <<<TXT
Hi {$name},

Lee here. I've set up a Drupal administrator account for you on the Global Status CMS staging site.

The CMS is where we manage the data behind the globe: layers and categories, the Nuke Simulator catalog (weapons, damage rings and historic presets), third-party licences, and the support, wiki, CRM and marketing tools.

Your one-time sign-in link is below. It expires in 24 hours and opens the admin dashboard with the first guided tour already started:

{$loginUrl}

How to start a tour on any admin page:

- Click the Start tour button in the top bar (to the left of the color-scheme toggle)
- Or press Alt+T
- Or add ?tour=1 to the URL

I'd take the tours in this order:

{$tours}
There's a full illustrated walkthrough, including a screenshot of every tour tip, here:

{$walk}

If the sign-in link expires, ask me for a fresh one. Welcome aboard.

Lee
TXT;
  }

  public function html(string $name, string $loginUrl): string {
    $esc = static fn (string $s): string => htmlspecialchars($s, ENT_QUOTES | ENT_HTML5, 'UTF-8');
    $items = '';
    foreach (self::TOUR_ORDER as $label) {
      $items .= '<li>' . $esc($label) . '</li>';
    }
    $walk = $esc($this->walkthrough());
    $subject = $esc(self::SUBJECT);
    $safe_name = $esc($name);
    $is_placeholder = ($loginUrl === self::PLACEHOLDER);
    $login_block = $is_placeholder
      ? '<p>Your one-time sign-in link (expires in 24 hours):</p><p><code>' . $esc(self::PLACEHOLDER) . '</code></p>'
      : '<p><a href="' . $esc($loginUrl) . '">Sign in to the CMS (link expires in 24 hours)</a></p>';
    return <<<HTML
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{$subject}</title>
</head>
<body style="margin:0;padding:0;background:#f4f4f5;font-family:Georgia,'Times New Roman',serif;color:#111;">
  <div style="max-width:640px;margin:24px auto;padding:32px 28px;background:#fff;border:1px solid #e4e4e7;">
    <p>Hi {$safe_name},</p>
    <p>Lee here. I've set up a Drupal administrator account for you on the Global Status CMS staging site.</p>
    <p>The CMS is where we manage the data behind the globe: layers and categories, the Nuke Simulator catalog (weapons, damage rings and historic presets), third-party licences, and the support, wiki, CRM and marketing tools.</p>
    {$login_block}
    <p>How to start a tour on any admin page:</p>
    <ul>
      <li>Click the Start tour button in the top bar (to the left of the color-scheme toggle)</li>
      <li>Or press Alt+T</li>
      <li>Or add <code>?tour=1</code> to the URL</li>
    </ul>
    <p>I'd take the tours in this order:</p>
    <ol>
      {$items}
    </ol>
    <p>There's a full illustrated walkthrough, including a screenshot of every tour tip, here:<br>
    <a href="{$walk}">{$walk}</a></p>
    <p>If the sign-in link expires, ask me for a fresh one. Welcome aboard.</p>
    <p>Lee</p>
  </div>
</body>
</html>
HTML;
  }

  public function walkthrough(): string {
    return self::WALKTHROUGH;
  }

}

