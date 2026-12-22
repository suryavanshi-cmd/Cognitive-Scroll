# BrainScroll

[Play BrainScroll](https://brainscroll-play.vercel.app) · [Architecture and data model](docs/architecture.md) · [Test record](docs/verification.md)

A mobile-first puzzle feed with ten game types, 120 seeded rounds, three themes and a daily challenge. The browser draws the entire scene using React, SVG and CSS. Vite keeps this pilot local-first. No account, database or API key is needed for practice.

![Desktop challenge](docs/desktop.jpg)

## Play

- Pick an answer immediately or press the 5s play button to start the clock. Replay runs the animated introduction and timed reveal. Profile → Countdown timer switches to untimed practice. Memory previews still disappear and the reaction cue still changes.
- Swipe up, scroll or use the arrow keys. Scroll back to review an answer. Explore opens a specific puzzle type. Daily uses the local calendar date.
- Tap the odd tile directly. For grid recall, tap the previously lit cells in any order. The last required tap submits automatically. For number recall, enter digits and press the check mark.
- Correct answers award 10, 20 or 30 XP once per saved puzzle ID. Timeouts never count as incorrect attempts. Stats shows performance on these games only.
- Profile holds bookmarks, likes, local review flags, audio, reduced motion and theme controls. Share sends a reproducible puzzle link. No scores or private codes are included.
- On iPhone, open the HTTPS link in Safari and use Share → Add to Home Screen. On desktop or Android, use the browser install option where available. Finish one online load before going offline.

![Mobile play and stats](docs/mobile.jpg)

## Run on a Mac

Install Node 24 or newer. Use a current browser. From Terminal run

```sh
git clone https://github.com/suryavanshi-cmd/Cognitive-Scroll.git
cd Cognitive-Scroll
npm ci
npm run dev
```

Open the local URL printed by Vite. For service worker and offline checks, stop the dev server and run

```sh
npm run build
npm run preview
```

Only the production build registers the service worker. Clear site data to reset local attempts, settings, cached assets and backup revision tracking. A cloud snapshot survives that reset. Vite preview does not host the optional Vercel API.

## Test and generate

```sh
npm test
npm run generate:puzzles -- --count=100
npm run validate:content
npx playwright install chromium firefox webkit
npm run build
npm run test:e2e
```

Generated JSON goes to `exports/puzzles.json`. Validation generates a fresh deterministic set. Use `ONLY=chromium npm run test:e2e` to run the full Chromium path alone. Set `CHROMIUM_PATH` for a system Chromium binary. Screenshots are stored under `tmp/screens`.

## Render social video

Install FFmpeg with H.264 and AAC encoding, for example via `brew install ffmpeg`. Build once after each edit. A local browser seeks through the scene, then FFmpeg encodes the frames with synthesized sounds.

```sh
npm run build
npm run render:video -- --id=math-fraction-0001
npm run render:batch -- --count=1
```

The output folder includes MP4, JPEG, SRT and JSON metadata. Options include `--fps=60`, `--size=landscape`, `--size=square`, `--voice=/path/to/voice.wav` and `--brand=MyBrand`. Defaults are 1080 × 1920 and 30 FPS. A batch runs serially to limit memory. Allow several hundred MB of temporary disk space. The fraction timeline is verified. Other templates reuse its 20-second schedule and need editorial review before posting. Nothing is automatically published.

## Deploy

Import this repo in Vercel using the Vite preset, project root at the repository root, Node 24+, `npm run build` and output directory `dist`. Deploy the main branch. The public demo supports offline play with no environment variables. The optional backup endpoint uses two server environment variables listed in `.env.example`. The pilot database has already been provisioned. For a new database only, see the [setup notes](docs/architecture.md).

## Pilot boundaries

- The play URL is public. Only cloud backups are limited to ten codes. These codes are bearer credentials. Send each code privately to one person and never publish the list.
- Choose Profile → Pilot backup. Enter the code and Save. To move devices, choose Restore before playing. Restoring replaces that browser's local profile. Save again manually after practice. Concurrent changes return a conflict. There is no merge or account recovery.
- Progress is per browser. Separate people sharing one device should use separate browser profiles. Keep the last 800 attempt records and up to 500 IDs per collection. XP is derived from retained wins. A flag stays in the profile and does not notify a moderator.
- English only. This build uses fixed difficulty bands and practice links. Future work includes authentication and automatic sync, localization of remaining interface strings, spaced repetition, more generators, moderation and optional AI-reviewed content. Add advanced 3D, creator tools and native distribution after validating the pilot.


## Mindful welcome and launch desk

First-time visitors can try an untimed math challenge, take an optional mindful pause and choose a practice category before opening the feed. The category prioritizes existing puzzles while retaining variety. Shared challenge links and render mode bypass onboarding; returning users resume directly. Clearing local site data resets the welcome choice. The preview challenge is not included in statistics.

Create a reviewable cross-platform launch package (no external AI key or publishing credentials required):

```sh
npm run launch:prepare
npm run launch:prepare -- --video=/absolute/path/to/demo.mp4 --url=https://brainscroll-play.vercel.app
```

The local launch desk validates the video stream using FFprobe when provided, records its fingerprint, and generates a strategy, storyboard, SEO metadata and distinct captions for Instagram, YouTube, TikTok, Facebook, LinkedIn and X in `exports/launch/`. Role-based drafting is deterministic, not autonomous AI agent execution. Review each draft, country/platform availability, account permissions, asset rights and video requirements before publishing. No posts are sent or scheduled.
