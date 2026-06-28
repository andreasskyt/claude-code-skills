// example-task.js — copy this, edit the steps, run with:
//   LOCATION_ID=xxx BUILDER_ID=yyy BUILDER_TYPE=survey node example-task.js
//
// Helpers come from ./builder.js — see that file for the full list.
const B = require("./builder");

(async () => {
  const { browser, page, fr } = await B.openBuilder();

  // 1. Audit what's there first (always safe)
  await B.readSurveyStructure(fr);
  await B.shot(page, "before");

  // 2. ⚠️ Edit a question label (verify on one account first)
  // await B.editQuestionLabel(fr, page, "What was the outcome", "What was the outcome of the appointment?");

  // 3. ✅ Conditional logic — open modal once, add all rules, then save
  // await B.openConditionsModal(fr, page);
  // await B.addFieldJumpRule(fr, page, "Status of Appointment", "No showed", "Notes");
  // await B.addSlideJumpRule(fr, page, "P7", "Notes");

  // 4. Save (toolbar, twice — handled inside)
  await B.saveSurvey(fr, page);

  console.log("Done. Screenshots:", B.OUT);
  await browser.close();
})();
