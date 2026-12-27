# Deepak Jain — Buddhi (Visiting Card & Chatbot)

Digital visiting card for **Deepak Jain** (*Buddhi*) with the interactive **Buddhi** assistant and provider-agnostic SMTP email delivery (deployed on **Vercel** with static CDN hosting + Node.js Serverless Functions, plus a matching local Node.js server).

---

## Deploy to Vercel (Recommended — Free)

1. Go to [vercel.com/new](https://vercel.com/new) and import `akshatambasta-dev/visiting-card-chatbot`.
2. Vercel auto-detects `vercel.json` (`outputDirectory: "public"`) and builds `api/contact.js` and `api/health.js` as Node.js Serverless Functions automatically — no build command needed.
3. In **Project Settings → Environment Variables**, add:
   - `SMTP_HOST` (e.g. `smtp.gmail.com`)
   - `SMTP_PORT` (`465`)
   - `SMTP_SECURE` (`true`)
   - `SMTP_USER` (your SMTP email)
   - `SMTP_PASS` (your 16-character Gmail App Password or SMTP key)
   - `MAIL_FROM` (e.g. `"Deepak Jain Website <your-email@gmail.com>"`)
   - `MAIL_TO` (`ceo4wisdom@gmail.com`)
4. Deploy (or redeploy after adding env vars). Check `GET /api/health` to confirm `{"ok":true,"smtpConfigured":true}`.

---

## Local Setup

Requires Node.js 18+.

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` and fill in your SMTP credentials:
   ```bash
   cp .env.example .env
   ```
   > Never commit `.env` — it is already listed in `.gitignore`.
3. Run the local server:
   ```bash
   npm start
   ```
   Open [http://localhost:3000](http://localhost:3000).

---

## Project Structure

```text
visiting-card-chatbot/
├── api/
│   ├── contact.js       # Vercel Function: POST /api/contact (SMTP)
│   └── health.js        # Vercel Function: GET /api/health
├── lib/
│   └── mailer.js        # Shared SMTP mailer, validation, honeypot, rate limiter
├── public/
│   ├── index.html       # Editorial visiting card with inline inquiry form
│   ├── styles.css       # Shared design tokens and responsive layout
│   ├── chatbot.css      # Buddhi drawer styles
│   ├── chatbot.js       # Retrieval engine, triage, WhatsApp & SMTP booking card
│   └── assets/images/   # Real client portraits and press clipping
├── server.js            # Local Node.js server reusing lib/mailer.js
├── vercel.json          # Vercel config (outputDirectory + security headers)
├── .env.example         # Safe environment variable template
├── render.yaml          # Legacy Render Node Web Service blueprint
└── package.json         # Dependencies (nodemailer, dotenv) and scripts
```

---

## Team Credits

- **Akshat Ambast** — Animation and design
- **Ashna Rana** — Overall structure and content
- **Vidhi Jain** — Helped with organizing data
