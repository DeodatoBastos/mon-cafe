import assert from "node:assert/strict";
import test from "node:test";
import {
  enqueueMutation,
  parsePendingQueue,
  type PendingMutation
} from "../src/client/pendingQueue.js";

test("enqueueMutation coalesces consecutive deltas for the same drink and cancels zero", () => {
  let queue: PendingMutation[] = [];
  queue = enqueueMutation(queue, { kind: "delta", slug: "cafe-simple", delta: 1 });
  queue = enqueueMutation(queue, { kind: "delta", slug: "cafe-simple", delta: 1 });
  queue = enqueueMutation(queue, { kind: "delta", slug: "cafe-simple", delta: 1 });
  assert.deepEqual(queue, [{ kind: "delta", slug: "cafe-simple", delta: 3 }]);

  queue = enqueueMutation(queue, { kind: "delta", slug: "cafe-simple", delta: -3 });
  assert.deepEqual(queue, []);
});

test("enqueueMutation keeps separate drinks distinct and collapses prior ops on reset", () => {
  let queue: PendingMutation[] = [];
  queue = enqueueMutation(queue, { kind: "delta", slug: "the", delta: 2 });
  queue = enqueueMutation(queue, { kind: "delta", slug: "creme", delta: 1 });
  assert.equal(queue.length, 2);

  queue = enqueueMutation(queue, { kind: "reset" });
  assert.deepEqual(queue, [{ kind: "reset" }]);
});

test("parsePendingQueue validates persisted mutations and ignores corrupt entries", () => {
  assert.deepEqual(parsePendingQueue(null), []);
  assert.deepEqual(parsePendingQueue("{broken"), []);

  const raw = JSON.stringify([
    { kind: "delta", slug: "cappuccino", delta: 2 },
    { kind: "delta", slug: "invalid", delta: 1 },
    { kind: "delta", slug: "the", delta: 0 },
    { kind: "reset" }
  ]);
  assert.deepEqual(parsePendingQueue(raw), [
    { kind: "delta", slug: "cappuccino", delta: 2 },
    { kind: "reset" }
  ]);
});
