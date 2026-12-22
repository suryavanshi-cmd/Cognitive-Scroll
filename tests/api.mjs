import { test } from "node:test";
import assert from "node:assert/strict";
import handler from "../api/pilot.js";
test("backup proxy rejects malformed inputs, uses only configured route and handles outage", async (t) => {
  const result = {
    status(n) {
      this.n = n;
      return this;
    },
    json(v) {
      this.v = v;
    },
    setHeader() {},
    end() {},
  };
  await handler({ method: "GET" }, result);
  assert.equal(result.n, 405);
  await handler({ method: "POST", body: { code: "x" } }, result);
  assert.equal(result.n, 400);
  const code = "f".repeat(40);
  const old = process.env.SUPABASE_URL;
  process.env.SUPABASE_URL = "https://example.invalid";
  t.after(() => {
    if (old) process.env.SUPABASE_URL = old;
    else delete process.env.SUPABASE_URL;
  });
  const mock = t.mock.method(globalThis, "fetch", async (url, init) => {
    assert.equal(
      url,
      "https://example.invalid/rest/v1/rpc/brainscroll_pilot_v1",
    );
    assert.deepEqual(JSON.parse(init.body), { code, expected: 0, payload: {} });
    return Response.json({ progress: {}, revision: 1 });
  });
  await handler(
    { method: "POST", body: { code, expected: 0, payload: {}, url: "other" } },
    result,
  );
  assert.equal(result.n, 200);
  assert.equal(result.v.revision, 1);
  mock.mock.mockImplementation(async () => {
    throw Error();
  });
  await handler({ method: "POST", body: { code } }, result);
  assert.equal(result.n, 503);
});
