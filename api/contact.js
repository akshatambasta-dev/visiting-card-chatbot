'use strict';

const {
  MAX_BODY_BYTES,
  getClientIp,
  readJsonBody,
  processContactRequest
} = require('../lib/mailer');

function sendJson(res, statusCode, payload) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'no-store');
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
      body = await readJsonBody(req);
    } else if (typeof body === 'string') {
      if (Buffer.byteLength(body, 'utf8') > MAX_BODY_BYTES) {
        sendJson(res, 413, { ok: false, error: 'Payload too large.' });
        return;
      }
      body = body ? JSON.parse(body) : {};
    } else if (Buffer.isBuffer(body)) {
      if (body.length > MAX_BODY_BYTES) {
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

  const result = await processContactRequest(body, getClientIp(req));
  sendJson(res, result.status, result.payload);
};
