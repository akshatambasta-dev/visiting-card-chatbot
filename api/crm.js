'use strict';

const { handleCrmAction } = require('../lib/crm');
const { readJsonBody } = require('../lib/mailer');

const MAX_CRM_BODY_BYTES = 32 * 1024;

function sendJson(res, statusCode, payload) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  res.statusCode = statusCode;
  res.end(JSON.stringify(payload));
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    sendJson(res, 405, { ok: false, error: 'Method not allowed.' });
    return;
  }

  const contentType = String((req.headers && req.headers['content-type']) || '').toLowerCase();
  if (!contentType.includes('application/json')) {
    sendJson(res, 415, { ok: false, error: 'Expected application/json content type.' });
    return;
  }

  let body = req.body;
  try {
    if (body === undefined || body === null) {
      body = await readJsonBody(req, MAX_CRM_BODY_BYTES);
    } else if (typeof body === 'string') {
      if (Buffer.byteLength(body, 'utf8') > MAX_CRM_BODY_BYTES) {
        sendJson(res, 413, { ok: false, error: 'Payload too large.' });
        return;
      }
      body = body ? JSON.parse(body) : {};
    } else if (Buffer.isBuffer(body)) {
      if (body.length > MAX_CRM_BODY_BYTES) {
        sendJson(res, 413, { ok: false, error: 'Payload too large.' });
        return;
      }
      body = body.length ? JSON.parse(body.toString('utf8')) : {};
    }
  } catch (err) {
    sendJson(res, (err && err.statusCode) || 400, {
      ok: false,
      error: (err && err.message) || 'Invalid JSON payload.'
    });
    return;
  }

  // Never read admin key from URL query strings
  const headerKey = req.headers ? req.headers['x-crm-admin-key'] : '';
  const result = await handleCrmAction(body, headerKey);
  sendJson(res, result.status, result.payload);
};
