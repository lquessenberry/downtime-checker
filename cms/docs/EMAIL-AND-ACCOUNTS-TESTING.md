# Email and accounts testing

This is the illustrated record of how we test Global Status CMS mail and administrator accounts. Every screenshot was taken with Playwright. Login links, tokens, API keys and personal email addresses are redacted. The From address `noreply@globalstatus.app` is the site sender and is shown on purpose.

Live recapture on staging: **v22** / `cms-fcaad07`, 30 November 2026, 3:12 PM America/Chicago (shots 01–03, 05, 08–09, 11–12). Shots 04, 06, 07 and 10 remain the redacted dry-run and form previews from the throwaway site (generic `admin-demo@cms.test` / `[[ONE_TIME_LOGIN]]`, never a real inbox or live login link).

The same steps are on the staff wiki page [Email and accounts testing](https://globalstatus-cms-stage.fly.dev/wiki/ops-email-and-accounts) (path `/wiki/ops-email-and-accounts`).

Do not print, log or commit one-time login URLs, passwords or `RESEND_API_KEY`. Never open a welcome link that was sent to a real person just to take a screenshot; use a throwaway user.

To recapture the local screenshots (mail settings, account form, previews, password-reset form, throwaway tour, cleanup):

```bash
# from cms/, against a throwaway SQLite site with gs_core, gs_admin_ux and gs_tours enabled
scripts/capture-email-accounts.sh
```

The script writes to `docs/walkthrough/shots/email-accounts/` and never prints a one-time login URL.

## 1. Mail settings

Open Configuration → System → Mail (Resend) at `/admin/config/services/gs-mail`. The From name and address should be Global Status and `noreply@globalstatus.app`. The page should mention the `RESEND_API_KEY` environment variable; the key itself must never appear on the screen or in a shot.

On `/admin/config/system/site-information`, the site email is the same `noreply@globalstatus.app` address.

On `/admin/reports/updates/settings` (Update Manager), the notification email list must not contain `admin@example.com` or any other `@example.com` address. An empty list is correct.

![Mail (Resend) settings](walkthrough/shots/email-accounts/01-mail-settings.png)

![Site information, site email](walkthrough/shots/email-accounts/02-site-information-mail.png)

![Update notification emails](walkthrough/shots/email-accounts/03-update-notifications.png)

## 2. Account creation

Add a CMS administrator from People → Add user (`/admin/people/create`), or with Drush (`user:create`, then `user:role:add administrator`, and leave the account blocked until welcome is sent). Screenshots use a generic username and address (`docs-admin-demo` / `admin-demo@cms.test`), not a personal inbox.

![Add user form](walkthrough/shots/email-accounts/04-account-create-form.png)

![People list, new account blocked](walkthrough/shots/email-accounts/05-people-list-new-account.png)

## 3. Welcome preview (dry run)

Render the welcome without sending:

```bash
drush gs:welcome <uid> --dry-run --name=Alex --out=/tmp/gs-welcome-preview --uri=https://globalstatus-cms-stage.fly.dev
```

The `.txt` and `.html` files must contain the `[[ONE_TIME_LOGIN]]` placeholder and must not contain `user/reset`. The greeting uses `--name` (here, "Hi Alex"). The body covers layers and categories, the Nuke Simulator catalog, licences, and support/CRM; explains the Start tour button, Alt+T and `?tour=1`; lists the recommended tour order; links the walkthrough; and signs as Global Status.

![Welcome text preview](walkthrough/shots/email-accounts/06-welcome-preview-text.png)

![Welcome HTML preview](walkthrough/shots/email-accounts/07-welcome-preview-html.png)

## 4. Resend delivery status

After an approved `drush gs:welcome <uid> --send --name=…` (or a password-reset test to an approved inbox), look up the message id with the Resend API. Record the id and delivery status only. The API payload can include a real login URL: write it to a mode-600 file, redact the link, and do not paste the raw body into this document or a ticket.

The receipt below is the redacted shape of that lookup (From, subject, status, id). The To line is replaced with a generic label.

![Redacted Resend delivery receipt](walkthrough/shots/email-accounts/08-resend-delivery-status.png)

## 5. Password-reset request and rendered email

The request form is `/user/password`. In screenshots, type a generic address; do not submit from a recorded session if that would email a real person unexpectedly. A live test to an approved inbox should go through the `gs_resend` plugin, From Global Status `<noreply@globalstatus.app>`, with the branded Global Status template (token `[user:one-time-login-url]` kept). The rendered preview here substitutes `[[ONE_TIME_LOGIN]]` for the live link.

![Password reset request form](walkthrough/shots/email-accounts/09-password-reset-request.png)

![Rendered password-reset email](walkthrough/shots/email-accounts/10-password-reset-email.png)

## 6. Throwaway login lands on the first tour

1. Create a throwaway administrator (not a real person's account).
2. Generate a one-time login that opens `/admin?tour=1` (the same destination `gs:welcome` uses).
3. Open the link in Playwright, confirm the Drupal "Log in" step if it appears, and confirm the admin dashboard loads with the guided tour open.
4. Do not use a welcome link that was mailed to a real person.

![Throwaway user, tour open on the dashboard](walkthrough/shots/email-accounts/11-throwaway-login-tour.png)

## 7. Cleanup

Delete the throwaway user and any docs-only demo account created for these shots. Confirm they no longer appear on People (`/admin/people`).

![People list after cleanup](walkthrough/shots/email-accounts/12-cleanup-people-list.png)

## What the tests already cover

`tests/mail/mail-test.php` and `tests/mail/welcome-test.php` (run from `scripts/admin-theme-test.sh`) check, on a throwaway SQLite site:

- All mail uses the `gs_resend` plugin; without a key the plugin fails closed and never uses sendmail.
- Site mail is `noreply@globalstatus.app`; From is Global Status; Reply-To is passed only when it differs.
- Core "account activated" mail is off; update notification emails and uid 1 are not on `@example.com`.
- Password reset, blocked, cancel and admin-created templates are branded Global Status and keep their tokens.
- Welcome dry runs write `[[ONE_TIME_LOGIN]]` only; `--name` overrides the greeting; a single-token email local part is not treated as a given name; the body signs Global Status.

See also [MAIL.md](MAIL.md).
