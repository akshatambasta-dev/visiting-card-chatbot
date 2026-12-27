# Deepak Jain — Buddhi (Visiting Card & Chatbot)

Digital visiting card for **Deepak Jain** (*Buddhi*) with the interactive **Buddhi** assistant and a Node.js + Nodemailer SMTP contact backend.

Live site: [visiting-card-chatbot.onrender.com](https://visiting-card-chatbot.onrender.com/)

---

## Local Setup

Requires Node.js 18+.

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy the environment template and fill in your SMTP credentials:
   ```bash
   cp .env.example .env
   ```
   (Example: for Gmail, enable 2-Step Verification and generate a 16-character App Password for `SMTP_PASS`. Any standard SMTP provider works — Brevo, Zoho, Resend SMTP, etc.)
3. Start the server:
   ```bash
   npm start
   ```
   Open [http://localhost:3000](http://localhost:3000).

> Never commit `.env` — it is already listed in `.gitignore`.

---

## Environment Variables

| Variable | Example | Description |
| --- | --- | --- |
| `PORT` | `3000` | Server port (set automatically by Render) |
| `SMTP_HOST` | `smtp.gmail.com` | SMTP server hostname |
| `SMTP_PORT` | `465` | SMTP port (`465` for SSL/TLS, `587` for STARTTLS) |
| `SMTP_SECURE` | `true` | `true` for port `465`, `false` for `587` |
| `SMTP_USER` | `your-email@gmail.com` | SMTP username |
| `SMTP_PASS` | `your-app-password` | SMTP password or app password |
| `MAIL_FROM` | `"Deepak Jain Website <your-email@gmail.com>"` | Sender header |
| `MAIL_TO` | `ceo4wisdom@gmail.com` | Recipient inbox |

---

## Deploying to Render

Because SMTP requires a server runtime, deploy this repository as a **Render Web Service** (`env: node`, see `render.yaml`):

- **Build command:** `npm install`
- **Start command:** `npm start`
- Add `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM`, and `MAIL_TO` under **Environment** in the Render dashboard.
- Health check endpoint: `GET /api/health` (returns `{ "ok": true, "smtpConfigured": true|false }`).

> If your existing Render service was originally created as a **Static Site**, create a new **Web Service** pointing at this repo (or deploy via `render.yaml` Blueprint) so `/api/contact` runs on Node.js.

---

## Project Structure

```text
visiting-card-chatbot/
├── server.js        # Static allowlist server + POST /api/contact (SMTP) & GET /api/health
├── index.html       # Editorial visiting card with inline inquiry form
├── styles.css       # Shared design tokens and responsive layout
├── chatbot.css      # Buddhi drawer styles
├── chatbot.js       # Client-side retrieval engine, triage, WhatsApp & SMTP booking card
├── assets/images/   # Real client portraits and press clipping
├── .env.example     # Safe environment variable template
├── render.yaml      # Render Node Web Service config
└── package.json     # Dependencies (nodemailer, dotenv) and scripts
```

---

## Team Credits

- **Akshat Ambast** — Animation and design
- **Ashna Rana** — Overall structure and content
- **Vidhi Jain** — Helped with organizing data
