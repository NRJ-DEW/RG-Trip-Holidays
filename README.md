# RG Trip – Nepal 7D/6N landing page

Static site (HTML / CSS / vanilla JS). No build step, no dependencies. Upload the folder as-is to Vercel, Netlify, Cloudflare Pages or any static host.

```
index.html
css/style.css
js/config.js          ← all settings (webhook URL, pixel, price…)
js/app.js
img/                  ← photos + logo
docs/google-apps-script.gs
```

## Google Sheets setup (5 minutes)

### 1. Paste the Apps Script
1. Create a new Google Sheet (any name).
2. Menu **Extensions → Apps Script**.
3. Delete the sample code, paste the full contents of `docs/google-apps-script.gs`, click **Save**.
4. (Recommended) In the Sheet: **File → Settings → Time zone → (GMT+05:30) India**.

### 2. Deploy as a Web App
1. In Apps Script click **Deploy → New deployment**.
2. Click the gear icon → type **Web app**.
3. **Execute as: Me** · **Who has access: Anyone**.
4. Click **Deploy**, approve the permission prompts (Advanced → Go to project → Allow).
5. Copy the **Web app URL** (ends with `/exec`).

> If you edit the script later: **Deploy → Manage deployments → ✏️ → Version: New version → Deploy**. The URL stays the same.

### 3. Paste the URL into the landing page
Open `js/config.js` and set:

```js
LEAD_WEBHOOK_URL: "https://script.google.com/macros/s/XXXXXXXX/exec",
```

Re-upload the site.

### 4. Test a qualified lead
1. Open the page → **Check Availability & Get My Quote**.
2. Travel timeline: any option except "Just exploring". Budget: "Yes, comfortable" or "flexible". Fill the remaining steps (type the booking-readiness answer, e.g. *Within 5 days*).
3. Fill name, a 10-digit mobile number starting 6–9, city (email optional) → **Submit My Travel Enquiry**.
4. You should see the success screen and a new row in the **Leads** tab (the tab is created automatically).
5. Lead Status is **Qualified** when budget = "comfortable", status ≠ "haven't finalized dates", and the typed readiness says within ~15 days (e.g. "5 days", "1 week", "tomorrow"). Otherwise it is **Needs Manual Review**.

### 5. Test a non-qualified enquiry
Choose **Just exploring / No travel plan yet** (step 1) or **No, this is above my budget** (budget step). The thank-you screen appears, nothing is sent to the Sheet and no Meta Lead event fires. This screen has no close/back button; to test again open the page in a new browser tab.

### 6. Verify the Sheet columns
The header row (created automatically) is:

| # | Column |
|---|---|
| 1 | Lead Date |
| 2 | When are you planning to travel to Nepal? |
| 3 | How many people are travelling? |
| 4 | Pick-up from |
| 5 | Drop at |
| 6 | Package Price Per Person (₹) |
| 7 | Total Package Price (₹) |
| 8 | Does this package price fit your travel budget? |
| 9 | What is your current travel planning status? |
| 10 | If the package meets your requirements, when would you be ready to confirm your booking? |
| 11 | Full Name |
| 12 | WhatsApp Number |
| 13 | Current City |
| 14 | Email (Optional) |
| 15 | Lead Status |

Check that each answer sits under its question, Email is blank when skipped, and every new lead is a new row. The script never deletes or clears data: if a column is missing it inserts it in the right position and older rows stay as they were.

**Keeping question text in sync:** the question wording lives in `QTXT` at the top of `js/app.js` and in `QUESTIONS` in the `.gs` file. If you ever change a question on the page, change it in both places (otherwise the script just adds a new column for the new wording; no data is lost).

## Other settings (`js/config.js`)
- `PIXEL_ID` – Meta Pixel. Events: PageView (load), ViewContent (pricing section seen), InitiateCheckout (funnel opened), **Lead only after the Sheet confirms the save** (qualified path only, never on failed or non-qualified).
- `PRICE_PER_PERSON` (₹17,499), `MIN_PAX` / `DEFAULT_PAX` / `MAX_PAX`, `PICKUP_POINTS`, `PACKAGE_NAME`, `WHATSAPP_NUMBER`.
- `NQ_LOCK_PERSIST` – keeps the non-qualified screen locked after a refresh (same browser tab session).

## Behaviour notes
- WhatsApp appears only on the post-submit success screen, with a prefilled message.
- The form shows an error (never a fake success) if `LEAD_WEBHOOK_URL` is empty, the endpoint is unreachable or the script does not reply `{"success":true}`. The submit button is disabled while sending, so repeated taps cannot create duplicates.
- Photos are frames from the supplied reel; replace files in `img/` with originals when available (same filenames).
