/*
 * The Android sign-up box on the home page (pre-release only).
 *
 * Nothing is sent anywhere until someone taps "Notify me": this file makes no request on load, sets no
 * cookies and keeps nothing. On tap it POSTs the typed address, the consent-wording version and an empty
 * spam-trap field to the Google Apps Script web app named in the form's data-endpoint (see
 * _apps-script/android-list.gs). The answer is JSON: {"ok": true} or {"ok": false, "error": "..."}.
 *
 * Without JavaScript, or until an endpoint is set, the form stays hidden and the page shows an email link instead.
 */
(function () {
  'use strict';

  var form = document.querySelector('form[data-notify]');
  if (!form) return;

  var input = form.querySelector('input[type="email"]');
  var trap = form.querySelector('input[name="website"]');
  var button = form.querySelector('button[type="submit"]');
  var status = document.getElementById('notify-status');
  var consent = form.getAttribute('data-consent') || '';
  var busy = false;

  function endpointOk() {
    return (form.getAttribute('data-endpoint') || '').indexOf('https://script.google.com/') === 0;
  }

  // Show the form only when a real endpoint is set; until then the email link (the fallback) stays showing.
  var fallback = document.getElementById('notify-fallback');
  if (endpointOk()) {
    form.hidden = false;
    if (fallback) fallback.hidden = true;
  }

  function say(message, isError) {
    status.textContent = message;
    status.classList.toggle('is-error', !!isError);
  }

  function done() {
    form.hidden = true;
    say('Thanks. You\u2019re on the list. You\u2019ll get one email when ClockCheck for Android is ready, and nothing else. Changed your mind? Email hello@clockcheck.app and I\u2019ll delete it.', false);
    status.setAttribute('tabindex', '-1');
    status.focus();
  }

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    if (busy || !endpointOk()) return;
    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }
    busy = true;
    button.disabled = true;
    say('Sending...', false);

    var body = new URLSearchParams();
    body.set('email', input.value.trim());
    body.set('consent', consent);
    body.set('website', trap ? trap.value : '');

    // A form-encoded POST is a "simple" request, so the browser sends it without a preflight.
    fetch(form.getAttribute('data-endpoint'), { method: 'POST', body: body })
      .then(function (response) { return response.json(); })
      .then(function (data) {
        if (data && data.ok) {
          done();
        } else if (data && data.error === 'invalid_email') {
          say('That doesn\u2019t look like an email address. Please check it and try again.', true);
        } else {
          throw new Error('not ok');
        }
      })
      .catch(function () {
        say('Sorry, that didn\u2019t go through. Please try again, or email hello@clockcheck.app and I\u2019ll add you.', true);
      })
      .then(function () {
        busy = false;
        button.disabled = false;
      });
  });
})();
