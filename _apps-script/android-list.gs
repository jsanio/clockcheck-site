/**
 * ClockCheck: Android sign-up list (pre-release only).
 *
 * A Google Apps Script web app, bound to the private Google Sheet "ClockCheck Android list".
 * The website (assets/notify.js) POSTs one email address here when someone taps "Notify me".
 * This script appends one row to the "Signups" tab and answers {"ok": true} or {"ok": false, "error": "..."}.
 *
 * What it stores, and nothing more: when (UTC), the email address, and the version label of the
 * consent wording the person saw. It never receives or stores an IP address, a name or any browser details.
 * It NEVER returns list data to anyone: doGet and doPost only ever answer ok or an error.
 *
 * Deploy: Extensions > Apps Script > paste this file > Deploy > New deployment > type "Web app" >
 * Execute as: Me > Who has access: Anyone. Copy the Web app URL into _src/home.html (data-endpoint).
 * Change this code later with Deploy > Manage deployments > edit > New version (the URL stays the same).
 *
 * When Android launches: send the one email, then delete the whole list (see the privacy policy).
 */

var SHEET_NAME = 'Signups';

// The consent wording versions the website currently shows. A sign-up that names any other
// version is refused. Add the new label here whenever the wording on the site changes.
var ALLOWED_CONSENT_VERSIONS = ['2026-11-29-v1'];

// Stops a flood of fake sign-ups from filling the sheet. A real list will be far smaller.
var MAX_ROWS = 5000;

// At most this many sign-ups are accepted in any one minute (all visitors together; the script cannot see
// who is sending). A real rush of interest stays well under it; a script hammering the box does not.
var MAX_PER_MINUTE = 30;

// The backstop in the privacy policy: a sign-up older than this many days is deleted by the daily
// clean-up (run installDailyCleanup once to switch it on). Keep it equal to the policy.
var RETENTION_DAYS = 365;

function doPost(e) {
  var result;
  try {
    result = handleSignup_((e && e.parameter) || {});
  } catch (err) {
    // Log the kind of failure only, never what the person typed.
    console.error('signup failed: ' + (err && err.name));
    result = { ok: false, error: 'server' };
  }
  return json_(result);
}

// Visiting the address in a browser shows only this line.
function doGet() {
  return json_({ ok: true, message: 'ClockCheck sign-up endpoint.' });
}

function handleSignup_(p) {
  // Hidden "website" field: people never fill it in, bots do. Pretend it worked and store nothing.
  if (String(p.website || '').length > 0) return { ok: true };

  var email = String(p.email || '').trim();
  // An address starting with = + - or @ could be read as a formula if the list is ever exported to a spreadsheet.
  if (/^[=+\-@]/.test(email)) return { ok: false, error: 'invalid_email' };
  if (email.length < 6 || email.length > 254 || !/^[^\s@,;<>"']+@[^\s@,;<>"']+\.[^\s@,;<>"']{2,}$/.test(email)) {
    return { ok: false, error: 'invalid_email' };
  }
  var consent = String(p.consent || '');
  if (ALLOWED_CONSENT_VERSIONS.indexOf(consent) === -1) {
    return { ok: false, error: 'consent' };
  }

  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
    if (!sheet) return { ok: false, error: 'server' };

    var last = sheet.getLastRow();
    if (last >= MAX_ROWS) return { ok: false, error: 'server' };

    // One shared counter per minute (the lock above makes the count safe).
    var cache = CacheService.getScriptCache();
    var key = 'n' + Math.floor(Date.now() / 60000);
    var count = Number(cache.get(key) || 0) + 1;
    if (count > MAX_PER_MINUTE) return { ok: false, error: 'busy' };
    cache.put(key, String(count), 120);

    // Already on the list: say ok and store nothing new (and never reveal that they were).
    if (last >= 2) {
      var existing = sheet.getRange(2, 2, last - 1, 1).getValues();
      var wanted = email.toLowerCase();
      for (var i = 0; i < existing.length; i++) {
        if (String(existing[i][0]).trim().toLowerCase() === wanted) return { ok: true };
      }
    }

    // Plain text cells ('@'), so an address can never be read as a spreadsheet formula.
    var row = last + 1;
    var range = sheet.getRange(row, 1, 1, 3);
    range.setNumberFormat('@');
    range.setValues([[new Date().toISOString(), email, consent]]);
    return { ok: true };
  } finally {
    lock.releaseLock();
  }
}

/**
 * Deletes every sign-up older than RETENTION_DAYS. Runs daily once installDailyCleanup() has been run.
 * Deleting rows leaves them in the sheet's version history for a while; when the list is finished,
 * delete the whole sheet file and empty the Drive trash (see the privacy policy and the removal checklist).
 */
function deleteExpiredRows() {
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
    var last = sheet ? sheet.getLastRow() : 0;
    if (last < 2) return;
    var cutoff = Date.now() - RETENTION_DAYS * 86400000;
    var times = sheet.getRange(2, 1, last - 1, 1).getValues();
    for (var i = times.length - 1; i >= 0; i--) { // bottom to top, so row numbers stay right
      var t = Date.parse(String(times[i][0]));
      if (!isNaN(t) && t < cutoff) sheet.deleteRow(i + 2);
    }
  } finally {
    lock.releaseLock();
  }
}

// Run this once from the editor to switch the daily clean-up on (it replaces any earlier one).
function installDailyCleanup() {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'deleteExpiredRows') ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('deleteExpiredRows').timeBased().everyDays(1).atHour(3).create();
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
