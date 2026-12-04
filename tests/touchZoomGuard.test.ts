import assert from "node:assert/strict";
import test from "node:test";
import { DoubleTapZoomGuard } from "../src/client/touchZoomGuard.js";

test("DoubleTapZoomGuard intercepts rapid consecutive taps but not the first or slow taps", () => {
  const guard = new DoubleTapZoomGuard();

  guard.recordTouchStart(1, { x: 100, y: 200 });
  assert.equal(guard.shouldInterceptTouchEnd(1000, 0), false);

  // Second tap 120ms later should be intercepted to prevent iOS zoom.
  guard.recordTouchStart(1, { x: 102, y: 201 });
  assert.equal(guard.shouldInterceptTouchEnd(1120, 0), true);

  // Third tap 150ms later should also be intercepted.
  guard.recordTouchStart(1, { x: 101, y: 199 });
  assert.equal(guard.shouldInterceptTouchEnd(1270, 0), true);

  // Tap 500ms later is outside double-tap window.
  guard.recordTouchStart(1, { x: 101, y: 199 });
  assert.equal(guard.shouldInterceptTouchEnd(1800, 0), false);
});

test("DoubleTapZoomGuard ignores scroll gestures and multi-touch pinch gestures", () => {
  const guard = new DoubleTapZoomGuard();

  // First tap sets baseline.
  guard.recordTouchStart(1, { x: 50, y: 50 });
  assert.equal(guard.shouldInterceptTouchEnd(1000, 0), false);

  // Vertical scroll exceeding threshold should not be intercepted.
  guard.recordTouchStart(1, { x: 50, y: 50 });
  guard.recordTouchMove({ x: 50, y: 80 });
  assert.equal(guard.shouldInterceptTouchEnd(1100, 0), false);

  // Two-finger pinch should never be intercepted.
  guard.recordTouchStart(2, { x: 50, y: 50 });
  assert.equal(guard.shouldInterceptTouchEnd(1200, 1), false);
});
