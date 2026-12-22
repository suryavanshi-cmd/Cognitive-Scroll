# Architecture

```mermaid
flowchart TD
    A[Versioned seed] --> B[Generator and solver]
    B --> C[Validated puzzle]
    C --> D[Active React scene]
    D --> E[Local progress]
    E --> F[Stats and practice]
    E -->|Manual backup| G[Vercel function]
    G --> H[Supabase pilot RPC]
    C --> I[Playwright frame seeking]
    I --> D
    I --> J[FFmpeg export]
```

## Puzzle contract

`src/engine.ts` holds the Zod schema, deterministic random generator, template registry, answer rules, deck and timeline. Each puzzle carries version, stable ID, kind, difficulty, seed, copy, data array, choices, solution, explanation, preview delay, time limit and XP. The first ID is `math-fraction-0001`. Subsequent IDs use `v1-kind-seed-level`. Changing the interpretation of a seed needs a new version so shared links and prior attempts remain reproducible.

| Kind | Data and answer rule |
| --- | --- |
| 0 | A, B, C with B positive. A divided by 1/B plus C yields A × B + C. |
| 1 | Start and step. Answer is the fifth term. |
| 2 | Odd tile index and the two distinct shape IDs. |
| 3 | Sorted unique indices in a 4 × 4 grid. Compare sets after the final selection. |
| 4 | Addend and two factors. Multiply first. |
| 5 | Seeded wait in milliseconds. Early taps fail. Reaction time includes display and input latency. |
| 6 | Repeating group of unique symbols. Use position 5 modulo period. |
| 7 | Binary mask. Each 1 renders one star. Count the ones. |
| 8 | Digit sequence. Compare the original string including internal zeros. |
| 9 | Piece ID, starting orientation and four choice orientations. Handedness and dot location identify a piece. |

For another template, extend the kind range, generator registry, deck rotation and labels in `src/en.ts`. Add a renderer and icon in `src/Scene.tsx`, a solution check in `tests/unit.mjs` and a Playwright interaction. Keep data, drawing and scoring aligned. Avoid changing old kind numbers. The ten-item rotation is currently fixed.

The scroll container has 120 lightweight snap positions. Only the nearest scene is mounted. All definitions are computed up front. A frame callback uses elapsed time, pauses when hidden and is cancelled on scene cleanup. Browser history of the current round is in memory. Long-lived progress is validated in `src/storage.ts`. The service worker precaches the build artifacts and excludes the pilot API.

## Live pilot data

```mermaid
erDiagram
    PILOT_SLOTS ||--o| SAVES : owns
    PILOT_SLOTS {
        smallint seat PK
        bytea code_hash UK
        boolean enabled
    }
    SAVES {
        smallint seat PK,FK
        integer revision
        jsonb progress
        timestamptz updated_at
    }
```

The private schema `brainscroll` has two tables with RLS and no direct grants to client roles. The RPC `public.brainscroll_pilot_v1` checks the SHA-256 digest of a randomly generated 160-bit code, serializes changes per seat, compares revisions and limits document size. The server function posts JSON to that RPC with a publishable key. It never needs a service role. The app keeps a digest-keyed revision locally. The raw pilot code is not saved by the app. No user names or email addresses are requested. Snapshot contents are game history, settings and collections. The database owner can read snapshots.

For a fresh Supabase database, run `supabase/migrations/001_pilot.sql` once. Run `node scripts/slots.mjs` locally once, keep `tmp/BrainScroll-pilot-codes.txt` private, then run the generated `tmp/slots.sql` in the SQL editor. Do not rerun against the current pilot. Set SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY in the hosting project's production environment and redeploy. Never commit local settings or codes.

Operator queries for a specified seat use a bound parameter. Confirm the seat before deleting a snapshot.

```sql
select p.seat, p.enabled, s.revision, s.updated_at
from brainscroll.pilot_slots p left join brainscroll.saves s using (seat)
order by p.seat;

update brainscroll.pilot_slots set enabled = false where seat = $1;
delete from brainscroll.saves where seat = $1;
```

## Proposed account model for phase two

This section is a design only. Keep future data in the same isolated schema.

| Relations | Keys and access |
| --- | --- |
| auth.users, profiles | Profile user_id references the auth user with deletion cascade. Owner only. |
| puzzle_categories, puzzle_templates, puzzle_versions, puzzle_instances | Category → template → immutable version → instance. Unique version, seed and difficulty tuple. Read reviewed instances only. |
| practice_sessions, puzzle_attempts, user_skill_statistics | User and instance foreign keys. Index attempts by user and time. Composite skill key on user and category. Owner-only rows. |
| likes, bookmarks, user_achievements | Composite key on user and instance or achievement. Owner-only rows. |
| achievements, daily_challenges | Reviewed catalog. Daily date and locale map to one instance. |
| recommendation_history, reported_puzzles | User, instance, timestamp and reason. Users read their own rows. Reviewers use separate grants. |
| content_reviews, video_exports | Version, reviewer or creator, status and timestamp. Restrict creation and updates to staff roles. |

Use checked status values, positive durations, bounded difficulty and explicit owner policies on both reads and writes. Index referencing keys. Add per-user deletion tests, request throttling, abuse controls and audited role separation before wider distribution.
