import { z } from "zod";
import { resolve, type Puzzle } from "./engine.ts";
const id = z.string().refine((s) => !!resolve(s));
const ids = z.array(id).max(500);
const record = z.object({
  id,
  value: z.string().max(50).nullable(),
  ms: z.number().nonnegative(),
  at: z.number().min(1).max(1e14),
  win: z.boolean(),
});
export const schema = z.object({
  attempts: z.array(record).max(800),
  won: ids,
  liked: ids,
  saved: ids,
  reports: ids,
  theme: z.number().int().min(0).max(2),
  timed: z.boolean(),
  sound: z.boolean(),
  motion: z.boolean(),
});
export type Progress = z.infer<typeof schema>;
export const empty: Progress = {
  attempts: [],
  won: [],
  liked: [],
  saved: [],
  reports: [],
  theme: 0,
  timed: true,
  sound: false,
  motion: matchMedia("(prefers-reduced-motion: reduce)").matches,
};
const name = "brainscroll.v1";
export function load(): Progress {
  try {
    return schema.parse(JSON.parse(localStorage.getItem(name) ?? ""));
  } catch {
    return empty;
  }
}
export function save(p: Progress) {
  try {
    localStorage.setItem(name, JSON.stringify(p));
    return true;
  } catch {
    return false;
  }
}
export const xp = (s: Progress) =>
  s.won.reduce((sum, id) => sum + resolve(id)!.xp, 0);
export function day(date = new Date()) {
  return date.toLocaleDateString("sv-SE");
}
export function streak(s: Progress) {
  const days = new Set(
    s.attempts.filter((a) => a.value !== null).map((a) => day(new Date(a.at))),
  );
  let n = 0,
    date = new Date();
  if (!days.has(day())) date.setDate(date.getDate() - 1);
  while (days.has(day(date))) {
    n++;
    date.setDate(date.getDate() - 1);
  }
  return n;
}
export function recordAttempt(
  s: Progress,
  p: Puzzle,
  value: string | null,
  ms: number,
): Progress {
  const win = p.answer === value;
  return {
    ...s,
    won: win && !s.won.includes(p.id) ? [...s.won, p.id].slice(-500) : s.won,
    attempts: [
      ...s.attempts,
      { id: p.id, at: Date.now(), value, ms, win },
    ].slice(-800),
  };
}
let ctx: AudioContext | undefined;
export function tone(ok: boolean) {
  if (!window.AudioContext) return;
  ctx ??= new AudioContext();
  void ctx.resume();
  const o = ctx.createOscillator(),
    v = ctx.createGain(),
    t = ctx.currentTime;
  o.frequency.value = ok ? 525 : 260;
  o.frequency.setValueAtTime(ok ? 785 : 190, t + 0.085);
  v.gain.setValueAtTime(0.055, t);
  v.gain.exponentialRampToValueAtTime(0.0001, t + 0.29);
  o.connect(v);
  v.connect(ctx.destination);
  o.start();
  o.stop(t + 0.3);
}
export function quiet() {
  void ctx?.suspend();
}
