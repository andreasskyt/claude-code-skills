// save-session.js — one-time login. Opens Chrome, you log into GHL manually,
// press Enter, and your authenticated session is saved to ghl-session.json.
// Re-run this only when the session expires (login stops working).
const { chromium } = require("playwright");
const path = require("path");

const SESSION    = process.env.GHL_SESSION || path.join(__dirname, "ghl-session.json");
const GHL_DOMAIN = process.env.GHL_DOMAIN  || "app.gohighlevel.com";

(async () => {
  const browser = await chromium.launch({ channel: "chrome", headless: false });
  const context = await browser.newContext();
  const page    = await context.newPage();
  await page.goto(`https://${GHL_DOMAIN}/`);
  console.log("\n👉 Log in to GHL in the browser window, then come back here and press Enter...\n");
  process.stdin.once("data", async () => {
    await context.storageState({ path: SESSION });
    console.log("✅ Saved session →", SESSION);
    await browser.close();
    process.exit(0);
  });
})();
