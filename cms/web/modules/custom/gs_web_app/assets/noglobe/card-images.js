/* noglobe.app Website View: card, flat-map and shared assets, including Presentation Mode. */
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
  window.NGCardImage.asset = function (relativePath, version) {
    return base + relativePath + "?v=" + version;
  };

  function sharedFromConfig(cfg) {
    return cfg && typeof cfg.sharedBase === "string" && (!cfg.siteKey || cfg.siteKey === "noglobe") ? cfg.sharedBase : "";
  }
  var shared = sharedFromConfig(window.drupalSettings && window.drupalSettings.gsWebApp) || sharedFromConfig(window.GS_WEB_APP);
  if (!shared) {
    var sharedSettings = document.querySelector('script[data-drupal-selector="drupal-settings-json"]');
    if (sharedSettings) {
      try { shared = sharedFromConfig(JSON.parse(sharedSettings.textContent || "{}").gsWebApp); }
      catch (e) { /* Try the shell attribute next. */ }
    }
  }
  if (!shared) {
    var sharedShell = document.querySelector('[data-gs-web-app="noglobe"]');
    if (sharedShell) shared = sharedShell.getAttribute("data-gs-shared-base") || "";
  }
  if (!shared && /assets\/noglobe\/$/.test(base)) shared = base.replace(/noglobe\/$/, "shared/");
  if (shared && shared.charAt(shared.length - 1) !== "/") shared += "/";
  window.NGCardImage.shared = function (relativePath, version) {
    return (shared || "/") + relativePath + "?v=" + version;
  };
})();
