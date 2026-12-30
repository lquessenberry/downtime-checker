<?php

declare(strict_types=1);

namespace Drupal\gs_ads\Form;

use Drupal\Core\Form\ConfigFormBase;
use Drupal\Core\Form\FormStateInterface;
use Drupal\gs_ads\Legal;

/**
 * Edit the legal and trust pages (Markdown).
 */
final class PagesForm extends ConfigFormBase {

  public function getFormId(): string {
    return 'gs_ads_pages';
  }

  protected function getEditableConfigNames(): array {
    return ['gs_ads.pages'];
  }

  public function buildForm(array $form, FormStateInterface $form_state): array {
    $c = $this->config('gs_ads.pages');
    $form['help'] = ['#markup' => '<p>' . $this->t('Markdown. Placeholders: [site_name], [entity_name], [contact_email], [postal_address_line]. Text in [TODO: ...] brackets is stripped from public pages.') . '</p>'];
    $form['updated'] = ['#type' => 'date', '#title' => $this->t('Last updated'), '#default_value' => $c->get('updated')];
    $form['pages'] = ['#tree' => TRUE];
    foreach (Legal::PAGES as $p) {
      $v = (array) $c->get('pages.' . $p);
      $form['pages'][$p] = ['#type' => 'details', '#title' => '/' . $p, '#open' => FALSE];
      $form['pages'][$p]['title'] = ['#type' => 'textfield', '#title' => $this->t('Title'), '#default_value' => $v['title'] ?? '', '#required' => TRUE];
      $form['pages'][$p]['description'] = ['#type' => 'textfield', '#title' => $this->t('Search description'), '#default_value' => $v['description'] ?? '', '#maxlength' => 300];
      $form['pages'][$p]['body'] = ['#type' => 'textarea', '#title' => $this->t('Body'), '#default_value' => $v['body'] ?? '', '#rows' => 20];
    }
    return parent::buildForm($form, $form_state);
  }

  public function submitForm(array &$form, FormStateInterface $form_state): void {
    $pages = [];
    foreach (Legal::PAGES as $p) {
      $v = (array) $form_state->getValue(['pages', $p]);
      $pages[$p] = ['title' => trim((string) ($v['title'] ?? '')), 'description' => trim((string) ($v['description'] ?? '')), 'body' => (string) ($v['body'] ?? '')];
    }
    $this->config('gs_ads.pages')->set('updated', (string) $form_state->getValue('updated'))->set('pages', $pages)->save();
    parent::submitForm($form, $form_state);
  }

}
