import { test } from "node:test";
import assert from "node:assert/strict";
import {
  generate,
  validate,
  deck,
  resolve,
  phase,
  evaluate,
} from "../src/engine.ts";
test("canonical question and boundaries", () => {
  const p = generate(0);
  assert.deepEqual(p.options, ["25", "40", "70", "15"]);
  assert.equal(p.answer, "70");
  assert.deepEqual([0, 2000, 5000, 10000, 12000, 16000, 18000].map(phase), [
    "hook",
    "build",
    "play",
    "reveal",
    "transform",
    "result",
    "takeaway",
  ]);
  assert.equal(evaluate(p, null), "skipped");
  assert.throws(() => validate({ ...p, answer: "40" }));
});
test("10,000 mathematical cases across levels", () => {
  for (let i = 0; i < 10000; i++) {
    const k = i % 2 ? 0 : 4,
      l = 1 + (i % 3),
      p = generate(i, k, l),
      [a, b, c] = p.data;
    assert.ok(validate(p));
    assert.deepEqual(p, generate(i, k, l));
    assert.equal(
      +p.answer,
      k === 0
        ? a / (1 / b) + c
        : a +
            Array(b)
              .fill(c)
              .reduce((x, y) => x + y, 0),
    );
    assert.ok(a > 0 && b > 0 && c > 0);
    if (!k) assert.ok(b <= l + 2 && a % b === 0);
  }
});
test("ten mechanics and visible geometry", () => {
  const list = deck(1000);
  assert.equal(new Set(list.map((p) => p.id)).size, 1000);
  for (const [i, p] of list.entries()) {
    assert.equal(p.kind, i % 10);
    assert.ok(validate(p));
    assert.deepEqual(resolve(p.id), p);
    const d = p.data;
    switch (p.kind) {
      case 1:
        assert.equal(+p.answer, d[0] + d[1] * 4);
        break;
      case 2:
        assert.notEqual(d[1], d[2]);
        assert.ok(+p.answer < 16);
        break;
      case 3:
        assert.deepEqual(p.answer.split(",").map(Number), d);
        break;
      case 5:
        assert.ok(p.prep >= 1600 && p.prep <= 4600);
        break;
      case 6:
        assert.equal(+p.answer, [...d, ...d, ...d][5]);
        break;
      case 7:
        assert.equal(
          +p.answer,
          d.reduce((a, b) => a + b),
        );
        break;
      case 8:
        assert.equal(p.answer.length, 4 + p.difficulty);
        break;
      case 9:
        assert.deepEqual(p.options.slice().sort(), ["0", "1", "2", "3"]);
        break;
    }
  }
});
