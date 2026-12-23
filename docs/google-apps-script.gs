/**
 * RG Trip – Google Sheets lead receiver (final).
 *
 * Paste this whole file into Extensions → Apps Script, then Deploy → New deployment → Web app
 * (Execute as: Me, Who has access: Anyone). See README.md for the full guide.
 *
 * SAFETY RULES
 *  - Never deletes or clears anything. Old leads are never touched.
 *  - Question columns are kept in the fixed order listed in QUESTIONS below (same as the landing page).
 *  - If a header is missing (new sheet, renamed question, new question), a column is INSERTED in the
 *    correct position. Existing rows simply get a blank cell there.
 *  - Every submission is appended as a new row; answers are matched to columns BY HEADER NAME.
 *  - Missing answers (e.g. Email skipped) are written as blank cells.
 *
 * IMPORTANT: the texts in QUESTIONS must match the landing page wording exactly (js/app.js → QTXT).
 */

var SHEET_NAME = "RG LP - Sync";

var FIRST_COLUMN = "Lead Date";
var QUESTIONS = [
  "When are you planning to travel to Nepal?",
  "Selected Package",
  "Package Duration",
  "How many people are travelling?",
  "Pick-up from",
  "Drop at",
  "Package Price Per Person (₹)",
  "Total Package Price (₹)",
  "Does this package price fit your travel budget?",
  "What is your current travel planning status?",
  "If the package meets your requirements, when would you be ready to confirm your booking?"
];
var LAST_COLUMNS = ["Full Name", "WhatsApp Number", "Current City", "Email (Optional)", "Lead Status"];

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000);

    var data = JSON.parse(e.postData.contents);
    var answers = data.answers || {};

    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = ss.getSheetByName(SHEET_NAME) || ss.insertSheet(SHEET_NAME);

    // Desired header order: fixed columns + any question the LP sent that we don't know yet (kept before Full Name).
    var extra = Object.keys(answers).filter(function (q) { return QUESTIONS.indexOf(q) === -1; });
    var desired = [FIRST_COLUMN].concat(QUESTIONS, extra, LAST_COLUMNS);

    ensureHeaders_(sheet, desired);

    var headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0].map(String);
    var values = {};
    values[FIRST_COLUMN] = Utilities.formatDate(new Date(), "Asia/Kolkata", "dd MMM yyyy, hh:mm a");
    Object.keys(answers).forEach(function (q) { values[q] = answers[q]; });
    values["Full Name"] = data.name || "";
    values["WhatsApp Number"] = data.phone || "";
    values["Current City"] = data.city || "";
    values["Email (Optional)"] = data.email || "";
    values["Lead Status"] = data.leadStatus || "Qualified";

    var row = headers.map(function (h) {
      var v = values[h];
      return v === undefined || v === null ? "" : v;
    });

    var rowNum = sheet.getLastRow() + 1;
    var phoneCol = headers.indexOf("WhatsApp Number");
    if (phoneCol > -1) sheet.getRange(rowNum, phoneCol + 1).setNumberFormat("@"); // keep +91… as text
    sheet.getRange(rowNum, 1, 1, headers.length).setValues([row]);

    return json_({ success: true });
  } catch (error) {
    return json_({ success: false, error: String(error && error.message ? error.message : error) });
  } finally {
    try { lock.releaseLock(); } catch (x) {}
  }
}

/**
 * Makes sure every header in `desired` exists, in order, WITHOUT removing or overwriting any data.
 * Missing headers are inserted as new columns right after the previous desired header.
 */
function ensureHeaders_(sheet, desired) {
  if (sheet.getLastRow() === 0 || sheet.getLastColumn() === 0) {
    sheet.getRange(1, 1, 1, desired.length).setValues([desired]);
    sheet.setFrozenRows(1);
    return;
  }
  for (var i = 0; i < desired.length; i++) {
    var header = desired[i];
    var current = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0].map(String);
    if (current.indexOf(header) !== -1) continue;

    var insertAt; // 1-based column index for the new column
    if (i === 0) {
      insertAt = 1;
    } else {
      var prevIdx = current.indexOf(desired[i - 1]);
      insertAt = prevIdx === -1 ? current.length + 1 : prevIdx + 2;
    }
    if (insertAt > current.length) {
      sheet.getRange(1, current.length + 1).setValue(header);
    } else {
      sheet.insertColumnBefore(insertAt);
      sheet.getRange(1, insertAt).setValue(header);
    }
  }
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
