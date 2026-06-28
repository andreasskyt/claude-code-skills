---
name: ghl-survey-form-builder
description: >
  Edit GoHighLevel surveys and forms via Playwright browser automation (the builder has no API).
  Use whenever Andreas wants to add/edit survey or form questions, answer options, conditional
  logic / "Jump To" rules, reorder or delete slides, toggle Required, or roll the same edit across
  many GHL sub-accounts (fleet rollout). Triggers on "/ghl-survey-form-builder", "edit my GHL survey",
  "add a question to the form", "add jump logic / conditional logic to the survey", "build a GHL form",
  "change the survey in GHL", or any survey/form-builder editing task in GoHighLevel. This is browser
  automation with a saved login session — NOT the LeadConnector REST API and NOT a PIT token. For
  CRM data (contacts/pipelines/tags) use /ghl-mcp instead.
---

# GHL Survey & Form Builder — Playwright Toolkit

GHL's survey/form builder has **no API**, so this skill drives the real builder UI in Chrome via
Playwright using a saved login session. Helper functions live in `scripts/builder.js` — you assemble
a task script from them.

## Status / what to trust

| Capability | Status |
|---|---|
| Infrastructure (iframe, Naive UI portals, Save) | ✅ Proven across 69 accounts |
| Conditional logic / Jump To rules | ✅ Proven |
| Reading current survey state | ✅ Proven |
| Edit question text · add/delete slide · edit options · Required toggle | ⚠️ Verify on ONE account first |

## Prerequisites (set up — do once)

`npm install` and `npx playwright install chrome` have **already been run** in `scripts/`.
The only manual step left is the one-time login:

```bash
cd ~/.claude/skills/ghl-survey-form-builder/scripts
node save-session.js          # opens Chrome → log into GHL → press Enter → writes ghl-session.json
```

Re-run `save-session.js` only when the session expires (login stops working).

> **Domain:** defaults to `app.gohighlevel.com`. If Andreas uses a white-label domain, set
> `GHL_DOMAIN=that.domain.com` on every command (save-session + task runs).

## Running a task

1. Make sure `ghl-session.json` exists (see above).
2. Grab the two IDs from the builder URL:
   `https://{domain}/v2/location/{LOCATION_ID}/survey-builder-v2/{BUILDER_ID}`
3. Copy `example-task.js`, edit the steps, run it:

```bash
cd ~/.claude/skills/ghl-survey-form-builder/scripts
LOCATION_ID=xxxx BUILDER_ID=yyyy BUILDER_TYPE=survey node my-task.js
# BUILDER_TYPE=form for forms
```

Screenshots of each step land in `/tmp/ghl-builder-screenshots` — read them with the Read tool to
verify state.

## Helper functions (in `scripts/builder.js`)

- `openBuilder()` → `{ browser, context, page, fr }` — launches Chrome, opens the builder, returns the iframe `fr`
- `readSurveyStructure(fr)` — audit slides + questions ✅
- `openConditionsModal(fr, page)` ✅
- `addFieldJumpRule(fr, page, fieldLabel, optionValue, jumpToLabel)` ✅
- `addSlideJumpRule(fr, page, slideLabel, jumpToLabel)` ✅
- `editQuestionLabel(fr, page, labelContains, newText)` ⚠️
- `addAnswerOption(fr, page, questionLabel, optionText)` ⚠️
- `editAnswerOption(fr, page, questionLabel, currentText, newText)` ⚠️
- `addSlide(fr, page)` ⚠️
- `deleteSlide(fr, page, slideLabel)` ⚠️
- `setRequired(fr, page, questionLabel, required)` ⚠️
- `saveSurvey(fr, page)` — toolbar Save ×2, handles the "Proceed" alert
- `dumpRightPanel(fr)` — debug: dump every input/button/label in the settings panel

## Hard rules (every one hit for real)

- **All locators on `fr`, never `page`** — the builder is a cross-origin iframe
- **Naive UI menus: `.n-base-select-menu.last()` then `.first()` inside** — stale portals stay hidden in the DOM
- **Never `nth()` on n-select for rules** — index drifts as rules accumulate; use placeholder-text selectors (done in `addFieldJumpRule`)
- **Escape the modal before toolbar Save** — otherwise Save discards unsaved rules
- **Toolbar Save twice** — one click isn't enough; handle the "Third-party scripts" Proceed alert (done in `saveSurvey`)
- **Fresh page per account** on fleet runs — reused tabs throw ERR_ABORTED after the first builder nav
- **Verify IDs before fleet runs** — a wrong location ID silently redirects with no error

## Fleet rollout (same edit across many accounts)

Loop over accounts, fresh `context.newPage()` each, set `LOCATION_ID`/`BUILDER_ID` per account, call
the helpers, `saveSurvey()`, persist a done-list to disk so you can resume. **Max 4 parallel workers**
— GHL rate-limits at 5+.

---
*Infrastructure proven fleet-tested across 69 GHL sub-accounts (Jun 2026). ⚠️ helpers are documented
patterns — verify on one account before fleet use. Source toolkit v1.0, 15 Jun 2026.*
