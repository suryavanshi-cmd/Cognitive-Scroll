import React, { useState } from "react";
import { ChevronRight, CalendarDays } from "lucide-react";
import { games, themes } from "./en.ts";
import { generate, resolve, type Puzzle } from "./engine.ts";
import { schema, type Progress, day, xp, streak } from "./storage.ts";
import { icons } from "./Scene.tsx";
function Pilot({ s, update }: { s: Progress; update: (p: Progress) => void }) {
  const [code, enter] = useState(""),
    [message, notify] = useState(""),
    [loading, set] = useState(false);

  async function backup(write: boolean) {
    if (!/^[a-f0-9]{40}$/.test(code))
      return notify("Enter your private 40-character code.");
    if (
      !write &&
      !confirm("Replace local progress and settings with this backup?")
    )
      return;
    set(true);
    try {
      const hash = new Uint8Array(
        await crypto.subtle.digest("SHA-256", new TextEncoder().encode(code)),
      );
      const key = "brainscroll.revision." + Array.from(hash).join(".");
      const revision = Number(localStorage.getItem(key) ?? 0);
      const res = await fetch("/api/pilot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code,
          ...(write ? { expected: revision, payload: s } : {}),
        }),
      });
      const body = await res.json();
      if (body.error === "conflict")
        return notify(
          "A backup already exists or has changed. Restore to continue, or keep playing locally.",
        );
      if (body.error === "invalid") return notify("Code not recognized.");
      if (!res.ok || body.error) throw Error();
      if (!body.progress) return notify("No backup here yet.");
      if (!write) update(schema.parse(body.progress));
      localStorage.setItem(key, String(body.revision));
      notify(write ? "Backup saved." : "Progress restored.");
    } catch {
      notify("Backup unavailable. Your local progress stays here.");
    } finally {
      set(false);
    }
  }
  return (
    <details>
      <summary>Pilot backup</summary>
      <p>
        Save progress and preferences to a private slot. Anyone with its code
        can access it. Restore replaces local data.
      </p>
      <input
        type="password"
        disabled={loading}
        value={code}
        onChange={(e) => {
          enter(e.target.value.trim());
        }}
        autoComplete="off"
        placeholder="Private pilot code"
        aria-label="Private pilot code"
      />
      <div className="row">
        <button disabled={loading} onClick={() => backup(true)}>
          Save
        </button>
        <button disabled={loading} onClick={() => backup(false)}>
          Restore
        </button>
      </div>
      <p role="status">{message}</p>
    </details>
  );
}
export function Panels({
  page,
  s,
  update,
  jump,
}: {
  page: number;
  s: Progress;
  update: (v: Progress) => void;
  jump: (p: Puzzle) => void;
}) {
  const answered = s.attempts.filter((a) => a.value !== null),
    wins = answered.filter((a) => a.win);
  const sorted = answered.map((a) => a.ms).sort((a, b) => a - b);
  const n = answered.length,
    median = n
      ? (sorted[Math.floor(n / 2)] + sorted[Math.floor((n - 1) / 2)]) / 2000
      : 0;
  const accuracy = (a: typeof answered) =>
    a.length
      ? Math.round((100 * a.filter((x) => x.win).length) / a.length) + "%"
      : "—";
  const daily = generate(
    100000 + Math.floor(Date.parse(day()) / 86400000),
    Math.floor(Date.parse(day()) / 86400000) % 10,
    2,
  );
  const row = (p: Puzzle, label?: string) => {
    const Icon = icons[p.kind];
    return (
      <button key={p.id} className="list" onClick={() => jump(p)}>
        <Icon />
        {p.title}
        <small>{label ?? p.category}</small>
        <ChevronRight size={17} />
      </button>
    );
  };
  if (page === 1)
    return (
      <>
        {games.map((_, i) =>
          row(generate(i + 10 * ((1 + answered.length) % 1000), i, 1)),
        )}
      </>
    );
  if (page === 2)
    return (
      <>
        <CalendarDays size={50} />
        <h2>
          {new Date().toLocaleDateString("en", {
            weekday: "long",
            month: "long",
            day: "numeric",
          })}
        </h2>
        <p>
          {s.won.includes(daily.id)
            ? "Solved today! Replay anytime."
            : "One puzzle for everyone today."}
        </p>
        {row(daily)}
        <h3>This week</h3>
        <p>
          {answered.filter((a) => Date.now() - a.at < 604800000).length}{" "}
          attempts over the last seven days · {streak(s)} day streak
        </p>
      </>
    );
  if (page === 3)
    return (
      <>
        <div className="metrics">
          {[
            [n, "Attempted"],
            [wins.length, "Correct"],
            [accuracy(answered), "Accuracy"],
            [n ? median.toFixed(1) + "s" : "—", "Median time"],
          ].map(([v, l]) => (
            <div key={l}>
              {v}
              <small>{l}</small>
            </div>
          ))}
        </div>
        <h3>Practice by category</h3>
        {[...new Set(games.map((g) => g[1]))].map((c) => {
          const a = answered.filter((t) => resolve(t.id)?.category === c);
          return row(
            generate(
              10 + games.findIndex((g) => g[1] === c),
              games.findIndex((g) => g[1] === c),
              1,
            ),
            c + " · " + accuracy(a),
          );
        })}
        <h3>Try again</h3>
        {[
          ...new Set(
            answered
              .filter((t) => !t.win && !s.won.includes(t.id))
              .map((t) => t.id),
          ),
        ]
          .reverse()
          .slice(0, 10)
          .map((id) => row(resolve(id)!))}
        <p>
          In-app performance only. Timeouts and skips don’t count toward
          accuracy.
        </p>
      </>
    );
  return (
    <>
      <div className="profile">
        <img src="/icon.svg" alt="" width="54" />
        <div>
          Local player
          <small>
            Level {1 + Math.floor(xp(s) / 100)} · {xp(s)} XP · {streak(s)} day
            streak
          </small>
        </div>
      </div>
      <h3>Theme</h3>
      <div className="row">
        {themes.map((t, i) => (
          <button
            key={t}
            aria-pressed={s.theme === i}
            onClick={() => update({ ...s, theme: i })}
          >
            {t}
          </button>
        ))}
      </div>
      {(["timed", "sound", "motion"] as const).map((k, i) => (
        <button
          className="list"
          key={k}
          role="switch"
          aria-checked={s[k]}
          onClick={() => update({ ...s, [k]: !s[k] })}
        >
          {["Countdown timer", "Sound effects", "Reduce motion"][i]}
          <small>{s[k] ? "On" : "Off"}</small>
        </button>
      ))}
      <Pilot s={s} update={update} />
      <h3>Saved puzzles · {s.saved.length}</h3>
      {!s.saved.length && <p>Tap the bookmark to save a puzzle here.</p>}
      {s.saved.map((id) => row(resolve(id)!))}
      <details>
        <summary>Liked · {s.liked.length}</summary>
        {s.liked.map((id) => row(resolve(id)!))}
      </details>
      <details>
        <summary>Flagged for review · {s.reports.length}</summary>
        <p>Flags stay on this device unless you back up.</p>
        {s.reports.map((id) => row(resolve(id)!))}
      </details>
    </>
  );
}
