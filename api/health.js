'use strict';

const { getSmtpConfig } = require('../lib/mailer');

function sendJson(res, statusCode, payload) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'no-store');
  res.statusCode = statusCode;
  res.end(JSON.stringify(payload));
}

module.exports = function handler(req, res) {
  if (req.method !== 'GET') {
    sendJson(res, 405, { ok: false, error: 'Method not allowed.' });
    return;
  }

  const cfg = getSmtpConfig();
  sendJson(res, 200, { ok: true, smtpConfigured: cfg.configured });
};
