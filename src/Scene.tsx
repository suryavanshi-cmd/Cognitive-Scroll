import React, { useState, useRef, useEffect, useLayoutEffect } from "react";
import {
  Check,
  X,
  Delete,
  Play,
  Pause,
  Infinity as Unlimited,
  ChevronDown,
  RotateCcw,
  Sigma,
  Brain,
  Eye,
  Shapes,
  Zap,
  Orbit,
} from "lucide-react";
import { type Puzzle, phase } from "./engine.ts";
import { symbols, levels } from "./en.ts";
import { Bot } from "./Space.tsx";
export type Result = { value: string | null; ms: number };
export const icons = [
  Sigma,
  Brain,
  Eye,
  Brain,
  Sigma,
  Zap,
  Shapes,
  Eye,
  Brain,
  Orbit,
];
const items = Array.from({ length: 16 }, (_, i) => i);
function Shape({ n }: { n: number }) {
  return (
    <svg viewBox="0 0 40 40" role="img" aria-label={symbols[n]}>
      {n === 0 ? (
        <circle cx="20" cy="20" r="15" />
      ) : (
        <path
          d={
            [
              "",
              "M6 6h28v28H6z",
              "M20 3L38 35H2z",
              "M20 1L38 20 20 39 2 20z",
              "M20 1L26 14 39 15 29 25 32 39 20 32 8 39 11 25 1 15 14 14z",
              "M2 20L11 4H29L38 20 29 36H11z",
            ][n]
          }
        />
      )}
    </svg>
  );
}
function Piece({ n, angle }: { n: number; angle: number }) {
  return (
    <svg
      viewBox="0 0 80 80"
      role="img"
      aria-label={`Piece ${n + 1} rotated ${angle} degrees`}
      style={{ transform: "rotate(" + angle + "deg)" }}
    >
      <g transform={n % 2 ? "translate(80 0) scale(-1 1)" : ""}>
        <path d="M16 10h17v39h31v19H16z" />
        <circle
          cx={n > 1 ? 54 : 24}
          cy={n > 1 ? 58 : 20}
          r="5"
          fill="#141632"
        />
      </g>
    </svg>
  );
}
function Formula({ p, t }: { p: Puzzle; t: number }) {
  const [a, b, c] = p.data;
  if (t >= 16000)
    return (
      <div className="total" key="total">
        {p.answer}
      </div>
    );
  if (t >= 14400)
    return (
      <div className="equation" key="add">
        <strong>{a * b}</strong> + {c}
      </div>
    );
  return (
    <div
      className="equation"
      aria-label={`${a} divided by one over ${b} plus ${c}`}
    >
      {[
        a,
        t >= 13000 ? "×" : "÷",
        t >= 13000 ? (
          <strong key="b">{b}</strong>
        ) : (
          <strong key="f" className="frac">
            <span>1</span>
            <span>{b}</span>
          </strong>
        ),
        "+",
        c,
        "=",
        <strong key="q">?</strong>,
      ].map((v, i) => (
        <span
          key={i}
          className={i === 2 && t >= 12000 && t < 13000 ? "flip" : ""}
          style={{
            visibility: t < 2000 + i * 425 ? "hidden" : "visible",
            opacity: Math.min(1, Math.max(0, (t - 2000 - i * 425) / 300)),
            translate:
              Math.max(-30, Math.min(0, (t - 2300 - i * 425) / 10)) + "px 0",
            color: i === 1 && t >= 12000 ? "var(--green)" : undefined,
          }}
        >
          {v}
        </span>
      ))}
    </div>
  );
}
type Props = {
  p: Puzzle;
  paused: boolean;
  timed: boolean;
  cinema: boolean;
  initial?: Result;
  onDone: (r: Result) => void;
  replay: () => void;
  next: () => void;
  frame?: number;
  earned: boolean;
};
export function Scene({
  p,
  paused,
  timed,
  cinema,
  initial,
  onDone,
  replay,
  next,
  frame,
  earned,
}: Props) {
  const k = p.kind,
    d = p.data,
    Icon = icons[k],
    movie = frame !== undefined;
  const awarded = useRef(!earned && !initial);
  const [stopped, stop] = useState(false),
    [playing, play] = useState(cinema || k !== 0),
    [result, finish] = useState(initial);
  const opened = useRef(performance.now());
  useLayoutEffect(() => {
    if (!paused && !stopped) return;
    const start = performance.now();
    return () => {
      opened.current += performance.now() - start;
    };
  }, [paused, stopped]);
  const [selection, select] = useState<number[]>([]),
    [digits, type] = useState(""),
    [clock, setClock] = useState(0);
  const elapsed = useRef(0),
    last = useRef(0),
    closed = useRef(!!initial),
    cue = useRef(0);
  const intro = k === 0 && cinema ? 5000 : 0,
    ready = intro + p.prep,
    run = playing && !paused && !stopped && !movie;
  const done = movie ? frame >= 10000 : !!result;
  const t = movie ? frame : done ? 10000 + clock : clock + 5000 - intro;
  const shown = movie ? t >= 5000 : done || clock >= intro;
  const study = !done && (movie ? frame < 5000 : clock < ready);
  const left = movie ? 10000 - t : p.limit - Math.max(0, clock - ready);
  const response = movie ? p.answer : result?.value,
    correct = response === p.answer;
  const submit = (value: string | null) => {
    if (
      movie ||
      closed.current ||
      paused ||
      stopped ||
      document.hidden ||
      (!shown && k !== 5)
    )
      return;
    closed.current = true;
    const now = performance.now();
    const actual =
      !playing || !timed
        ? performance.now() - opened.current
        : elapsed.current + (last.current ? now - last.current : 0);
    const ms = Math.max(
      0,
      Math.round(
        k === 5 && cue.current ? actual - cue.current : actual - ready,
      ),
    );
    const r = {
      value: timed && playing && actual >= ready + p.limit ? null : value,
      ms,
    };
    elapsed.current = 0;
    last.current = 0;
    setClock(0);
    finish(r);
    onDone(r);
  };
  const submitRef = useRef(submit);
  useLayoutEffect(() => {
    submitRef.current = submit;
  });
  useEffect(() => {
    if (!run && !(!movie && done && !paused && !stopped)) {
      return;
    }
    let id = 0,
      draw = -100;
    function tick(now: number) {
      if (last.current) elapsed.current += Math.max(0, now - last.current);
      last.current = now;
      const ms = elapsed.current;
      if (!done && timed && ms >= ready + p.limit) {
        submitRef.current(null);
        return;
      }
      if (
        (ms >= ready && draw < ready) ||
        ms - draw >= 32 ||
        (!done && k === 5 && ms >= ready && !cue.current)
      ) {
        draw = ms;
        setClock(ms);
      }
      if (done ? ms < 10000 : timed || ms < ready || k === 9)
        id = requestAnimationFrame(tick);
    }
    id = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(id);
      last.current = 0;
    };
  }, [run, done, paused, stopped, timed, ready, k, p.limit, movie]);
  useLayoutEffect(() => {
    if (k === 5 && !study && !done && !cue.current)
      cue.current = timed
        ? elapsed.current
        : performance.now() - opened.current;
  }, [study, k, done, timed]);
  const ring = Math.min(1, Math.max(0, left / (movie ? 5000 : p.limit)));
  const info =
    study && k !== 0
      ? "Memorize"
      : !timed && !movie
        ? "Untimed"
        : Math.max(0, Math.ceil(left / 1000)) + "s";
  const status = correct
    ? k === 5 && !movie
      ? result?.ms + " ms"
      : "Correct!"
    : response === null
      ? "Time’s up · no penalty"
      : k === 5
        ? "Too soon!"
        : "Almost!";
  const hook =
    k === 0 && !timed && !movie
      ? "Can you solve this?"
      : k === 3 && shown && !study
        ? "Tap the lit tiles from memory"
        : k === 8 && !study
          ? "What was the number?"
          : p.hook;
  const rotate = t / 18;
  return (
    <section
      className={
        "scene k" +
        k +
        (done ? " done" : "") +
        (paused || stopped ? " frozen" : "")
      }
      data-phase={done ? phase(t) : study ? "study" : "play"}
      aria-label={p.title}
    >
      <div className="meta">
        <Icon size={17} />
        {p.category}
        <b />{" "}
        <span className={"level l" + p.difficulty}>
          <i />
          <i />
          <i />
        </span>
        {levels[p.difficulty - 1]}
      </div>
      {k === 0 && <Bot />}
      <h1>
        {hook.includes("5 seconds") ? (
          <>
            Can you solve this in <em>5 seconds?</em>
          </>
        ) : (
          hook
        )}
      </h1>
      <div className="board">
        {k === 0 && <Formula p={p} t={t} />}
        {k === 1 && (
          <div className="sequence">
            {[0, 1, 2, 3, 4].map((i) => (
              <span key={i}>
                {i === 4 ? (done ? p.answer : "?") : d[0] + d[1] * i}
              </span>
            ))}
          </div>
        )}
        {k === 4 && (
          <div className="equation">
            {t >= 15500 ? (
              <strong>{p.answer}</strong>
            ) : (
              <>
                {d[0]} +{" "}
                <strong>
                  {t >= 12000 ? d[1] * d[2] : d[1] + " × " + d[2]}
                </strong>
              </>
            )}
          </div>
        )}
        {k === 6 && (
          <div className="sequence">
            {items.slice(0, 6).map((i) => (
              <span key={i}>
                {i === 5 && !done ? "?" : <Shape n={d[i % d.length]} />}
              </span>
            ))}
          </div>
        )}
        {k === 7 && (
          <div className="objects">
            {d.map((n, i) => (
              <span key={i} className={n ? "star" : ""}>
                {n ? <Shape n={4} /> : <Orbit aria-label="planet" />}
              </span>
            ))}
          </div>
        )}
        {k === 9 && (
          <div
            className="piece"
            style={{ transform: "rotate(" + (done ? 0 : rotate) + "deg)" }}
          >
            <Piece n={d[0]} angle={d[1] * 90} />
          </div>
        )}
      </div>
      {!done && shown && (
        <button
          className="timer"
          disabled={movie || (!timed && !study)}
          onClick={() => (playing ? stop(!stopped) : play(true))}
          aria-label={
            !timed
              ? "Untimed"
              : !playing
                ? "Start timer"
                : stopped
                  ? "Resume"
                  : "Pause"
          }
        >
          {timed || movie ? (
            <svg viewBox="0 0 32 32">
              <circle cx="16" cy="16" r="13" />
              <circle
                cx="16"
                cy="16"
                r="13"
                pathLength="100"
                strokeDasharray={ring * 100 + " 100"}
              />
            </svg>
          ) : (
            <Unlimited size={18} />
          )}
          {study && k === 5 ? "Get ready" : info}
          {!movie &&
            timed &&
            (playing && !stopped ? (
              <Pause size={13} fill="currentColor" />
            ) : (
              <Play size={13} fill="currentColor" />
            ))}
        </button>
      )}
      {(k === 2 || k === 3) && (
        <div className="grid">
          {items.map((i) => (
            <button
              key={i}
              aria-label={
                "Tile " +
                (i + 1) +
                (k === 2 ? " " + symbols[i === d[0] ? d[2] : d[1]] : "")
              }
              aria-pressed={
                k === 3
                  ? study || done
                    ? d.includes(i)
                    : selection.includes(i)
                  : undefined
              }
              disabled={done || study || stopped}
              className={
                k === 2
                  ? done && +p.answer === i
                    ? "lit"
                    : done && response === String(i)
                      ? "bad"
                      : ""
                  : (study || done ? d.includes(i) : selection.includes(i))
                    ? "lit"
                    : done && selection.includes(i)
                      ? "bad"
                      : ""
              }
              onClick={() => {
                if (k === 2) return submit(String(i));
                const s = selection.includes(i)
                  ? selection.filter((x) => x !== i)
                  : [...selection, i];
                select(s);
                if (s.length === d.length)
                  submit(s.sort((a, b) => a - b).join(","));
              }}
            >
              {k === 2 ? <Shape n={i === d[0] ? d[2] : d[1]} /> : null}
            </button>
          ))}
        </div>
      )}
      {k === 3 && !done && (
        <small>
          {study
            ? "Watch closely…"
            : selection.length + " / " + d.length + " selected"}
        </small>
      )}
      {k === 5 && (
        <button
          className={"signal " + (!study ? "go" : "")}
          disabled={done || stopped}
          onClick={() => submit(study ? "early" : "go")}
        >
          {study ? "Wait…" : done ? "GO" : "GO!"}
        </button>
      )}
      {k === 8 && (
        <>
          <div className="digits">
            {study || done ? p.answer : digits.padEnd(d.length, "·")}
          </div>
          {!done && !study && (
            <div className="keys">
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, -1, 0, -2].map((v) => (
                <button
                  key={v}
                  aria-label={
                    v === -1 ? "Delete" : v === -2 ? "Submit" : String(v)
                  }
                  disabled={stopped || (v === -2 && digits.length !== d.length)}
                  onClick={() =>
                    v === -1
                      ? type(digits.slice(0, -1))
                      : v === -2
                        ? submit(digits)
                        : digits.length < d.length && type(digits + v)
                  }
                >
                  {v === -1 ? <Delete /> : v === -2 ? <Check /> : v}
                </button>
              ))}
            </div>
          )}
        </>
      )}
      {shown && p.options.length > 0 && (!done || t < 12000) && (
        <div className="answers">
          {p.options.map((v, i) => (
            <button
              disabled={done || stopped}
              key={v}
              className={
                done && v === p.answer
                  ? "right"
                  : done && response === v
                    ? "bad"
                    : ""
              }
              onClick={() => submit(v)}
            >
              <span>
                {done && v === p.answer ? (
                  <Check />
                ) : done && response === v ? (
                  <X />
                ) : (
                  "ABCD"[i]
                )}
              </span>
              {k === 6 ? (
                <Shape n={+v} />
              ) : k === 9 ? (
                <Piece n={+v} angle={d[+v + 2] * 90} />
              ) : (
                v
              )}
            </button>
          ))}
        </div>
      )}
      {done && (
        <div className="feedback" role="status">
          <b className={response !== null && !correct ? "wrong" : ""}>
            {correct && <Check size={19} />}
            {status}
            {correct &&
              awarded.current &&
              (!movie || t >= 18000) &&
              "  +" + p.xp + " XP"}
          </b>
          {(t >= 12000 || !p.options.length) && (
            <p>
              {p.explanation[0]}
              {k !== 0 && " " + (p.explanation[1] ?? "")}
            </p>
          )}
          {!movie && (
            <div className="row">
              <button onClick={replay}>
                <RotateCcw size={17} /> Replay
              </button>
              <button className="primary" onClick={next}>
                Next <ChevronDown size={18} />
              </button>
            </div>
          )}
        </div>
      )}
      {stopped && (
        <button className="cover" onClick={() => stop(false)}>
          <Play /> Resume
        </button>
      )}
    </section>
  );
}
