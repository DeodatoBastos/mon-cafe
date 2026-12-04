import type { DrinkSlug } from "./drinkCatalog.js";
import {
  LOCALE_CATALOG,
  type DrinkCopy,
  type LocaleBundle,
  type LocaleId,
  type LocalePreference
} from "./localeCatalog.js";

export const DEFAULT_LOCALE: LocaleId = "fr";
export const DEFAULT_LOCALE_PREFERENCE: LocalePreference = "auto";

export type { DrinkCopy, LocaleBundle, LocaleId, LocalePreference };
export { LOCALE_CATALOG };

/**
 * Verify whether a string matches a supported LocaleId.
 * Example: `if (isLocaleId(code)) { ... }`
 */
export function isLocaleId(candidate: string): candidate is LocaleId {
  return LOCALE_CATALOG.some((entry) => entry.id === candidate);
}

/**
 * Verify whether a string is "auto" or a supported LocaleId.
 * Example: `if (isLocalePreference(saved)) { ... }`
 */
export function isLocalePreference(candidate: string): candidate is LocalePreference {
  return candidate === "auto" || isLocaleId(candidate);
}

/**
 * Detect the best supported LocaleId from a list of BCP-47 system language tags.
 * Example: `const locale = detectSystemLocale(["pt-BR", "en-US"]);`
 */
export function detectSystemLocale(systemLanguages: readonly string[]): LocaleId {
  for (const tag of systemLanguages) {
    const base = tag.trim().toLowerCase().split(/[-_]/)[0] ?? "";
    if (isLocaleId(base)) {
      return base;
    }
  }
  return DEFAULT_LOCALE;
}

/**
 * Resolve a user's LocalePreference ("auto" or explicit language) into an active LocaleId.
 * Example: `const active = resolveActiveLocale("auto", ["de-DE"]);`
 */
export function resolveActiveLocale(
  preference: LocalePreference,
  systemLanguages: readonly string[]
): LocaleId {
  if (preference !== "auto") {
    return preference;
  }
  return detectSystemLocale(systemLanguages);
}

/**
 * Return the full translation bundle for a supported LocaleId.
 * Example: `const copy = getLocaleBundle("en");`
 */
export function getLocaleBundle(locale: LocaleId): LocaleBundle {
  const match = LOCALE_CATALOG.find((entry) => entry.id === locale);
  if (!match) {
    throw new RangeError(
      `Unknown locale "${String(locale)}": expected one of fr, en, pt, de, es`
    );
  }
  return match;
}

/**
 * Read the localized label and subtitle for a drink slug.
 * Example: `const { label } = getDrinkCopy("es", "the");`
 */
export function getDrinkCopy(locale: LocaleId, slug: DrinkSlug): DrinkCopy {
  return getLocaleBundle(locale).drinks[slug];
}
