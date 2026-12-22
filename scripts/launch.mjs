/** Local-first launch desk. Produces reviewable drafts; never publishes. */
import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { basename, resolve } from "node:path";
import { pathToFileURL } from "node:url";
const platforms = [
  "Instagram Reels",
  "YouTube Shorts",
  "TikTok",
  "Facebook Reels",
  "LinkedIn",
  "X",
];

export function createLaunchPlan({
  url,
  video = null,
  date = new Date().toISOString().slice(0, 10),
}) {
  const link = new URL(url);
  if (link.protocol !== "https:" || link.username || link.password)
    throw Error("Use a public HTTPS product URL");
  const hook = "What if scrolling felt a little more meaningful?";
  const value =
    "Meet BrainScroll: short, interactive puzzles for memory, logic and mental math. Play at your own pace.";
  const cta = "Try the free web experience";
  const captions = {
    "Instagram Reels": `${hook}\n${value}\nTry BrainScroll — link in bio.\n#BrainScroll #BrainGames #MindfulScrolling`,
    "YouTube Shorts": `${value}\n${cta}: ${link.href}\n#Shorts #BrainScroll`,
    TikTok: `${hook} Try one puzzle with me. Find BrainScroll in our bio. #BrainScroll #Puzzle`,
    "Facebook Reels": `${hook}\n${value}\n${cta}: ${link.href}`,
    LinkedIn: `I built BrainScroll, a local-first web app exploring a more intentional way to scroll. It turns short-form content into playable challenges. I'd love feedback on the first experience. ${link.href}`,
    X: `Meet BrainScroll: an interactive puzzle feed for a more intentional scroll. Try a challenge and tell us what you think: ${link.href}`,
  };
  return {
    campaign: "BrainScroll first challenge",
    date,
    video,
    status: "draft",
    productUrl: link.href,
    agents: {
      ceo: {
        objective: "Validate the first experience with real users",
        measures: [
          "first challenge completion",
          "return visits",
          "qualitative feedback",
        ],
        decision:
          "No paid acquisition or new platform build until initial feedback.",
      },
      creative: {
        storyboard: [
          { seconds: "0–3", shot: "Mindful welcome", voice: hook },
          {
            seconds: "3–9",
            shot: "Show the 30 ÷ ½ + 10 challenge",
            voice: "Can you solve this?",
          },
          {
            seconds: "9–15",
            shot: "Reveal 70 and explain the reciprocal",
            voice: "Dividing by half is multiplying by two.",
          },
          {
            seconds: "15–23",
            shot: "Swipe to memory and visual puzzles",
            voice: "Play, learn, and move on when you're ready.",
          },
          {
            seconds: "23–30",
            shot: "Show BrainScroll name and URL",
            voice: cta,
          },
        ],
      },
      seo: {
        title: "BrainScroll — Mindful Scrolling & Interactive Brain Games",
        description:
          "Play quick math, memory, logic and visual puzzles. Try a challenge with no account required.",
        terms: [
          "brain games",
          "mental math puzzles",
          "memory games",
          "mindful scrolling",
        ],
      },
      review: {
        approvalRequired: true,
        checklist: [
          "Verify public product link",
          "Watch final video with captions",
          "Check music/asset rights",
          "Confirm no credentials or private data",
          "Avoid medical or guaranteed cognitive-improvement claims",
          "Verify each platform's current limits and account permissions",
        ],
      },
    },
    posts: platforms.map((platform) => ({
      platform,
      title: "A little more thinking | BrainScroll",
      caption: captions[platform],
      status: "draft",
      approvalRequired: true,
      video: video?.name ?? null,
      publishedId: null,
    })),
  };
}
function main() {
  const args = Object.fromEntries(
    process.argv.slice(2).map((x) => {
      const i = x.indexOf("=");
      return [x.slice(2, i), x.slice(i + 1)];
    }),
  );
  let video = null;
  if (args.video) {
    const file = resolve(args.video);
    if (!existsSync(file)) throw Error("Video not found");
    const info = spawnSync(
      "ffprobe",
      ["-v", "error", "-show_format", "-show_streams", "-of", "json", file],
      { encoding: "utf8" },
    );
    if (info.status !== 0)
      throw Error(
        "ffprobe failed: install FFmpeg and provide a readable video",
      );
    const parsed = JSON.parse(info.stdout),
      stream = parsed.streams.find((s) => s.codec_type === "video");
    if (!stream) throw Error("No video stream found");
    video = {
      name: basename(file),
      sha256: createHash("sha256").update(readFileSync(file)).digest("hex"),
      width: stream.width,
      height: stream.height,
      duration: Number(parsed.format.duration),
    };
    if (!Number.isFinite(video.duration) || video.duration <= 0)
      throw Error("Invalid duration");
    video.reviewNotes = [
      video.width < video.height
        ? "Portrait video; verify text safe areas"
        : "Non-portrait; review crop for short-form platforms",
      "Check platform-specific durations before posting",
    ];
  }
  const plan = createLaunchPlan({
    url: args.url ?? "https://brainscroll-play.vercel.app",
    video,
  });
  const dir = resolve(args.out ?? "exports/launch");
  mkdirSync(dir, { recursive: true });
  writeFileSync(
    resolve(dir, "campaign.json"),
    JSON.stringify(plan, null, 2) + "\n",
  );
  writeFileSync(
    resolve(dir, "captions.md"),
    plan.posts.map((p) => `## ${p.platform}\n\n${p.caption}\n`).join("\n"),
  );
  console.log(
    "Launch drafts ready:",
    dir,
    "— manual approval required; nothing published.",
  );
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(resolve(process.argv[1])).href
)
  main();
