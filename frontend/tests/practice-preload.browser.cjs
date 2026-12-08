const assert = require("node:assert/strict");
const { chromium } = require("playwright");

const origin = process.env.LEARNING_TEST_ORIGIN || "http://127.0.0.1:3010";
const reading = { id: "reading", mandarin: "你你好。", difficulty: "beginner" };
const listening = { id: "listening", mandarin: "", difficulty: "beginner",
  listening: { length_level: 0, character_difficulty: 0 } };
const next = { ...listening, id: "next" };
const questions = new Map([reading, listening, next].map(question => [question.id, question]));
const calls = [];
const responseAudio = { content_type: "audio/mpeg", audio_data: "SUQzAQ==" };

(async () => {
  const browser = await chromium.launch({ channel: process.env.LEARNING_TEST_BROWSER || "msedge", headless: true });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.addInitScript(() => {
    window.audioStarts = 0;
    window.Audio = class {
      constructor(src) { this.src = src; this.paused = true; }
      async play() { this.paused = false; window.audioStarts++; }
      pause() { this.paused = true; }
    };
  });
  await page.route("**/chapbackend-api/**", async route => {
    const url = new URL(route.request().url());
    const path = url.pathname.replace("/chapbackend-api", "");
    const body = route.request().postDataJSON();
    calls.push({ path, body });
    const exercise = path.split("/")[2];
    let data;
    if (path === "/me") data = { chapp_user_id: "learner" };
    else if (path === "/login-completions") data = { source_state: "ready" };
    else if (path === "/exercises/failed") data = [];
    else if (path === "/attempts") data = [reading, reading, listening].map((question, index) =>
      ({ id: "old-" + index, exercise_id: question.id, text: "Old answer", submitted_at: "2026-11-01T10:00:00Z" }));
    else if (path === "/exercises") data = calls.filter(call => call.path === "/exercises").length === 1 ? listening : next;
    else if (path.startsWith("/exercises/") && path.endsWith("/sound")) data = responseAudio;
    else if (path.endsWith("/attempts")) {
      const question = questions.get(exercise);
      data = { answer: { id: "new-" + exercise, exercise_id: exercise, text: body.text, submitted_at: "2026-11-11T10:00:00Z" },
        question: { ...question, content: { mandarin: reading.mandarin, english: "Hello", pinyin: "nǐ nǐ hǎo" } },
        assessments: [{ id: "grade", state: "completed", result: { correctness: 1, feedback: "Correct", suggested_translation: "Hello" } }] };
    } else if (path === "/learning-help/sound") data = responseAudio;
    else if (path === "/learning-help/character") data = { reply: { text: "Cached " + body.character, language: "en" },
      pronunciation: { text: "nǐ", language: "zh-Latn-pinyin" } };
    else if (path === "/learning-help") data = { reply: { text: "Phrase context", language: "en" } };
    else if (path.endsWith("/events") || path === "/usage/events") data = { accepted: true };
    else if (path.startsWith("/exercises/")) data = questions.get(exercise);
    else return route.fulfill({ status: 404, json: {} });
    await route.fulfill({ json: data });
  });

  const soundRequests = id => calls.filter(call => call.path === `/exercises/${id}/sound`).length;
  const count = path => calls.filter(call => call.path === path).length;
  const button = name => page.getByRole("button", { name, exact: true });
  try {
    await page.goto(origin + "/practice?exercise=reading");
    await page.getByRole("textbox", { name: "Your English translation" }).waitFor();
    await waitFor(() => soundRequests("reading") === 1);
    assert.equal(await button("Listen").count(), 0);
    assert.equal(count("/learning-help/sound"), 0);
    assert.equal(count("/learning-help/character"), 0);
    await page.getByRole("textbox", { name: "Your English translation" }).fill("Hello");
    await button("Submit for grading").click();
    await waitFor(() => count("/learning-help/sound") === 2 && count("/learning-help/character") === 2);
    assert.equal(await page.evaluate(() => window.audioStarts), 0);
    assert.ok(calls.filter(call => call.path === "/learning-help/character")
      .every(call => call.body.cached_only && call.body.context.attempt_id === "new-reading"));
    await button("Listen").click();
    await button("Replay audio").waitFor();
    assert.equal(soundRequests("reading"), 1);
    await button("Explore 你").first().click();
    await page.getByText("Cached 你", { exact: true }).waitFor();
    assert.equal(count("/learning-help/character"), 2);

    await page.goto(origin + "/practice");
    await button("Shuffle saved questions").click();
    const current = page.getByRole("region", { name: "Current exercise" });
    await current.getByRole("heading", { name: "Shuffled practice" }).waitFor();
    const shuffled = [];
    for (let index = 0; index < 2; index++) {
      shuffled.push(new URL(page.url()).searchParams.get("exercise"));
      assert.equal(await current.getByRole("textbox").inputValue(), "");
      assert.equal(await current.getByText("Old answer").count(), 0);
      if (index === 0) {
        await current.getByRole("textbox").fill("A fresh answer");
        await button("Submit for grading").click();
        await button("Next saved question").click();
        await page.waitForURL(url => url.searchParams.has("exercise") && url.searchParams.get("exercise") !== shuffled[0]);
      } else await button("Skip question").click();
    }
    await button("Shuffle again").waitFor();
    assert.deepEqual(shuffled.sort(), ["listening", "reading"]);
    assert.equal(count("/exercises"), 1, "The only generation so far is the normal reading preview.");
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));

    calls.length = 0;
    await page.goto(origin + "/listening");
    await button("Start listening practice").click();
    await button("Listen").waitFor();
    await button("Don’t know").click();
    await waitFor(() => soundRequests("next") === 1);
    assert.equal(new URL(page.url()).searchParams.get("attempt"), "new-listening");
    await button("Next listening exercise").click();
    await page.waitForURL(url => url.searchParams.get("exercise") === "next");
    await button("Listen").click();
    await button("Replay audio").waitFor();
    assert.equal(soundRequests("next"), 1);
    assert.deepEqual(errors, []);
    console.log("Passed shuffled saved practice and audio/definition preparation.");
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });

async function waitFor(condition) {
  const deadline = Date.now() + 8000;
  while (!condition()) {
    if (Date.now() > deadline) throw new Error("Expected background request was not observed.");
    await new Promise(resolve => setTimeout(resolve, 30));
  }
}
