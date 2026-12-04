export const DOUBLE_TAP_WINDOW_MS = 350;
export const TAP_MOVE_THRESHOLD_PX = 10;

export interface TouchPoint {
  readonly x: number;
  readonly y: number;
}

/**
 * Tracks single-finger touch gestures to suppress iOS Safari double-tap zoom
 * without blocking scrolling, pinch-to-zoom, or rapid button taps.
 * Example: `const guard = new DoubleTapZoomGuard();`
 */
export class DoubleTapZoomGuard {
  private lastTouchEndMs = 0;
  private startPoint: TouchPoint | null = null;
  private canceledByMovement = false;

  recordTouchStart(touchCount: number, point: TouchPoint): void {
    if (touchCount !== 1) {
      this.startPoint = null;
      this.canceledByMovement = true;
      return;
    }
    this.startPoint = point;
    this.canceledByMovement = false;
  }

  recordTouchMove(point: TouchPoint): void {
    if (!this.startPoint || this.canceledByMovement) {
      return;
    }
    const dx = Math.abs(point.x - this.startPoint.x);
    const dy = Math.abs(point.y - this.startPoint.y);
    if (dx > TAP_MOVE_THRESHOLD_PX || dy > TAP_MOVE_THRESHOLD_PX) {
      this.canceledByMovement = true;
    }
  }

  shouldInterceptTouchEnd(nowMs: number, remainingTouches: number): boolean {
    const validSingleTap =
      remainingTouches === 0 &&
      this.startPoint !== null &&
      !this.canceledByMovement;
    this.startPoint = null;
    this.canceledByMovement = false;
    if (!validSingleTap) {
      return false;
    }
    const isRapidRepeat =
      this.lastTouchEndMs > 0 && nowMs - this.lastTouchEndMs <= DOUBLE_TAP_WINDOW_MS;
    this.lastTouchEndMs = nowMs;
    return isRapidRepeat;
  }
}

function findEnabledButton(target: EventTarget | null): HTMLButtonElement | null {
  if (!(target instanceof Element)) {
    return null;
  }
  const button = target.closest("button");
  if (!button || button.disabled) {
    return null;
  }
  return button;
}

/**
 * Attach passive scroll-safe listeners that prevent iOS double-tap zoom on rapid taps.
 * Example: `mountDoubleTapZoomGuard(document);`
 */
export function mountDoubleTapZoomGuard(doc: Document): void {
  const guard = new DoubleTapZoomGuard();
  doc.addEventListener(
    "touchstart",
    (event: TouchEvent) => {
      const first = event.touches[0];
      if (!first) {
        return;
      }
      guard.recordTouchStart(event.touches.length, { x: first.clientX, y: first.clientY });
    },
    { passive: true }
  );
  doc.addEventListener(
    "touchmove",
    (event: TouchEvent) => {
      const first = event.touches[0];
      if (first) {
        guard.recordTouchMove({ x: first.clientX, y: first.clientY });
      }
    },
    { passive: true }
  );
  doc.addEventListener(
    "touchend",
    (event: TouchEvent) => {
      if (event.target instanceof HTMLInputElement) {
        return;
      }
      if (!guard.shouldInterceptTouchEnd(Date.now(), event.touches.length)) {
        return;
      }
      // Blocking default touchend stops iOS double-tap zoom; forward click to the tapped button.
      event.preventDefault();
      findEnabledButton(event.target)?.click();
    },
    { passive: false }
  );
  doc.addEventListener("dblclick", (event: MouseEvent) => {
    event.preventDefault();
  });
}
