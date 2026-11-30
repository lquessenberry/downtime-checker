# CMS mail

All mail the CMS sends goes through Resend (`gs_core.mail`, `RESEND_API_KEY` Fly secret).

| Setting | Value | Why |
|---|---|---|
| `system.site` mail | `noreply@globalstatus.app` | Was `admin@example.com` on staging. |
| `system.mail` `interface.default` | `gs_resend` (`Drupal\gs_core\Plugin\Mail\ResendMail`) | Fly machines have no local sendmail, so core mails (password reset, account emails, contact) failed. The plugin converts the body to plain text and hands it to `ResendMailer::send()`. |
| `user.settings` `notify.status_activated` | off | `drush gs:welcome` sends our own welcome; core's "account activated" mail would duplicate it. |

Set by `gs_core_update_11013()` (forced) and on install (site mail only replaced when empty or example.com). Without a key the plugin logs "Mail not sent (Resend disabled)" and Drupal shows its usual "unable to send" message; it never falls back to sendmail and never logs the key or the body.

Sender name and address are on Configuration → System → Mail (Resend) (`gs_core.mail` from_name / from_email).

Tests: `tests/mail/mail-test.php` (config values, plugin selection for `user`/`password_reset`, stubbed send, recipient unwrapping, reply-to, disabled-without-key, no activated mail).
