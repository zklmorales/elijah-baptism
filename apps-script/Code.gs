/**
 * ============================================================================
 * ELIJAH'S BAPTISM — GOOGLE APPS SCRIPT BACKEND
 * ----------------------------------------------------------------------------
 * Paste this file into the Apps Script editor attached to your Google Sheet
 * (Extensions -> Apps Script), then deploy it as a Web App:
 *   Execute as: Me
 *   Who has access: Anyone
 * Full instructions are in README.md.
 *
 * IMPORTANT: keep GIFTS below in sync with js/config.js. The server is the
 * source of truth for reservation limits; the browser is never trusted.
 * ============================================================================
 */

/** Optional: leave blank when the script is bound to your RSVP spreadsheet. */
var SHEET_ID = "";

var RSVP_SHEET = "RSVPs";
var RESERVATION_SHEET = "Reservations";
var MAX_GUESTS = 10; // keep in sync with config.rsvp.maxGuestsPerRsvp

/**
 * Keep this list identical to config.gifts (id, name, and maxReservations).
 * max: null means unlimited reservations (monetary gifts).
 */
var GIFTS = {
  "tape-large": { name: "EQ/Moosegear Tape (Large)", max: null },
  "water-wipes": { name: "EQ Water Wipes", max: null },
  "barrier-cream": { name: "Mustela 123 Vitamin Barrier Cream", max: null },
  "baby-wash": { name: "Cetaphil Baby Wash & Shampoo", max: null },
  "money": { name: "Monetary gifts", max: null }
};

var RSVP_HEADERS = ["Timestamp", "Name", "Attending", "GuestCount", "Message"];
var RESERVATION_HEADERS = ["Timestamp", "GiftId", "GiftName", "GuestName"];

/* ---------------------------------------------------------------------------
   Routes
   --------------------------------------------------------------------------- */

function doGet(e) {
  try {
    var action = (e && e.parameter && e.parameter.action) || "status";
    if (action !== "status") {
      return json({ ok: false, code: "VALIDATION", message: "Unknown action." });
    }
    return json({ ok: true, counts: getCounts() });
  } catch (err) {
    console.error(err);
    return json({ ok: false, code: "SERVER", message: "Could not load availability." });
  }
}

function doPost(e) {
  try {
    if (!e || !e.postData || !e.postData.contents) {
      return json({ ok: false, code: "VALIDATION", message: "No data received." });
    }

    var body;
    try {
      body = JSON.parse(e.postData.contents);
    } catch (parseError) {
      return json({ ok: false, code: "VALIDATION", message: "Could not read the request." });
    }

    if (!body || typeof body !== "object") {
      return json({ ok: false, code: "VALIDATION", message: "Could not read the request." });
    }

    if (body.action === "rsvp") return handleRsvp(body);
    if (body.action === "reserve") return handleReserve(body);

    return json({ ok: false, code: "VALIDATION", message: "Unknown action." });
  } catch (err) {
    console.error(err);
    return json({ ok: false, code: "SERVER", message: "Something went wrong. Please try again." });
  }
}

/* ---------------------------------------------------------------------------
   RSVP
   --------------------------------------------------------------------------- */

function handleRsvp(body) {
  var name = cleanText(body.name, 80);
  if (name.length < 2) {
    return json({ ok: false, code: "VALIDATION", message: "Please enter your full name." });
  }

  var attending = "";
  if (body.attending === "yes") attending = "Yes";
  else if (body.attending === "no") attending = "No";
  if (!attending) {
    return json({ ok: false, code: "VALIDATION", message: "Please choose whether you can join us." });
  }

  var guestCount = "";
  if (attending === "Yes") {
    guestCount = Number(body.guestCount);
    if (!isFinite(guestCount) || Math.floor(guestCount) !== guestCount ||
        guestCount < 1 || guestCount > MAX_GUESTS) {
      return json({
        ok: false,
        code: "VALIDATION",
        message: "Please choose between 1 and " + MAX_GUESTS + " guests."
      });
    }
  }

  var message = cleanText(body.message || "", 500);
  var key = normalizeName(name);

  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);

    var sheet = getSheet(RSVP_SHEET, RSVP_HEADERS);
    var rows = sheet.getDataRange().getValues();

    // Duplicate protection: same name, case and spacing ignored.
    for (var i = 1; i < rows.length; i++) {
      if (normalizeName(rows[i][1]) === key) {
        return json({
          ok: false,
          code: "DUPLICATE_RSVP",
          message: "Your reply has already been received.",
          existing: {
            name: String(rows[i][1]),
            attending: String(rows[i][2]).toLowerCase() === "yes" ? "yes" : "no",
            guestCount: Number(rows[i][3]) || null
          }
        });
      }
    }

    sheet.appendRow([new Date(), name, attending, guestCount, message]);
    return json({ ok: true });
  } catch (err) {
    console.error(err);
    // RSVP does not touch the gift list. If this fails, the usual cause is the
    // spreadsheet binding (SHEET_ID) or a permissions problem, so show it.
    var detail = err && err.message ? " " + err.message : "";
    return json({ ok: false, code: "SERVER", message: "Could not save your reply." + detail });
  } finally {
    try { lock.releaseLock(); } catch (ignored) {}
  }
}

/* ---------------------------------------------------------------------------
   Gift reservations
   --------------------------------------------------------------------------- */

// Reservations are entirely optional: this is only called when a guest chooses
// a gift. RSVP submissions never reach this function or read GIFTS.
function handleReserve(body) {
  var giftId = String(body.giftId || "").trim();
  if (!Object.prototype.hasOwnProperty.call(GIFTS, giftId)) {
    return json({ ok: false, code: "GIFT_UNKNOWN", message: "That gift is no longer listed." });
  }

  var guestName = cleanText(body.guestName, 80);
  if (guestName.length < 2) {
    return json({ ok: false, code: "VALIDATION", message: "Please reply to the invitation first." });
  }

  var gift = GIFTS[giftId];
  var key = normalizeName(guestName);

  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);

    var sheet = getSheet(RESERVATION_SHEET, RESERVATION_HEADERS);
    var rows = sheet.getDataRange().getValues();
    var used = 0;
    var already = false;

    for (var i = 1; i < rows.length; i++) {
      if (String(rows[i][1]) !== giftId) continue;
      used++;
      if (normalizeName(rows[i][3]) === key) already = true;
    }

    if (already) {
      return json({ ok: false, code: "ALREADY_RESERVED", message: "This gift is already reserved by you." });
    }

    // Server-side limit: covers simultaneous claims thanks to the lock.
    if (gift.max !== null && used >= gift.max) {
      return json({
        ok: false,
        code: "GIFT_FULL",
        message: "Someone just claimed the last one, please pick another."
      });
    }

    sheet.appendRow([new Date(), giftId, gift.name, guestName]);
    return json({ ok: true, gift: { id: giftId, name: gift.name } });
  } catch (err) {
    console.error(err);
    return json({ ok: false, code: "SERVER", message: "Could not save your choice. Please try again." });
  } finally {
    try { lock.releaseLock(); } catch (ignored) {}
  }
}

/* ---------------------------------------------------------------------------
   Helpers
   --------------------------------------------------------------------------- */

function getCounts() {
  var sheet = getSheet(RESERVATION_SHEET, RESERVATION_HEADERS);
  var rows = sheet.getDataRange().getValues();
  var counts = {};

  Object.keys(GIFTS).forEach(function (id) { counts[id] = 0; });
  for (var i = 1; i < rows.length; i++) {
    var id = String(rows[i][1]);
    if (Object.prototype.hasOwnProperty.call(counts, id)) counts[id]++;
  }
  return counts;
}

function getSheet(name, headers) {
  var spreadsheet = SHEET_ID
    ? SpreadsheetApp.openById(SHEET_ID)
    : SpreadsheetApp.getActiveSpreadsheet();

  if (!spreadsheet) {
    throw new Error(
      "No spreadsheet found. Create this script from your Sheet via Extensions > Apps Script, " +
      "or set SHEET_ID at the top of Code.gs."
    );
  }

  var sheet = spreadsheet.getSheetByName(name);
  if (!sheet) sheet = spreadsheet.insertSheet(name);

  // Add headers to a new or still-empty tab. This also makes sure the RSVP
  // tab is usable even if it was created by hand before the first reply.
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(headers);
    sheet.getRange(1, 1, 1, headers.length).setFontWeight("bold");
    sheet.setFrozenRows(1);
    sheet.setColumnWidths(1, headers.length, 160);
  }
  return sheet;
}

/**
 * Trim, collapse whitespace, length-limit, and neutralise spreadsheet formula
 * injection (values starting with = + - @ can execute in Sheets).
 */
function cleanText(value, maxLength) {
  var text = String(value == null ? "" : value).replace(/\s+/g, " ").trim().slice(0, maxLength);
  if (/^[=+\-@]/.test(text)) text = "'" + text;
  return text;
}

function normalizeName(value) {
  return String(value == null ? "" : value).replace(/\s+/g, " ").trim().toLowerCase();
}

function json(payload) {
  return ContentService
    .createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}

/**
 * Optional: run once from the Apps Script editor to create both tabs before
 * the first guest arrives. The web app also creates them automatically.
 */
function setup() {
  getSheet(RSVP_SHEET, RSVP_HEADERS);
  getSheet(RESERVATION_SHEET, RESERVATION_HEADERS);
}
