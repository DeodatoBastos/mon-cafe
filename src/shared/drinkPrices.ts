import type { DrinkCounts, DrinkSlug } from "./drinkCatalog.js";
import type { LocaleId } from "./localeCatalog.js";

export interface DrinkPrices {
  readonly "cafe-simple": number;
  readonly "cappuccino": number;
  readonly "double": number;
  readonly "creme": number;
  readonly "allonge": number;
  readonly "the": number;
  readonly "chocolat-chaud": number;
}

interface UntrustedDrinkPrices {
  "cafe-simple"?: unknown;
  "cappuccino"?: unknown;
  "double"?: unknown;
  "creme"?: unknown;
  "allonge"?: unknown;
  "the"?: unknown;
  "chocolat-chaud"?: unknown;
}

const MAX_PRICE_CENTS = 9999;

// Default prices in EUR cents from the Le Monde des Arômes menu (20cl / Petit).
export const DEFAULT_DRINK_PRICES: DrinkPrices = {
  "cafe-simple": 80,
  "cappuccino": 110,
  "double": 120,
  "creme": 110,
  "allonge": 105,
  "the": 75,
  "chocolat-chaud": 110
} as const;

const PRICE_SLUGS: readonly DrinkSlug[] = [
  "cafe-simple",
  "cappuccino",
  "double",
  "creme",
  "allonge",
  "the",
  "chocolat-chaud"
] as const;

/**
 * Return a fresh copy of the default menu drink prices in euro cents.
 * Example: `const prices = createDefaultDrinkPrices();`
 */
export function createDefaultDrinkPrices(): DrinkPrices {
  return { ...DEFAULT_DRINK_PRICES };
}

/**
 * Compute the combined cost in euro cents across all drink counts.
 * Example: `const cents = computeTotalCents(counts, prices);`
 */
export function computeTotalCents(counts: DrinkCounts, prices: DrinkPrices): number {
  let total = 0;
  for (const slug of PRICE_SLUGS) {
    total += counts[slug] * prices[slug];
  }
  return total;
}

/**
 * Parse a user-typed euro amount ("1.10" or "1,10") into integer euro cents.
 * Example: `const cents = parseEuroInputToCents("1,05"); // 105`
 */
export function parseEuroInputToCents(raw: string): number {
  const normalized = raw.trim().replace(",", ".");
  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) {
    throw new RangeError(
      `Invalid price "${raw}": expected a non-negative amount with up to 2 decimals`
    );
  }
  const cents = Math.round(Number(normalized) * 100);
  if (!Number.isInteger(cents) || cents < 0 || cents > MAX_PRICE_CENTS) {
    throw new RangeError(
      `Price "${raw}" out of range: expected between 0.00 and 99.99`
    );
  }
  return cents;
}

/**
 * Format integer euro cents for display in the active UI locale.
 * Example: `formatCentsAsEuro(110, "fr"); // "1,10 €"`
 */
export function formatCentsAsEuro(cents: number, locale: LocaleId): string {
  const fixed = (cents / 100).toFixed(2);
  if (locale === "en") {
    return `${fixed} €`;
  }
  return `${fixed.replace(".", ",")} €`;
}

/**
 * Format integer euro cents as a dot-decimal string for HTML number inputs.
 * Example: `formatCentsForInput(80); // "0.80"`
 */
export function formatCentsForInput(cents: number): string {
  return (cents / 100).toFixed(2);
}

/**
 * Validate and normalize an untrusted object into a safe DrinkPrices record.
 * Example: `const prices = sanitizeDrinkPrices(JSON.parse(raw));`
 */
export function sanitizeDrinkPrices(raw: unknown): DrinkPrices {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    throw new TypeError(
      `Invalid drink prices "${String(raw)}": expected an object with drink slug keys`
    );
  }
  const candidate = raw as UntrustedDrinkPrices;
  return {
    "cafe-simple": parseStoredCents(candidate["cafe-simple"], "cafe-simple"),
    "cappuccino": parseStoredCents(candidate["cappuccino"], "cappuccino"),
    "double": parseStoredCents(candidate["double"], "double"),
    "creme": parseStoredCents(candidate["creme"], "creme"),
    "allonge": parseStoredCents(candidate["allonge"], "allonge"),
    "the": parseStoredCents(candidate["the"], "the"),
    "chocolat-chaud": parseStoredCents(candidate["chocolat-chaud"], "chocolat-chaud")
  };
}

function parseStoredCents(value: unknown, slug: DrinkSlug): number {
  if (value === undefined) {
    return DEFAULT_DRINK_PRICES[slug];
  }
  if (
    typeof value !== "number" ||
    !Number.isInteger(value) ||
    value < 0 ||
    value > MAX_PRICE_CENTS
  ) {
    throw new TypeError(
      `Invalid price cents for "${slug}" (${String(value)}): expected integer 0..${MAX_PRICE_CENTS}`
    );
  }
  return value;
}
