'use strict';

const crypto = require('crypto');

const STAGES = ['New', 'Contacted', 'Session Booked', 'Proposal', 'Won / Closed'];
const FEE_STATUSES = ['Pending', 'Paid ₹501', 'Waived', 'N/A'];
const PRIORITIES = ['high', 'medium', 'low'];
const PILLARS = ['finance', 'marketing', 'solar', 'it_ai', 'mentoring', 'careers', 'book', 'general'];
const ALLOWED_ACTIONS = new Set(['verify', 'list', 'createLead', 'updateLead', 'addActivity', 'deleteLead']);
const WEBHOOK_TIMEOUT_MS = 12000;

// In-memory store used strictly when CRM_TEST_MODE=memory
const memoryStore = {
  leads: [],
  activities: [],
  events: []
};

function resetMemoryStore() {
  memoryStore.leads = [];
  memoryStore.activities = [];
  memoryStore.events = [];
}

function getCrmConfig() {
  const webhookUrl = (process.env.SHEETS_WEBHOOK_URL || '').trim();
  const adminKey = (process.env.CRM_ADMIN_KEY || '').trim();
  const testMode = (process.env.CRM_TEST_MODE || '').trim().toLowerCase() === 'memory';

  return {
    webhookUrl,
    adminKey,
    testMode,
    configured: testMode || Boolean(webhookUrl && adminKey)
  };
}

function generateRefCode() {
  return `BJ-${crypto.randomInt(1000, 10000)}`;
}

function inferPillar(text) {
  const q = String(text || '').toLowerCase();
  if (/\b(solar|agrivoltaic|agrivoltaics|mw|power\s*plant|renewable|energy|panel|captive)\b/.test(q)) {
    return 'solar';
  }
  if (/\b(debt|loan|npa|emi|cash\s*flow|cashflow|working\s*capital|margin|financ|restructur|pricing|bank|capital)\b/.test(q)) {
    return 'finance';
  }
  if (/\b(film|movie|tanuj|placement|brand|marketing|sales|leads|position|visibility|fundraising|funding)\b/.test(q)) {
    return 'marketing';
  }
  if (/\b(it|ai|software|automation|website|app|tech|system|architecture|digital)\b/.test(q)) {
    return 'it_ai';
  }
  if (/\b(gen\s*z|cohort|mentor|mentoring|student|webinar|podcast|masterclass)\b/.test(q)) {
    return 'mentoring';
  }
  if (/\b(intern|internship|job|career|expert|collaborat|partner|hiring|resume)\b/.test(q)) {
    return 'careers';
  }
  if (/\b(book|breaking\s*walls|legacy|author|publish|copy)\b/.test(q)) {
    return 'book';
  }
  return 'general';
}

function inferPriority(text, source, pillar) {
  const q = String(text || '').toLowerCase();
  if (/\b(urgent|asap|immediate|npa|default|8\s*mw|crore|lakh|501|ready\s*to\s*book)\b/.test(q)) {
    return 'high';
  }
  if (source === 'buddhi-chatbot' && (pillar === 'finance' || pillar === 'solar' || pillar === 'marketing')) {
    return 'high';
  }
  if (pillar === 'careers' || pillar === 'book' || pillar === 'mentoring') {
    return 'low';
  }
  return 'medium';
}

function sha256Digest(value) {
  return crypto.createHash('sha256').update(String(value || ''), 'utf8').digest();
}

function verifyAdminKey(provided, expected) {
  if (!expected || typeof provided !== 'string' || !provided.length) {
    return false;
  }
  const a = sha256Digest(provided);
  const b = sha256Digest(expected);
  return crypto.timingSafeEqual(a, b);
}

function cleanText(value, maxLen) {
  return String(value == null ? '' : value).replace(/\r\n/g, '\n').trim().slice(0, maxLen);
}

function cleanSingleLine(value, maxLen) {
  return String(value == null ? '' : value).replace(/[\r\n]+/g, ' ').trim().slice(0, maxLen);
}

function normalizeLeadRecord(raw) {
  const now = new Date().toISOString();
  const challenge = cleanText(raw.challenge || raw.message || '', 1500);
  const source = cleanSingleLine(raw.source || 'contact-form', 40) || 'contact-form';
  const pillar = PILLARS.includes(raw.pillar) ? raw.pillar : inferPillar(`${challenge} ${raw.company || ''}`);
  const priority = PRIORITIES.includes(raw.priority) ? raw.priority : inferPriority(challenge, source, pillar);
  const stage = STAGES.includes(raw.stage) ? raw.stage : 'New';
  const feeStatus = FEE_STATUSES.includes(raw.fee_status) ? raw.fee_status : 'Pending';

  return {
    ref_code: cleanSingleLine(raw.ref_code || raw.refCode || generateRefCode(), 24),
    created_at: cleanSingleLine(raw.created_at || now, 40),
    updated_at: now,
    name: cleanSingleLine(raw.name || '', 100),
    company: cleanSingleLine(raw.company || '', 120),
    email: cleanSingleLine(raw.email || '', 150),
    phone: cleanSingleLine(raw.phone || '', 24),
    pillar,
    priority,
    stage,
    fee_status: feeStatus,
    assignee: cleanSingleLine(raw.assignee || 'Deepak Jain', 80),
    follow_up_date: cleanSingleLine(raw.follow_up_date || '', 20),
    source,
    challenge,
    notes: cleanText(raw.notes || '', 2000),
    chat_summary: cleanText(raw.chat_summary || raw.chatSummary || '', 3000)
  };
}

function handleMemoryAction(action, payload) {
  const now = new Date().toISOString();

  if (action === 'verify') {
    return { ok: true, mode: 'memory' };
  }

  if (action === 'list') {
    const leads = [...memoryStore.leads].sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''));
    const activities = [...memoryStore.activities].sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''));
    return { ok: true, leads, activities };
  }

  if (action === 'createLead') {
    const lead = normalizeLeadRecord(payload.lead || payload);
    memoryStore.leads.push(lead);
    const activity = {
      id: `act_${crypto.randomBytes(6).toString('hex')}`,
      ref_code: lead.ref_code,
      created_at: now,
      type: 'created',
      actor: lead.source === 'admin-dashboard' ? 'Admin' : 'System',
      note: `Lead captured via ${lead.source} (${lead.pillar}, ${lead.priority} priority).`
    };
    memoryStore.activities.push(activity);
    return { ok: true, lead, activity };
  }

  if (action === 'updateLead') {
    const refCode = cleanSingleLine(payload.ref_code || payload.refCode || '', 24);
    const updates = payload.updates || {};
    const lead = memoryStore.leads.find((item) => item.ref_code === refCode);
    if (!lead) {
      return { ok: false, status: 404, error: `Lead ${refCode} not found.` };
    }

    const trackedChanges = [];
    if (updates.stage !== undefined && STAGES.includes(updates.stage) && updates.stage !== lead.stage) {
      trackedChanges.push(`Stage: ${lead.stage} -> ${updates.stage}`);
      lead.stage = updates.stage;
    }
    if (updates.fee_status !== undefined && FEE_STATUSES.includes(updates.fee_status) && updates.fee_status !== lead.fee_status) {
      trackedChanges.push(`Fee status: ${lead.fee_status} -> ${updates.fee_status}`);
      lead.fee_status = updates.fee_status;
    }
    if (updates.priority !== undefined && PRIORITIES.includes(updates.priority) && updates.priority !== lead.priority) {
      trackedChanges.push(`Priority: ${lead.priority} -> ${updates.priority}`);
      lead.priority = updates.priority;
    }
    if (updates.pillar !== undefined && PILLARS.includes(updates.pillar) && updates.pillar !== lead.pillar) {
      trackedChanges.push(`Pillar: ${lead.pillar} -> ${updates.pillar}`);
      lead.pillar = updates.pillar;
    }
    if (updates.assignee !== undefined) {
      const next = cleanSingleLine(updates.assignee, 80);
      if (next !== lead.assignee) {
        trackedChanges.push(`Assignee: ${lead.assignee || 'Unassigned'} -> ${next || 'Unassigned'}`);
        lead.assignee = next;
      }
    }
    if (updates.follow_up_date !== undefined) {
      const next = cleanSingleLine(updates.follow_up_date, 20);
      if (next !== lead.follow_up_date) {
        trackedChanges.push(`Follow-up date: ${lead.follow_up_date || 'none'} -> ${next || 'none'}`);
        lead.follow_up_date = next;
      }
    }
    if (updates.notes !== undefined) {
      lead.notes = cleanText(updates.notes, 2000);
    }
    if (updates.company !== undefined) {
      lead.company = cleanSingleLine(updates.company, 120);
    }
    lead.updated_at = now;

    let activity = null;
    if (trackedChanges.length > 0) {
      activity = {
        id: `act_${crypto.randomBytes(6).toString('hex')}`,
        ref_code: lead.ref_code,
        created_at: now,
        type: 'status',
        actor: 'Admin',
        note: trackedChanges.join(' · ')
      };
      memoryStore.activities.push(activity);
    }

    return { ok: true, lead, activity };
  }

  if (action === 'addActivity') {
    const refCode = cleanSingleLine(payload.ref_code || payload.refCode || '', 24);
    const note = cleanText(payload.note || '', 1500);
    if (!refCode || !note) {
      return { ok: false, status: 400, error: 'Lead reference and note are required.' };
    }
    const lead = memoryStore.leads.find((item) => item.ref_code === refCode);
    if (!lead) {
      return { ok: false, status: 404, error: `Lead ${refCode} not found.` };
    }
    const activity = {
      id: `act_${crypto.randomBytes(6).toString('hex')}`,
      ref_code: refCode,
      created_at: now,
      type: cleanSingleLine(payload.type || 'note', 30) || 'note',
      actor: cleanSingleLine(payload.actor || 'Admin', 60) || 'Admin',
      note
    };
    memoryStore.activities.push(activity);
    lead.updated_at = now;
    return { ok: true, activity };
  }

  if (action === 'deleteLead') {
    const refCode = cleanSingleLine(payload.ref_code || payload.refCode || '', 24);
    const idx = memoryStore.leads.findIndex((item) => item.ref_code === refCode);
    if (idx === -1) {
      return { ok: false, status: 404, error: `Lead ${refCode} not found.` };
    }
    memoryStore.leads.splice(idx, 1);
    memoryStore.activities = memoryStore.activities.filter((item) => item.ref_code !== refCode);
    return { ok: true, deleted: refCode };
  }

  return { ok: false, status: 400, error: 'Unsupported CRM action.' };
}

async function callSheetsWebhook(action, payload = {}) {
  const cfg = getCrmConfig();
  if (!cfg.configured) {
    return {
      ok: false,
      status: 503,
      code: 'CRM_NOT_CONFIGURED',
      error: 'Google Sheets CRM is not configured on the server yet.'
    };
  }

  if (cfg.testMode) {
    return handleMemoryAction(action, payload);
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), WEBHOOK_TIMEOUT_MS);

  try {
    const response = await fetch(cfg.webhookUrl, {
      method: 'POST',
      redirect: 'follow',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        action,
        adminKey: cfg.adminKey,
        ...payload
      }),
      signal: controller.signal
    });

    const rawText = await response.text();
    let parsed;
    try {
      parsed = rawText ? JSON.parse(rawText) : {};
    } catch {
      console.error('[CRM_WEBHOOK_BAD_JSON]', response.status);
      return {
        ok: false,
        status: 502,
        code: 'CRM_BAD_RESPONSE',
        error: 'Google Sheets webhook returned an unexpected response.'
      };
    }

    if (!response.ok || parsed.ok === false) {
      return {
        ok: false,
        status: parsed.status || (response.status >= 400 ? response.status : 502),
        code: parsed.code || 'CRM_ERROR',
        error: parsed.error || 'CRM request failed.'
      };
    }

    return parsed;
  } catch (err) {
    console.error('[CRM_WEBHOOK_ERROR]', err && err.name === 'AbortError' ? 'timeout' : (err && err.message) || 'Unknown error');
    return {
      ok: false,
      status: 502,
      code: 'CRM_UNREACHABLE',
      error: 'Could not reach Google Sheets right now. Please try again.'
    };
  } finally {
    clearTimeout(timer);
  }
}

async function saveLeadToCrm(leadInput) {
  const lead = normalizeLeadRecord(leadInput);
  return callSheetsWebhook('createLead', { lead });
}

async function handleCrmAction(body, headerKey) {
  const cfg = getCrmConfig();
  if (!cfg.configured) {
    return {
      status: 503,
      payload: {
        ok: false,
        code: 'CRM_NOT_CONFIGURED',
        error: 'Set SHEETS_WEBHOOK_URL and CRM_ADMIN_KEY in environment variables to enable the CRM.'
      }
    };
  }

  const providedKey = typeof headerKey === 'string' && headerKey.trim()
    ? headerKey.trim()
    : (body && typeof body.adminKey === 'string' ? body.adminKey.trim() : '');

  if (cfg.testMode) {
    const expected = cfg.adminKey || 'test-crm-key';
    if (!verifyAdminKey(providedKey, expected)) {
      return {
        status: 401,
        payload: { ok: false, code: 'UNAUTHORIZED', error: 'Invalid admin passcode.' }
      };
    }
  } else if (!verifyAdminKey(providedKey, cfg.adminKey)) {
    return {
      status: 401,
      payload: { ok: false, code: 'UNAUTHORIZED', error: 'Invalid admin passcode.' }
    };
  }

  const action = body && typeof body.action === 'string' ? body.action.trim() : '';
  if (!ALLOWED_ACTIONS.has(action)) {
    return {
      status: 400,
      payload: { ok: false, error: 'Invalid CRM action.' }
    };
  }

  if (action === 'createLead') {
    const raw = (body && body.lead) || body || {};
    const name = cleanSingleLine(raw.name || '', 100);
    const challenge = cleanText(raw.challenge || '', 1500);
    if (name.length < 2) {
      return { status: 400, payload: { ok: false, error: 'Lead name is required.' } };
    }
    if (!raw.email && !raw.phone) {
      return { status: 400, payload: { ok: false, error: 'Provide an email or phone number.' } };
    }
    if (challenge.length < 2) {
      return { status: 400, payload: { ok: false, error: 'Provide a short challenge or note.' } };
    }
    const lead = normalizeLeadRecord({ ...raw, source: raw.source || 'admin-dashboard' });
    const result = await callSheetsWebhook('createLead', { lead });
    return { status: result.ok ? 200 : (result.status || 502), payload: result };
  }

  if (action === 'updateLead') {
    const refCode = cleanSingleLine((body && (body.ref_code || body.refCode)) || '', 24);
    if (!refCode) {
      return { status: 400, payload: { ok: false, error: 'Lead reference code is required.' } };
    }
    const result = await callSheetsWebhook('updateLead', {
      ref_code: refCode,
      updates: (body && body.updates) || {}
    });
    return { status: result.ok ? 200 : (result.status || 502), payload: result };
  }

  if (action === 'addActivity') {
    const refCode = cleanSingleLine((body && (body.ref_code || body.refCode)) || '', 24);
    const note = cleanText((body && body.note) || '', 1500);
    if (!refCode || !note) {
      return { status: 400, payload: { ok: false, error: 'Lead reference code and note are required.' } };
    }
    const result = await callSheetsWebhook('addActivity', {
      ref_code: refCode,
      note,
      type: cleanSingleLine((body && body.type) || 'note', 30) || 'note',
      actor: cleanSingleLine((body && body.actor) || 'Admin', 60) || 'Admin'
    });
    return { status: result.ok ? 200 : (result.status || 502), payload: result };
  }

  if (action === 'deleteLead') {
    const refCode = cleanSingleLine((body && (body.ref_code || body.refCode)) || '', 24);
    if (!refCode) {
      return { status: 400, payload: { ok: false, error: 'Lead reference code is required.' } };
    }
    const result = await callSheetsWebhook('deleteLead', { ref_code: refCode });
    return { status: result.ok ? 200 : (result.status || 502), payload: result };
  }

  const result = await callSheetsWebhook(action, {});
  return { status: result.ok ? 200 : (result.status || 502), payload: result };
}

module.exports = {
  STAGES,
  FEE_STATUSES,
  PRIORITIES,
  PILLARS,
  getCrmConfig,
  generateRefCode,
  inferPillar,
  inferPriority,
  verifyAdminKey,
  normalizeLeadRecord,
  callSheetsWebhook,
  saveLeadToCrm,
  handleCrmAction,
  resetMemoryStore
};
