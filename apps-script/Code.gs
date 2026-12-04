/**
 * ট্যুর ভোট — Google Apps Script backend
 *
 * এই কোড আপনার নিজের Google Sheet-এর ভেতরে চলে (Extensions → Apps Script)।
 * ওয়েবসাইট থেকে আসা ভোট শুধু Sheet-এ লেখা হয়। ওয়েবসাইট শুধু ভোটারদের
 * নামের তালিকা পায় (কে কে ভোট দিয়েছেন)। কে কোন জায়গায় ভোট দিয়েছেন, সেই
 * কলাম কোড কখনো পড়েই না, তাই Sheet-এর মালিক (শুধু আপনি) ছাড়া তা কেউ জানবে না।
 *
 * সেটআপের ধাপ README.md-তে আছে।
 */

// ভোট বন্ধ করতে false করুন, তারপর Deploy → Manage deployments → Edit → New version → Deploy।
var VOTING_OPEN = true;

// ওয়েবসাইটের জায়গার নামের সাথে হুবহু মিলতে হবে।
var DESTINATIONS = ['সিলেট', 'কক্সবাজার', 'সুন্দরবন', 'সেন্ট মার্টিন', 'বান্দরবান'];

var VOTES_SHEET = 'Votes';
var RESULTS_SHEET = 'Results';

/**
 * একবার চালান (Run → setup)। Votes আর Results শিট, গণনার ফর্মুলা আর চার্ট বানিয়ে দেয়।
 * আগের ভোট মুছে না।
 */
function setup() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  getVotesSheet_();

  var results = ss.getSheetByName(RESULTS_SHEET) || ss.insertSheet(RESULTS_SHEET);
  results.clear();
  results.getCharts().forEach(function (chart) { results.removeChart(chart); });

  results.getRange(1, 1, 1, 2).setValues([['ডেস্টিনেশন', 'ভোট']]).setFontWeight('bold');
  DESTINATIONS.forEach(function (name, i) {
    var row = i + 2;
    results.getRange(row, 1).setValue(name);
    results.getRange(row, 2).setFormula('=COUNTIF(' + VOTES_SHEET + '!C:C, A' + row + ')');
  });
  var totalRow = DESTINATIONS.length + 2;
  results.getRange(totalRow, 1).setValue('মোট ভোট').setFontWeight('bold');
  results.getRange(totalRow, 2).setFormula('=SUM(B2:B' + (totalRow - 1) + ')').setFontWeight('bold');
  results.setColumnWidth(1, 160);

  var chart = results.newChart()
    .asBarChart()
    .addRange(results.getRange(1, 1, DESTINATIONS.length + 1, 2))
    .setPosition(1, 4, 0, 0)
    .setOption('title', 'কোন জায়গায় কত ভোট')
    .setOption('legend', { position: 'none' })
    .setOption('colors', ['#0F3B33'])
    .build();
  results.insertChart(chart);

  results.activate();
}

/** ওয়েবসাইট থেকে আসা প্রতিটি ভোট এখানে আসে। */
function doPost(e) {
  if (!VOTING_OPEN) return reply_({ ok: false, error: 'closed' });

  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);
  } catch (err) {
    return reply_({ ok: false, error: 'busy' });
  }

  try {
    var body = JSON.parse((e && e.postData && e.postData.contents) || '{}');

    // Hidden field only bots fill in: pretend success, store nothing.
    if (body.website) return reply_({ ok: true });

    var name = cleanName_(body.name);
    var destination = String(body.destination || '').trim();

    if (name.length < 2 || name.length > 60) return reply_({ ok: false, error: 'name' });
    if (DESTINATIONS.indexOf(destination) === -1) return reply_({ ok: false, error: 'destination' });

    var sheet = getVotesSheet_();
    var key = name.toLowerCase();
    var lastRow = sheet.getLastRow();
    if (lastRow > 1) {
      var keys = sheet.getRange(2, 4, lastRow - 1, 1).getValues();
      for (var i = 0; i < keys.length; i++) {
        if (String(keys[i][0]) === key) return reply_({ ok: false, error: 'duplicate' });
      }
    }

    sheet.appendRow([new Date(), name, destination, key]);
    return reply_({ ok: true });
  } catch (err) {
    console.error(err);
    return reply_({ ok: false, error: 'server' });
  } finally {
    lock.releaseLock();
  }
}

/**
 * ওয়েবসাইটের "যাঁরা ভোট দিয়েছেন" তালিকার জন্য শুধু নামগুলো দেয়।
 * শুধু নামের কলাম (B) পড়া হয়। ডেস্টিনেশনের কলাম (C) এখানে কখনো পড়া হয় না।
 */
function doGet() {
  var sheet = getVotesSheet_();
  var lastRow = sheet.getLastRow();
  var voters = [];
  if (lastRow > 1) {
    voters = sheet.getRange(2, 2, lastRow - 1, 1).getValues()
      .map(function (row) { return String(row[0]).trim(); })
      .filter(function (name) { return name.length > 0; });
  }
  return reply_({ ok: true, total: voters.length, voters: voters });
}

function getVotesSheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(VOTES_SHEET);
  if (!sheet) {
    var sheets = ss.getSheets();
    // A brand-new spreadsheet has one empty tab: reuse it instead of leaving it lying around.
    if (sheets.length === 1 && sheets[0].getLastRow() === 0) {
      sheet = sheets[0].setName(VOTES_SHEET);
    } else {
      sheet = ss.insertSheet(VOTES_SHEET, 0);
    }
  }
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(['সময়', 'নাম', 'ডেস্টিনেশন', 'match-key']);
    sheet.getRange(1, 1, 1, 4).setFontWeight('bold');
    sheet.setFrozenRows(1);
    sheet.setColumnWidth(1, 170);
    sheet.setColumnWidth(2, 220);
    sheet.setColumnWidth(3, 140);
    sheet.hideColumns(4); // lower-cased name used only to catch the same name voting twice
  }
  return sheet;
}

function cleanName_(value) {
  return String(value || '')
    .normalize('NFC')
    // Invisible and direction-changing characters could disguise a name or scramble the public list.
    // ZWNJ/ZWJ (U+200C/U+200D) stay: Bangla spelling needs them.
    .replace(/[\u0000-\u001F\u007F-\u009F\u200B\u200E\u200F\u202A-\u202E\u2060-\u2069\uFEFF]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^[=+\-@]+/, '') // a name must never become a spreadsheet formula
    .trim();
}

function reply_(data) {
  return ContentService
    .createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}
