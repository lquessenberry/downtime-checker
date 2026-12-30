<?php

declare(strict_types=1);

namespace Drupal\gs_web_app\Form;

use Drupal\Core\Form\ConfigFormBase;
use Drupal\Core\Form\FormStateInterface;
use Drupal\gs_web_app\WordsOfChrist;

/**
 * Edits the color of the words of Christ on globalbiblehistory.app.
 */
final class WordsOfChristSettingsForm extends ConfigFormBase {

  public function getFormId(): string {
    return 'gs_web_app_words_of_christ_settings';
  }

  protected function getEditableConfigNames(): array {
    return [WordsOfChrist::CONFIG];
  }

  public function buildForm(array $form, FormStateInterface $form_state): array {
    $form[WordsOfChrist::KEY] = [
      '#type' => 'textfield',
      '#title' => $this->t('Color of the words of Christ'),
      '#default_value' => WordsOfChrist::color($this->config(WordsOfChrist::CONFIG)->get(WordsOfChrist::KEY)),
      '#required' => TRUE,
      '#maxlength' => 7,
      '#size' => 10,
      '#description' => $this->t('A six-digit hex color for the words Christ spoke across the globalbiblehistory.app Website View. The default is @color.', ['@color' => WordsOfChrist::FALLBACK]),
    ];
    return parent::buildForm($form, $form_state);
  }

  public function validateForm(array &$form, FormStateInterface $form_state): void {
    parent::validateForm($form, $form_state);
    if (WordsOfChrist::clean($form_state->getValue(WordsOfChrist::KEY)) === '') {
      $form_state->setErrorByName(WordsOfChrist::KEY, $this->t('Enter a six-digit hex color such as @color.', ['@color' => WordsOfChrist::FALLBACK]));
    }
  }

  public function submitForm(array &$form, FormStateInterface $form_state): void {
    $this->config(WordsOfChrist::CONFIG)
      ->set(WordsOfChrist::KEY, WordsOfChrist::color($form_state->getValue(WordsOfChrist::KEY)))
      ->save();
    parent::submitForm($form, $form_state);
  }

}
