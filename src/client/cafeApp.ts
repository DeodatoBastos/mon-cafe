import { findDesignTheme, toggleDesignTheme } from "../shared/designThemes.js";
import { DRINK_CATALOG, type DrinkSlug } from "../shared/drinkCatalog.js";
import { CafeDomRenderer } from "./cafeRenderer.js";
import {
  BrowserStorageGateway,
  CafeCountsController,
  HttpCountsGateway
} from "./countsStore.js";

function findDrinkLabel(slug: DrinkSlug): string {
  const entry = DRINK_CATALOG.find((item) => item.slug === slug);
  return entry ? entry.label : slug;
}

function registerServiceWorker(): void {
  if (!("serviceWorker" in navigator)) {
    return;
  }
  navigator.serviceWorker.register("/sw.js").catch(() => {
    // Ignore registration issues on insecure local preview origins.
  });
}

async function bootstrapCafeApp(): Promise<void> {
  const controller = new CafeCountsController(
    new BrowserStorageGateway(),
    new HttpCountsGateway()
  );
  const renderer = new CafeDomRenderer(document, {
    onDelta: (slug: DrinkSlug, delta: number) => {
      void controller.changeDrink(slug, delta).then((nextState) => {
        const label = findDrinkLabel(slug);
        const count = nextState.snapshot.counts[slug];
        renderer.renderState(nextState, `${label} : ${count}. Total : ${nextState.snapshot.total}.`);
      });
    },
    onUndo: () => {
      void controller.undoLast().then((nextState) => {
        renderer.renderState(nextState, `Action annulée. Total : ${nextState.snapshot.total}.`);
      });
    },
    onRequestReset: () => renderer.openResetDialog(),
    onConfirmReset: () => {
      void controller.resetAll().then((nextState) => {
        renderer.renderState(nextState, "Tous les compteurs ont été remis à zéro.");
      });
    },
    onToggleTheme: () => {
      const currentTheme = controller.readState().themeId;
      const nextTheme = toggleDesignTheme(currentTheme);
      const nextState = controller.selectTheme(nextTheme);
      const themeName = findDesignTheme(nextTheme).name;
      renderer.renderState(nextState, `Thème : ${themeName}.`);
    },
    onSync: () => {
      void controller.syncFromServer().then((nextState) => {
        const message =
          nextState.syncMode === "server"
            ? "Compteurs synchronisés."
            : "Serveur inaccessible, mémoire locale active.";
        renderer.renderState(nextState, message);
      });
    }
  });

  renderer.mount();
  renderer.renderState(controller.readState());
  registerServiceWorker();
  const syncedState = await controller.syncFromServer();
  renderer.renderState(syncedState);
}

void bootstrapCafeApp();
