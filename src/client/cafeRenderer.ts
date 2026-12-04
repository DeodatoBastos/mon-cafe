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
  formatCentsAsEuro,
  formatCentsForInput,
  parseEuroInputToCents,
  type DrinkPrices
} from "../shared/drinkPrices.js";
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
  onSavePrices(prices: DrinkPrices): void;
  onResetPrices(): void;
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
  private latestState: CafeViewState | null = null;

  constructor(doc: Document, hooks: CafeDomHooks) {
    this.doc = doc;
    this.hooks = hooks;
  }

  mount(): void {
    this.renderDrinkCards();
    this.bindGlobalControls();
  }

  renderState(state: CafeViewState, announcement?: string): void {
    this.latestState = state;
    const bundle = getLocaleBundle(state.locale);
    this.applyLocale(state.locale, state.localePref, bundle);
    this.applyTheme(state.themeId, bundle);
    this.updatePricesDisplay(state.prices, state.locale);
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

  openPricesDialog(): void {
    if (!this.latestState) {
      return;
    }
    this.renderPriceInputs(this.latestState.prices, this.latestState.locale);
    this.queryElement<HTMLDialogElement>("#prices-dialog").showModal();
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
      `<span class="drink-sub">` +
      `<span class="drink-price" data-price-for="${entry.slug}">0,00 €</span>` +
      `<span class="sub-sep" aria-hidden="true">·</span>` +
      `<span data-sub-for="${entry.slug}">${entry.subtitle}</span>` +
      `</span></span>`;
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
    this.queryElement("#prices-btn").addEventListener("click", () => this.openPricesDialog());
    this.queryElement("#lang-btn").addEventListener("click", () => this.openLangDialog());
    this.queryElement("#theme-toggle-btn").addEventListener("click", () =>
      this.hooks.onToggleTheme()
    );
    this.queryElement("#reset-btn").addEventListener("click", () =>
      this.hooks.onRequestReset()
    );
    this.bindDialogControls();
  }

  private bindDialogControls(): void {
    this.queryElement("#close-lang-btn").addEventListener("click", () => {
      this.queryElement<HTMLDialogElement>("#lang-dialog").close();
    });
    this.queryElement("#close-prices-btn").addEventListener("click", () => {
      this.queryElement<HTMLDialogElement>("#prices-dialog").close();
    });
    this.queryElement("#reset-prices-btn").addEventListener("click", () => {
      this.hooks.onResetPrices();
      if (this.latestState) {
        this.renderPriceInputs(this.latestState.prices, this.latestState.locale);
      }
    });
    this.queryElement<HTMLFormElement>("#prices-form").addEventListener("submit", (event) => {
      event.preventDefault();
      this.handlePricesSubmit();
    });
    this.queryElement("#cancel-reset-btn").addEventListener("click", () => {
      this.queryElement<HTMLDialogElement>("#reset-dialog").close();
    });
    this.queryElement("#confirm-reset-btn").addEventListener("click", () => {
      this.queryElement<HTMLDialogElement>("#reset-dialog").close();
      this.hooks.onConfirmReset();
    });
  }

  private renderPriceInputs(prices: DrinkPrices, locale: LocaleId): void {
    const bundle = getLocaleBundle(locale);
    const list = this.queryElement<HTMLDivElement>("#prices-list");
    list.innerHTML = "";
    this.setText("#prices-error", "");
    for (const entry of DRINK_CATALOG) {
      list.appendChild(this.createPriceRow(entry.slug, bundle.drinks[entry.slug].label, prices[entry.slug]));
    }
  }

  private createPriceRow(slug: DrinkSlug, label: string, cents: number): HTMLLabelElement {
    const row = this.doc.createElement("label");
    row.className = "price-row";
    row.htmlFor = `price-input-${slug}`;
    row.innerHTML =
      `<span class="price-row-label">${label}</span>` +
      `<span class="price-input-wrap">` +
      `<input id="price-input-${slug}" class="price-input" type="text" ` +
      `inputmode="decimal" autocomplete="off" data-price-input="${slug}" ` +
      `value="${formatCentsForInput(cents)}">` +
      `<span class="price-currency" aria-hidden="true">€</span></span>`;
    return row;
  }

  private handlePricesSubmit(): void {
    const parsed = this.readPricesForm();
    if (!parsed) {
      return;
    }
    this.queryElement<HTMLDialogElement>("#prices-dialog").close();
    this.hooks.onSavePrices(parsed);
  }

  private readPricesForm(): DrinkPrices | null {
    const values: {
      "cafe-simple": number;
      "cappuccino": number;
      "double": number;
      "creme": number;
      "allonge": number;
      "the": number;
      "chocolat-chaud": number;
    } = {
      "cafe-simple": 0,
      "cappuccino": 0,
      "double": 0,
      "creme": 0,
      "allonge": 0,
      "the": 0,
      "chocolat-chaud": 0
    };
    for (const entry of DRINK_CATALOG) {
      const input = this.queryElement<HTMLInputElement>(`[data-price-input="${entry.slug}"]`);
      try {
        values[entry.slug] = parseEuroInputToCents(input.value);
      } catch (error: unknown) {
        const message = error instanceof Error ? error.message : String(error);
        this.setText("#prices-error", message);
        input.focus();
        return null;
      }
    }
    return values;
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
      this.renderedThemeId = null;
      this.renderedSyncMode = null;
    }
    this.renderLangOptions(localePref, bundle);
  }

  private updateChromeCopy(bundle: LocaleBundle): void {
    this.doc.documentElement.lang = bundle.id;
    this.doc.title = bundle.appTitle;
    this.queryElement("#app-title").textContent = bundle.appTitle;
    this.setAriaLabel("#prices-btn", bundle.pricesButtonLabel);
    const langBtn = this.queryElement<HTMLButtonElement>("#lang-btn");
    langBtn.textContent = bundle.code;
    langBtn.setAttribute("aria-label", bundle.languageButtonLabel);
    this.setAriaLabel("#total-banner", bundle.totalSectionLabel);
    this.setText("#total-label", bundle.totalLabel);
    this.setText("#reset-btn", bundle.resetButton);
    this.setAriaLabel("#drink-list", bundle.drinkListLabel);
    this.setText("#lang-dialog-title", bundle.languageDialogTitle);
    this.setAriaLabel("#close-lang-btn", bundle.closeLabel);
    this.setText("#prices-dialog-title", bundle.pricesDialogTitle);
    this.setAriaLabel("#close-prices-btn", bundle.closeLabel);
    this.setText("#reset-prices-btn", bundle.resetPricesButton);
    this.setText("#save-prices-btn", bundle.saveButton);
    this.setText("#reset-dialog-title", bundle.resetDialogTitle);
    this.setText("#reset-dialog-intro", bundle.resetDialogBody);
    this.setText("#cancel-reset-btn", bundle.cancelButton);
    this.setText("#confirm-reset-btn", bundle.confirmButton);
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

  private updatePricesDisplay(prices: DrinkPrices, locale: LocaleId): void {
    for (const entry of DRINK_CATALOG) {
      this.setText(
        `[data-price-for="${entry.slug}"]`,
        formatCentsAsEuro(prices[entry.slug], locale)
      );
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
    this.setText("#total-count", String(state.snapshot.total));
    this.setText("#total-cost", formatCentsAsEuro(state.totalCents, state.locale));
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
