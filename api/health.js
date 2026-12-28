'use strict';

const { getSmtpConfig } = require('../lib/mailer');
const { getCrmConfig } = require('../lib/crm');

function sendJson(res, statusCode, payload) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  res.statusCode = statusCode;
  res.end(JSON.stringify(payload));
}

module.exports = function handler(req, res) {
  if (req.method !== 'GET') {
    sendJson(res, 405, { ok: false, error: 'Method not allowed.' });
    return;
  }

  const smtpCfg = getSmtpConfig();
  const crmCfg = getCrmConfig();
  sendJson(res, 200, {
    ok: true,
    smtpConfigured: smtpCfg.configured,
    crmConfigured: crmCfg.configured
  });
};
