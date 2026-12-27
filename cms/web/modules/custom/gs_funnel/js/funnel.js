/**
 * @file
 * Progressive enhancement for the persona email capture block. Without this
 * the form posts normally and gets a plain thank-you page. With it the visitor
 * stays on the page and gets the answer inline. Carries UTM values from the
 * address bar into the form.
 */
(function () {
  'use strict';

  var MESSAGES = {
    email: 'That email address does not look right.',
    consent: 'Tick the box to say you want these emails.',
    flood: 'Too many tries from here. Please try again in an hour.',
    origin: 'That request did not come from our site.',
    body: 'We could not read that form.',
    network: 'Could not reach the server. Please try again.'
  };

  function init(block) {
    var form = block.querySelector('[data-gs-funnel-form]');
    var status = block.querySelector('[data-gs-funnel-status]');
    if (!form || !status || !window.fetch || !window.URLSearchParams) {
      return;
    }
    var params = new URLSearchParams(window.location.search);
    ['utm_source', 'utm_medium', 'utm_campaign'].forEach(function (key) {
      var value = params.get(key);
      var input = form.querySelector('[data-gs-utm="' + key + '"]');
      if (value && input) {
        input.value = value.slice(0, 100);
      }
    });

    function say(state, text) {
      status.setAttribute('data-state', state);
      status.textContent = text;
    }

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      var button = form.querySelector('button[type="submit"]');
      var body = {};
      new FormData(form).forEach(function (value, key) {
        body[key] = value;
      });
      body.consent = form.elements.consent && form.elements.consent.checked ? '1' : '';
      body.also_consent = form.elements.also_consent && form.elements.also_consent.checked ? '1' : '';
      if (button) {
        button.disabled = true;
      }
      say('', 'Sending...');
      fetch(form.action, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify(body),
        credentials: 'same-origin'
      }).then(function (res) {
        return res.json().catch(function () { return {}; });
      }).then(function (data) {
        if (data && data.ok) {
          say('ok', 'Thanks. Check your inbox for your quick-start.');
          form.reset();
        } else {
          say('error', MESSAGES[data && data.error] || 'Something went wrong. Please try again.');
        }
      }).catch(function () {
        say('error', MESSAGES.network);
      }).then(function () {
        if (button) {
          button.disabled = false;
        }
      });
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    document.querySelectorAll('[data-gs-funnel-block]').forEach(init);
  });
})();
