export type DrinkSlug =
  | "cafe-simple"
  | "cappuccino"
  | "double"
  | "creme"
  | "allonge"
  | "the"
  | "chocolat-chaud";

export interface DrinkEntry {
  readonly slug: DrinkSlug;
  readonly label: string;
  readonly subtitle: string;
}

export interface DrinkCounts {
  readonly "cafe-simple": number;
  readonly "cappuccino": number;
  readonly "double": number;
  readonly "creme": number;
  readonly "allonge": number;
  readonly "the": number;
  readonly "chocolat-chaud": number;
}

export interface DrinkSnapshot {
  readonly counts: DrinkCounts;
  readonly total: number;
  readonly updatedAt: string;
}

export const DRINK_CATALOG: readonly DrinkEntry[] = [
  { slug: "cafe-simple", label: "Café simple", subtitle: "Espresso court" },
  { slug: "cappuccino", label: "Cappuccino", subtitle: "Mousse de lait" },
  { slug: "double", label: "Double", subtitle: "Double espresso" },
  { slug: "creme", label: "Crème", subtitle: "Café au lait" },
  { slug: "allonge", label: "Allongé", subtitle: "Espresso long" },
  { slug: "the", label: "Thé", subtitle: "Infusion chaude" },
  { slug: "chocolat-chaud", label: "Chocolat chaud", subtitle: "Cacao et lait" }
] as const;

const DRINK_SLUGS: readonly DrinkSlug[] = DRINK_CATALOG.map((entry) => entry.slug);

/**
 * Create a zero-initialized drink counts object for all seven French drinks.
 * Example: `const counts = createEmptyDrinkCounts();`
 */
export function createEmptyDrinkCounts(): DrinkCounts {
  return {
    "cafe-simple": 0,
    "cappuccino": 0,
    "double": 0,
    "creme": 0,
    "allonge": 0,
    "the": 0,
    "chocolat-chaud": 0
  };
}

/**
 * Check whether an arbitrary string matches a known DrinkSlug.
 * Example: `if (isDrinkSlug(input)) { ... }`
 */
export function isDrinkSlug(candidate: string): candidate is DrinkSlug {
  return (DRINK_SLUGS as readonly string[]).includes(candidate);
}

/**
 * Return the count for a given drink slug.
 * Example: `const n = readDrinkCount(counts, "creme");`
 */
export function readDrinkCount(counts: DrinkCounts, slug: DrinkSlug): number {
  return counts[slug];
}

/**
 * Sum the counts across all drinks in the catalog.
 * Example: `const total = computeTotalDrinks(counts);`
 */
export function computeTotalDrinks(counts: DrinkCounts): number {
  let sum = 0;
  for (const slug of DRINK_SLUGS) {
    sum += counts[slug];
  }
  return sum;
}

/**
 * Return a new DrinkCounts with `delta` applied to `slug`, clamped at zero.
 * Example: `const next = applyDrinkDelta(counts, "cafe-simple", 1);`
 */
export function applyDrinkDelta(
  counts: DrinkCounts,
  slug: DrinkSlug,
  delta: number
): DrinkCounts {
  if (!Number.isInteger(delta)) {
    throw new RangeError(
      `Invalid drink delta "${String(delta)}": expected a finite integer`
    );
  }
  const current = counts[slug];
  const nextValue = Math.max(0, current + delta);
  return { ...counts, [slug]: nextValue };
}

interface UntrustedDrinkCounts {
  "cafe-simple"?: unknown;
  "cappuccino"?: unknown;
  "double"?: unknown;
  "creme"?: unknown;
  "allonge"?: unknown;
  "the"?: unknown;
  "chocolat-chaud"?: unknown;
}

/**
 * Validate and normalize an untrusted object into a safe DrinkCounts record.
 * Example: `const counts = sanitizeDrinkCounts(JSON.parse(raw));`
 */
export function sanitizeDrinkCounts(raw: unknown): DrinkCounts {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    throw new TypeError(
      `Invalid drink counts "${String(raw)}": expected an object with drink slug keys`
    );
  }
  const candidate = raw as UntrustedDrinkCounts;
  return {
    "cafe-simple": parseNonNegativeCount(candidate["cafe-simple"], "cafe-simple"),
    "cappuccino": parseNonNegativeCount(candidate["cappuccino"], "cappuccino"),
    "double": parseNonNegativeCount(candidate["double"], "double"),
    "creme": parseNonNegativeCount(candidate["creme"], "creme"),
    "allonge": parseNonNegativeCount(candidate["allonge"], "allonge"),
    "the": parseNonNegativeCount(candidate["the"], "the"),
    "chocolat-chaud": parseNonNegativeCount(candidate["chocolat-chaud"], "chocolat-chaud")
  };
}

function parseNonNegativeCount(value: unknown, slug: DrinkSlug): number {
  if (value === undefined) {
    return 0;
  }
  if (typeof value !== "number" || !Number.isInteger(value) || value < 0) {
    throw new TypeError(
      `Invalid count for "${slug}" (${String(value)}): expected a non-negative integer`
    );
  }
  return value;
}

/**
 * Build a DrinkSnapshot with a computed total and ISO timestamp.
 * Example: `const snap = buildDrinkSnapshot(counts);`
 */
export function buildDrinkSnapshot(
  counts: DrinkCounts,
  updatedAt: string = new Date().toISOString()
): DrinkSnapshot {
  return {
    counts,
    total: computeTotalDrinks(counts),
    updatedAt
  };
}
