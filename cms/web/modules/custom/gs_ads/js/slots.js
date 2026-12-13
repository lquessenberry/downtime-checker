/**
 * Fills the fixed-height manual ad slots. Only attached when the ad gate,
 * the publisher id and the consent gate all allow it (see gs_ads AdsGate).
 * No Auto ads, vignettes or anchors are requested from here.
 */
(function () {
  'use strict';
  var slots = document.querySelectorAll('ins.adsbygoogle[data-ad-slot]');
  for (var i = 0; i < slots.length; i++) {
    if (!slots[i].getAttribute('data-adsbygoogle-status')) {
      try { (window.adsbygoogle = window.adsbygoogle || []).push({}); } catch (e) {}
    }
  }
})();
