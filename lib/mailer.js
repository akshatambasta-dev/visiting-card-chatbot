'use strict';

const nodemailer = require('nodemailer');

const MAX_BODY_BYTES = 16 * 1024;
const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;
const RATE_LIMIT_MAX = 5;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const rateBuckets = new Map();

function getSmtpConfig() {
  const host = (process.env.SMTP_HOST || '').trim();
  const port = Number(process.env.SMTP_PORT || 465);
  const user = (process.env.SMTP_USER || '').trim();
  const pass = (process.env.SMTP_PASS || '').trim();
  const secureEnv = (process.env.SMTP_SECURE || '').trim().toLowerCase();
  const secure = secureEnv === 'true' || (secureEnv !== 'false' && port === 465);
  const from = (process.env.MAIL_FROM || user).trim();
  const to = (process.env.MAIL_TO || 'ceo4wisdom@gmail.com').trim();
  const testMode = (process.env.SMTP_TEST_MODE || '').trim().toLowerCase() === 'json';

  return {
    host,
    port,
    user,
    pass,
    secure,
    from,
    to,
    testMode,
    configured: testMode || Boolean(host && user && pass)
  };
}

function createTransporter(cfg) {
  if (cfg.testMode) {
    return nodemailer.createTransport({ jsonTransport: true });
  }
  return nodemailer.createTransport({
    host: cfg.host,
    port: cfg.port,
    secure: cfg.secure,
    auth: {
      user: cfg.user,
      pass: cfg.pass
    },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000
  });
}

function escapeHtml(value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function stripHeaderBreaks(value) {
  return String(value || '').replace(/[\r\n]+/g, ' ').trim();
}

function getClientIp(req) {
  const forwarded = req.headers && req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim();
  }
  return (req.socket && req.socket.remoteAddress) || 'unknown';
}

function checkRateLimit(ip) {
  const now = Date.now();
  // Clean expired buckets opportunistically (serverless-safe, no timers)
  if (rateBuckets.size > 200) {
    for (const [key, value] of rateBuckets.entries()) {
      if (now > value.resetAt) rateBuckets.delete(key);
    }
  }
  const entry = rateBuckets.get(ip);
  if (!entry || now > entry.resetAt) {
    rateBuckets.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return true;
  }
  if (entry.count >= RATE_LIMIT_MAX) {
    return false;
  }
  entry.count += 1;
  return true;
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;

    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > MAX_BODY_BYTES) {
        const err = new Error('Payload too large.');
        err.statusCode = 413;
        reject(err);
        if (typeof req.destroy === 'function') req.destroy();
        return;
      }
      chunks.push(chunk);
    });

    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8');
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        const err = new Error('Invalid JSON payload.');
        err.statusCode = 400;
        reject(err);
      }
    });

    req.on('error', reject);
  });
}

function validateContactPayload(body) {
  if (!body || typeof body !== 'object') {
    return { ok: false, error: 'Invalid request body.' };
  }

  // Honeypot: silently pretend success if a bot filled it
  if (typeof body.website === 'string' && body.website.trim().length > 0) {
    return { ok: true, honeypot: true };
  }

  const name = stripHeaderBreaks(body.name || '');
  const email = stripHeaderBreaks(body.email || '');
  const phone = stripHeaderBreaks(body.phone || '');
  const challenge = String(body.challenge || body.message || '').trim();
  const source = stripHeaderBreaks(body.source || 'contact-form').slice(0, 40);

  if (name.length < 2 || name.length > 100) {
    return { ok: false, field: 'name', error: 'Enter your name (2 to 100 characters).' };
  }

  if (!email && !phone) {
    return { ok: false, field: 'contact', error: 'Enter either an email address or a phone number.' };
  }

  if (email && (email.length > 150 || !EMAIL_RE.test(email))) {
    return { ok: false, field: 'email', error: 'Enter a valid email address.' };
  }

  if (phone) {
    const digits = phone.replace(/\D/g, '');
    if (phone.length > 24 || digits.length < 7 || digits.length > 15) {
      return { ok: false, field: 'phone', error: 'Enter a valid phone or WhatsApp number.' };
    }
  }

  if (challenge.length < 3 || challenge.length > 1500) {
    return { ok: false, field: 'challenge', error: 'Describe your inquiry briefly (3 to 1,500 characters).' };
  }

  return {
    ok: true,
    honeypot: false,
    data: { name, email, phone, challenge, source }
  };
}

function buildMailMessage(cfg, data) {
  const sourceLabel = data.source === 'buddhi-chatbot' ? 'Buddhi Chatbot' : 'Website Contact Form';
  const subject = `[Buddhi Inquiry] ${data.name}`;
  const submittedAt = new Date().toISOString();

  const textLines = [
    `New inquiry from ${sourceLabel}`,
    '',
    `Name: ${data.name}`,
    data.email ? `Email: ${data.email}` : null,
    data.phone ? `Phone / WhatsApp: ${data.phone}` : null,
    `Source: ${sourceLabel}`,
    `Submitted: ${submittedAt}`,
    '',
    'Message / Challenge:',
    data.challenge
  ].filter((line) => line !== null);

  const html = `<!DOCTYPE html>
<html lang="en">
<body style="margin:0;padding:24px;background:#F5F1EA;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;color:#1C1917;">
  <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="max-width:560px;margin:0 auto;background:#FAF8F3;border:1px solid #DCD4C6;border-radius:10px;overflow:hidden;">
    <tr>
      <td style="padding:18px 24px;background:#1C1917;color:#FAF8F3;">
        <div style="font-size:16px;font-weight:600;">New Inquiry &middot; Deepak Jain</div>
        <div style="font-size:12px;color:#DCD4C6;margin-top:2px;">Via ${escapeHtml(sourceLabel)}</div>
      </td>
    </tr>
    <tr>
      <td style="padding:20px 24px;font-size:14px;line-height:1.6;">
        <p style="margin:0 0 8px;"><strong>Name:</strong> ${escapeHtml(data.name)}</p>
        ${data.email ? `<p style="margin:0 0 8px;"><strong>Email:</strong> ${escapeHtml(data.email)}</p>` : ''}
        ${data.phone ? `<p style="margin:0 0 8px;"><strong>Phone / WhatsApp:</strong> ${escapeHtml(data.phone)}</p>` : ''}
        <p style="margin:14px 0 6px;"><strong>Message / Challenge:</strong></p>
        <div style="padding:12px 14px;background:#F5F1EA;border:1px solid #DCD4C6;border-radius:6px;white-space:pre-wrap;">${escapeHtml(data.challenge)}</div>
        <p style="margin:16px 0 0;font-size:12px;color:#756C63;">Submitted ${escapeHtml(submittedAt)}</p>
      </td>
    </tr>
  </table>
</body>
</html>`;

  return {
    from: cfg.from || cfg.user || 'no-reply@example.com',
    to: cfg.to,
    replyTo: data.email || undefined,
    subject,
    text: textLines.join('\n'),
    html
  };
}

async function processContactRequest(body, ip) {
  const validation = validateContactPayload(body);
  if (!validation.ok) {
    return {
      status: 400,
      payload: { ok: false, field: validation.field, error: validation.error }
    };
  }

  if (validation.honeypot) {
    return {
      status: 200,
      payload: { ok: true, message: "Inquiry sent to Deepak Jain's office." }
    };
  }

  if (!checkRateLimit(ip)) {
    return {
      status: 429,
      payload: {
        ok: false,
        error: 'Too many inquiries sent from this device. Please wait a few minutes or message on WhatsApp.'
      }
    };
  }

  const cfg = getSmtpConfig();
  if (!cfg.configured) {
    return {
      status: 503,
      payload: {
        ok: false,
        code: 'SMTP_NOT_CONFIGURED',
        error: 'Email delivery is not configured on the server yet.'
      }
    };
  }

  try {
    const transporter = createTransporter(cfg);
    const info = await transporter.sendMail(buildMailMessage(cfg, validation.data));
    if (cfg.testMode && info && info.message) {
      console.log('[SMTP_TEST_MODE]', info.message);
    }
    return {
      status: 200,
      payload: { ok: true, message: "Inquiry sent to Deepak Jain's office." }
    };
  } catch (err) {
    console.error('[SMTP_SEND_ERROR]', err && err.message ? err.message : 'Unknown error');
    return {
      status: 502,
      payload: {
        ok: false,
        code: 'SMTP_SEND_FAILED',
        error: 'Could not send email right now. Please try WhatsApp or email directly.'
      }
    };
  }
}

module.exports = {
  MAX_BODY_BYTES,
  getSmtpConfig,
  getClientIp,
  readJsonBody,
  validateContactPayload,
  buildMailMessage,
  checkRateLimit,
  processContactRequest
};
