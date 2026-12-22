# Pilot verification · 22 December 2026

Build tested from commit `1bb8e579e09e6e2966994e6fd0a822e57e1ab833`. Generated screenshots show test progress only.

## Checks completed

| Check | Observed result |
| --- | --- |
| Strict TypeScript and production build | Passed. Vite printed informational React client directive warnings in the icon package. |
| Node tests | All four passed. Includes 10,000 generated arithmetic cases with independent arithmetic checks across three levels, 1,000 mixed puzzles, timeline boundaries, canonical answer, invalid data and a mocked API test. |
| Content commands | Generated and validated 100 instances. Runtime feed holds 120. |
| Chromium, Firefox, WebKit | All passed the 390 × 844 shared path for loading, bookmark persistence, sound toggle, single scoring on double click, replay, arrow navigation and untimed mode. |
| Chromium extended path | Correct submissions on all ten mechanics, touch swipe, pause and resume, simulated document visibility changes, timeout without a miss, offline reload and stats. |
| Accessibility | Automated axe scan of the initial Chromium screen returned zero violations under the selected WCAG 2 A/AA and 2.1 AA tags. Other states and assistive technology need manual review. |
| Browser layout | Inspected phone and desktop captures including 390 × 844 and 1440 × 900. Small-height layouts hide nonessential decoration and captions. |
| Production | Vercel READY. Home, manifest and service worker returned 200. GET on the POST-only backup route returned 405. A Chromium session answered 70, saw +10 XP and reloaded offline. Managed test proxy required a certificate override in that isolated browser session. A script policy console notice appeared. No browser override is part of the app. |
| Database | Ten enabled slots. Anonymous direct schema access denied. Invalid code and obsolete revision rejected. Live test read all ten empty slots, wrote and read the first, checked the second remained empty, then deleted only the marked QA snapshot. Final count was 10 enabled, 0 saves. |
| Video | Single and one-item batch paths exercised. Fixed half-resolution capture and verified the final batch with ffprobe. H.264, 1080 × 1920, 600 frames at 30 FPS, 20 seconds and AAC audio. Sampled the intro, equation, choices, answer, transformation and final result. |

## Measurements

These are observations from a managed Linux runner, one local Vite preview run per engine. They are neither production latency nor Mac or iPhone benchmarks.

| Metric | Result |
| --- | ---: |
| Local navigation load event, Chromium | 133.9 ms |
| Local navigation load event, Firefox | 420 ms |
| Local navigation load event, WebKit | 65 ms |
| 100 sequential programmatic snap changes with Playwright checks | 3,893 ms |
| Mounted game scenes before and after | 1 / 1 |
| DOM elements before and after | 659 / 659 |
| Main JS gzip estimate | 106.85 kB |
| CSS gzip estimate | 5.15 kB |
| Local font files combined | 46.81 kB |

The heap counter was coarse and cannot establish absence of memory leaks. Real-device FPS, physical swiping for 100 rounds, battery use, hardware audio, concurrent ten-user load, installation on physical iOS, all video formats and visual pixel baselines remain unverified. Reaction results are approximate.

## Issues corrected during QA

- Untimed memory could freeze on the last preview frame when the render throttle skipped the transition. The clock now forces that update.
- Restored the equals sign in the first equation and adjusted scale for small phones.
- Changed video capture scaling to encode full HD portrait frames.
- Kept the local revision per code digest across panel closures to protect manual backups from stale writes.
