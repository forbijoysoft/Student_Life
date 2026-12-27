import { preview } from "vite";
import {testDrive} from "./drive-test.mjs";
import { excerpts, streamAnswer } from "./tutor.js";
import PowerPoint from "pptxgenjs";
import { chromium } from "playwright";
import assert from "node:assert/strict";
const pages = Array.from(
  { length: 12 },
  (_, i) => "Slide " + (i + 1) + "\n" + (i === 7 ? "Mitochondria" : "Other"),
).join("\n\n");
assert.match(excerpts(pages, "Explain slide 8"), /Slide 8\nMitochondria/);
assert.match(excerpts(pages, "What are mitochondria?"), /Slide 8/);
const updates = [];
const mock = {
  chat: {
    completions: {
      async *create(options) {
        assert.equal(options.extra_body.enable_thinking, false);
        for (const content of ["First", " part"])
          yield { choices: [{ delta: { content } }] };
      },
    },
  },
};
await streamAnswer(
  mock,
  [],
  (s) => updates.push(s),
  () => false,
);
assert.deepEqual(updates, ["First", "First part"]);
assert.equal(
  await streamAnswer(
    mock,
    [],
    () => assert.fail(),
    () => true,
  ),
  "",
);
const server = await preview({
  preview: { host: "127.0.0.1", port: 4177, strictPort: true },
});
const browser = await chromium.launch({ channel: "msedge" });
try {
  const p = await browser.newPage();
  p.setDefaultTimeout(5000);
  p.on("pageerror", console.error);
  p.on("dialog", async (d) => {
    console.log(d.message());
    await d.dismiss();
  });
  await p.goto("http://127.0.0.1:4177");
  const click = (text) =>
    p
      .getByText(text, { exact: true })
      .filter({ visible: true })
      .first()
      .click();
  await click("New folder");
  await p.fill("input[name=titleInput]", "Math");
  await click("Save");
  await click("Math");
  await click("New note");
  await p.fill("input[name=titleInput]", "Limits");
  await click("Save");
  await p.fill("textarea", "Sample text");
  await p.waitForTimeout(300);
  await p.reload();
  await click("Limits");
  assert.equal(await p.inputValue("textarea"), "Sample text");
  const divider = p.locator(".divider");
  const box = await divider.boundingBox();
  assert(box.x > 700 && (await p.locator(".tutorPanel").isVisible()));
  await p.mouse.move(box.x, box.y + 50);
  await p.mouse.down();
  await p.mouse.move(600, box.y + 50);
  await p.mouse.up();
  assert(Math.abs((await divider.boundingBox()).x - 600) < 10);
  await p.setViewportSize({ width: 390, height: 844 });
  await click("AI Tutor");
  await p.locator(".prompt input").fill("What is a limit?");
  await click("Material");
  assert(await p.locator("textarea").isVisible());
  await p.setViewportSize({ width: 1280, height: 720 });
  assert.equal(await p.inputValue(".prompt input"), "What is a limit?");
  await p.getByLabel("Tutor model").selectOption("web");
  await p.getByLabel("Send question").click();
  assert.match(
    await p.inputValue(".handoff textarea"),
    /Sample text[\s\S]*What is a limit/,
  );
  assert.equal(
    await p.locator(".handoff a").getAttribute("href"),
    "https://gemini.google.com/app",
  );
  await p.addInitScript(() => {
    Object.defineProperty(navigator, "userAgent", { value: "Chrome/150" });
    Object.defineProperty(window, "LanguageModel", {
      value: {
        availability: async () => "available",
        create: async () => ({
          destroy() {},
          async *promptStreaming() {
            yield "Test ";
            yield "answer";
          },
        }),
      },
    });
  });
  await p.reload();
  await click("Limits");
  await p.getByLabel("Tutor model").selectOption("nano");
  await p.locator(".prompt input").fill("Test");
  await p.getByLabel("Send question").click();
  await p.locator(".assistant").filter({ hasText: "Test answer" }).waitFor();
  await p.getByLabel("Tutor model").selectOption("online");
  await p.route("https://openrouter.ai/auth?*", (route) => {
    const url = new URL(route.request().url());
    assert.equal(url.searchParams.get("code_challenge_method"), "S256");
    return route.fulfill({
      status: 302,
      headers: {
        location: url.searchParams.get("callback_url") + "?code=mock",
      },
    });
  });
  await p.route("https://openrouter.ai/api/v1/auth/keys", (route) =>
    route.fulfill({ json: { key: "mock" } }),
  );
  await p.route("https://openrouter.ai/api/v1/chat/completions", (route) => {
    const payload = route.request().postDataJSON();
    assert.equal(payload.model, "openrouter/free");
    assert(payload.messages[0].content.includes("Sample text"));
    assert(!payload.messages[0].content.includes("Test answer"));
    return route.fulfill({
      contentType: "text/event-stream",
      body: 'data: {"choices":[{"delta":{"content":"Online reply"}}]}\n\ndata: [DONE]\n\n',
    });
  });
  await click("Connect OpenRouter");
  await p.getByText("Disconnect OpenRouter").waitFor();
  await p.locator(".prompt input").fill("Explain");
  await p.getByLabel("Send question").click();
  await p.locator(".assistant").filter({ hasText: "Online reply" }).waitFor();
  await click("My library");
  await p.setInputFiles("input[type=file]", {
    name: "lecture.pdf",
    mimeType: "application/pdf",
    buffer: await p.pdf(),
  });
  await click("lecture.pdf");
  await p.waitForSelector("iframe");
  await click("My library");
  const deck = new PowerPoint();
  for (const name of ["First slide text", "Second slide text"])
    deck.addSlide().addText(name, { x: 1, y: 1, w: 6, h: 1 });
  const original = await deck.write({ outputType: "nodebuffer" });
  await p.setInputFiles("input[type=file]", {
    name: "slides.pptx",
    mimeType:
      "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    buffer: original,
  });
  await click("slides.pptx");
  await p.waitForFunction(
    () => document.querySelector(".stage img")?.naturalWidth > 0,
  );
  await p.getByLabel("Zoom in").click();
  await p.locator(".stage").hover();
  await p.mouse.wheel(0, 500);
  await p.waitForFunction(() => document.querySelector(".stage").scrollTop > 0);
  await p.waitForFunction(
    () => document.querySelector('img[alt="Slide 2"]')?.naturalWidth > 0,
  );
  assert(
    (
      await p
        .locator('img[alt="Slide 2"]')
        .evaluate(async (img) => (await fetch(img.src)).text())
    ).includes("Second slide text"),
  );
  const download = p.waitForEvent("download");
  await click("Original");
  const { readFile } = await import("node:fs/promises");
  assert.deepEqual(await readFile(await (await download).path()), original);
  await click("My library");
  await p.setViewportSize({ width: 390, height: 844 });
  assert(await p.evaluate(() => document.body.scrollWidth <= innerWidth));
  console.log("Smoke tests passed");
  await testDrive(browser);
  console.log("Drive tests passed");
} finally {
  await browser.close();
  await server.close();
}
