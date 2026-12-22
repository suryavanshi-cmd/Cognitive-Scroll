import { test } from "node:test";
import assert from "node:assert/strict";
import { createLaunchPlan } from "../scripts/launch.mjs";
test("launch roles create six platform-specific drafts without publication", () => {
  const plan = createLaunchPlan({
    url: "https://example.com",
    video: { name: "demo.mp4" },
    date: "2026-12-22",
  });
  assert.equal(plan.posts.length, 6);
  assert.equal(new Set(plan.posts.map((p) => p.caption)).size, 6);
  assert.ok(
    plan.posts.every(
      (p) =>
        p.status === "draft" &&
        p.approvalRequired &&
        p.publishedId === null &&
        p.video === "demo.mp4",
    ),
  );
  assert.equal(plan.agents.review.approvalRequired, true);
  assert.throws(() => createLaunchPlan({ url: "http://example.com" }));
  assert.throws(() =>
    createLaunchPlan({ url: "https://foo:secret@example.com" }),
  );
});
