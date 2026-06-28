// builder.js — GHL Survey & Form Builder Playwright toolkit (importable module)
//
// Usage in a task script:
//   const B = require("./builder");
//   (async () => {
//     const { browser, page, fr } = await B.openBuilder();
//     await B.readSurveyStructure(fr);
//     await B.saveSurvey(fr, page);
//     await browser.close();
//   })();
//
// Required env vars (set per task):
//   LOCATION_ID   — GHL sub-account location ID            (required)
//   BUILDER_ID    — survey ID or form ID                   (required)
//   BUILDER_TYPE  — "survey" (default) or "form"
// Optional:
//   GHL_DOMAIN    — defaults to app.gohighlevel.com (override for white-label)
//   GHL_SESSION   — defaults to ./ghl-session.json (created by save-session.js)
//   OUT           — screenshot dir, defaults to /tmp/ghl-builder-screenshots

const { chromium } = require("playwright");
const path = require("path");
const fs   = require("fs");

const SESSION     = process.env.GHL_SESSION  || path.join(__dirname, "ghl-session.json");
const GHL_DOMAIN  = process.env.GHL_DOMAIN   || "app.gohighlevel.com";
const LOCATION_ID = process.env.LOCATION_ID;
const BUILDER_ID  = process.env.BUILDER_ID;
const BUILDER_TYPE = process.env.BUILDER_TYPE || "survey";
const OUT = process.env.OUT || "/tmp/ghl-builder-screenshots";
if (!fs.existsSync(OUT)) fs.mkdirSync(OUT, { recursive: true });

let step = 0;
async function shot(page, label) {
  step++;
  const f = path.join(OUT, `${String(step).padStart(2, "0")}-${label}.png`);
  await page.screenshot({ path: f, timeout: 15000 }).catch(() => {});
  console.log(`  📸 ${path.basename(f)}`);
}

// ─── Get the builder iframe ───────────────────────────────────────────────────
async function getBuilderFrame(page) {
  for (let i = 0; i < 24; i++) {
    const fr = page.frames().find(f => f.url().includes("leadgen-apps-form-survey-builder"));
    if (fr) {
      const ready = await fr.$('button:has-text("Save"), text=Add Slide, text=Add Field').catch(() => null);
      if (ready) return fr;
    }
    await page.waitForTimeout(2500);
    if (i % 4 === 3) console.log(`  Waiting for builder frame... (${(i + 1) * 2.5}s)`);
  }
  throw new Error("Builder frame never ready after 60s");
}

// ─── Naive UI dropdown selection ─────────────────────────────────────────────
async function selectFromOpenMenu(fr, optionText) {
  const menu = fr.locator(".n-base-select-menu").last();
  await menu.waitFor({ state: "visible", timeout: 8000 });
  const opt = menu.locator(`div.n-base-select-option:has-text("${optionText}")`).first();
  await opt.waitFor({ state: "attached", timeout: 5000 });
  await opt.click({ force: true });
  await fr.waitForTimeout(400);
}

// ─── Save the survey/form (toolbar, twice) ───────────────────────────────────
async function saveSurvey(fr, page) {
  await page.keyboard.press("Escape");
  await page.waitForTimeout(800);
  for (let i = 0; i < 2; i++) {
    await fr.locator('.hl-toolbar-group button:has-text("Save")').first().click({ force: true });
    await page.waitForTimeout(2000);
    const proceed = fr.locator('button:has-text("Proceed")').first();
    if (await proceed.count() > 0) { await proceed.click({ force: true }); await page.waitForTimeout(1200); }
  }
  await shot(page, "saved");
}

// ─── Launch browser + open the builder ───────────────────────────────────────
async function openBuilder() {
  if (!fs.existsSync(SESSION)) {
    throw new Error(`No session file at ${SESSION}. Run: node save-session.js  (and log in once)`);
  }
  if (!LOCATION_ID || !BUILDER_ID) {
    throw new Error("LOCATION_ID and BUILDER_ID env vars are required.");
  }
  const browser = await chromium.launch({ channel: "chrome", headless: false });
  const context = await browser.newContext({
    storageState: SESSION,
    userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36",
  });
  const page = await context.newPage();
  await page.setViewportSize({ width: 1440, height: 900 });

  const builderPath = BUILDER_TYPE === "form" ? "form-builder-v2" : "survey-builder-v2";
  const url = `https://${GHL_DOMAIN}/v2/location/${LOCATION_ID}/${builderPath}/${BUILDER_ID}`;
  console.log("Opening:", url);
  await page.goto(url, { waitUntil: "commit", timeout: 90000 });
  const fr = await getBuilderFrame(page);
  return { browser, context, page, fr };
}

// ─── ✅ READ current survey structure ─────────────────────────────────────────
async function readSurveyStructure(fr) {
  const slides = await fr.$$eval(
    '[class*="slide-title"], [class*="slide-label"], h3, .slide-name',
    els => els.map(el => ({ text: el.textContent?.trim(), tag: el.tagName }))
  );
  console.log("Slides found:", slides.filter(s => s.text));
  const questions = await fr.$$eval(
    '[class*="question-label"], [class*="field-label"], label',
    els => els.map(el => el.textContent?.trim()).filter(Boolean)
  );
  console.log("Questions found:", questions);
  return { slides, questions };
}

// ─── ✅ CONDITIONAL LOGIC ─────────────────────────────────────────────────────
async function openConditionsModal(fr, page) {
  const link = fr.locator("text=Open Conditional Logic").first();
  if (await link.count() > 0) {
    await link.click({ force: true });
  } else {
    await fr.locator('[class*="condition" i], [aria-label*="conditional" i]').first().click({ force: true });
  }
  await page.waitForTimeout(2000);
}

async function addFieldJumpRule(fr, page, fieldLabel, optionValue, jumpToLabel) {
  console.log(`  Jump rule: "${fieldLabel}" = "${optionValue}" → "${jumpToLabel}"`);
  await fr.locator('button:has-text("Add Condition"), button:has-text("Add Rule"), button:has-text("+ Add")').first().click({ force: true });
  await page.waitForTimeout(800);

  await fr.locator(".n-select").filter({
    has: fr.locator('.n-base-selection-placeholder:has-text("Select field")'),
  }).first().click({ force: true });
  await selectFromOpenMenu(fr, fieldLabel);

  await fr.locator(".n-select").filter({
    has: fr.locator('.n-base-selection-placeholder:has-text("Select Option")'),
  }).first().click({ force: true });
  await selectFromOpenMenu(fr, optionValue);

  await fr.locator(".n-select.w-full").last().click({ force: true });
  await selectFromOpenMenu(fr, jumpToLabel);

  await fr.locator('.hl-modal-footer-actions button:has-text("Save")').first().click({ force: true });
  await page.waitForTimeout(1000);
}

async function addSlideJumpRule(fr, page, slideLabel, jumpToLabel) {
  console.log(`  Slide rule: "${slideLabel}" → "${jumpToLabel}"`);
  await fr.locator('button:has-text("Add Condition"), button:has-text("Add Rule"), button:has-text("+ Add")').first().click({ force: true });
  await page.waitForTimeout(800);

  await fr.locator(".n-select").nth(0).click({ force: true });
  await selectFromOpenMenu(fr, "Slide");

  await fr.locator(".n-select").nth(1).click({ force: true });
  await selectFromOpenMenu(fr, slideLabel);

  await fr.locator(".n-select.w-full").last().click({ force: true });
  await selectFromOpenMenu(fr, jumpToLabel);

  await fr.locator('.hl-modal-footer-actions button:has-text("Save")').first().click({ force: true });
  await page.waitForTimeout(1000);
}

// ─── ⚠️ EDIT existing question label text ─────────────────────────────────────
async function editQuestionLabel(fr, page, labelContains, newText) {
  const question = fr.locator(`text=/${labelContains}/i`).first();
  await question.click({ force: true });
  await page.waitForTimeout(1000);

  const labelInput = fr.locator('input[placeholder*="label" i], textarea[placeholder*="label" i]').first();
  await labelInput.waitFor({ state: "visible", timeout: 5000 });
  await labelInput.click({ clickCount: 3 });
  await labelInput.fill(newText);
  await page.waitForTimeout(500);
  await shot(page, `label-edited-${labelContains.replace(/\s/g, "-").substring(0, 20)}`);
}

// ─── ⚠️ ADD a new answer option ───────────────────────────────────────────────
async function addAnswerOption(fr, page, questionLabel, optionText) {
  await fr.locator(`text=/${questionLabel}/i`).first().click({ force: true });
  await page.waitForTimeout(800);

  const addOption = fr.locator('text=Add Option, text=+ Add Option, button:has-text("Add Option")').first();
  await addOption.waitFor({ state: "visible", timeout: 5000 });
  await addOption.click({ force: true });
  await page.waitForTimeout(600);

  const optionInput = fr.locator('input[placeholder*="option" i], input[placeholder*="label" i]').last();
  await optionInput.fill(optionText);
  await page.waitForTimeout(400);
  await shot(page, `option-added-${optionText.replace(/\s/g, "-")}`);
}

// ─── ⚠️ EDIT an existing answer option ────────────────────────────────────────
async function editAnswerOption(fr, page, questionLabel, currentOptionText, newOptionText) {
  await fr.locator(`text=/${questionLabel}/i`).first().click({ force: true });
  await page.waitForTimeout(800);

  const optionInput = fr.locator(`input[value*="${currentOptionText}"]`).first();
  await optionInput.waitFor({ state: "visible", timeout: 5000 });
  await optionInput.click({ clickCount: 3 });
  await optionInput.fill(newOptionText);
  await page.waitForTimeout(400);
}

// ─── ⚠️ ADD a new slide ───────────────────────────────────────────────────────
async function addSlide(fr, page) {
  const addSlideBtn = fr.locator('button:has-text("Add Slide"), text=+ Add Slide').first();
  await addSlideBtn.waitFor({ state: "visible", timeout: 5000 });
  await addSlideBtn.click({ force: true });
  await page.waitForTimeout(1200);
  await shot(page, "slide-added");
}

// ─── ⚠️ DELETE a slide ────────────────────────────────────────────────────────
async function deleteSlide(fr, page, slideLabel) {
  const slide = fr.locator(`text=/${slideLabel}/i`).first();
  await slide.hover();
  await page.waitForTimeout(400);

  const deleteIcon = fr.locator('[aria-label*="delete" i], [title*="delete" i], [class*="delete"], [class*="trash"]').last();
  await deleteIcon.click({ force: true });
  await page.waitForTimeout(800);

  const confirmBtn = fr.locator('button:has-text("Delete"), button:has-text("Confirm"), button:has-text("Yes")').first();
  if (await confirmBtn.count() > 0) await confirmBtn.click({ force: true });
  await page.waitForTimeout(800);
  await shot(page, `deleted-${slideLabel.replace(/\s/g, "-")}`);
}

// ─── ⚠️ TOGGLE Required ───────────────────────────────────────────────────────
async function setRequired(fr, page, questionLabel, required = true) {
  await fr.locator(`text=/${questionLabel}/i`).first().click({ force: true });
  await page.waitForTimeout(800);

  const toggle = fr.locator('[class*="required"] input[type="checkbox"], label:has-text("Required") input').first();
  const isChecked = await toggle.isChecked().catch(() => false);
  if (required !== isChecked) {
    await toggle.click({ force: true });
    await page.waitForTimeout(400);
  }
}

// ─── Debug: dump the right panel ──────────────────────────────────────────────
async function dumpRightPanel(fr) {
  const panel = await fr.$$eval('[class*="right-panel"], [class*="settings-panel"], [class*="field-settings"]', els =>
    els.flatMap(el => Array.from(el.querySelectorAll("input, button, label, select, textarea")).map(e => ({
      tag: e.tagName, type: e.type, placeholder: e.placeholder, value: e.value,
      text: e.textContent?.trim().substring(0, 40), class: e.className?.substring(0, 50),
    })))
  );
  console.log(panel);
  return panel;
}

module.exports = {
  shot, getBuilderFrame, selectFromOpenMenu, saveSurvey, openBuilder,
  readSurveyStructure, openConditionsModal, addFieldJumpRule, addSlideJumpRule,
  editQuestionLabel, addAnswerOption, editAnswerOption, addSlide, deleteSlide,
  setRequired, dumpRightPanel, OUT,
};
