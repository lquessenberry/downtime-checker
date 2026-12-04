/**
 * Hero nuke demo. The card owns the clicks. The iframe stays inert and
 * receives gs-preview:play {action: arm|launch}. Nuke Me first shows the
 * schematic ring preview (hero.js draws it on the live globe or over the
 * baked poster), from the published Damage zones order and colours only.
 */
(function () {
  "use strict";

  function boot() {
    var card = document.querySelector("[data-gs-play]");
    if (!card) return;
    var hero = document.querySelector("[data-gs-hero]");
    var zones = [];
    try { zones = JSON.parse(card.getAttribute("data-gs-zones") || "[]") || []; } catch (e) { zones = []; }
    var form = card.querySelector("form");
    var note = card.querySelector("[data-gs-play-note]");
    var url = card.getAttribute("data-gs-play-url") || "";
    var campaign = card.getAttribute("data-gs-play-campaign") || "";
    var place = { lon: null, lat: null };
    var busy = false;
    var launchTimer = 0;

    function show(name) {
      var panels = card.querySelectorAll("[data-gs-play-panel]");
      for (var i = 0; i < panels.length; i += 1) {
        panels[i].hidden = panels[i].getAttribute("data-gs-play-panel") !== name;
      }
      if (name !== "invite") {
        document.dispatchEvent(new CustomEvent("gs-play-hold"));
      }
    }

    function say(text) {
      if (!note) return;
      note.hidden = !text;
      note.textContent = text || "";
    }

    function globe() {
      return document.querySelector(".gs-landing__globe");
    }

    function isLive() {
      return !!hero && hero.getAttribute("data-gs-hero") === "live";
    }

    function frameOrigin() {
      return (hero && hero.getAttribute("data-gs-hero-origin")) || "";
    }

    function tell(action) {
      var iframe = globe();
      if (!iframe || !iframe.contentWindow) return;
      var origin = frameOrigin();
      if (!origin) return;
      var msg = { v: 1, type: "gs-preview:play", action: action };
      if (Number.isFinite(place.lon) && Number.isFinite(place.lat)) {
        msg.lon = place.lon;
        msg.lat = place.lat;
      }
      iframe.contentWindow.postMessage(msg, origin);
    }

    function launchButton() {
      return card.querySelector('[data-gs-play-act="launch"]');
    }

    window.addEventListener("message", function (e) {
      var origin = frameOrigin();
      var iframe = globe();
      if (!origin || e.origin !== origin || !iframe || e.source !== iframe.contentWindow) return;
      var m = e.data;
      if (!m || m.v !== 1 || typeof m.type !== "string") return;
      if (m.type === "gs-preview:armed") {
        var button = launchButton();
        if (button) button.disabled = false;
        say(m.approximate ? "Using an approximate location." : "");
      } else if (m.type === "gs-preview:launched") {
        window.clearTimeout(launchTimer);
        busy = false;
        show("done");
      } else if (m.type === "gs-preview:play-error") {
        window.clearTimeout(launchTimer);
        busy = false;
        var again = launchButton();
        if (again) again.disabled = false;
        say("The simulator did not answer. Try Launch again.");
      }
    });

    card.addEventListener("click", function (e) {
      var button = e.target.closest("[data-gs-play-act]");
      if (!button || button.getAttribute("data-gs-play-act") === "launch") return;
      if (button.getAttribute("data-gs-play-act") === "invite") {
        show("place");
        document.dispatchEvent(new CustomEvent("gs-play:preview", { detail: { zones: zones } }));
      }
      if (button.getAttribute("data-gs-play-act") === "place") {
        document.dispatchEvent(new CustomEvent("gs-play:wake"));
        locate(button);
      }
    });

    function locate(button) {
      button.disabled = true;
      var finish = function () {
        tell("arm");
        show("mail");
        say(isLive() || globe() ? "Aiming at your location." : "Showing the schematic. The live globe is not running on this device.");
      };
      if (!navigator.geolocation) {
        finish();
        return;
      }
      var done = false;
      var timer = window.setTimeout(function () {
        if (done) return;
        done = true;
        finish();
      }, 8000);
      navigator.geolocation.getCurrentPosition(function (pos) {
        if (done) return;
        done = true;
        window.clearTimeout(timer);
        place.lon = pos.coords.longitude;
        place.lat = pos.coords.latitude;
        finish();
      }, function () {
        if (done) return;
        done = true;
        window.clearTimeout(timer);
        finish();
      }, { enableHighAccuracy: false, timeout: 7000, maximumAge: 600000 });
    }

    if (form) {
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        if (busy) return;
        var email = String(form.email.value || "").trim();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
          say("Enter an email address.");
          return;
        }
        busy = true;
        var button = launchButton();
        if (button) button.disabled = true;
        var body = {
          email: email,
          consent: !!(form.consent && form.consent.checked),
          website: form.website ? form.website.value : "",
          campaign: campaign,
        };
        fetch(url, {
          method: "POST",
          credentials: "same-origin",
          headers: { "Content-Type": "application/json", "Accept": "application/json" },
          body: JSON.stringify(body),
        }).then(function (r) {
          return r.json().then(function (j) {
            return { status: r.status, ok: r.ok && j && j.ok };
          });
        }).then(function (res) {
          if (!res.ok) {
            busy = false;
            if (button) button.disabled = false;
            say(res.status === 429 ? "Too many launches from here this hour." : "That email did not go through.");
            return;
          }
          tell("launch");
          window.clearTimeout(launchTimer);
          launchTimer = window.setTimeout(function () { show("done"); }, 8000);
        }).catch(function () {
          busy = false;
          if (button) button.disabled = false;
          say("That email did not go through.");
        });
      });
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
