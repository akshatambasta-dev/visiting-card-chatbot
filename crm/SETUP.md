# Google Sheets CRM Setup (Option B — Vercel-Native)

This connects your Vercel site and Buddhi chatbot directly to a private Google Sheet through server-side API routes (`/api/contact` and `/api/crm`). Neither the Apps Script URL nor the admin passcode is ever exposed in browser JavaScript.

---

## 1. Create the Google Sheet & Apps Script

1. Open [sheets.new](https://sheets.new) and name the spreadsheet **Buddhi CRM**.
2. Click **Extensions → Apps Script**.
3. Delete any starter code in `Code.gs`, paste the contents of [Code.gs](Code.gs), and press **Save**.
4. Reload the Google Sheet tab — a new **Buddhi CRM** menu appears in the top toolbar.
5. Click **Buddhi CRM → Setup / Initialize Tabs** (authorize when prompted). This creates and styles the `Leads`, `Activities`, and `Events` tabs.

## 2. Set the Admin Passcode in Apps Script

1. Pick a strong random passcode (this will be your `/admin` login passcode).
2. In Apps Script, open **Project Settings** (gear icon) → **Script Properties** → **Add script property**:
   - **Property:** `ADMIN_KEY`
   - **Value:** your passcode
3. Click **Save script properties**.

## 3. Deploy as a Web App

1. Click **Deploy → New deployment**.
2. Select type: **Web app**.
   - **Execute as:** `Me`
   - **Who has access:** `Anyone` *(requests are still gated by `ADMIN_KEY` inside `doPost`)*
3. Click **Deploy** and copy the Web App URL (`https://script.google.com/macros/s/.../exec`).

## 4. Connect to Vercel

In **Vercel → Project Settings → Environment Variables**, add:

| Key | Value |
| --- | --- |
| `SHEETS_WEBHOOK_URL` | Your copied Apps Script Web App URL |
| `CRM_ADMIN_KEY` | The exact same passcode set in `ADMIN_KEY` |

Then click **Redeploy** on the latest deployment.

## 5. Verify

- `GET /api/health` should return `{ "ok": true, "smtpConfigured": ..., "crmConfigured": true }`.
- Open `/admin`, enter your passcode, and every inquiry from `#contact-inquiry-form` or the Buddhi chatbot appears automatically with a `BJ-XXXX` reference code, inferred pillar, and priority.
