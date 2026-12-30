<?php

declare(strict_types=1);

namespace Drupal\gs_commerce\Form;

use Drupal\Core\Config\ConfigFactoryInterface;
use Drupal\Core\Config\TypedConfigManagerInterface;
use Drupal\Core\Form\ConfigFormBase;
use Drupal\Core\Form\FormStateInterface;
use Drupal\gs_commerce\Flag;
use Drupal\gs_commerce\Installer;
use Drupal\gs_commerce\StripeGuard;
use Symfony\Component\DependencyInjection\ContainerInterface;

/**
 * Commerce flag status and Stripe test-mode readout. Live keys stay blocked.
 */
final class SettingsForm extends ConfigFormBase {

  public function __construct(
    ConfigFactoryInterface $config_factory,
    TypedConfigManagerInterface $typed_config_manager,
    private readonly StripeGuard $stripe,
    private readonly Installer $installer,
  ) {
    parent::__construct($config_factory, $typed_config_manager);
  }

  public static function create(ContainerInterface $container): static {
    return new static(
      $container->get('config.factory'),
      $container->get('config.typed'),
      $container->get('gs_commerce.stripe_guard'),
      $container->get('gs_commerce.installer'),
    );
  }

  public function getFormId(): string {
    return 'gs_commerce_settings';
  }

  protected function getEditableConfigNames(): array {
    return ['gs_commerce.settings'];
  }

  public function buildForm(array $form, FormStateInterface $form_state): array {
    $form['#attached']['library'][] = 'gs_commerce/admin';
    $flag = Flag::enabled() ? $this->t('on') : $this->t('off');
    $form['flag'] = ['#markup' => '<p>' . $this->t('GS_COMMERCE_ENABLED is @s. The default is off. Visitor /store routes stay closed until the env flag is on.', ['@s' => $flag]) . '</p>'];
    $mode = $this->stripe->modeLabel();
    $form['stripe'] = ['#markup' => '<p>' . $this->t('Stripe mode: @m. Live keys (sk_live_, pk_live_) are refused. Test keys come from STRIPE_SECRET_KEY, STRIPE_PUBLISHABLE_KEY, and STRIPE_WEBHOOK_SECRET.', ['@m' => $mode]) . '</p>'];
    $form['enabled'] = [
      '#type' => 'checkbox',
      '#title' => $this->t('Record that Commerce is intended to be on (env flag still required)'),
      '#default_value' => (bool) $this->config('gs_commerce.settings')->get('enabled'),
    ];
    $form['subscriber_bonus_addons'] = [
      '#type' => 'checkbox',
      '#title' => $this->t('Subscribers receive the existing private add-ons'),
      '#default_value' => (bool) $this->config('gs_commerce.settings')->get('subscriber_bonus_addons'),
    ];
    return parent::buildForm($form, $form_state);
  }

  public function submitForm(array &$form, FormStateInterface $form_state): void {
    $this->config('gs_commerce.settings')
      ->set('enabled', (bool) $form_state->getValue('enabled'))
      ->set('subscriber_bonus_addons', (bool) $form_state->getValue('subscriber_bonus_addons'))
      ->save();
    if (Flag::enabled()) {
      $this->installer->enableStack();
      $this->installer->migrateExisting();
    }
    parent::submitForm($form, $form_state);
  }

}
