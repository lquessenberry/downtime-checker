<?php

declare(strict_types=1);

namespace Drupal\gs_commerce\Form;

use Drupal\Core\Config\ConfigFactoryInterface;
use Drupal\Core\Config\TypedConfigManagerInterface;
use Drupal\Core\Form\ConfigFormBase;
use Drupal\Core\Form\FormStateInterface;
use Drupal\gs_auth\Addons;
use Drupal\gs_auth\Packages;
use Drupal\gs_commerce\EntitlementBridge;
use Symfony\Component\DependencyInjection\ContainerInterface;

/**
 * Administer existing layer packages and subscriber add-ons as patron bonuses.
 */
final class AddonAdminForm extends ConfigFormBase {

  public function __construct(
    ConfigFactoryInterface $config_factory,
    TypedConfigManagerInterface $typed_config_manager,
    private readonly EntitlementBridge $entitlements,
  ) {
    parent::__construct($config_factory, $typed_config_manager);
  }

  public static function create(ContainerInterface $container): static {
    return new static(
      $container->get('config.factory'),
      $container->get('config.typed'),
      $container->get('gs_commerce.entitlements'),
    );
  }

  public function getFormId(): string {
    return 'gs_commerce_addons';
  }

  protected function getEditableConfigNames(): array {
    return ['gs_commerce.settings'];
  }

  public function buildForm(array $form, FormStateInterface $form_state): array {
    $form['#attached']['library'][] = 'gs_commerce/admin';
    $form['intro'] = ['#markup' => '<p>' . $this->t('These are Will Casey’s existing layer packages and the existing subscriber add-ons. Nothing new is invented here. Private add-ons stay hidden until someone subscribes. Crime, surveillance, and ALPR layers stay county-level only.') . '</p>'];
    $sale = $this->config('gs_commerce.settings')->get('package_sale') ?: [];
    $options = [];
    $defaults = [];
    foreach (Packages::all() as $key => $p) {
      $options[$key] = $p['label'];
      if (!array_key_exists($key, $sale) || !empty($sale[$key])) {
        $defaults[] = $key;
      }
    }
    $form['package_sale'] = [
      '#type' => 'checkboxes',
      '#title' => $this->t('Packages available for sale'),
      '#options' => $options,
      '#default_value' => $defaults,
    ];
    $form['donor_bonus_packages'] = [
      '#type' => 'checkboxes',
      '#title' => $this->t('Bonus packages granted to patrons who donate'),
      '#options' => $options,
      '#default_value' => (array) ($this->config('gs_commerce.settings')->get('donor_bonus_packages') ?? []),
      '#description' => $this->t('Leave empty to record donations without unlocking layers. Classroom stays free with sign-in.'),
    ];
    $form['addons'] = ['#markup' => '<h2>' . $this->t('Existing subscriber add-ons') . '</h2><ul>'];
    foreach (Addons::all() as $key => $a) {
      $form['addons']['#markup'] .= '<li><strong>' . htmlspecialchars($a['label'], ENT_QUOTES) . '</strong>: ' . htmlspecialchars($a['teaser'], ENT_QUOTES) . '</li>';
    }
    $form['addons']['#markup'] .= '</ul><p>' . $this->t('These stay private until a visitor subscribes.') . '</p>';
    $form['grant_uid'] = ['#type' => 'number', '#title' => $this->t('Grant bonus packages to account ID'), '#min' => 1];
    $form['grant_packages'] = ['#type' => 'checkboxes', '#title' => $this->t('Packages to grant'), '#options' => $options];
    return parent::buildForm($form, $form_state);
  }

  public function submitForm(array &$form, FormStateInterface $form_state): void {
    $sale = [];
    foreach ((array) $form_state->getValue('package_sale') as $key => $on) {
      $sale[$key] = (bool) $on;
    }
    $bonus = array_values(array_filter((array) $form_state->getValue('donor_bonus_packages')));
    $this->config('gs_commerce.settings')
      ->set('package_sale', $sale)
      ->set('donor_bonus_packages', $bonus)
      ->save();
    $uid = (int) $form_state->getValue('grant_uid');
    if ($uid > 0) {
      $this->entitlements->grantBonus($uid, array_values(array_filter((array) $form_state->getValue('grant_packages'))), 'admin');
    }
    parent::submitForm($form, $form_state);
  }

}
