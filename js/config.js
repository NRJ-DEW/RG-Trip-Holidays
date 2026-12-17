/* ------------------------------------------------------------------
   RG Trip – landing page configuration. Edit only this file.
   ------------------------------------------------------------------ */
window.RG_CONFIG = {
  // Meta Pixel ID (digits only). Leave "" to disable tracking.
  PIXEL_ID: "1067212613063975",

  // Lead endpoint. Leads are POSTed here as JSON (Content-Type: text/plain
  // so Google Apps Script accepts it without a CORS preflight).
  // Paste your Google Apps Script Web App URL here (see README.md → "Google Sheets setup").
  // If left empty, the form will show a clear error and will NOT fake a save.
  LEAD_WEBHOOK_URL: "https://script.google.com/macros/s/AKfycbwcwJrO8IX2yFWMClYuZh2C2ZK97eFp2AOQA3EtpF-FY6Mf7noa56GLeIC9eu9CiE6BLA/exec",

  // WhatsApp is used ONLY on the post-submit success screen (prefilled message).
  WHATSAPP_NUMBER: "917509536555",

  PACKAGE_NAME: "Nepal 7D/6N Road Tour (Lumbini, Pokhara, Muktinath, Manakamana, Kathmandu)",
  PRICE_PER_PERSON: 17499,   // ₹ per person, same for every group size
  MIN_PAX: 1,
  DEFAULT_PAX: 2,            // pre-selected group size
  MAX_PAX: 10,               // above this, visitors are asked to call
  // true = after a non-qualified result the form stays locked even after refresh (this browser tab session).
  NQ_LOCK_PERSIST: true,
  PICKUP_POINTS: ["Gorakhpur", "Raxaul"]
};
