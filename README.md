# RG Trip & Holidays – Nepal Landing Page (2 packages)

Static site (HTML/CSS/vanilla JS). Upload the folder to any static host (Vercel, Netlify, cPanel…).

## Packages (edit in `js/config.js` → `PACKAGES`)
| Key | Package | Price / person | Duration | Pick-up / drop |
|---|---|---|---|---|
| `explorer` (default, hero + main section) | Complete Nepal Explorer | ₹18,999 + 5% GST | 6 Nights / 7 Days | Gorakhpur |
| `ghandruk` (optional card) | Muktinath & Ghandruk Tour | ₹19,999 + 5% GST | 5 Nights / 6 Days | Gorakhpur / Raxaul |

Displayed totals = price × travellers. **5% GST (and 2% TCS for international) are shown as extra, not added to the total.**
Itineraries, hotels, inclusions/exclusions, payment & cancellation text live in `index.html`.

## Google Sheets setup
1. Open sheet **RG Trip & Holidays - Masterdata** → Extensions → Apps Script → paste `docs/google-apps-script.gs` (worksheet used: **RG LP - Sync**).
2. Already deployed? Deploy → **Manage deployments** → ✏️ edit → Version: **New version** → Deploy. The `/exec` URL stays the same.
3. The URL is already set in `js/config.js` → `LEAD_WEBHOOK_URL`.
4. The script never deletes rows; missing columns are inserted, new leads are appended.

### Columns (17)
Lead Date · When are you planning to travel to Nepal? · **Selected Package** · **Package Duration** · How many people are travelling? · Pick-up from · Drop at · Package Price Per Person (₹) · Total Package Price (₹) · Does this package price fit your travel budget? · What is your current travel planning status? · If the package meets your requirements, when would you be ready to confirm your booking? · Full Name · WhatsApp Number · Current City · Email (Optional) · Lead Status

Price columns are numbers **excluding** GST. Existing sheets get the two new columns inserted automatically.

## Tracking / flow
- Meta Pixel: PageView, ViewContent, InitiateCheckout, **Lead only after the sheet confirms `{"success":true}`** on the qualified path.
- Non-qualified ("Just exploring", "above my budget"): thank-you screen, nothing saved, no Lead.
- WhatsApp (+91 75095 36555) appears only on the post-submit success screen, with package details prefilled.

## Test checklist
Explorer: Enquire Now → funnel → qualified submit → row shows Complete Nepal Explorer / 6 Nights / 7 Days / 18999.
Optional: Explore This Package → Choose This Package (or switch link in calculator) → submit → row shows Muktinath & Ghandruk Tour / 5 Nights / 6 Days / 19999.
Non-qualified: choose "No, this is above my budget" → no row, no Lead.
