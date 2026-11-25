import {
  DESIGN_THEMES,
  findDesignTheme,
  type DesignThemeId,
  type DesignThemeMeta
} from "../shared/designThemes.js";
import {
  DRINK_CATALOG,
  readDrinkCount,
  type DrinkEntry,
  type DrinkSlug
} from "../shared/drinkCatalog.js";
import type { CafeViewState } from "./countsStore.js";
import { renderDrinkIconSvg } from "./iconSvg.js";

export interface CafeDomHooks {
  onDelta(slug: DrinkSlug, delta: number): void;
  onUndo(): void;
  onRequestReset(): void;
  onConfirmReset(): void;
  onSelectTheme(themeId: DesignThemeId): void;
}

/**
 * Renders the coffee counter UI and synchronizes accessible DOM attributes.
 * Example: `const renderer = new CafeDomRenderer(document, hooks);`
 */
export class CafeDomRenderer {
  private readonly doc: Document;
  private readonly hooks: CafeDomHooks;

  constructor(doc: Document, hooks: CafeDomHooks) {
    this.doc = doc;
    this.hooks = hooks;
  }

  mount(): void {
    this.renderDrinkCards();
    this.renderThemeOptions();
    this.bindGlobalControls();
  }

  renderState(state: CafeViewState, announcement?: string): void {
    this.applyTheme(state.themeId);
    this.updateCountsDisplay(state);
    this.updateSyncBadge(state);
    this.updateUndoButton(state.canUndo);
    if (announcement) {
      this.announce(announcement);
    }
  }

  openDesignDialog(): void {
    const dialog = this.queryElement<HTMLDialogElement>("#design-dialog");
    dialog.showModal();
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

  private renderThemeOptions(): void {
    const container = this.queryElement<HTMLDivElement>("#design-options");
    container.innerHTML = "";
    for (const theme of DESIGN_THEMES) {
      container.appendChild(this.createThemeButton(theme));
    }
  }

  private createThemeButton(theme: DesignThemeMeta): HTMLButtonElement {
    const button = this.doc.createElement("button");
    button.type = "button";
    button.className = "design-option";
    button.dataset.themeOption = theme.id;
    button.setAttribute("aria-pressed", "false");
    button.innerHTML =
      `<span class="design-swatch" data-swatch="${theme.id}" aria-hidden="true"></span>` +
      `<span class="design-meta">` +
      `<span class="design-title">${theme.name}</span>` +
      `<span class="design-desc">${theme.tagline}</span>` +
      `<span class="design-tag">${theme.layoutLabel}</span>` +
      `</span>`;
    button.addEventListener("click", () => {
      this.hooks.onSelectTheme(theme.id);
    });
    return button;
  }

  private bindGlobalControls(): void {
    this.queryElement("#open-design-btn").addEventListener("click", () =>
      this.openDesignDialog()
    );
    this.queryElement("#undo-btn").addEventListener("click", () =>
      this.hooks.onUndo()
    );
    this.queryElement("#reset-btn").addEventListener("click", () =>
      this.hooks.onRequestReset()
    );
    this.bindDialogClose("#close-design-btn", "#design-dialog");
    this.bindDialogClose("#cancel-reset-btn", "#reset-dialog");
    this.queryElement("#confirm-reset-btn").addEventListener("click", () => {
      this.queryElement<HTMLDialogElement>("#reset-dialog").close();
      this.hooks.onConfirmReset();
    });
  }

  private bindDialogClose(buttonSelector: string, dialogSelector: string): void {
    this.queryElement(buttonSelector).addEventListener("click", () => {
      this.queryElement<HTMLDialogElement>(dialogSelector).close();
    });
  }

  private applyTheme(themeId: DesignThemeId): void {
    const meta = findDesignTheme(themeId);
    this.doc.documentElement.dataset.theme = themeId;
    const themeMeta = this.doc.querySelector('meta[name="theme-color"]');
    if (themeMeta) {
      themeMeta.setAttribute("content", meta.themeColor);
    }
    const labelEl = this.queryElement("#active-theme-name");
    labelEl.textContent = meta.name;
    this.syncThemeOptionButtons(themeId);
  }

  private syncThemeOptionButtons(activeId: DesignThemeId): void {
    const buttons = this.doc.querySelectorAll<HTMLButtonElement>("[data-theme-option]");
    for (const button of buttons) {
      const selected = button.dataset.themeOption === activeId;
      button.setAttribute("aria-pressed", selected ? "true" : "false");
    }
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
    const badge = this.queryElement<HTMLElement>("#sync-status");
    badge.textContent =
      state.syncMode === "server" ? "Synchronisé" : "Mémoire locale";
    badge.dataset.mode = state.syncMode;
  }

  private updateUndoButton(canUndo: boolean): void {
    const undoBtn = this.queryElement<HTMLButtonElement>("#undo-btn");
    undoBtn.disabled = !canUndo;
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
