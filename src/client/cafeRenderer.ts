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
import {
  LOCALE_CATALOG,
  getLocaleBundle,
  type LocaleBundle,
  type LocaleId,
  type LocalePreference
} from "../shared/i18n.js";
import type { CafeViewState } from "./countsStore.js";
import { renderDrinkIconSvg, renderSyncIconSvg, renderThemeToggleIconSvg } from "./iconSvg.js";

export interface CafeDomHooks {
  onDelta(slug: DrinkSlug, delta: number): void;
  onRequestReset(): void;
  onConfirmReset(): void;
  onToggleTheme(): void;
  onSelectLocale(preference: LocalePreference): void;
  onSync(): void;
}

/**
 * Renders the coffee counter UI and synchronizes accessible localized DOM attributes.
 * Example: `const renderer = new CafeDomRenderer(document, hooks);`
 */
export class CafeDomRenderer {
  private readonly doc: Document;
  private readonly hooks: CafeDomHooks;
  private renderedThemeId: DesignThemeId | null = null;
  private renderedSyncMode: CafeViewState["syncMode"] | null = null;
  private renderedLocale: LocaleId | null = null;
  private renderedLocalePref: LocalePreference | null = null;

  constructor(doc: Document, hooks: CafeDomHooks) {
    this.doc = doc;
    this.hooks = hooks;
  }

  mount(): void {
    this.renderDrinkCards();
    this.bindGlobalControls();
  }

  renderState(state: CafeViewState, announcement?: string): void {
    const bundle = getLocaleBundle(state.locale);
    this.applyLocale(state.locale, state.localePref, bundle);
    this.applyTheme(state.themeId, bundle);
    this.updateCountsDisplay(state);
    this.updateSyncBadge(state, bundle);
    if (announcement) {
      this.announce(announcement);
    }
  }

  openResetDialog(): void {
    this.queryElement<HTMLDialogElement>("#reset-dialog").showModal();
  }

  openLangDialog(): void {
    this.queryElement<HTMLDialogElement>("#lang-dialog").showModal();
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
    item.append(this.createIncrementZone(entry), this.createStepperControls(entry));
    return item;
  }

  private createIncrementZone(entry: DrinkEntry): HTMLButtonElement {
    const button = this.doc.createElement("button");
    button.type = "button";
    button.className = "drink-tap";
    button.dataset.tapFor = entry.slug;
    button.innerHTML =
      `<span class="drink-icon-wrap">${renderDrinkIconSvg(entry.slug)}</span>` +
      `<span class="drink-copy">` +
      `<span class="drink-name" data-name-for="${entry.slug}">${entry.label}</span>` +
      `<span class="drink-sub" data-sub-for="${entry.slug}">${entry.subtitle}</span>` +
      `</span>`;
    button.addEventListener("click", () => this.hooks.onDelta(entry.slug, 1));
    return button;
  }

  private createStepperControls(entry: DrinkEntry): HTMLDivElement {
    const controls = this.doc.createElement("div");
    controls.className = "drink-stepper";
    const minusBtn = this.createStepButton("-", "btn-minus");
    minusBtn.dataset.minusFor = entry.slug;
    minusBtn.addEventListener("click", () => this.hooks.onDelta(entry.slug, -1));
    const countSpan = this.doc.createElement("span");
    countSpan.className = "drink-count";
    countSpan.dataset.countFor = entry.slug;
    countSpan.textContent = "0";
    const plusBtn = this.createStepButton("+", "btn-plus");
    plusBtn.dataset.plusFor = entry.slug;
    plusBtn.addEventListener("click", () => this.hooks.onDelta(entry.slug, 1));
    controls.append(minusBtn, countSpan, plusBtn);
    return controls;
  }

  private createStepButton(symbol: string, extraClass: string): HTMLButtonElement {
    const button = this.doc.createElement("button");
    button.type = "button";
    button.className = `step-btn ${extraClass}`;
    button.textContent = symbol;
    return button;
  }

  private bindGlobalControls(): void {
    this.queryElement("#sync-btn").addEventListener("click", () => this.hooks.onSync());
    this.queryElement("#lang-btn").addEventListener("click", () => this.openLangDialog());
    this.queryElement("#theme-toggle-btn").addEventListener("click", () =>
      this.hooks.onToggleTheme()
    );
    this.queryElement("#reset-btn").addEventListener("click", () =>
      this.hooks.onRequestReset()
    );
    this.queryElement("#close-lang-btn").addEventListener("click", () => {
      this.queryElement<HTMLDialogElement>("#lang-dialog").close();
    });
    this.queryElement("#cancel-reset-btn").addEventListener("click", () => {
      this.queryElement<HTMLDialogElement>("#reset-dialog").close();
    });
    this.queryElement("#confirm-reset-btn").addEventListener("click", () => {
      this.queryElement<HTMLDialogElement>("#reset-dialog").close();
      this.hooks.onConfirmReset();
    });
  }

  private applyLocale(
    locale: LocaleId,
    localePref: LocalePreference,
    bundle: LocaleBundle
  ): void {
    if (this.renderedLocale === locale && this.renderedLocalePref === localePref) {
      return;
    }
    const localeChanged = this.renderedLocale !== locale;
    this.renderedLocale = locale;
    this.renderedLocalePref = localePref;
    if (localeChanged) {
      this.updateChromeCopy(bundle);
      this.updateDrinkCopy(bundle);
      // Force theme & sync aria-labels to refresh in the new language.
      this.renderedThemeId = null;
      this.renderedSyncMode = null;
    }
    this.renderLangOptions(localePref, bundle);
  }

  private updateChromeCopy(bundle: LocaleBundle): void {
    this.doc.documentElement.lang = bundle.id;
    this.doc.title = bundle.appTitle;
    this.queryElement("#app-title").textContent = bundle.appTitle;
    const langBtn = this.queryElement<HTMLButtonElement>("#lang-btn");
    langBtn.textContent = bundle.code;
    langBtn.setAttribute("aria-label", bundle.languageButtonLabel);
    this.queryElement("#total-banner").setAttribute("aria-label", bundle.totalSectionLabel);
    this.queryElement("#total-label").textContent = bundle.totalLabel;
    this.queryElement("#reset-btn").textContent = bundle.resetButton;
    this.queryElement("#drink-list").setAttribute("aria-label", bundle.drinkListLabel);
    this.queryElement("#lang-dialog-title").textContent = bundle.languageDialogTitle;
    this.queryElement("#close-lang-btn").setAttribute("aria-label", bundle.closeLabel);
    this.queryElement("#reset-dialog-title").textContent = bundle.resetDialogTitle;
    this.queryElement("#reset-dialog-intro").textContent = bundle.resetDialogBody;
    this.queryElement("#cancel-reset-btn").textContent = bundle.cancelButton;
    this.queryElement("#confirm-reset-btn").textContent = bundle.confirmButton;
  }

  private updateDrinkCopy(bundle: LocaleBundle): void {
    for (const entry of DRINK_CATALOG) {
      const copy = bundle.drinks[entry.slug];
      this.setText(`[data-name-for="${entry.slug}"]`, copy.label);
      this.setText(`[data-sub-for="${entry.slug}"]`, copy.subtitle);
      const addLabel = `${bundle.addDrinkPrefix} ${copy.label}`;
      const removeLabel = `${bundle.removeDrinkPrefix} ${copy.label}`;
      this.setAriaLabel(`[data-tap-for="${entry.slug}"]`, addLabel);
      this.setAriaLabel(`[data-plus-for="${entry.slug}"]`, addLabel);
      this.setAriaLabel(`[data-minus-for="${entry.slug}"]`, removeLabel);
    }
  }

  private renderLangOptions(
    activePref: LocalePreference,
    activeBundle: LocaleBundle
  ): void {
    const container = this.queryElement<HTMLDivElement>("#lang-options");
    container.innerHTML = "";
    container.appendChild(
      this.createLangOption("auto", "AUTO", activeBundle.languageAutoLabel, activePref === "auto")
    );
    for (const entry of LOCALE_CATALOG) {
      container.appendChild(
        this.createLangOption(entry.id, entry.code, entry.nativeName, activePref === entry.id)
      );
    }
  }

  private createLangOption(
    value: LocalePreference,
    code: string,
    label: string,
    selected: boolean
  ): HTMLButtonElement {
    const button = this.doc.createElement("button");
    button.type = "button";
    button.className = "lang-option";
    button.dataset.localeOption = value;
    button.setAttribute("aria-pressed", selected ? "true" : "false");
    button.innerHTML =
      `<span class="lang-badge">${code}</span>` +
      `<span class="lang-name">${label}</span>`;
    button.addEventListener("click", () => {
      this.queryElement<HTMLDialogElement>("#lang-dialog").close();
      this.hooks.onSelectLocale(value);
    });
    return button;
  }

  private applyTheme(themeId: DesignThemeId, bundle: LocaleBundle): void {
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
    this.syncThemeToggleButton(themeId, bundle);
  }

  private syncThemeToggleButton(themeId: DesignThemeId, bundle: LocaleBundle): void {
    const button = this.queryElement<HTMLButtonElement>("#theme-toggle-btn");
    const isDark = themeId === "noir";
    button.innerHTML = renderThemeToggleIconSvg(themeId);
    button.setAttribute("aria-pressed", isDark ? "true" : "false");
    button.setAttribute(
      "aria-label",
      isDark ? bundle.switchToLightLabel : bundle.switchToDarkLabel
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
    this.setText(`[data-count-for="${slug}"]`, String(count));
    const minusBtn = this.doc.querySelector<HTMLButtonElement>(`[data-minus-for="${slug}"]`);
    if (minusBtn) {
      minusBtn.disabled = count === 0;
    }
  }

  private updateSyncBadge(state: CafeViewState, bundle: LocaleBundle): void {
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
      state.syncMode === "server" ? bundle.syncServerLabel : bundle.syncLocalLabel
    );
  }

  private setText(selector: string, text: string): void {
    const node = this.doc.querySelector(selector);
    if (node) {
      node.textContent = text;
    }
  }

  private setAriaLabel(selector: string, label: string): void {
    const node = this.doc.querySelector(selector);
    if (node) {
      node.setAttribute("aria-label", label);
    }
  }

  private announce(message: string): void {
    this.queryElement("#live-announcer").textContent = message;
  }

  private queryElement<T extends Element>(selector: string): T {
    const found = this.doc.querySelector<T>(selector);
    if (!found) {
      throw new Error(`Missing required DOM element "${selector}"`);
    }
    return found;
  }
}
