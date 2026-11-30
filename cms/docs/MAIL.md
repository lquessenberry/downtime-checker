# CMS mail

All mail the CMS sends goes through Resend (`gs_core.mail`, `RESEND_API_KEY` Fly secret).

| Setting | Value | Why |
|---|---|---|
| `system.site` mail | `noreply@globalstatus.app` | Was `admin@example.com` on staging. |
| `system.mail` `interface.default` | `gs_resend` (`Drupal\gs_core\Plugin\Mail\ResendMail`) | Fly machines have no local sendmail, so core mails (password reset, account emails, contact) failed. The plugin converts the body to plain text and hands it to `ResendMailer::send()`. From is always Global Status `<noreply@globalstatus.app>` (or the values on the Mail settings form). Reply-To is passed only when it differs from the site address. |
| `user.settings` `notify.status_activated` | off | `drush gs:welcome` sends our own welcome; core's "account activated" mail would duplicate it. |
| `update.settings` `notification.emails` | no `@example.com` addresses (usually empty) | Drupal's default is `admin@example.com`. Update notices must not go to a fake inbox. |
| uid 1 mail | not `@example.com` (set to `noreply@globalstatus.app` when it was) | The bootstrap admin used to inherit `admin@example.com`. Real people get their own accounts. |
| `user.mail` templates | Global Status branded | Password reset, register, blocked and cancel mails keep Drupal tokens (`[user:one-time-login-url]`, and so on) and sign as Global Status. |

Set by `gs_core_update_11013()` / `gs_core_apply_mail_defaults()` (site mail is forced on update, or on install if empty or example.com) and `gs_core_update_11015()` / `gs_core_apply_mail_hygiene()` (update-notification list, uid 1 example.com, branded templates). Without a key the plugin logs "Mail not sent (Resend disabled)" and Drupal shows its usual "unable to send" message; it never falls back to sendmail and never logs the key or the body.

Sender name and address are on Configuration → System → Mail (Resend) (`gs_core.mail` from_name / from_email).

The admin welcome (`drush gs:welcome`) greets the account by `--name`, or by a display name that is not just the username, or by the first token of a `first.last@…` address. Single-token local parts such as a username are not treated as a given name. The body is in a Global Status voice (not "Lee here") and signs Global Status. Dry runs write `[[ONE_TIME_LOGIN]]` only; a real one-time login is substituted at send time and is never logged.

Tests: `tests/mail/mail-test.php` (config values, plugin selection for `user`/`password_reset`, stubbed send, recipient unwrapping, reply-to, disabled-without-key, no activated mail, no example.com leftovers, branded templates). `tests/mail/welcome-test.php` (placeholder previews, greeting, stubbed send, login URL shape). A recorded walkthrough of mail settings, welcome, password reset and a throwaway tour login is in [EMAIL-AND-ACCOUNTS-TESTING.md](EMAIL-AND-ACCOUNTS-TESTING.md) and the staff wiki page `/wiki/ops-email-and-accounts`.
