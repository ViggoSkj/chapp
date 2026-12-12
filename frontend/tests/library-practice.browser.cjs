const assert = require("node:assert/strict");
const { chromium } = require("playwright");

const empty = name => ({ skill: name, tested: false, encounters: 0, produced: 0, demonstrated: 0,
  missed: 0, partial: 0, assisted: 0, inferred: 0, reported: 0, last_practice_day: null });
const common = { form: "还", kind: "character", roles: [], groups: [], manual: false };
const history = { ...common, id: "history", reading: null, meaning: null, anki_linked: false, anki_eligible: false,
  practisable: false, unidentified: true, character_history: true,
  skills: [{ ...empty("reading"), inferred: 3, last_practice_day: "2026-12-10" }, empty("listening"),
    { ...empty("writing"), inferred: 1 }] };
const named = { ...common, id: "named", reading: "huán", meaning: "return", anki_linked: true, anki_eligible: true,
  practisable: true, unidentified: false, skills: [{ ...empty("reading"), tested: true, demonstrated: 3, missed: 1 },
    empty("listening"), empty("writing")], xp: 45, xp_tracks: [{ track: "reading", xp: 30 }, { track: "revisit", xp: 15 }] };
const practiceOnly = { ...history, id: "book-history", form: "书" };
const another = { ...named, id: "person", form: "人", reading: "rén", meaning: "person", skills: [empty("reading"), empty("listening"), empty("writing")], xp: 0, xp_tracks: [] };


async function check() {
  const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL ?? "chrome", headless: true });
  try {
    for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
      const page = await browser.newPage({ viewport });
      await page.route("**/chapbackend-api/**", route => {
        const url = new URL(route.request().url());
        if (url.pathname.endsWith("/me")) return route.fulfill({ json: { chapp_user_id: "learner" } });
        if (url.pathname.endsWith("/library")) {
          const query = url.searchParams.get("query");
          const rows = [history, named, practiceOnly, another];
          return route.fulfill({ json: query ? rows.filter(use => use.form === query) : rows });
        }
        return route.fulfill({ status: 404 });
      });
      await page.goto(`${process.env.LEARNING_TEST_ORIGIN ?? "http://127.0.0.1:3315"}/library`, { timeout: 60000 });
      await page.getByText("Characters with practice history", { exact: true }).waitFor({ timeout: 30000 });
      assert.equal(await page.getByText("Characters with practice history", { exact: true }).locator("+ dd").textContent(), "2");
      assert.equal(await page.getByText("Directly tested uses", { exact: true }).locator("+ dd").textContent(), "1");
      assert.equal(await page.locator(".libgrid .tile").count(), 2);
      const returnCard = page.getByRole("group", { name: "还 huán, return", exact: true });
      // Every skill keeps its bar; the practice count only appears in the hover text.
      const reading = returnCard.getByRole("img", { name: "Reading: 75% right in direct tests · Also in 3 exercises you scored 90%+ on", exact: true });
      await reading.waitFor();
      assert.equal(await reading.locator(".mbar").count(), 1);
      assert.equal(await reading.getAttribute("title"), "Reading: 75% right in direct tests · Also in 3 exercises you scored 90%+ on");
      const writing = returnCard.getByRole("img", { name: "Writing: not directly tested · Also in 1 exercise you scored 90%+ on", exact: true });
      await writing.waitFor();
      assert.equal(await writing.locator(".mbar").count(), 1);
      await returnCard.getByRole("img", { name: "Listening: not directly tested", exact: true }).waitFor();
      assert.equal(await page.locator(".libgrid").getByText("3×").count(), 0);
      const xp = returnCard.getByRole("img", { name: "45 XP earned from rounds that tested this meaning: Reading 30 · Revisit 15", exact: true });
      assert.equal(await xp.textContent(), "45 XP");
      assert.equal(await page.getByRole("group", { name: "人 rén, person", exact: true }).locator(".txp.zero").textContent(), "0 XP");
      await page.getByRole("button", { name: "Read, not heard", exact: true }).click();
      assert.equal(await page.locator(".libgrid .tile").count(), 1);
      await page.getByRole("button", { name: "From practice", exact: true }).click();
      assert.equal(await page.locator(".libgrid .tile").count(), 1);
      await page.getByRole("link", { name: "书", exact: true }).waitFor();
      await page.getByRole("button", { name: "List", exact: true }).click();
      const listWriting = page.getByRole("img", { name: "Writing: not measured. Not tested yet. Also in 1 exercise you scored 90%+ on", exact: true });
      await listWriting.waitFor();
      assert.equal(await listWriting.getAttribute("title"), "Also in 1 exercise you scored 90%+ on");
      assert.equal(await page.getByText("from practice").count(), 0);
      await page.locator(".librow .act").getByText("45 XP", { exact: true }).waitFor();
      await page.getByRole("link", { name: "Open 还 huán", exact: true }).click();
      await page.getByRole("region", { name: "Character practice" }).waitFor();
      assert.equal(await page.getByRole("region", { name: "Character practice" }).getByText("Reading", { exact: true }).locator("+ dd").textContent(), "3");
      await page.getByRole("img", { name: /^Reading: 75% \(estimate\)\. 4 graded answers/ }).waitFor();
      await page.getByText("From graded rounds that tested this meaning: Reading 30 · Revisit 15.", { exact: true }).waitFor();
      await page.getByRole("link", { name: "Library", exact: false }).filter({ hasText: "← Library" }).click();
      await page.getByRole("textbox", { name: "Search characters, words and patterns" }).fill("书");
      await page.getByRole("link", { name: "书", exact: true }).click();
      await page.getByRole("region", { name: "Character practice" }).waitFor();
      await page.getByText("No saved meaning yet.").waitFor();
      await page.close();
    }
    console.log("Verified library bars, hover-only practice counts, XP chips, and filtering on desktop and mobile.");
  } finally {
    await browser.close();
  }
}

check().catch(error => { console.error(error); process.exitCode = 1; });
