# Deepak Jain — Buddhi (Visiting Card, Chatbot & CRM)

Digital visiting card for **Deepak Jain** (*Buddhi*) with the interactive **Buddhi** assistant, provider-agnostic SMTP email delivery, and a lightweight **Google Sheets CRM** (`/admin`) built for **Vercel** (static CDN + Node.js Serverless Functions).

---

## Deploy to Vercel (Free)

1. Import `akshatambasta-dev/visiting-card-chatbot` at [vercel.com/new](https://vercel.com/new).
2. Vercel reads `vercel.json` (`framework: null`, `outputDirectory: "public"`) and deploys `api/contact.js`, `api/crm.js`, and `api/health.js` automatically.
3. In **Project Settings → Environment Variables**, add:
   - **SMTP (optional, independent of CRM):** `SMTP_HOST`, `SMTP_PORT` (`465`), `SMTP_SECURE` (`true`), `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM`, `MAIL_TO` (`ceo4wisdom@gmail.com`)
   - **Google Sheets CRM (optional, independent of SMTP):** `SHEETS_WEBHOOK_URL`, `CRM_ADMIN_KEY` (see [crm/SETUP.md](crm/SETUP.md))
4. Check `GET /api/health` to confirm `{ "ok": true, "smtpConfigured": true|false, "crmConfigured": true|false }`.
5. Access the private CRM dashboard at `/admin` (protected by `CRM_ADMIN_KEY` and marked `noindex, nofollow`).

---

## Local Setup

Requires Node.js 18+.

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` and fill in your credentials (never commit `.env`).
3. Start the local server (1:1 parity with Vercel routes, including `/admin` and `/api/crm`):
   ```bash
   npm start
   ```
   Open [http://localhost:3000](http://localhost:3000) and [http://localhost:3000/admin](http://localhost:3000/admin).

---

## Project Structure

```text
visiting-card-chatbot/
├── api/
│   ├── contact.js       # POST /api/contact (unified CRM + SMTP capture)
│   ├── crm.js           # POST /api/crm (authenticated admin proxy)
│   └── health.js        # GET /api/health
├── lib/
│   ├── crm.js           # Shared CRM client, refCode, pillar/priority inference
│   └── mailer.js        # Validation, honeypot, rate limiter, SMTP transport
├── crm/
│   ├── Code.gs          # Google Apps Script backend (Leads, Activities, Events)
│   └── SETUP.md         # Step-by-step Google Sheets setup guide
├── public/
│   ├── index.html       # Editorial visiting card + inline inquiry form
│   ├── styles.css       # Shared design tokens and layout
│   ├── chatbot.css      # Buddhi drawer styles
│   ├── chatbot.js       # Retrieval engine, triage, WhatsApp & SMTP/CRM booking card
│   ├── admin.html       # Private editorial CRM dashboard (noindex)
│   ├── crm.css          # CRM dashboard styles
│   ├── crm.js           # Passcode gate, Kanban/Table, drawer, CSV export
│   ├── robots.txt       # Disallows /admin and /api/
│   └── assets/images/   # Real client portraits and press clipping
├── server.js            # Local Node.js server matching Vercel 1:1
├── vercel.json          # Vercel config (outputDirectory, /admin rewrite, headers)
├── .env.example         # Safe environment variable template
└── package.json         # Dependencies (nodemailer, dotenv) and scripts
```

---

## Team Credits

- **Akshat Ambast** — Animation and design
- **Ashna Rana** — Overall structure and content
- **Vidhi Jain** — Helped with organizing data
