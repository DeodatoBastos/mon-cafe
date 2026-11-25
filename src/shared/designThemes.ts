export type DesignThemeId = "bistrot" | "noir" | "minimal" | "ardoise";

export interface DesignThemeMeta {
  readonly id: DesignThemeId;
  readonly name: string;
  readonly tagline: string;
  readonly themeColor: string;
  readonly layoutLabel: string;
}

export const DESIGN_THEMES: readonly DesignThemeMeta[] = [
  {
    id: "bistrot",
    name: "Bistrot Parisien",
    tagline: "Crème chaude, cuivre torréfié et esprit menu de comptoir",
    themeColor: "#FAF6F0",
    layoutLabel: "Liste tactile"
  },
  {
    id: "noir",
    name: "Espresso Noir",
    tagline: "Fond sombre OLED, or crema et contraste reposant",
    themeColor: "#11100F",
    layoutLabel: "Liste sombre"
  },
  {
    id: "minimal",
    name: "Comptoir Minimal",
    tagline: "Blanc pur haute lisibilité pour service rapide en plein jour",
    themeColor: "#F6F7F8",
    layoutLabel: "Cartes nettes"
  },
  {
    id: "ardoise",
    name: "Ardoise Café",
    tagline: "Grille compacte à 2 colonnes pour tout voir sans défiler",
    themeColor: "#161D21",
    layoutLabel: "Grille 2 colonnes"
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
 * Look up theme metadata for a valid DesignThemeId.
 * Example: `const meta = findDesignTheme("noir");`
 */
export function findDesignTheme(id: DesignThemeId): DesignThemeMeta {
  const match = DESIGN_THEMES.find((theme) => theme.id === id);
  if (!match) {
    throw new RangeError(
      `Unknown design theme "${String(id)}": expected one of bistrot, noir, minimal, ardoise`
    );
  }
  return match;
}
