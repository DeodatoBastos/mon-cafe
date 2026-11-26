import { isDrinkSlug, type DrinkSlug } from "../shared/drinkCatalog.js";

export type PendingMutation =
  | { readonly kind: "delta"; readonly slug: DrinkSlug; readonly delta: number }
  | { readonly kind: "reset" };

/**
 * Append a mutation to the offline queue, coalescing adjacent deltas for the same drink.
 * Example: `const next = enqueueMutation(queue, { kind: "delta", slug: "the", delta: 1 });`
 */
export function enqueueMutation(
  queue: readonly PendingMutation[],
  next: PendingMutation
): PendingMutation[] {
  if (next.kind === "reset") {
    return [next];
  }
  const copy = [...queue];
  const last = copy[copy.length - 1];
  if (last && last.kind === "delta" && last.slug === next.slug) {
    const merged = last.delta + next.delta;
    if (merged === 0) {
      copy.pop();
      return copy;
    }
    copy[copy.length - 1] = { kind: "delta", slug: last.slug, delta: merged };
    return copy;
  }
  copy.push(next);
  return copy;
}

/**
 * Safely parse a serialized PendingMutation array from localStorage.
 * Example: `const pending = parsePendingQueue(storage.readItem(key));`
 */
export function parsePendingQueue(raw: string | null): PendingMutation[] {
  if (raw === null) {
    return [];
  }
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed.filter(isValidMutation);
  } catch {
    return [];
  }
}

function isValidMutation(item: unknown): item is PendingMutation {
  if (typeof item !== "object" || item === null) {
    return false;
  }
  const candidate = item as { kind?: unknown; slug?: unknown; delta?: unknown };
  if (candidate.kind === "reset") {
    return true;
  }
  return (
    candidate.kind === "delta" &&
    typeof candidate.slug === "string" &&
    isDrinkSlug(candidate.slug) &&
    typeof candidate.delta === "number" &&
    Number.isInteger(candidate.delta) &&
    candidate.delta !== 0
  );
}
