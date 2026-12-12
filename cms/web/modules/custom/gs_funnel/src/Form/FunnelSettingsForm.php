<?php

declare(strict_types=1);

namespace Drupal\gs_funnel\Form;

use Drupal\Core\Form\ConfigFormBase;
use Drupal\Core\Form\FormStateInterface;
use Drupal\gs_funnel\DbLeadRepository;
use Drupal\gs_funnel\Mail\ResendConfig;
use Drupal\gs_funnel\Mail\TemplateRenderer;

/**
 * Where editors change the welcome email copy. Shows the send mode but never
 * the key.
 */
final class FunnelSettingsForm extends ConfigFormBase {

  protected function getEditableConfigNames(): array {
    return ['gs_funnel.settings'];
  }

  public function getFormId(): string {
    return 'gs_funnel_settings';
  }

  public function buildForm(array $form, FormStateInterface $form_state): array {
    $c = $this->config('gs_funnel.settings');
    $env = ResendConfig::fromEnv()->describe();
    /** @var \Drupal\gs_funnel\DbLeadRepository $repo */
    $repo = \Drupal::service('gs_funnel.repository');
    $counts = $repo instanceof DbLeadRepository ? $repo->counts() : [];
    $form['status'] = [
      '#type' => 'item',
      '#title' => $this->t('Send mode'),
      '#markup' => $env['dry_run']
        ? $this->t('<strong>Dry run.</strong> Emails are written to the log and not sent. Set the environment variable <code>GS_RESEND_DRY_RUN=0</code> to send for real.')
        : ($env['can_send_live']
          ? $this->t('<strong>Live.</strong> Welcome emails are sent through Resend.')
          : $this->t('<strong>Dry run is off, but Resend is not ready</strong> (key: @k, from address: @f). Nothing is sent and leads stay queued.', ['@k' => $env['api_key'], '@f' => $env['from']])),
    ];
    $form['counts'] = [
      '#type' => 'item',
      '#title' => $this->t('Leads'),
      '#markup' => $counts ? implode(', ', array_map(static fn ($k, $v): string => $k . ': ' . $v, array_keys($counts), $counts)) : $this->t('None yet.'),
    ];
    $form['tokens'] = [
      '#type' => 'item',
      '#title' => $this->t('Tokens you can use'),
      '#markup' => '<code>{{ persona_name }} {{ quickstart_links }} {{ top_layers }} {{ simulator_links }} {{ tool_links }} {{ globe_url }} {{ demo_url }} {{ landing_url }} {{ pricing_url }} {{ wiki_url }} {{ pyrateradio_url }} {{ help_url }} {{ support_url }} {{ site_url }} {{ unsubscribe_url }} {{ postal_footer }}</code><br>'
        . $this->t('Blank line = new paragraph. "- " starts a list. "## " is a heading. [label](https://url) is a link. **bold**. Everything else is plain text.'),
    ];
    $form['base_url'] = [
      '#type' => 'url',
      '#title' => $this->t('Public site URL for email links'),
      '#default_value' => $c->get('base_url'),
      '#description' => $this->t('For example https://globalstatus-cms-stage.fly.dev. The environment variable GS_FUNNEL_BASE_URL wins over this.'),
    ];
    $form['postal_footer'] = [
      '#type' => 'textfield',
      '#title' => $this->t('Postal address line'),
      '#default_value' => $c->get('postal_footer'),
      '#description' => $this->t('Marketing email law (CAN-SPAM) needs a postal address in the footer. Fill this in before turning dry run off.'),
      '#maxlength' => 255,
    ];
    foreach ([1, 2, 3] as $n) {
      $k = 'step' . $n;
      $form['emails'][$k] = [
        '#type' => 'details',
        '#title' => $this->t('Email @n', ['@n' => $n]) . ' · ' . [1 => $this->t('right after sign-up'), 2 => $this->t('day 2'), 3 => $this->t('day 5')][$n],
        '#open' => $n === 1,
        '#tree' => TRUE,
      ];
      $form['emails'][$k]['delay_days'] = ['#type' => 'number', '#title' => $this->t('Days after sign-up'), '#min' => 0, '#max' => 60, '#default_value' => $c->get("emails.$k.delay_days")];
      $form['emails'][$k]['subject'] = ['#type' => 'textfield', '#title' => $this->t('Subject'), '#maxlength' => 150, '#default_value' => $c->get("emails.$k.subject"), '#required' => TRUE];
      $form['emails'][$k]['preheader'] = ['#type' => 'textfield', '#title' => $this->t('Preview text'), '#maxlength' => 200, '#default_value' => $c->get("emails.$k.preheader")];
      $form['emails'][$k]['body'] = ['#type' => 'textarea', '#title' => $this->t('Body'), '#rows' => 18, '#default_value' => $c->get("emails.$k.body"), '#required' => TRUE];
    }
    $form['emails']['#tree'] = TRUE;
    $form['simulators'] = ['#type' => 'textarea', '#title' => $this->t('Simulator spotlight (email 2)'), '#rows' => 6, '#default_value' => $c->get('simulators'),
      '#description' => $this->t('One per line: Label | target | short blurb. Target is a /path on this site, app: (the live globe) or an https URL. Lines starting with # are ignored.')];
    $form['tools'] = ['#type' => 'textarea', '#title' => $this->t('Geo tools and demos spotlight (email 2)'), '#rows' => 6, '#default_value' => $c->get('tools'),
      '#description' => $this->t('Same format. Add each single-purpose tool page here once it is live.')];
    $form['footer'] = ['#type' => 'textarea', '#title' => $this->t('Footer on every email'), '#rows' => 4, '#default_value' => $c->get('footer'),
      '#description' => $this->t('Keep the unsubscribe link.')];
    return parent::buildForm($form, $form_state);
  }

  public function validateForm(array &$form, FormStateInterface $form_state): void {
    if (!str_contains((string) $form_state->getValue('footer'), 'unsubscribe_url')) {
      $form_state->setErrorByName('footer', $this->t('The footer must contain {{ unsubscribe_url }}.'));
    }
    $known = array_keys(\Drupal::service('gs_funnel.composer')->tokens(1, '', [], ['site' => '', 'app' => '', 'unsubscribe' => '']));
    foreach (['step1', 'step2', 'step3'] as $k) {
      $text = (string) $form_state->getValue(['emails', $k, 'subject']) . ' ' . (string) $form_state->getValue(['emails', $k, 'body']);
      $bad = TemplateRenderer::unknownTokens($text, array_fill_keys($known, ''));
      if ($bad) {
        $form_state->setErrorByName("emails][$k][body", $this->t('Unknown token in email @n: @t', ['@n' => substr($k, 4), '@t' => implode(', ', $bad)]));
      }
    }
  }

  public function submitForm(array &$form, FormStateInterface $form_state): void {
    $c = $this->configFactory()->getEditable('gs_funnel.settings');
    foreach (['base_url', 'postal_footer', 'simulators', 'tools', 'footer'] as $k) {
      $c->set($k, trim((string) $form_state->getValue($k)));
    }
    foreach (['step1', 'step2', 'step3'] as $k) {
      $v = (array) $form_state->getValue(['emails', $k]);
      $c->set("emails.$k", [
        'delay_days' => max(0, (int) ($v['delay_days'] ?? 0)),
        'subject' => trim((string) ($v['subject'] ?? '')),
        'preheader' => trim((string) ($v['preheader'] ?? '')),
        'body' => trim((string) ($v['body'] ?? '')),
      ]);
    }
    $c->save();
    parent::submitForm($form, $form_state);
  }

}
