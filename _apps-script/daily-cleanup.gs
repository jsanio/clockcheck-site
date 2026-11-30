/**
 * ClockCheck: daily clean-up for the Android sign-up list.
 *
 * A second file in the same Apps Script project as android-list.gs. Switched on 2026-11-30 (Jason's
 * go-ahead) by running installDailyCleanup once from the editor; that needed one extra Google permission
 * (running on a schedule). Every day around 3am it deletes each sign-up older than RETENTION_DAYS, which is
 * the 12-month backstop promised in the privacy policy. Keep RETENTION_DAYS equal to the policy.
 * To switch it off: delete the trigger under "Triggers" (the clock icon) in the Apps Script editor.
 */

// The backstop in the privacy policy: a sign-up older than this many days is deleted by the daily
// clean-up (run installDailyCleanup once to switch it on). Keep it equal to the policy.
var RETENTION_DAYS = 365;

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
