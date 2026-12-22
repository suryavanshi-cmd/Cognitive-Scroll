import React, { useEffect, useState, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  Heart,
  Bookmark,
  Share2,
  RotateCcw,
  Volume2,
  VolumeX,
  Flag,
  House,
  Compass,
  CalendarDays,
  ChartNoAxesColumn,
  UserRound,
  Flame,
  Zap,
  ChevronUp,
  ChevronDown,
  X,
  ChevronsUp,
} from "lucide-react";
import { Space } from "./Space.tsx";
import { Scene, type Result } from "./Scene.tsx";
import { deck, generate, resolve, type Puzzle } from "./engine.ts";
import { labels } from "./en.ts";
import {
  load,
  save,
  xp,
  streak,
  tone,
  quiet,
  recordAttempt,
  type Progress,
} from "./storage.ts";
import { Panels } from "./Panels.tsx";
import "./style.css";
import { Welcome, readWelcome, WELCOME_KEY, type Goal } from "./Welcome.tsx";
const params = new URLSearchParams(location.search);
const shared = resolve(params.get("p") ?? "");
const movie = params.has("render");
function practiceDeck(goal: Goal) {
  const list = deck(120);
  if (shared) {
    const at = list.findIndex((p) => p.id === shared.id);
    if (at > 0) list[at] = list[0];
    list[0] = shared;
    return list;
  }
  if (goal === "Mix it up") return list;
  const preferred = list.filter((p) => p.category === goal);
  const others = list.filter((p) => p.category !== goal);
  return preferred
    .flatMap((p, i) => [p, ...others.slice(i * 2, i * 2 + 2)])
    .concat(others.slice(preferred.length * 2));
}
declare global {
  interface Window {
    seek: (ms: number) => void;
  }
}
function App({ goal }: { goal: Goal }) {
  const [puzzles] = useState(() => practiceDeck(goal));
  const [s, update] = useState(load),
    [index, setIndex] = useState(0),
    [page, setPage] = useState(0),
    [hidden, hide] = useState(document.hidden);
  const [rev, restart] = useState(0),
    [cinema, animate] = useState(false),
    [override, replace] = useState<Puzzle | null>(null);
  const [message, toast] = useState(""),
    [frame, seek] = useState(0);
  const feed = useRef<HTMLDivElement>(null),
    history = useRef(new Map<string, Result>()),
    dialog = useRef<HTMLDialogElement>(null);
  const p = override ?? puzzles[index];
  window.seek = seek;
  const change = (i: number) => {
    if (i === index) return;
    setIndex(i);
    replace(null);
    animate(false);
    quiet();
  };
  function go(i: number) {
    if (i >= puzzles.length) {
      go(0);
      toast("Round complete · 120 puzzles");
      return;
    }
    const f = feed.current!;
    f.scrollTo({
      top: Math.max(0, i) * f.clientHeight,
      behavior: s.motion ? "instant" : "smooth",
    });
  }
  function jump(a: Puzzle) {
    setPage(0);
    replace(a);
    animate(false);
    history.current.delete(a.id);
    restart((v) => v + 1);
  }
  function replay() {
    history.current.delete(p.id);
    animate(s.timed && !s.motion);
    restart((v) => v + 1);
  }
  function done(r: Result) {
    history.current.set(p.id, r);
    update((v) => recordAttempt(v, p, r.value, r.ms));
    if (s.sound && r.value !== null) tone(r.value === p.answer);
  }
  function toggle(field: "liked" | "saved" | "reports") {
    const list = s[field],
      has = list.includes(p.id);
    update({
      ...s,
      [field]: has
        ? list.filter((id) => id !== p.id)
        : [p.id, ...list].slice(0, 500),
    });
    toast(
      has
        ? "Removed"
        : field === "reports"
          ? "Flagged locally in Profile"
          : field === "saved"
            ? "Saved to Profile"
            : "Liked",
    );
  }
  async function share() {
    const url = location.origin + "/?p=" + p.id;
    try {
      if (navigator.share)
        await navigator.share({ title: "BrainScroll · " + p.title, url });
      else {
        await navigator.clipboard.writeText(url);
        toast("Link copied");
      }
    } catch (e) {
      if ((e as Error).name !== "AbortError")
        prompt("Copy challenge link", url);
    }
  }
  useEffect(() => {
    if (!movie && !save(s)) toast("Storage unavailable · playing in memory");
  }, [s]);
  useEffect(() => {
    if (message) {
      const timer = setTimeout(() => toast(""), 1800);
      return () => clearTimeout(timer);
    }
  }, [message]);
  useEffect(() => {
    function visibility() {
      hide(document.hidden);
      if (document.hidden) quiet();
    }
    function key(e: KeyboardEvent) {
      if (page || movie) return;
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        go(index + (e.key === "ArrowDown" ? 1 : -1));
      }
    }
    function align() {
      const f = feed.current!;
      f.scrollTop = index * f.clientHeight;
    }
    document.addEventListener("visibilitychange", visibility);
    window.addEventListener("keydown", key);
    window.addEventListener("resize", align);
    return () => {
      document.removeEventListener("visibilitychange", visibility);
      window.removeEventListener("keydown", key);
      window.removeEventListener("resize", align);
    };
  }, [page, index, s.motion]);
  useEffect(() => {
    if (page) {
      dialog.current?.showModal();
      quiet();
    } else dialog.current?.close();
  }, [page]);
  const actions = [
    ["Like", Heart, () => toggle("liked"), s.liked.includes(p.id)],
    ["Bookmark", Bookmark, () => toggle("saved"), s.saved.includes(p.id)],
    ["Share", Share2, share],
    ["Replay", RotateCcw, replay],
    [
      "Sound",
      s.sound ? Volume2 : VolumeX,
      () => {
        if (!s.sound) tone(true);
        else quiet();
        update({ ...s, sound: !s.sound });
      },
      s.sound,
    ],
    [
      "Report incorrect puzzle",
      Flag,
      () => toggle("reports"),
      s.reports.includes(p.id),
    ],
  ] as const;
  return (
    <main
      className={
        "theme" +
        s.theme +
        (s.motion ? " reduced" : "") +
        (movie ? " movie" : "") +
        (hidden || page ? " frozen" : "")
      }
    >
      <Space />
      <header>
        <button
          className="brand"
          onClick={() => {
            replace(null);
            go(0);
            animate(false);
          }}
        >
          <img src="/icon.svg" alt="" />
          BrainScroll
        </button>
        <div className="scores">
          <button
            onClick={() => setPage(2)}
            aria-label={streak(s) + " day streak"}
          >
            <Flame />
            {streak(s)}
          </button>
          <button onClick={() => setPage(3)}>
            <Zap />
            {xp(s)} XP
          </button>
        </div>
      </header>
      <div
        ref={feed}
        className="feed"
        data-index={index}
        onScroll={(e) => {
          const f = e.currentTarget;
          change(
            Math.max(
              0,
              Math.min(
                puzzles.length - 1,
                Math.round(f.scrollTop / f.clientHeight),
              ),
            ),
          );
        }}
      >
        {puzzles.map((a, i) => (
          <article key={i} aria-hidden={i !== index}>
            {index === i && (
              <Scene
                key={p.id + ":" + rev + ":" + s.timed}
                p={p}
                initial={history.current.get(p.id)}
                paused={!!page || hidden}
                cinema={cinema}
                timed={s.timed}
                onDone={done}
                replay={replay}
                next={() => go(index + 1)}
                frame={movie ? frame : undefined}
                earned={s.won.includes(p.id)}
              />
            )}
          </article>
        ))}
      </div>
      <aside>
        {actions.map(([name, Icon, click, active]) => (
          <button
            title={name}
            aria-label={name}
            key={name}
            aria-pressed={active}
            onClick={() => click()}
          >
            <Icon fill={active && name !== "Sound" ? "currentColor" : "none"} />
          </button>
        ))}
      </aside>
      <div className="caption">
        <small>
          CHALLENGE {String(index + 1).padStart(2, "0")}{" "}
          <span>/ {puzzles.length}</span>
        </small>
        <h2>{p.title}</h2>
        <p>{p.description}</p>
        <div className="progress">
          <i style={{ width: ((index + 1) * 100) / puzzles.length + "%" }} />
        </div>
      </div>
      <button className="swipe" onClick={() => go(index + 1)}>
        <ChevronsUp size={18} /> Swipe up for next
      </button>
      <div className="arrows">
        <button
          aria-label="Previous"
          disabled={!index}
          onClick={() => go(index - 1)}
        >
          <ChevronUp />
        </button>
        <button aria-label="Next challenge" onClick={() => go(index + 1)}>
          <ChevronDown />
        </button>
      </div>
      <nav>
        {[House, Compass, CalendarDays, ChartNoAxesColumn, UserRound].map(
          (Icon, i) => (
            <button
              key={i}
              aria-current={page === i ? "page" : undefined}
              onClick={() => {
                if (i === 0 && override) replace(null);
                setPage(i);
              }}
            >
              <Icon size={22} />
              {labels[i]}
            </button>
          ),
        )}
      </nav>
      <dialog
        ref={dialog}
        onCancel={() => setPage(0)}
        onClick={(e) => {
          if (e.target === dialog.current) setPage(0);
        }}
        aria-label={labels[page]}
      >
        <div className="panel">
          <div className="heading">
            <h2>{labels[page]}</h2>
            <button aria-label="Close" onClick={() => setPage(0)}>
              <X />
            </button>
          </div>
          {page > 0 && <Panels page={page} s={s} update={update} jump={jump} />}
        </div>
      </dialog>
      {message && (
        <div className="toast" role="status">
          {message}
        </div>
      )}
      {movie && (
        <div className="mark">{params.get("brand") || "BrainScroll"}</div>
      )}
    </main>
  );
}
function Root() {
  const [goal, setGoal] = useState<Goal | null>(() =>
    movie || shared ? "Mix it up" : readWelcome(),
  );
  if (goal !== null) return <App goal={goal} />;
  return (
    <Welcome
      onStart={(g) => {
        try {
          localStorage.setItem(WELCOME_KEY, g);
        } catch {
          /* session still works */
        }
        setGoal(g);
      }}
    />
  );
}
createRoot(document.getElementById("root")!).render(<Root />);
if (import.meta.env.PROD && !movie && "serviceWorker" in navigator)
  navigator.serviceWorker
    .register("/sw.js")
    .catch(() => console.warn("Offline cache unavailable"));
