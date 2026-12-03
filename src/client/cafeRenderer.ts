import {
  findDesignTheme,
  type DesignThemeId
} from "../shared/designThemes.js";
import {
  DRINK_CATALOG,
  readDrinkCount,
  type DrinkEntry,
  type DrinkSlug
} from "../shared/drinkCatalog.js";
import type { CafeViewState } from "./countsStore.js";
import { renderDrinkIconSvg, renderSyncIconSvg, renderThemeToggleIconSvg } from "./iconSvg.js";

export interface CafeDomHooks {
  onDelta(slug: DrinkSlug, delta: number): void;
  onRequestReset(): void;
  onConfirmReset(): void;
  onToggleTheme(): void;
  onSync(): void;
}

/**
 * Renders the coffee counter UI and synchronizes accessible DOM attributes.
 * Example: `const renderer = new CafeDomRenderer(document, hooks);`
 */
export class CafeDomRenderer {
  private readonly doc: Document;
  private readonly hooks: CafeDomHooks;
  private renderedThemeId: DesignThemeId | null = null;
  private renderedSyncMode: CafeViewState["syncMode"] | null = null;

  constructor(doc: Document, hooks: CafeDomHooks) {
    this.doc = doc;
    this.hooks = hooks;
  }

  mount(): void {
    this.renderDrinkCards();
    this.bindGlobalControls();
  }

  renderState(state: CafeViewState, announcement?: string): void {
    this.applyTheme(state.themeId);
    this.updateCountsDisplay(state);
    this.updateSyncBadge(state);
    if (announcement) {
      this.announce(announcement);
    }
  }

  openResetDialog(): void {
    const dialog = this.queryElement<HTMLDialogElement>("#reset-dialog");
    dialog.showModal();
  }

  private renderDrinkCards(): void {
    const list = this.queryElement<HTMLUListElement>("#drink-list");
    list.innerHTML = "";
    for (const entry of DRINK_CATALOG) {
      list.appendChild(this.createDrinkCard(entry));
    }
  }

  private createDrinkCard(entry: DrinkEntry): HTMLLIElement {
    const item = this.doc.createElement("li");
    item.className = "drink-card";
    item.dataset.slug = entry.slug;
    const infoBtn = this.createIncrementZone(entry);
    const stepper = this.createStepperControls(entry);
    item.append(infoBtn, stepper);
    return item;
  }

  private createIncrementZone(entry: DrinkEntry): HTMLButtonElement {
    const button = this.doc.createElement("button");
    button.type = "button";
    button.className = "drink-tap";
    button.setAttribute("aria-label", `Ajouter un ${entry.label}`);
    button.innerHTML =
      `<span class="drink-icon-wrap">${renderDrinkIconSvg(entry.slug)}</span>` +
      `<span class="drink-copy">` +
      `<span class="drink-name">${entry.label}</span>` +
      `<span class="drink-sub">${entry.subtitle}</span>` +
      `</span>`;
    button.addEventListener("click", () => this.hooks.onDelta(entry.slug, 1));
    return button;
  }

  private createStepperControls(entry: DrinkEntry): HTMLDivElement {
    const controls = this.doc.createElement("div");
    controls.className = "drink-stepper";
    const minusBtn = this.createStepButton("-", `Retirer un ${entry.label}`, "btn-minus");
    minusBtn.dataset.minusFor = entry.slug;
    minusBtn.addEventListener("click", () => this.hooks.onDelta(entry.slug, -1));
    const countSpan = this.doc.createElement("span");
    countSpan.className = "drink-count";
    countSpan.dataset.countFor = entry.slug;
    countSpan.textContent = "0";
    const plusBtn = this.createStepButton("+", `Ajouter un ${entry.label}`, "btn-plus");
    plusBtn.addEventListener("click", () => this.hooks.onDelta(entry.slug, 1));
    controls.append(minusBtn, countSpan, plusBtn);
    return controls;
  }

  private createStepButton(
    symbol: string,
    label: string,
    extraClass: string
  ): HTMLButtonElement {
    const button = this.doc.createElement("button");
    button.type = "button";
    button.className = `step-btn ${extraClass}`;
    button.textContent = symbol;
    button.setAttribute("aria-label", label);
    return button;
  }

  private bindGlobalControls(): void {
    this.queryElement("#sync-btn").addEventListener("click", () =>
      this.hooks.onSync()
    );
    this.queryElement("#theme-toggle-btn").addEventListener("click", () =>
      this.hooks.onToggleTheme()
    );
    this.queryElement("#reset-btn").addEventListener("click", () =>
      this.hooks.onRequestReset()
    );
    this.queryElement("#cancel-reset-btn").addEventListener("click", () => {
      this.queryElement<HTMLDialogElement>("#reset-dialog").close();
    });
    this.queryElement("#confirm-reset-btn").addEventListener("click", () => {
      this.queryElement<HTMLDialogElement>("#reset-dialog").close();
      this.hooks.onConfirmReset();
    });
  }

  private applyTheme(themeId: DesignThemeId): void {
    if (this.renderedThemeId === themeId) {
      return;
    }
    this.renderedThemeId = themeId;
    const meta = findDesignTheme(themeId);
    this.doc.documentElement.dataset.theme = themeId;
    const themeMeta = this.doc.querySelector('meta[name="theme-color"]');
    if (themeMeta) {
      themeMeta.setAttribute("content", meta.themeColor);
    }
    this.syncThemeToggleButton(themeId);
  }

  private syncThemeToggleButton(themeId: DesignThemeId): void {
    const button = this.queryElement<HTMLButtonElement>("#theme-toggle-btn");
    const isDark = themeId === "noir";
    button.innerHTML = renderThemeToggleIconSvg(themeId);
    button.setAttribute("aria-pressed", isDark ? "true" : "false");
    button.setAttribute(
      "aria-label",
      isDark ? "Passer au thème clair" : "Passer au thème sombre"
    );
  }

  private updateCountsDisplay(state: CafeViewState): void {
    this.queryElement("#total-count").textContent = String(state.snapshot.total);
    for (const entry of DRINK_CATALOG) {
      const count = readDrinkCount(state.snapshot.counts, entry.slug);
      this.updateSingleRow(entry.slug, count);
    }
  }

  private updateSingleRow(slug: DrinkSlug, count: number): void {
    const countNode = this.doc.querySelector(`[data-count-for="${slug}"]`);
    if (countNode) {
      countNode.textContent = String(count);
    }
    const minusBtn = this.doc.querySelector<HTMLButtonElement>(`[data-minus-for="${slug}"]`);
    if (minusBtn) {
      minusBtn.disabled = count === 0;
    }
  }

  private updateSyncBadge(state: CafeViewState): void {
    if (this.renderedSyncMode === state.syncMode) {
      return;
    }
    this.renderedSyncMode = state.syncMode;
    const syncBtn = this.queryElement<HTMLButtonElement>("#sync-btn");
    if (state.syncMode === "static") {
      syncBtn.hidden = true;
      return;
    }
    syncBtn.hidden = false;
    syncBtn.innerHTML = renderSyncIconSvg();
    syncBtn.dataset.mode = state.syncMode;
    syncBtn.setAttribute(
      "aria-label",
      state.syncMode === "server"
        ? "Synchronisé avec le serveur — actualiser"
        : "Mémoire locale — synchroniser"
    );
  }

  private announce(message: string): void {
    const region = this.queryElement("#live-announcer");
    region.textContent = message;
  }

  private queryElement<T extends Element>(selector: string): T {
    const found = this.doc.querySelector<T>(selector);
    if (!found) {
      throw new Error(`Missing required DOM element "${selector}"`);
    }
    return found;
  }
}
