'use strict';

require('dotenv').config();

const http = require('http');
const fs = require('fs');
const path = require('path');
const {
  getSmtpConfig,
  getClientIp,
  readJsonBody,
  processContactRequest
} = require('./lib/mailer');

const PUBLIC_DIR = path.join(__dirname, 'public');
const PORT = Number(process.env.PORT) || 3000;

const STATIC_ALLOWLIST = new Map([
  ['/', 'index.html'],
  ['/index.html', 'index.html'],
  ['/styles.css', 'styles.css'],
  ['/chatbot.css', 'chatbot.css'],
  ['/chatbot.js', 'chatbot.js']
]);

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon'
};

function setSecurityHeaders(res) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
}

function sendJson(res, statusCode, payload) {
  setSecurityHeaders(res);
  res.writeHead(statusCode, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(payload));
}

async function handleContactPost(req, res) {
  const contentType = String(req.headers['content-type'] || '').toLowerCase();
  if (!contentType.includes('application/json')) {
    sendJson(res, 415, { ok: false, error: 'Expected application/json content type.' });
    return;
  }

  let body;
  try {
    body = await readJsonBody(req);
  } catch (err) {
    sendJson(res, (err && err.statusCode) || 400, {
      ok: false,
      error: (err && err.message) || 'Invalid JSON.'
    });
    return;
  }

  const result = await processContactRequest(body, getClientIp(req));
  sendJson(res, result.status, result.payload);
}

function resolveStaticFile(pathname) {
  if (STATIC_ALLOWLIST.has(pathname)) {
    return path.join(PUBLIC_DIR, STATIC_ALLOWLIST.get(pathname));
  }

  if (pathname.startsWith('/assets/images/')) {
    const filename = pathname.slice('/assets/images/'.length);
    // Single safe basename only — blocks traversal, subdirectories, and dotfiles
    if (/^[a-zA-Z0-9._-]+$/.test(filename) && !filename.startsWith('.') && !filename.includes('..')) {
      const ext = path.extname(filename).toLowerCase();
      if (MIME_TYPES[ext]) {
        return path.join(PUBLIC_DIR, 'assets', 'images', filename);
      }
    }
  }

  return null;
}

function serveStatic(pathname, res) {
  const filePath = resolveStaticFile(pathname);
  if (!filePath) {
    setSecurityHeaders(res);
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not found');
    return;
  }

  fs.readFile(filePath, (err, data) => {
    if (err) {
      setSecurityHeaders(res);
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not found');
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';
    const isImage = ext === '.jpg' || ext === '.jpeg' || ext === '.png' || ext === '.webp' || ext === '.svg';

    setSecurityHeaders(res);
    res.writeHead(200, {
      'Content-Type': contentType,
      'Cache-Control': isImage ? 'public, max-age=86400' : 'no-cache'
    });
    res.end(data);
  });
}

function handleRequest(req, res) {
  let pathname = '/';
  try {
    pathname = decodeURIComponent(new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`).pathname);
  } catch {
    setSecurityHeaders(res);
    res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Bad request');
    return;
  }

  if (pathname === '/api/health' && req.method === 'GET') {
    const cfg = getSmtpConfig();
    sendJson(res, 200, { ok: true, smtpConfigured: cfg.configured });
    return;
  }

  if (pathname === '/api/contact' && req.method === 'POST') {
    handleContactPost(req, res);
    return;
  }

  if (pathname === '/api/contact' || pathname === '/api/health') {
    sendJson(res, 405, { ok: false, error: 'Method not allowed.' });
    return;
  }

  if (req.method !== 'GET' && req.method !== 'HEAD') {
    setSecurityHeaders(res);
    res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Method not allowed');
    return;
  }

  serveStatic(pathname, res);
}

const server = http.createServer(handleRequest);

if (require.main === module) {
  server.listen(PORT, () => {
    const cfg = getSmtpConfig();
    console.log(`Server running on http://localhost:${PORT} (SMTP configured: ${cfg.configured})`);
  });
}

module.exports = { server, handleRequest };
