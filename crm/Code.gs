/**
 * Buddhi CRM — Google Apps Script Backend
 *
 * Tabs auto-created by setupCrmSheets():
 *   - Leads
 *   - Activities
 *   - Events
 *
 * Script Properties required:
 *   - ADMIN_KEY: strong random passcode matching Vercel CRM_ADMIN_KEY
 */

var LEAD_HEADERS = [
  'ref_code',
  'created_at',
  'updated_at',
  'name',
  'company',
  'email',
  'phone',
  'pillar',
  'priority',
  'stage',
  'fee_status',
  'assignee',
  'follow_up_date',
  'source',
  'challenge',
  'notes',
  'chat_summary'
];

var ACTIVITY_HEADERS = [
  'id',
  'ref_code',
  'created_at',
  'type',
  'actor',
  'note'
];

var EVENT_HEADERS = [
  'id',
  'created_at',
  'event_type',
  'detail'
];

var VALID_STAGES = ['New', 'Contacted', 'Session Booked', 'Proposal', 'Won / Closed'];
var VALID_FEE_STATUSES = ['Pending', 'Paid ₹501', 'Waived', 'N/A'];
var VALID_PRIORITIES = ['high', 'medium', 'low'];
var VALID_PILLARS = ['finance', 'marketing', 'solar', 'it_ai', 'mentoring', 'careers', 'book', 'general'];

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('Buddhi CRM')
    .addItem('Setup / Initialize Tabs', 'setupCrmSheets')
    .addToUi();
}

function setupCrmSheets() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  initSheet_(ss, 'Leads', LEAD_HEADERS, '#1C1917', '#FAF8F3');
  initSheet_(ss, 'Activities', ACTIVITY_HEADERS, '#2E2A26', '#FAF8F3');
  initSheet_(ss, 'Events', EVENT_HEADERS, '#575049', '#FAF8F3');
  SpreadsheetApp.getUi().alert('Buddhi CRM tabs initialized successfully.');
}

function initSheet_(ss, name, headers, bgHex, fgHex) {
  var sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
  }
  sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
  var headerRange = sheet.getRange(1, 1, 1, headers.length);
  headerRange
    .setBackground(bgHex)
    .setFontColor(fgHex)
    .setFontWeight('bold')
    .setVerticalAlignment('middle');
  sheet.setFrozenRows(1);
  sheet.setRowHeight(1, 32);

  if (sheet.getFilter()) {
    sheet.getFilter().remove();
  }
  sheet.getRange(1, 1, Math.max(sheet.getLastRow(), 1), headers.length).createFilter();

  // Keep phone/ref columns plain text so +91... is never parsed as a formula
  if (name === 'Leads') {
    sheet.getRange('A:A').setNumberFormat('@');
    sheet.getRange('G:G').setNumberFormat('@');
    sheet.getRange('M:M').setNumberFormat('@');
  }
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);
  } catch (err) {
    return jsonResponse_({ ok: false, status: 503, error: 'CRM busy. Please retry.' });
  }

  try {
    var raw = e && e.postData && e.postData.contents ? e.postData.contents : '{}';
    var body = JSON.parse(raw);

    var expectedKey = PropertiesService.getScriptProperties().getProperty('ADMIN_KEY') || '';
    var providedKey = String(body.adminKey || '');
    if (!expectedKey || !constantTimeEquals_(providedKey, expectedKey)) {
      return jsonResponse_({ ok: false, status: 401, code: 'UNAUTHORIZED', error: 'Invalid admin key.' });
    }

    var action = String(body.action || '');
    var ss = SpreadsheetApp.getActiveSpreadsheet();

    if (action === 'verify') {
      return jsonResponse_({ ok: true });
    }

    if (action === 'list') {
      var leads = readRowsAsObjects_(ss.getSheetByName('Leads'), LEAD_HEADERS);
      var activities = readRowsAsObjects_(ss.getSheetByName('Activities'), ACTIVITY_HEADERS);
      leads.sort(function (a, b) { return String(b.created_at || '').localeCompare(String(a.created_at || '')); });
      activities.sort(function (a, b) { return String(b.created_at || '').localeCompare(String(a.created_at || '')); });
      return jsonResponse_({ ok: true, leads: leads, activities: activities });
    }

    if (action === 'createLead') {
      var leadsSheet = ensureSheet_(ss, 'Leads', LEAD_HEADERS);
      var actSheet = ensureSheet_(ss, 'Activities', ACTIVITY_HEADERS);
      var evtSheet = ensureSheet_(ss, 'Events', EVENT_HEADERS);
      var now = new Date().toISOString();
      var rawLead = body.lead || {};
      var refCode = String(rawLead.ref_code || ('BJ-' + Math.floor(1000 + Math.random() * 9000)));
      var lead = {
        ref_code: refCode,
        created_at: String(rawLead.created_at || now),
        updated_at: now,
        name: String(rawLead.name || '').slice(0, 100),
        company: String(rawLead.company || '').slice(0, 120),
        email: String(rawLead.email || '').slice(0, 150),
        phone: String(rawLead.phone || '').slice(0, 24),
        pillar: VALID_PILLARS.indexOf(rawLead.pillar) >= 0 ? rawLead.pillar : 'general',
        priority: VALID_PRIORITIES.indexOf(rawLead.priority) >= 0 ? rawLead.priority : 'medium',
        stage: VALID_STAGES.indexOf(rawLead.stage) >= 0 ? rawLead.stage : 'New',
        fee_status: VALID_FEE_STATUSES.indexOf(rawLead.fee_status) >= 0 ? rawLead.fee_status : 'Pending',
        assignee: String(rawLead.assignee || 'Deepak Jain').slice(0, 80),
        follow_up_date: String(rawLead.follow_up_date || '').slice(0, 20),
        source: String(rawLead.source || 'contact-form').slice(0, 40),
        challenge: String(rawLead.challenge || '').slice(0, 1500),
        notes: String(rawLead.notes || '').slice(0, 2000),
        chat_summary: String(rawLead.chat_summary || '').slice(0, 3000)
      };

      leadsSheet.appendRow(LEAD_HEADERS.map(function (h) { return escapeFormula_(lead[h]); }));

      var activity = {
        id: 'act_' + Utilities.getUuid().slice(0, 12),
        ref_code: refCode,
        created_at: now,
        type: 'created',
        actor: lead.source === 'admin-dashboard' ? 'Admin' : 'System',
        note: 'Lead captured via ' + lead.source + ' (' + lead.pillar + ', ' + lead.priority + ' priority).'
      };
      actSheet.appendRow(ACTIVITY_HEADERS.map(function (h) { return escapeFormula_(activity[h]); }));
      evtSheet.appendRow(['evt_' + Utilities.getUuid().slice(0, 10), now, 'lead_created', escapeFormula_(refCode + ' ' + lead.source)]);

      return jsonResponse_({ ok: true, lead: lead, activity: activity });
    }

    if (action === 'updateLead') {
      var uSheet = ensureSheet_(ss, 'Leads', LEAD_HEADERS);
      var uActSheet = ensureSheet_(ss, 'Activities', ACTIVITY_HEADERS);
      var targetRef = String(body.ref_code || '');
      var updates = body.updates || {};
      var found = findRowByRef_(uSheet, targetRef);
      if (!found) {
        return jsonResponse_({ ok: false, status: 404, error: 'Lead ' + targetRef + ' not found.' });
      }

      var current = rowToObject_(found.values, LEAD_HEADERS);
      var changes = [];
      var nowU = new Date().toISOString();

      if (updates.stage && VALID_STAGES.indexOf(updates.stage) >= 0 && updates.stage !== current.stage) {
        changes.push('Stage: ' + current.stage + ' -> ' + updates.stage);
        current.stage = updates.stage;
      }
      if (updates.fee_status && VALID_FEE_STATUSES.indexOf(updates.fee_status) >= 0 && updates.fee_status !== current.fee_status) {
        changes.push('Fee status: ' + current.fee_status + ' -> ' + updates.fee_status);
        current.fee_status = updates.fee_status;
      }
      if (updates.priority && VALID_PRIORITIES.indexOf(updates.priority) >= 0 && updates.priority !== current.priority) {
        changes.push('Priority: ' + current.priority + ' -> ' + updates.priority);
        current.priority = updates.priority;
      }
      if (updates.pillar && VALID_PILLARS.indexOf(updates.pillar) >= 0 && updates.pillar !== current.pillar) {
        changes.push('Pillar: ' + current.pillar + ' -> ' + updates.pillar);
        current.pillar = updates.pillar;
      }
      if (updates.assignee !== undefined && String(updates.assignee) !== String(current.assignee)) {
        changes.push('Assignee: ' + (current.assignee || 'Unassigned') + ' -> ' + (updates.assignee || 'Unassigned'));
        current.assignee = String(updates.assignee).slice(0, 80);
      }
      if (updates.follow_up_date !== undefined && String(updates.follow_up_date) !== String(current.follow_up_date)) {
        changes.push('Follow-up date: ' + (current.follow_up_date || 'none') + ' -> ' + (updates.follow_up_date || 'none'));
        current.follow_up_date = String(updates.follow_up_date).slice(0, 20);
      }
      if (updates.notes !== undefined) {
        current.notes = String(updates.notes).slice(0, 2000);
      }
      if (updates.company !== undefined) {
        current.company = String(updates.company).slice(0, 120);
      }
      current.updated_at = nowU;

      uSheet.getRange(found.rowIndex, 1, 1, LEAD_HEADERS.length).setValues([
        LEAD_HEADERS.map(function (h) { return escapeFormula_(current[h]); })
      ]);

      var uActivity = null;
      if (changes.length > 0) {
        uActivity = {
          id: 'act_' + Utilities.getUuid().slice(0, 12),
          ref_code: targetRef,
          created_at: nowU,
          type: 'status',
          actor: 'Admin',
          note: changes.join(' · ')
        };
        uActSheet.appendRow(ACTIVITY_HEADERS.map(function (h) { return escapeFormula_(uActivity[h]); }));
      }

      return jsonResponse_({ ok: true, lead: current, activity: uActivity });
    }

    if (action === 'addActivity') {
      var aSheet = ensureSheet_(ss, 'Activities', ACTIVITY_HEADERS);
      var aRef = String(body.ref_code || '');
      var aNote = String(body.note || '').slice(0, 1500);
      if (!aRef || !aNote) {
        return jsonResponse_({ ok: false, status: 400, error: 'Lead reference and note are required.' });
      }
      var act = {
        id: 'act_' + Utilities.getUuid().slice(0, 12),
        ref_code: aRef,
        created_at: new Date().toISOString(),
        type: String(body.type || 'note').slice(0, 30),
        actor: String(body.actor || 'Admin').slice(0, 60),
        note: aNote
      };
      aSheet.appendRow(ACTIVITY_HEADERS.map(function (h) { return escapeFormula_(act[h]); }));
      return jsonResponse_({ ok: true, activity: act });
    }

    if (action === 'deleteLead') {
      var dSheet = ensureSheet_(ss, 'Leads', LEAD_HEADERS);
      var dActSheet = ensureSheet_(ss, 'Activities', ACTIVITY_HEADERS);
      var dRef = String(body.ref_code || '');
      var dFound = findRowByRef_(dSheet, dRef);
      if (!dFound) {
        return jsonResponse_({ ok: false, status: 404, error: 'Lead ' + dRef + ' not found.' });
      }
      dSheet.deleteRow(dFound.rowIndex);

      var aData = dActSheet.getDataRange().getValues();
      for (var i = aData.length - 1; i >= 1; i--) {
        if (String(aData[i][1]) === dRef) {
          dActSheet.deleteRow(i + 1);
        }
      }
      return jsonResponse_({ ok: true, deleted: dRef });
    }

    return jsonResponse_({ ok: false, status: 400, error: 'Unsupported action.' });
  } catch (err) {
    return jsonResponse_({ ok: false, status: 500, error: 'Apps Script error: ' + (err && err.message ? err.message : 'unknown') });
  } finally {
    lock.releaseLock();
  }
}

function ensureSheet_(ss, name, headers) {
  var sheet = ss.getSheetByName(name);
  if (!sheet) {
    initSheet_(ss, name, headers, '#1C1917', '#FAF8F3');
    sheet = ss.getSheetByName(name);
  }
  return sheet;
}

function readRowsAsObjects_(sheet, headers) {
  if (!sheet) return [];
  var values = sheet.getDataRange().getValues();
  if (values.length <= 1) return [];
  var out = [];
  for (var i = 1; i < values.length; i++) {
    var row = values[i];
    if (String(row[0] || '') === '') continue;
    out.push(rowToObject_(row, headers));
  }
  return out;
}

function rowToObject_(row, headers) {
  var obj = {};
  for (var j = 0; j < headers.length; j++) {
    var v = row[j];
    obj[headers[j]] = v === null || v === undefined ? '' : String(v);
  }
  return obj;
}

function findRowByRef_(sheet, refCode) {
  var values = sheet.getDataRange().getValues();
  for (var i = 1; i < values.length; i++) {
    if (String(values[i][0]) === refCode) {
      return { rowIndex: i + 1, values: values[i] };
    }
  }
  return null;
}

function escapeFormula_(value) {
  var str = String(value === null || value === undefined ? '' : value);
  if (str.length > 0 && /^[=+\-@\t\r]/.test(str)) {
    return "'" + str;
  }
  return str;
}

function constantTimeEquals_(a, b) {
  if (a.length !== b.length) return false;
  var diff = 0;
  for (var i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

function jsonResponse_(payload) {
  return ContentService
    .createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}
