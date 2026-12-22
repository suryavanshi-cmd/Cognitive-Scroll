import { z } from "zod";
import { games, explain } from "./en.ts";
export const schema = z.object({
  version: z.literal(1),
  id: z.string(),
  kind: z.number().int().min(0).max(9),
  seed: z.number().int().min(0).max(9999999),
  difficulty: z.number().int().min(1).max(3),
  category: z.string(),
  title: z.string(),
  hook: z.string(),
  description: z.string(),
  data: z.array(z.number().int()),
  options: z.array(z.string()),
  answer: z.string(),
  explanation: z.array(z.string()),
  prep: z.number(),
  limit: z.number(),
  xp: z.number(),
});
export type Puzzle = z.infer<typeof schema>;
export function random(seed: number) {
  let x = seed | 0;
  return () => {
    x = (Math.imul(1664525, x) + 1013904223) | 0;
    return (x >>> 0) / 4294967296;
  };
}
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
type Pick = (n: number) => number;
function shuffle<T>(a: T[], pick: Pick) {
  a = a.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = pick(i + 1);
    [a[j], a[i]] = [a[i], a[j]];
  }
  return a;
}
type Generator = {
  generate: (pick: Pick, l: number, first: boolean) => number[];
  solve: (d: number[]) => string | number;
  distractors?: (d: number[], ans: number) => number[];
  prep?: number;
  limit?: number;
};
export const generators: Generator[] = [
  {
    generate: (r, l, f) => {
      const b = r(l + 1) + 2;
      return f ? [30, 2, 10] : [(2 + r(l * 15)) * b, b, 1 + r(20 * l)];
    },
    solve: ([a, b, c]) => a * b + c,
    distractors: ([a, b, c]) => [a / b + c, a + c, a / b, a * b],
    limit: 5000,
  },
  {
    generate: (r, l) => [r(25 * l) + 1, 2 + r(6 * l)],
    solve: ([a, b]) => a + 4 * b,
    distractors: ([, b], ans) => [ans + 1, ans - b + 1, ans + b],
  },
  {
    generate: (r) => {
      const b = r(6);
      return [r(16), b, (b + 1 + r(5)) % 6];
    },
    solve: ([a]) => a,
  },
  {
    generate: (r, l) =>
      shuffle(range(16), r)
        .slice(0, 3 + l)
        .sort((a, b) => a - b),
    solve: (d) => d.join(","),
    prep: 3000,
    limit: 12000,
  },
  {
    generate: (r, l) => [8 + r(30 * l), 2 + r(7 * l), 2 + r(6 * l)],
    solve: ([a, b, c]) => a + b * c,
    distractors: ([a, b, c], ans) => [(a + b) * c, ans + 2, ans - 3],
  },
  { generate: (r) => [1600 + r(3001)], solve: () => "go", limit: 4000 },
  {
    generate: (r, l) => shuffle(range(6), r).slice(0, l + 1),
    solve: (d) => d[5 % d.length],
    distractors: (_, a) => [(a + 1) % 6, (a + 2) % 6, (a + 5) % 6],
  },
  {
    generate: (r, l) => {
      let n = 4 + r(l * 3 + 1);
      return shuffle(
        range(12 + l * 4).map((i) => Number(i < n)),
        r,
      );
    },
    solve: (d) => d.filter(Boolean).length,
    distractors: (_, a) => [a - 1, a + 1, a + 2],
  },
  {
    generate: (r, l) => [1 + r(9), ...range(3 + l).map(() => r(10))],
    solve: (d) => d.join(""),
    prep: 3000,
    limit: 12000,
  },
  {
    generate: (r) => [r(4), r(4), r(4), r(4), r(4), r(4)],
    solve: ([a]) => a,
    distractors: (_, a) => range(4).filter((n) => n !== a),
    limit: 12000,
  },
];
export function generate(
  seed: number,
  kind = seed % 10,
  difficulty = 1 + Math.min(2, Math.floor(seed / 40)),
): Puzzle {
  const rand = random(Math.imul(seed + 7351, 2654435761) + kind),
    pick = (n: number) => Math.floor(rand() * n);
  const g = generators[kind],
    first = seed === 0 && kind === 0 && difficulty === 1;
  const data = g.generate(pick, difficulty, first),
    answer = String(g.solve(data));
  const [title, category, hook, description] = games[kind];
  let options: string[] = [];
  if (g.distractors) {
    const a = Number(answer);
    options = Array.from(
      new Set([a, ...g.distractors(data, a), a + 3, a + 4, a + 5]),
    )
      .slice(0, 4)
      .map(String);
    options = first ? ["25", "40", "70", "15"] : shuffle(options, pick);
  }
  return schema.parse({
    version: 1,
    id: first ? "math-fraction-0001" : `v1-${kind}-${seed}-${difficulty}`,
    kind,
    seed,
    difficulty,
    title,
    category,
    hook,
    description,
    data,
    answer,
    options,
    explanation: explain(kind, data, answer),
    prep: kind === 5 ? data[0] : (g.prep ?? 0),
    limit: g.limit ?? 9000,
    xp: 10 * difficulty,
  });
}
export function resolve(id: string) {
  if (id === "math-fraction-0001") return generate(0);
  const m = /^v1-(\d)-(\d{1,7})-([123])$/.exec(id);
  return m ? generate(+m[2], +m[1], +m[3]) : null;
}
export function validate(p: Puzzle) {
  schema.parse(p);
  if (JSON.stringify(resolve(p.id)) !== JSON.stringify(p))
    throw Error("Definition mismatch");
  if (
    p.options.length &&
    (new Set(p.options).size !== 4 || !p.options.includes(p.answer))
  )
    throw Error("Invalid choices");
  if (
    p.kind === 0 &&
    (p.data[1] < 2 || p.data[0] / (1 / p.data[1]) + p.data[2] !== +p.answer)
  )
    throw Error("Invalid fraction");
  if (
    p.kind === 3 &&
    (new Set(p.data).size !== p.data.length ||
      p.data.some((i) => i < 0 || i >= 16))
  )
    throw Error("Grid");
  return true;
}
export function deck(n: number) {
  const out: Puzzle[] = [],
    recent: string[] = [];
  for (let i = 0; i < n; i++) {
    let s = i,
      p = generate(s);
    while (recent.includes(p.kind + ":" + p.data.join()))
      p = generate((s += 10000), i % 10, p.difficulty);
    recent.push(p.kind + ":" + p.data.join());
    if (recent.length > 50) recent.shift();
    out.push(p);
  }
  return out;
}
export function phase(ms: number) {
  return ms < 2000
    ? "hook"
    : ms < 5000
      ? "build"
      : ms < 10000
        ? "play"
        : ms < 12000
          ? "reveal"
          : ms < 16000
            ? "transform"
            : ms < 18000
              ? "result"
              : "takeaway";
}
export function evaluate(p: Puzzle, value: string | null) {
  return value === null
    ? "skipped"
    : value === p.answer
      ? "correct"
      : "incorrect";
}
