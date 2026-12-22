import { preview } from "vite";
import { chromium } from "playwright";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import { resolve, deck } from "../src/engine.ts";
const args = Object.fromEntries(
  process.argv.slice(2).map((x) => x.replace(/^--/, "").split("=")),
);
const fps = Number(args.fps ?? 30),
  size = args.size ?? "vertical",
  count = Number(args.count ?? 1);
const dims = {
  vertical: [540, 960],
  square: [540, 540],
  landscape: [960, 540],
}[size];
if (
  !dims ||
  ![30, 60].includes(fps) ||
  !Number.isInteger(count) ||
  count < 1 ||
  count > 100
)
  throw Error("Invalid format, fps or batch count");
const list =
  "batch" in args ? deck(count) : [resolve(args.id ?? "math-fraction-0001")];
if (list.some((p) => !p)) throw Error("Unknown puzzle");
const server = await preview({ preview: { host: "127.0.0.1", port: 4324 } });
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
});
fs.mkdirSync("exports", { recursive: true });
try {
  for (const puzzle of list) {
    const prefix = "exports/" + puzzle.id + "-" + size;
    const folder = fs.mkdtempSync("exports/frames-");
    const url = new URL(server.resolvedUrls.local[0]);
    url.search = new URLSearchParams({
      render: "1",
      p: puzzle.id,
      brand: args.brand ?? "BrainScroll",
    });
    const page = await browser.newPage({
      viewport: { width: dims[0], height: dims[1] },
      deviceScaleFactor: 2,
    });
    await page.goto(url.href);
    await page.waitForSelector("h1");
    await page.evaluate(() => document.fonts.ready);
    const cdp = await page.context().newCDPSession(page);
    for (let i = 0; i < fps * 20; i++) {
      const time = (i * 1000) / fps;
      await page.evaluate(async (ms) => {
        window.seek(ms);
        await new Promise((r) =>
          requestAnimationFrame(() => requestAnimationFrame(r)),
        );
        for (const anim of document.getAnimations()) {
          anim.pause();
          anim.currentTime = anim.animationName === "flip" ? ms - 12000 : ms;
        }
        const el = document.querySelector(".scene");
        const bot = document.querySelector(".bot");
        if (bot) bot.style.opacity = String(Math.min(1, ms / 400));
        const title = document.querySelector("h1");
        title.style.translate = "0 " + Math.max(0, 20 - ms / 25) + "px";
        title.style.opacity = String(Math.min(1, ms / 500));
        for (const [sel, start] of [
          [".answers", 5000],
          [".total", 16000],
          [".feedback", 10000],
        ]) {
          const node = el.querySelector(sel);
          if (node) {
            const a = Math.min(1, Math.max(0, (ms - start) / 360));
            node.style.scale = String(0.86 + 0.14 * a);
            node.style.opacity = String(a);
          }
        }
      }, time);
      const { data } = await cdp.send("Page.captureScreenshot", {
        format: "jpeg",
        quality: 94,
        clip: { x: 0, y: 0, width: dims[0], height: dims[1], scale: 2 },
      });
      const file = folder + "/" + i + ".jpg";
      fs.writeFileSync(file, Buffer.from(data, "base64"));
      if (i === fps * 6) fs.copyFileSync(file, prefix + ".jpg");
    }
    await page.close();
    const input = [
      "-y",
      "-loglevel",
      "error",
      "-framerate",
      String(fps),
      "-i",
      folder + "/%d.jpg",
    ];
    const tones = [5, 6, 7, 8, 9, 10, 10.18, 16, 16.18].map(
      (t, i) =>
        "sine=f=" +
        [660, 660, 660, 660, 880, 784, 988, 784, 1175][i] +
        ":d=0.18,afade=t=out:st=0.03:d=0.15,adelay=" +
        Math.round(t * 1000) +
        "[a" +
        i +
        "]",
    );
    input.push(
      "-f",
      "lavfi",
      "-i",
      tones.join(";") +
        ";" +
        tones.map((_, i) => "[a" + i + "]").join("") +
        "amix=inputs=9:normalize=0,apad=whole_dur=20",
    );
    if (args.voice)
      input.push(
        "-i",
        args.voice,
        "-filter_complex",
        "[1:a][2:a]amix=inputs=2:duration=first[a]",
        "-map",
        "0:v",
        "-map",
        "[a]",
      );
    const r = spawnSync(
      "ffmpeg",
      [
        ...input,
        "-t",
        "20",
        "-c:v",
        "libx264",
        "-threads",
        "4",
        "-crf",
        "18",
        "-preset",
        "veryfast",
        "-pix_fmt",
        "yuv420p",
        "-c:a",
        "aac",
        "-movflags",
        "+faststart",
        prefix + ".mp4",
      ],
      { stdio: "inherit" },
    );
    if (r.status !== 0) throw Error("FFmpeg failed");
    fs.rmSync(folder, { recursive: true });
    fs.writeFileSync(
      prefix + ".srt",
      `1
00:00:00,000 --> 00:00:05,000
${puzzle.hook}

2
00:00:05,000 --> 00:00:10,000
${puzzle.title}

3
00:00:10,000 --> 00:00:20,000
${puzzle.explanation.join(" ")}
`,
    );
    fs.writeFileSync(
      prefix + ".json",
      JSON.stringify(
        {
          title: puzzle.title,
          description: puzzle.hook + " " + puzzle.description,
          tags: ["#BrainScroll", "#Puzzle", "#" + puzzle.category],
        },
        null,
        2,
      ),
    );
    console.log("Rendered", prefix);
  }
} finally {
  await browser.close();
  await server.close();
}
