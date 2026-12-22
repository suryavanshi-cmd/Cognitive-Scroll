import { chromium, firefox, webkit } from "playwright";
import { preview } from "vite";
import { AxeBuilder } from "@axe-core/playwright";
import { mkdirSync } from "node:fs";
import assert from "node:assert/strict";
import { deck } from "../src/engine.ts";
const server = await preview({ preview: { host: "127.0.0.1", port: 4444 } });
const url = server.resolvedUrls.local[0],
  list = deck(120);
mkdirSync("tmp/screens", { recursive: true });
try {
  for (const engine of [chromium, firefox, webkit]) {
    const name = engine.name();
    if (process.env.ONLY && name !== process.env.ONLY) continue;
    const b = await engine.launch(
      name === "chromium" ? { executablePath: process.env.CHROMIUM_PATH } : {},
    );
    try {
      const ctx = await b.newContext({
        viewport: { width: 390, height: 844 },
        hasTouch: true,
      });
      const p = await ctx.newPage(),
        errors = [];
      p.on("pageerror", (e) => errors.push(e.message));
      p.setDefaultTimeout(6000);
      const loc = (x) => p.locator(x),
        click = (x) => loc(x).click(),
        wait = (x) => loc(x).first().waitFor();
      const shot = async (id) =>
        p.screenshot({ path: "tmp/screens/" + name + "-" + id + ".png" });
      const state = () =>
        p.evaluate(() => JSON.parse(localStorage.getItem("brainscroll.v1")));
      const move = async (i) => {
        await p.evaluate((i) => {
          const el = document.querySelector(".feed");
          el.scrollTop = el.clientHeight * i;
        }, i);
        await wait('.feed[data-index="' + i + '"] .scene');
      };
      await p.goto(url);
      await wait(".welcome");
      await shot("welcome");
      await p.getByRole("button", { name: "25", exact: true }).click();
      assert.match(
        await p.locator(".welcome-feedback").innerText(),
        /Try again/,
      );
      await p.getByRole("button", { name: "70", exact: true }).click();
      assert.match(await p.locator(".welcome-feedback").innerText(), /Correct/);
      await p.getByRole("button", { name: "Take a mindful pause" }).click();
      await wait(".welcome-breathe");
      await p.getByRole("button", { name: "End mindful pause" }).click();
      if (name === "chromium") {
        const violations = (
          await new AxeBuilder({ page: p })
            .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
            .analyze()
        ).violations;
        assert.deepEqual(
          violations.map((v) => v.id),
          [],
        );
      }
      await p.getByRole("button", { name: "Start exploring" }).click();
      await wait(".answers");
      await p.waitForTimeout(530);
      console.log(
        name,
        await p.evaluate(() => ({
          loadedMs: performance.getEntriesByType("navigation")[0].loadEventEnd,
        })),
      );
      await shot("home");
      await click("[aria-label=Bookmark]");
      await click("[aria-label=Sound]");
      await p.reload();
      await wait(".answers");
      assert.equal((await state()).saved.length, 1);
      await loc(".answers button")
        .nth(2)
        .evaluate((e) => {
          e.click();
          e.click();
        });
      await wait(".feedback");
      await p.waitForTimeout(470);
      assert.equal((await state()).attempts.length, 1);
      assert.equal((await state()).won.length, 1);
      await shot("answer");
      await click("[aria-label=Replay]");
      await wait(".scene[data-phase=study]");
      await p.keyboard.press("ArrowDown");
      await wait(".k1");
      await p.waitForTimeout(600);
      await p.keyboard.press("ArrowUp");
      await wait(".k0");
      await p.waitForTimeout(550);
      await click("nav button:last-child");
      if ((await state()).timed)
        await loc("button[role=switch]").first().click();
      await click("[aria-label=Close]");
      assert.equal((await state()).timed, false);
      if (name === "chromium") {
        const violations = (
          await new AxeBuilder({ page: p })
            .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
            .analyze()
        ).violations;
        console.log(
          "axe",
          violations.map((v) => [v.id, v.nodes[0].html]),
        );
        assert.equal(violations.length, 0);
        await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
        await ctx.setOffline(true);
        await p.reload();
        await wait(".answers");
        await ctx.setOffline(false);
        await p.setViewportSize({ width: 1440, height: 900 });
        await p.waitForTimeout(600);
        await shot("desktop");
        await p.setViewportSize({ width: 390, height: 844 });
        const session = await ctx.newCDPSession(p);
        const touch = async (type, y) =>
          session.send("Input.dispatchTouchEvent", {
            type,
            touchPoints: y ? [{ x: 150, y }] : [],
          });
        await touch("touchStart", 620);
        for (let y = 590; y > 150; y -= 38) {
          await touch("touchMove", y);
          await p.waitForTimeout(17);
        }
        await touch("touchEnd");
        await wait(".k1");
        await p.waitForTimeout(650);
        for (let i = 1; i < 10; i++) {
          await move(i);
          await p.waitForTimeout(420);
          await shot("puzzle" + i);
          const a = list[i];
          if (a.options.length)
            await loc(".answers button")
              .nth(a.options.indexOf(a.answer))
              .click();
          else if (i === 2) await loc(".grid button").nth(+a.answer).click();
          else if (i === 3) {
            for (const n of a.data) await loc(".grid button").nth(n).click();
          } else if (i === 5) await click(".signal.go");
          else if (i === 8) {
            for (const v of a.answer)
              await click('.keys button[aria-label="' + v + '"]');
            await click("[aria-label=Submit]");
          }
          await wait(".feedback");
          assert.ok(
            (await loc(".feedback").innerText()).match(/Correct|ms/),
            "Puzzle " + i,
          );
        }
        await click("nav button:nth-child(4)");
        await shot("stats");
        await click("[aria-label=Close]");
        await move(0);
        const metrics = () =>
          p.evaluate(() => ({
            nodes: document.querySelectorAll("*").length,
            scenes: document.querySelectorAll(".scene").length,
            heap: performance.memory?.usedJSHeapSize,
          }));
        await session.send("HeapProfiler.collectGarbage");
        console.log("before", await metrics());
        const start = Date.now();
        for (let i = 1; i <= 100; i++) await move(i);
        await session.send("HeapProfiler.collectGarbage");
        console.log(
          "100 snaps ms",
          Date.now() - start,
          "after",
          await metrics(),
        );
        assert.equal((await metrics()).scenes, 1);
        await p.evaluate(() => localStorage.clear());
        await p.reload();
        await p.getByRole("button", { name: "Skip to puzzles" }).click();
        await wait(".answers");
        await click(".timer");
        await p.waitForTimeout(350);
        await click(".timer");
        await wait(".cover");
        await p.waitForTimeout(300);
        await click(".cover");
        await p.evaluate(() => {
          Object.defineProperty(document, "hidden", {
            value: true,
            configurable: true,
          });
          document.dispatchEvent(new Event("visibilitychange"));
        });
        await p.waitForTimeout(800);
        await p.evaluate(() => {
          delete document.hidden;
          document.dispatchEvent(new Event("visibilitychange"));
        });
        await p.waitForTimeout(3970);
        assert.equal((await state()).attempts.length, 0);
        await wait(".feedback");
        assert.equal((await state()).attempts[0].value, null);
      }
      assert.deepEqual(errors, []);
      console.log(name, "PASS");
    } finally {
      await b.close();
    }
  }
} finally {
  await server.close();
}
