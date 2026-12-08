const assert = require("node:assert/strict");
const { chromium } = require("playwright");

const origin = process.env.LEARNING_TEST_ORIGIN || "http://localhost:3010";

(async () => {
  const browser = await chromium.launch({ channel: "msedge", headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    const saved = new Map();
    saved.set("phrase:一起", { phrase: "一起", note: "Together", active: true });
    const generated = [];
    const question = { id: "90000000-0000-4000-8000-000000000001", mandarin: "我们一起吃饭的时候很开心。", difficulty: "beginner" };
    await page.route("**/chapbackend-api/**", async route => {
      const endpoint = new URL(route.request().url()).pathname.replace("/chapbackend-api", "");
      const method = route.request().method();
      let result = {};
      if (endpoint === "/me") result = { chapp_user_id: "focus-owner" };
      if (endpoint === "/login-completions") result = { source_state: "ready" };
      if (endpoint === "/attempts" || endpoint === "/exercises/failed") result = [];
      if (endpoint === "/practice-focus") {
        if (method === "GET") result = [...saved.values()];
        else {
          result = route.request().postDataJSON();
          saved.set((result.kind ?? "phrase") + ":" + result.phrase, result);
        }
      }
      if (endpoint === "/exercises" && method === "POST") {
        generated.push(route.request().postDataJSON());
        result = question;
      }
      if (endpoint === "/exercises/" + question.id) result = question;
      await route.fulfill({ json: result });
    });

    await page.goto(origin + "/practice");
    await page.getByRole("navigation", { name: "Practice modes" }).getByRole("link", { name: "Concepts" }).click();
    await page.waitForURL("**/concepts");
    await page.getByRole("heading", { name: "Saved concepts" }).waitFor();
    await page.getByLabel("Item type").selectOption("grammar");
    await page.getByLabel("Grammar concept").fill("在…的时候");
    await page.getByLabel("Note (optional)").fill("When something happens");
    await page.getByRole("button", { name: "Add concept" }).click();
    await page.getByRole("checkbox", { name: /在…的时候/ }).check();
    await page.getByRole("checkbox", { name: /一起/ }).check();
    await page.getByRole("button", { name: "Practice selected (2)" }).click();
    await page.getByText(question.mandarin, { exact: true }).waitFor();
    assert.deepEqual(generated[0].focus_phrases, ["一起"]);
    assert.deepEqual(generated[0].focus_concepts, ["在…的时候"]);
    assert.equal(await page.getByText("Together", { exact: true }).isVisible(), false);

    assert.equal(await page.getByText("When something happens", { exact: true }).isVisible(), false);
    await page.getByRole("button", { name: "Back to concepts" }).click();
    assert.equal(await page.getByRole("checkbox", { name: /在…的时候/ }).isChecked(), true);
    await page.reload();
    await page.getByRole("checkbox", { name: /在…的时候/ }).waitFor();
    await page.getByText("Together", { exact: true }).waitFor();
    await page.getByRole("button", { name: "Pause 一起" }).click();
    await page.getByRole("button", { name: "Resume 一起" }).waitFor();
    assert.equal(await page.getByRole("checkbox", { name: /一起/ }).isDisabled(), true);
    assert.equal(generated.length, 1);
    console.log("Concept practice passed on mobile.");
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
