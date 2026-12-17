const assert = require("node:assert/strict");
const { chromium } = require("playwright");

const prompt = "Tell your mom you like cats because they’re cute.";
const example = "妈，我喜欢猫，因为猫很可爱。";
const question = { id: "situation", mandarin: prompt, difficulty: "intermediate", answer_language: "zh-Hans", situation: true };
const answer = { id: "saved", exercise_id: question.id, text: "猫很可爱。", submitted_at: "2026-12-17T10:00:00Z" };
const review = {
  question: { ...question, content: { english: prompt, mandarin: example, pinyin: "Mā, wǒ xǐhuan māo, yīnwèi māo hěn kě’ài." } },
  answer,
  assessments: [{ id: "grade", state: "completed", result: { correctness: 0.5, naturalness: 1,
    feedback: "You said cats are cute. Tell her how you feel about them too.", suggested_translation: example } }],
};

async function check() {
  const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL ?? "chrome", headless: true });
  try {
    for (const width of [390, 1440]) {
      const page = await browser.newPage({ viewport: { width, height: 900 } });
      page.setDefaultTimeout(10000);
      await page.route("**/chapbackend-api/**", route => {
        const path = new URL(route.request().url()).pathname.split("/chapbackend-api/")[1];
        const mocks = {
          me: { chapp_user_id: "learner" }, "login-completions": { source_state: "ready" }, attempts: [],
          "exercises/situation": question, "exercises/situation/attempts": review, "attempts/saved": review,
          exercises: { ...question, id: "next", mandarin: "I like cats.", situation: false },
        };
        return path in mocks ? route.fulfill({ json: mocks[path] }) : route.fulfill({ status: 404 });
      });
      await page.goto((process.env.LEARNING_TEST_ORIGIN ?? "http://127.0.0.1:3379") + "/translate?skill=writing&exercise=situation");
      const card = page.getByRole("region", { name: "Current exercise" });
      await card.getByText(prompt).waitFor();
      assert.equal((await card.innerText()).includes("猫"), false);
      await card.getByLabel("Your reply in Mandarin").fill(answer.text);
      await card.getByRole("button", { name: "Check answer" }).click();
      await card.getByText("Message · 50%").waitFor();
      await page.reload();
      await card.getByText("Naturalness · 100%").waitFor();
      await card.getByText("One possible reply", { exact: true }).waitFor();
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
      await page.close();
    }
    console.log("Situation prompt, hidden example and saved scores verified at both widths.");
  } finally {
    await browser.close();
  }
}

check().catch(error => { console.error(error); process.exitCode = 1; });
