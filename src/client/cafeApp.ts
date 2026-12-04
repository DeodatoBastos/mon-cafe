import { toggleDesignTheme } from "../shared/designThemes.js";
import type { DrinkSlug } from "../shared/drinkCatalog.js";
import type { DrinkPrices } from "../shared/drinkPrices.js";
import {
  getDrinkCopy,
  getLocaleBundle,
  type LocalePreference
} from "../shared/i18n.js";
import { CafeDomRenderer } from "./cafeRenderer.js";
import {
  BrowserStorageGateway,
  CafeCountsController,
  HttpCountsGateway,
  type CafeViewState
} from "./countsStore.js";
import { mountIosBlurWorkaround } from "./iosBlurWorkaround.js";
import { mountDoubleTapZoomGuard } from "./touchZoomGuard.js";

function readBrowserLanguages(): readonly string[] {
  if (Array.isArray(navigator.languages) && navigator.languages.length > 0) {
    return navigator.languages;
  }
  if (typeof navigator.language === "string" && navigator.language.length > 0) {
    return [navigator.language];
  }
  return [];
}

function registerServiceWorker(): void {
  if (!("serviceWorker" in navigator)) {
    return;
  }
  navigator.serviceWorker.register("./sw.js").catch(() => {
    // Ignore registration issues on insecure local preview origins.
  });
}

function bindReconnectSync(controller: CafeCountsController): void {
  window.addEventListener("online", () => {
    void controller.syncFromServer();
  });
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") {
      void controller.syncFromServer();
    }
  });
}

async function bootstrapCafeApp(): Promise<void> {
  let renderer: CafeDomRenderer | null = null;
  const controller = new CafeCountsController(
    new BrowserStorageGateway(),
    new HttpCountsGateway(),
    (nextState: CafeViewState) => {
      renderer?.renderState(nextState);
    },
    readBrowserLanguages()
  );
  renderer = new CafeDomRenderer(document, {
    onDelta: (slug: DrinkSlug, delta: number) => {
      const nextState = controller.queueDrinkDelta(slug, delta);
      const bundle = getLocaleBundle(nextState.locale);
      const label = getDrinkCopy(nextState.locale, slug).label;
      const count = nextState.snapshot.counts[slug];
      renderer?.renderState(
        nextState,
        `${label}: ${count}. ${bundle.totalWord}: ${nextState.snapshot.total}.`
      );
    },
    onRequestReset: () => renderer?.openResetDialog(),
    onConfirmReset: () => {
      const nextState = controller.queueResetAll();
      const bundle = getLocaleBundle(nextState.locale);
      renderer?.renderState(nextState, bundle.resetDoneMessage);
    },
    onToggleTheme: () => {
      const currentTheme = controller.readState().themeId;
      const nextTheme = toggleDesignTheme(currentTheme);
      const nextState = controller.selectTheme(nextTheme);
      const bundle = getLocaleBundle(nextState.locale);
      const themeName =
        nextTheme === "noir" ? bundle.themeDarkName : bundle.themeLightName;
      renderer?.renderState(nextState, `${bundle.themeWord}: ${themeName}.`);
    },
    onSelectLocale: (preference: LocalePreference) => {
      const nextState = controller.selectLocale(preference);
      const bundle = getLocaleBundle(nextState.locale);
      renderer?.renderState(
        nextState,
        `${bundle.languageDialogTitle}: ${bundle.nativeName}.`
      );
    },
    onSavePrices: (prices: DrinkPrices) => {
      const nextState = controller.updatePrices(prices);
      const bundle = getLocaleBundle(nextState.locale);
      renderer?.renderState(nextState, bundle.pricesSavedMessage);
    },
    onResetPrices: () => {
      const nextState = controller.resetPrices();
      const bundle = getLocaleBundle(nextState.locale);
      renderer?.renderState(nextState, bundle.pricesSavedMessage);
    },
    onSync: () => {
      void controller.syncFromServer().then((nextState) => {
        const bundle = getLocaleBundle(nextState.locale);
        const message =
          nextState.syncMode === "server"
            ? bundle.syncSuccessMessage
            : bundle.syncOfflineMessage;
        renderer?.renderState(nextState, message);
      });
    }
  });

  renderer.mount();
  renderer.renderState(controller.readState());
  mountIosBlurWorkaround(document);
  mountDoubleTapZoomGuard(document);
  registerServiceWorker();
  bindReconnectSync(controller);
  await controller.syncFromServer();
}

void bootstrapCafeApp();
