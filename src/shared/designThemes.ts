export type DesignThemeId = "bistrot" | "noir";

export interface DesignThemeMeta {
  readonly id: DesignThemeId;
  readonly name: string;
  readonly themeColor: string;
}

export const DESIGN_THEMES: readonly DesignThemeMeta[] = [
  {
    id: "bistrot",
    name: "Bistrot Parisien",
    themeColor: "#FAF6F0"
  },
  {
    id: "noir",
    name: "Espresso Noir",
    themeColor: "#11100F"
  }
] as const;

export const DEFAULT_DESIGN_THEME: DesignThemeId = "bistrot";

/**
 * Verify whether a string matches one of the built-in DesignThemeId values.
 * Example: `if (isDesignThemeId(saved)) { applyTheme(saved); }`
 */
export function isDesignThemeId(candidate: string): candidate is DesignThemeId {
  return DESIGN_THEMES.some((theme) => theme.id === candidate);
}

/**
 * Toggle between the light (Bistrot Parisien) and dark (Espresso Noir) themes.
 * Example: `const next = toggleDesignTheme("bistrot");`
 */
export function toggleDesignTheme(current: DesignThemeId): DesignThemeId {
  return current === "bistrot" ? "noir" : "bistrot";
}

/**
 * Look up theme metadata for a valid DesignThemeId.
 * Example: `const meta = findDesignTheme("noir");`
 */
export function findDesignTheme(id: DesignThemeId): DesignThemeMeta {
  const match = DESIGN_THEMES.find((theme) => theme.id === id);
  if (!match) {
    throw new RangeError(
      `Unknown design theme "${String(id)}": expected bistrot or noir`
    );
  }
  return match;
}
