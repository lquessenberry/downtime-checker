<?php

declare(strict_types=1);

namespace Drupal\gs_ads;

use Drupal\Core\Config\ConfigFactoryInterface;
use Drupal\Core\Extension\ModuleHandlerInterface;
use Symfony\Component\HttpFoundation\RequestStack;

/**
 * Per-domain ad config: one Drupal site, many domains, each with a brand,
 * a vertical, a network, slot ids and ads.txt lines (config gs_ads.domains).
 *
 * With the Domain module enabled, an entry can point at a Domain record id
 * (domain_id) and the active domain picks the entry. Without it, entries are
 * matched by host name. A host with no entry never gets ads.
 */
final class AdDomains {

  public function __construct(
    private readonly ConfigFactoryInterface $configFactory,
    private readonly RequestStack $requests,
    private readonly ModuleHandlerInterface $moduleHandler,
  ) {}

  /** @return array<string, array<string, mixed>> */
  public function all(): array {
    return (array) ($this->configFactory->get('gs_ads.domains')->get('domains') ?? []);
  }

  /** @return list<string> */
  public function verticals(): array {
    $v = (array) ($this->configFactory->get('gs_ads.domains')->get('verticals') ?? []);
    return $v ? array_values(array_map('strval', $v)) : AdRules::DEFAULT_VERTICALS;
  }

  public function domainModuleActive(): bool {
    return $this->moduleHandler->moduleExists('domain') && \Drupal::hasService('domain.negotiator');
  }

  /** The active Domain record id, or NULL without the Domain module. */
  public function activeDomainId(): ?string {
    if (!$this->domainModuleActive()) {
      return NULL;
    }
    try {
      $d = \Drupal::service('domain.negotiator')->getActiveDomain();
      // The Domain module falls back to the default record for a host it does
      // not know (match type 0). That must not hand an unknown host the
      // default domain's ads, so only a real hostname or alias match counts.
      if (!$d || (method_exists($d, 'getMatchType') && (int) $d->getMatchType() === 0)) {
        return NULL;
      }
      // An exact match must be for this request's host (guards against a
      // negotiation left over from another request in the same process).
      if ((int) $d->getMatchType() === 1 && AdRules::normalizeHost((string) $d->getHostname()) !== $this->currentHost()) {
        return NULL;
      }
      return (string) $d->id();
    }
    catch (\Throwable) {
      return NULL;
    }
  }

  /** Domain record id => label, for the edit form ([] without the module). */
  public function domainRecords(): array {
    if (!$this->domainModuleActive()) {
      return [];
    }
    $out = [];
    foreach (\Drupal::entityTypeManager()->getStorage('domain')->loadMultiple() as $d) {
      $out[(string) $d->id()] = $d->label() . ' (' . $d->getHostname() . ')';
    }
    return $out;
  }

  public function currentHost(): string {
    $r = $this->requests->getCurrentRequest();
    return $r ? AdRules::normalizeHost($r->getHost()) : '';
  }

  /** @return array<string, mixed>|null */
  public function current(): ?array {
    return AdRules::resolve($this->all(), $this->currentHost(), $this->activeDomainId());
  }

  /** @return array<string, mixed>|null */
  public function forHost(string $host): ?array {
    return AdRules::resolve($this->all(), $host);
  }

  /** @return array<string, mixed>|null */
  public function get(string $id): ?array {
    $all = $this->all();
    return isset($all[$id]) ? ['id' => $id] + $all[$id] : NULL;
  }

}
