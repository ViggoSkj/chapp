const assert = require("node:assert/strict");
const { chromium } = require("playwright");

const lesson = {
  pattern: "first-then", title: "Sequence", rule: "Use 先 and 然后 to order actions.",
  reading: "我先吃饭，然后学习。", pinyin: "Wǒ xiān chīfàn, ránhòu xuéxí.",
  question: "What happens first?", choices: ["Eating", "Studying", "Sleeping"],
  correct: 0, explanation: "先 marks the first action.",
  situation: "Say you eat and then go to school.", hint: "Use 先 and 然后.",
  model: "我先吃饭，然后去学校。", pronunciation: "Wǒ xiān chīfàn, ránhòu qù xuéxiào.",
  translation: "I eat first, then go to school.",
};
const progress = { independent: 0, days: 0, learned: false, writing_attempts: 1, pattern_correct: 0 };

async function check() {
  const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL ?? "chrome" });
  const origin = process.env.LEARNING_TEST_ORIGIN ?? "http://127.0.0.1:3010";
  try {
    for (const [width, correct] of [[390, true], [1440, false]]) {
      const page = await browser.newPage({ viewport: { width, height: 900 } });
      await page.route("**/chapbackend-api/**", route => {
        const path = new URL(route.request().url()).pathname;
        const reply = json => route.fulfill({ json });
        if (path.endsWith("/me")) return reply({ chapp_user_id: "learner" });
        if (path.endsWith("/xp")) return reply({
          total: 0, level: { level: 1, level_xp: 0, level_needed: 100 }, tracks: [], pending_attempts: 0,
          today: { xp: 0, goal: 50 }, streak: { current: 0, best: 0, rest_days: 0, answered_today: false },
        });
        if (path.endsWith("/grammar/lessons")) return reply({ lessons: [lesson] });
        if (path.endsWith("/grammar/generate")) return reply({ id: "exercise", lesson });
        if (path.endsWith("/grammar/progress") || path.endsWith("/grammar/activity")) return reply(progress);
        if (path.endsWith("/grammar/check")) {
          const grade = correct ? { pattern_correct: true, meaning_correct: false, feedback: "Good sequence." }
            : { pattern_correct: false, feedback: "Use the target pattern." };
          return reply({ grade, progress: { ...progress, pattern_correct: Number(correct) } });
        }
        return route.fulfill({ status: 204 });
      });
      const click = name => page.getByRole("button", { name, exact: true }).click();
      await page.goto(origin + "/grammar");
      await click("Generate an exercise");
      await click("Eating");
      await click("Try it in writing");
      const answer = correct ? "我先洗手，然后做饭。" : "我吃饭去学校。";
      await page.getByLabel("Your Mandarin reply").fill(answer);
      await click("Check my reply");
      const verdict = page.locator("article [role=status]");
      await verdict.getByText(correct ? "Pattern used correctly" : "Pattern needs practice").waitFor();
      assert.doesNotMatch(await verdict.innerText(), /meaning/i);
      assert.equal(await page.getByText("Writing meaning").count(), 0);

      await page.goto(origin + "/games");
      await click("Combine two thoughts");
      await page.getByLabel("Mandarin reply").fill(answer);
      await click("Check answer");
      await page.locator("article [role=status]").filter({ hasText: correct ? "Correct." : "Review this one." }).waitFor();
      console.log("Grammar writing and games passed at", width);
      await page.close();
    }
  } finally {
    await browser.close();
  }
}

check().catch(error => { console.error(error); process.exitCode = 1; });
