import { chromium } from "playwright-core";
import { spawn } from "node:child_process";
import { once } from "node:events";
import assert from "node:assert/strict";
const port = 18000 + Math.floor(Math.random() * 10000);
const url = "http://127.0.0.1:" + port;
const server = spawn(process.execPath, ["server.mjs"], {
  env: { ...process.env, PORT: String(port) },
  stdio: ["ignore", "pipe", "inherit"],
});
let browser;
try {
  await Promise.race([
    once(server.stdout, "data"),
    once(server, "exit").then(() => {
      throw Error("Startup failed");
    }),
  ]);
  browser = await chromium.launch(
    process.env.BROWSER_PATH
      ? { executablePath: process.env.BROWSER_PATH }
      : { channel: "msedge" },
  );
  const page = await browser.newPage({ viewport: { width: 1320, height: 870 } });
  page.setDefaultTimeout(6500);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const click = (id) => page.click("#" + id);
  const fill = (id, text) => page.fill("#" + id, text);
  const read = (id) => page.innerText("#" + id);
  await page.goto(url);
  await page.selectOption("#mode", { index: 1 });
  if (process.env.CAPTURE === "1") await page.screenshot({ path: "preview.png", fullPage: true });
  assert.equal(await page.locator("article").count(), 5);
  await click("pause");
  assert.equal(await read("pause"), "Resume");
  await click("theme");
  assert.equal(await read("theme"), "Dark theme");
  await page.selectOption("#mode", { index: 0 });
  await page.waitForSelector("article");
  const [, ram, , storage] = await (await fetch(url + "/metrics")).json();
  assert.ok(ram >= 0 && ram <= 100 && storage >= 0 && storage <= 100);
  await page.setViewportSize({ width: 390, height: 840 });
  assert.ok(
    await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
    "Mobile overflow",
  );
  assert.deepEqual(errors, []);
  console.log("Passed");
} finally {
  await browser?.close();
  server.kill();
}
