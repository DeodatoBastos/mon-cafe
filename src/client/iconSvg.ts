import type { DesignThemeId } from "../shared/designThemes.js";
import type { DrinkSlug } from "../shared/drinkCatalog.js";

function wrapCupSvg(paths: string): string {
  return (
    `<svg class="drink-icon" viewBox="0 0 24 24" fill="none" ` +
    `stroke="currentColor" stroke-width="1.8" stroke-linecap="round" ` +
    `stroke-linejoin="round" aria-hidden="true">${paths}</svg>`
  );
}

/**
 * Return a two-curved-arrows sync SVG icon matching the header toolbar style.
 * Example: `syncBtn.innerHTML = renderSyncIconSvg();`
 */
export function renderSyncIconSvg(): string {
  return (
    `<svg class="header-icon" viewBox="0 0 24 24" fill="none" ` +
    `stroke="currentColor" stroke-width="1.9" stroke-linecap="round" ` +
    `stroke-linejoin="round" aria-hidden="true">` +
    `<path d="M20 7a9 9 0 0 0-15.5-2.5"/><path d="M20 3v4h-4"/>` +
    `<path d="M4 17a9 9 0 0 0 15.5 2.5"/><path d="M4 21v-4h4"/>` +
    `</svg>`
  );
}

/**
 * Return a minimalist sun (when dark) or moon (when light) SVG for the theme toggle.
 * Example: `button.innerHTML = renderThemeToggleIconSvg("bistrot");`
 */
export function renderThemeToggleIconSvg(activeTheme: DesignThemeId): string {
  const paths =
    activeTheme === "bistrot"
      ? `<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z"/>`
      : `<circle cx="12" cy="12" r="4"/>` +
        `<path d="M12 2v2"/><path d="M12 20v2"/>` +
        `<path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/>` +
        `<path d="M2 12h2"/><path d="M20 12h2"/>` +
        `<path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>`;
  return (
    `<svg class="header-icon" viewBox="0 0 24 24" fill="none" ` +
    `stroke="currentColor" stroke-width="1.9" stroke-linecap="round" ` +
    `stroke-linejoin="round" aria-hidden="true">${paths}</svg>`
  );
}

/**
 * Return a minimalist decorative inline SVG icon for a drink slug.
 * Example: `const markup = renderDrinkIconSvg("cappuccino");`
 */
export function renderDrinkIconSvg(slug: DrinkSlug): string {
  switch (slug) {
    case "cafe-simple":
      return wrapCupSvg(
        `<path d="M5 10h11v4a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5v-4Z"/>` +
          `<path d="M16 11h1.5a2.5 2.5 0 0 1 0 5H16"/><path d="M4 20h13"/>`
      );
    case "cappuccino":
      return wrapCupSvg(
        `<path d="M5 11h11v3.5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5V11Z"/>` +
          `<path d="M5.5 11c.5-2.5 2.5-3.5 5-3.5s4.5 1 5 3.5"/>` +
          `<path d="M16 12h1.5a2.2 2.2 0 0 1 0 4.4H16"/>`
      );
    case "double":
      return wrapCupSvg(
        `<path d="M4 9h12v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5V9Z"/>` +
          `<path d="M16 10h2a2.5 2.5 0 0 1 0 5h-2"/>` +
          `<path d="M8 5v2"/><path d="M12 5v2"/>`
      );
    case "creme":
      return wrapCupSvg(
        `<path d="M6 7h10l-1.2 12a2 2 0 0 1-2 1.8H9.2a2 2 0 0 1-2-1.8L6 7Z"/>` +
          `<path d="M6.6 12h8.8"/>`
      );
    case "allonge":
      return wrapCupSvg(
        `<path d="M6 8h10v6a5 5 0 0 1-5 5 5 5 0 0 1-5-5V8Z"/>` +
          `<path d="M16 9.5h1.8a2.2 2.2 0 0 1 0 4.4H16"/>` +
          `<path d="M9 4.5c0 1 .8 1.5.8 2.2"/><path d="M13 4.5c0 1 .8 1.5.8 2.2"/>`
      );
    case "the":
      return wrapCupSvg(
        `<path d="M5 10h11v4a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5v-4Z"/>` +
          `<path d="M16 11h1.5a2.2 2.2 0 0 1 0 4.4H16"/>` +
          `<path d="M10.5 10V6"/><path d="M8.5 6h4v2.5h-4z"/>`
      );
    case "chocolat-chaud":
      return wrapCupSvg(
        `<path d="M5 9h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5V9Z"/>` +
          `<path d="M16 10.5h2a2.5 2.5 0 0 1 0 5h-2"/>` +
          `<path d="M8 6.5c1-1.5 2-1.5 3 0s2 1.5 3 0"/>`
      );
  }
}
