const assert = require("node:assert/strict");
const { chromium } = require("playwright");

// Use a disposable staging learner. This flow generates a question and saves an answer.
async function main() {
  const { WORKBENCH_ORIGIN, WORKBENCH_USERNAME, WORKBENCH_PASSWORD, WORKBENCH_ANSWER } = process.env;
  assert.ok(WORKBENCH_ORIGIN && WORKBENCH_USERNAME && WORKBENCH_PASSWORD && WORKBENCH_ANSWER,
    "Set WORKBENCH_ORIGIN, WORKBENCH_USERNAME, WORKBENCH_PASSWORD and WORKBENCH_ANSWER.");
  const browser = await chromium.launch({ channel: "msedge" });
  try {
    const page = await browser.newPage();
    const origin = new URL(WORKBENCH_ORIGIN).origin;
    await page.goto(origin + "/translate");
    await page.locator("main").getByRole("link", { name: "Sign in", exact: true }).click();
    await page.getByLabel("Username").fill(WORKBENCH_USERNAME);
    await page.getByLabel("Password").fill(WORKBENCH_PASSWORD);
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await page.waitForURL(origin + "/translate");
    await page.getByRole("region", { name: "Your level" }).getByText(/^Level \d+$/).waitFor();
    await page.getByRole("button", { name: "Generate a sentence", exact: true }).click();
    await page.getByRole("textbox", { name: /Your English translation/ }).fill(WORKBENCH_ANSWER);
    await page.getByRole("button", { name: "Check answer" }).click();
    await page.waitForURL(url => url.pathname === "/translate" && url.searchParams.has("attempt"),
      { timeout: 90000 });
    const id = new URL(page.url()).searchParams.get("attempt");
    const read = path => page.evaluate(async route => {
      const response = await fetch("/chapbackend-api" + route, { cache: "no-store" });
      if (!response.ok) throw new Error(`Reading saved practice returned HTTP ${response.status}.`);
      return response.json();
    }, path);
    const review = await read("/attempts/" + id);
    assert.equal(review.answer.text, WORKBENCH_ANSWER);
    const grade = review.assessments.find(item => item.state === "completed" && item.result);
    assert.ok(grade, "The grading provider must have completed the assessment.");
    const award = await read("/xp/attempts/" + id);
    assert.equal(award.pending, false);
    const expected = `+${award.amount} XP`;
    await page.getByText(expected, { exact: true }).waitFor();
    await page.reload();
    await page.getByText(expected, { exact: true }).waitFor();
    await page.getByText(grade.result.feedback, { exact: true }).first().waitFor();
    assert.equal(new URL(page.url()).searchParams.get("attempt"), id);
    console.log("Verified sign-in, generation, submission, persisted grade and server XP after reload.");
  } finally {
    await browser.close();
  }
}

main().catch(error => { console.error(error.message); process.exitCode = 1; });
