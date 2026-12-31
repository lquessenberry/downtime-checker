/* noglobe.app Website View: card pictures, shared with Presentation Mode. */
(function () {
  "use strict";
  var current = document.currentScript;
  var base = "";

  function fromConfig(cfg) {
    return cfg && typeof cfg.assetBase === "string" && (!cfg.siteKey || cfg.siteKey === "noglobe") ? cfg.assetBase : "";
  }
  function fromScript(script) {
    if (!script || !script.src) return "";
    try {
      var url = new URL(script.src, document.baseURI);
      var match = url.pathname.match(/^(.*\/assets\/noglobe\/)(?:card-images|boot|web|pres)\.js$/);
      return url.origin === window.location.origin && match ? match[1] : "";
    } catch (e) { return ""; }
  }

  base = fromConfig(window.drupalSettings && window.drupalSettings.gsWebApp) || fromConfig(window.GS_WEB_APP);
  if (!base) {
    var settings = document.querySelector('script[data-drupal-selector="drupal-settings-json"]');
    if (settings) {
      try { base = fromConfig(JSON.parse(settings.textContent || "{}").gsWebApp); }
      catch (e) { /* Try the shell attribute next. */ }
    }
  }
  if (!base) {
    var shell = document.querySelector('[data-gs-web-app="noglobe"]');
    if (shell) base = shell.getAttribute("data-gs-asset-base") || "";
  }
  if (!base) base = fromScript(current);
  if (!base) {
    var scripts = document.querySelectorAll("script[src]");
    for (var i = 0; i < scripts.length && !base; i++) base = fromScript(scripts[i]);
  }
  // Last resort only when the bundle runs without any Drupal settings or module script.
  if (!base) base = "/web-view/";
  if (base.charAt(base.length - 1) !== "/") base += "/";
  var imageBase = base + "img/";

  window.NGCardImage = function (key, version) {
    return imageBase + encodeURIComponent(key) + ".webp?v=" + version;
  };
})();
