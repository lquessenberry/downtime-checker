<?php

declare(strict_types=1);

namespace Drupal\gs_ads\Form;

use Drupal\Core\Form\FormBase;
use Drupal\Core\Form\FormStateInterface;
use Drupal\gs_ads\AdRules;

/**
 * Add or edit one domain entry in gs_ads.domains.
 */
final class DomainForm extends FormBase {

  public function getFormId(): string {
    return 'gs_ads_domain';
  }

  private static function lines(string $text): array {
    return array_values(array_filter(array_map('trim', preg_split('/\R/', $text) ?: [])));
  }

  public function buildForm(array $form, FormStateInterface $form_state, ?string $id = NULL): array {
    $domains = \Drupal::service('gs_ads.domains');
    $e = $id !== NULL ? ($domains->get($id) ?? []) : [];
    if ($id !== NULL && !$e) {
      throw new \Symfony\Component\HttpKernel\Exception\NotFoundHttpException();
    }
    $form_state->set('id', $id);
    $form['help'] = ['#markup' => '<p>' . $this->t('AdSense only on GlobalStatus-brand domains, Adsterra only on QuietEarth-brand domains, banner and native formats only. Ads show only on /tools, /demo and /wiki, never on the globe, nuclear or memorial pages, landings, pricing, account or checkout pages, or to paying members.') . '</p>'];
    $form['id'] = ['#type' => 'textfield', '#title' => $this->t('Machine id'), '#default_value' => $id ?? '', '#disabled' => $id !== NULL, '#required' => TRUE, '#description' => $this->t('Lowercase letters, digits, underscores. Example: globalsims')];
    $form['label'] = ['#type' => 'textfield', '#title' => $this->t('Label'), '#default_value' => $e['label'] ?? '', '#required' => TRUE];
    $form['note'] = ['#type' => 'textfield', '#title' => $this->t('Admin note'), '#default_value' => $e['note'] ?? '', '#maxlength' => 255];
    $records = $domains->domainRecords();
    $form['domain_id'] = $records
      ? ['#type' => 'select', '#title' => $this->t('Domain module record'), '#options' => $records, '#empty_option' => $this->t('- match by host name -'), '#default_value' => $e['domain_id'] ?? '']
      : ['#type' => 'textfield', '#title' => $this->t('Domain module record id'), '#default_value' => $e['domain_id'] ?? '', '#description' => $this->t('The Domain module is not installed; leave blank and use host names.')];
    $form['hosts'] = ['#type' => 'textarea', '#title' => $this->t('Host names'), '#default_value' => implode("\n", (array) ($e['hosts'] ?? [])), '#rows' => 3, '#description' => $this->t('One per line, e.g. globalsims.app and www.globalsims.app. *.example.com matches subdomains.')];
    $form['brand'] = ['#type' => 'select', '#title' => $this->t('Brand'), '#options' => ['' => $this->t('Unassigned (no ads)')] + AdRules::BRANDS, '#default_value' => $e['brand'] ?? ''];
    $verticals = array_combine($domains->verticals(), $domains->verticals());
    $form['vertical'] = ['#type' => 'select', '#title' => $this->t('Vertical'), '#options' => $verticals, '#default_value' => $e['vertical'] ?? 'general'];
    $form['network'] = ['#type' => 'select', '#title' => $this->t('Network'), '#options' => AdRules::NETWORKS, '#default_value' => $e['network'] ?? 'none'];
    $form['enabled'] = ['#type' => 'checkbox', '#title' => $this->t('Show ads on this domain'), '#default_value' => !empty($e['enabled']), '#description' => $this->t('Off by default. Also needs the global switch and GS_ADS_ENABLED=1.')];
    $form['publisher_id'] = ['#type' => 'textfield', '#title' => $this->t('AdSense publisher id'), '#default_value' => $e['publisher_id'] ?? '', '#description' => $this->t('GlobalStatus domains only. Blank uses the global id.')];
    $form['adsterra_domain_id'] = ['#type' => 'textfield', '#title' => $this->t('Adsterra site id'), '#default_value' => $e['adsterra_domain_id'] ?? '', '#description' => $this->t('The numeric site id from Adsterra (domains.json); used to pull stats.')];
    $form['slots'] = ['#type' => 'details', '#title' => $this->t('Slots'), '#open' => TRUE, '#tree' => TRUE];
    foreach (AdRules::SLOTS as $s) {
      $c = (array) ($e['slots'][$s] ?? []);
      $form['slots'][$s] = ['#type' => 'fieldset', '#title' => ucfirst($s)];
      $form['slots'][$s]['slot_id'] = ['#type' => 'textfield', '#title' => $this->t('AdSense slot id'), '#default_value' => $c['slot_id'] ?? '', '#size' => 16];
      $form['slots'][$s]['height'] = ['#type' => 'number', '#title' => $this->t('Height (px)'), '#default_value' => $c['height'] ?? 250, '#min' => 50, '#max' => 600];
      $form['slots'][$s]['format'] = ['#type' => 'select', '#title' => $this->t('Adsterra format'), '#options' => ['' => '-', 'banner' => 'Banner', 'native' => 'Native banner'], '#default_value' => $c['format'] ?? ''];
      $form['slots'][$s]['key'] = ['#type' => 'textfield', '#title' => $this->t('Adsterra zone key'), '#default_value' => $c['key'] ?? '', '#size' => 34];
      $form['slots'][$s]['width'] = ['#type' => 'number', '#title' => $this->t('Banner width (px)'), '#default_value' => $c['width'] ?? 0, '#min' => 0, '#max' => 970];
      $form['slots'][$s]['src'] = ['#type' => 'textfield', '#title' => $this->t('Adsterra invoke.js URL'), '#default_value' => $c['src'] ?? '', '#maxlength' => 255];
    }
    $form['ads_txt'] = ['#type' => 'textarea', '#title' => $this->t('Extra ads.txt lines'), '#default_value' => implode("\n", (array) ($e['ads_txt'] ?? [])), '#rows' => 4, '#description' => $this->t('GlobalStatus domains get the Google line automatically. QuietEarth domains never list google.com.')];
    $form['actions'] = ['#type' => 'actions'];
    $form['actions']['submit'] = ['#type' => 'submit', '#value' => $this->t('Save')];
    if ($id !== NULL) {
      $form['actions']['delete'] = ['#type' => 'submit', '#value' => $this->t('Remove this domain'), '#submit' => ['::remove'], '#limit_validation_errors' => []];
    }
    return $form;
  }

  private function entry(FormStateInterface $fs): array {
    $slots = [];
    foreach (AdRules::SLOTS as $s) {
      $v = (array) $fs->getValue(['slots', $s]);
      $slots[$s] = [
        'slot_id' => preg_replace('/\D/', '', (string) ($v['slot_id'] ?? '')),
        'height' => (int) ($v['height'] ?? 250),
        'format' => (string) ($v['format'] ?? ''),
        'key' => strtolower(trim((string) ($v['key'] ?? ''))),
        'src' => trim((string) ($v['src'] ?? '')),
        'width' => (int) ($v['width'] ?? 0),
      ];
    }
    $pub = trim((string) $fs->getValue('publisher_id'));
    return [
      'label' => trim((string) $fs->getValue('label')),
      'note' => trim((string) $fs->getValue('note')),
      'domain_id' => (string) $fs->getValue('domain_id'),
      'hosts' => array_map([AdRules::class, 'normalizeHost'], self::lines((string) $fs->getValue('hosts'))),
      'brand' => (string) $fs->getValue('brand'),
      'vertical' => (string) $fs->getValue('vertical'),
      'network' => (string) $fs->getValue('network'),
      'enabled' => (bool) $fs->getValue('enabled'),
      'publisher_id' => AdRules::normalizePublisher($pub) ?: $pub,
      'adsterra_domain_id' => preg_replace('/\D/', '', (string) $fs->getValue('adsterra_domain_id')),
      'slots' => $slots,
      'ads_txt' => self::lines((string) $fs->getValue('ads_txt')),
    ];
  }

  public function validateForm(array &$form, FormStateInterface $form_state): void {
    $id = $form_state->get('id') ?? trim((string) $form_state->getValue('id'));
    $e = $this->entry($form_state);
    foreach (AdRules::validateDomain($e, (string) $id) as $msg) {
      $form_state->setErrorByName('brand', $msg);
    }
    $all = \Drupal::service('gs_ads.domains')->all();
    if ($form_state->get('id') === NULL && isset($all[$id])) {
      $form_state->setErrorByName('id', $this->t('That id is taken.'));
    }
    foreach ($all as $other => $o) {
      if ($other === $id) {
        continue;
      }
      foreach ($e['hosts'] as $h) {
        if (in_array($h, array_map([AdRules::class, 'normalizeHost'], (array) ($o['hosts'] ?? [])), TRUE)) {
          $form_state->setErrorByName('hosts', $this->t('@h already belongs to @o.', ['@h' => $h, '@o' => $other]));
        }
      }
    }
  }

  public function submitForm(array &$form, FormStateInterface $form_state): void {
    $id = $form_state->get('id') ?? trim((string) $form_state->getValue('id'));
    \Drupal::configFactory()->getEditable('gs_ads.domains')->set('domains.' . $id, $this->entry($form_state))->save();
    $this->messenger()->addStatus($this->t('Saved @id.', ['@id' => $id]));
    $form_state->setRedirect('gs_ads.domains');
  }

  public function remove(array &$form, FormStateInterface $form_state): void {
    $id = (string) $form_state->get('id');
    \Drupal::configFactory()->getEditable('gs_ads.domains')->clear('domains.' . $id)->save();
    $this->messenger()->addStatus($this->t('Removed @id.', ['@id' => $id]));
    $form_state->setRedirect('gs_ads.domains');
  }

}
