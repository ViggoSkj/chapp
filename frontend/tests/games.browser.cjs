const assert = require("node:assert/strict");
const { chromium } = require("playwright");

const sequence = ["Bought fruit", "Had lunch", "Read a book"];
const lesson = {
  pattern: "completed", title: "Completed events",
  reading: "昨天上午，我买了一个苹果。中午，我吃了米饭。下午，我在家看了一本书。",
  question: "What happened in order?", choices: [...sequence].reverse(),
  explanation: "Follow the time words.",
};

async function checkPassage(page, revealed) {
  const passage = page.locator("article p").filter({ hasText: lesson.reading });
  await passage.waitFor();
  const layout = await passage.evaluate(p => {
    const [first, second] = [...p.children].map(c => c.getBoundingClientRect());
    return { horizontal: second.left > first.left && second.top === first.top,
      fits: p.scrollWidth <= p.clientWidth && document.documentElement.scrollWidth <= innerWidth };
  });
  assert.ok(layout.horizontal, "The first two characters should read left to right");
  assert.ok(layout.fits, "The passage should wrap within the viewport");
  assert.equal(await passage.getByRole("button", { name: "Explore 昨" }).count(), revealed ? 1 : 0);
}

async function check() {
  const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL ?? "chrome" });
  try {
    for (const width of [1440, 390]) {
      const page = await browser.newPage({ viewport: { width, height: 900 } });
      await page.route("**/chapbackend-api/**", route => {
        const path = new URL(route.request().url()).pathname;
        if (path.endsWith("/me")) return route.fulfill({ json: { chapp_user_id: "learner" } });
        if (path.endsWith("/grammar/lessons")) return route.fulfill({ json: { lessons: [lesson] } });
        if (path.endsWith("/grammar/generate")) return route.fulfill({ json: { id: "story", lesson, sequence } });
        return route.fulfill({ status: 204 });
      });
      await page.goto((process.env.LEARNING_TEST_ORIGIN ?? "http://127.0.0.1:3010") + "/games");
      const click = name => page.getByRole("button", { name, exact: true }).click();
      await click("Order a mini-story");
      await checkPassage(page, false);
      if (process.env.LEARNING_TEST_OUTPUT) {
        await page.locator("article").screenshot({ path: `${process.env.LEARNING_TEST_OUTPUT}/mini-story-${width}.png` });
      }
      for (const choice of sequence) await click(choice);
      await click("Check answer");
      await page.locator("article [role=status]").filter({ hasText: "Correct." }).waitFor();
      await checkPassage(page, true);
      console.log("Mini-story passed at", width);
      await page.close();
    }
  } finally {
    await browser.close();
  }
}

check().catch(error => { console.error(error); process.exitCode = 1; });
