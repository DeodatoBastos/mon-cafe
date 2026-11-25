import {
  DEFAULT_DESIGN_THEME,
  isDesignThemeId,
  type DesignThemeId
} from "../shared/designThemes.js";
import {
  applyDrinkDelta,
  buildDrinkSnapshot,
  createEmptyDrinkCounts,
  sanitizeDrinkCounts,
  type DrinkSnapshot,
  type DrinkSlug
} from "../shared/drinkCatalog.js";

const COUNTS_STORAGE_KEY = "comptoir-cafe:snapshot:v1";
const THEME_STORAGE_KEY = "comptoir-cafe:theme:v1";

export type SyncMode = "server" | "local";

export interface StorageGateway {
  readItem(key: string): string | null;
  writeItem(key: string, value: string): void;
}

export interface RemoteCountsGateway {
  fetchSnapshot(): Promise<DrinkSnapshot>;
  postDelta(slug: DrinkSlug, delta: number): Promise<DrinkSnapshot>;
  postReset(): Promise<DrinkSnapshot>;
}

export interface UndoRecord {
  readonly slug: DrinkSlug;
  readonly appliedDelta: number;
}

export interface CafeViewState {
  readonly snapshot: DrinkSnapshot;
  readonly themeId: DesignThemeId;
  readonly syncMode: SyncMode;
  readonly canUndo: boolean;
}

/**
 * Wraps browser localStorage safely so private browsing never crashes the app.
 * Example: `const storage = new BrowserStorageGateway();`
 */
export class BrowserStorageGateway implements StorageGateway {
  readItem(key: string): string | null {
    try {
      return window.localStorage.getItem(key);
    } catch {
      return null;
    }
  }

  writeItem(key: string, value: string): void {
    try {
      window.localStorage.setItem(key, value);
    } catch {
      // Ignore quota or private mode restrictions silently.
    }
  }
}

/**
 * Calls the local Node/Tailscale API for shared count persistence.
 * Example: `const remote = new HttpCountsGateway();`
 */
export class HttpCountsGateway implements RemoteCountsGateway {
  async fetchSnapshot(): Promise<DrinkSnapshot> {
    const response = await fetch("/api/counts", { cache: "no-store" });
    return parseJsonSnapshot(response);
  }

  async postDelta(slug: DrinkSlug, delta: number): Promise<DrinkSnapshot> {
    const response = await fetch("/api/counts/delta", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slug, delta })
    });
    return parseJsonSnapshot(response);
  }

  async postReset(): Promise<DrinkSnapshot> {
    const response = await fetch("/api/counts/reset", { method: "POST" });
    return parseJsonSnapshot(response);
  }
}

async function parseJsonSnapshot(response: Response): Promise<DrinkSnapshot> {
  if (!response.ok) {
    throw new Error(`HTTP ${response.status} from ${response.url}`);
  }
  const payload = (await response.json()) as { counts?: unknown; updatedAt?: unknown };
  const counts = sanitizeDrinkCounts(payload.counts);
  const updatedAt =
    typeof payload.updatedAt === "string"
      ? payload.updatedAt
      : new Date().toISOString();
  return buildDrinkSnapshot(counts, updatedAt);
}

/**
 * Coordinates optimistic drink counts, undo stack, theme state, and server sync.
 * Example: `const controller = new CafeCountsController(storage, remote);`
 */
export class CafeCountsController {
  private readonly storage: StorageGateway;
  private readonly remote: RemoteCountsGateway;
  private snapshot: DrinkSnapshot;
  private themeId: DesignThemeId;
  private syncMode: SyncMode = "local";
  private readonly undoStack: UndoRecord[] = [];

  constructor(storage: StorageGateway, remote: RemoteCountsGateway) {
    this.storage = storage;
    this.remote = remote;
    this.snapshot = this.loadLocalSnapshot();
    this.themeId = this.loadSavedTheme();
  }

  readState(): CafeViewState {
    return {
      snapshot: this.snapshot,
      themeId: this.themeId,
      syncMode: this.syncMode,
      canUndo: this.undoStack.length > 0
    };
  }

  async syncFromServer(): Promise<CafeViewState> {
    try {
      const serverSnapshot = await this.remote.fetchSnapshot();
      this.snapshot = serverSnapshot;
      this.syncMode = "server";
      this.saveLocalSnapshot(serverSnapshot);
    } catch {
      this.syncMode = "local";
    }
    return this.readState();
  }

  async changeDrink(slug: DrinkSlug, delta: number): Promise<CafeViewState> {
    const previousValue = this.snapshot.counts[slug];
    const nextCounts = applyDrinkDelta(this.snapshot.counts, slug, delta);
    const actualDelta = nextCounts[slug] - previousValue;
    if (actualDelta === 0) {
      return this.readState();
    }
    this.undoStack.push({ slug, appliedDelta: actualDelta });
    this.updateLocalSnapshot(nextCounts);
    return this.pushDeltaToServer(slug, actualDelta);
  }

  async undoLast(): Promise<CafeViewState> {
    const last = this.undoStack.pop();
    if (!last) {
      return this.readState();
    }
    const nextCounts = applyDrinkDelta(
      this.snapshot.counts,
      last.slug,
      -last.appliedDelta
    );
    this.updateLocalSnapshot(nextCounts);
    return this.pushDeltaToServer(last.slug, -last.appliedDelta);
  }

  async resetAll(): Promise<CafeViewState> {
    this.undoStack.length = 0;
    this.updateLocalSnapshot(createEmptyDrinkCounts());
    try {
      const serverSnapshot = await this.remote.postReset();
      this.snapshot = serverSnapshot;
      this.syncMode = "server";
      this.saveLocalSnapshot(serverSnapshot);
    } catch {
      this.syncMode = "local";
    }
    return this.readState();
  }

  selectTheme(themeId: DesignThemeId): CafeViewState {
    this.themeId = themeId;
    this.storage.writeItem(THEME_STORAGE_KEY, themeId);
    return this.readState();
  }

  private async pushDeltaToServer(
    slug: DrinkSlug,
    delta: number
  ): Promise<CafeViewState> {
    try {
      const serverSnapshot = await this.remote.postDelta(slug, delta);
      this.snapshot = serverSnapshot;
      this.syncMode = "server";
      this.saveLocalSnapshot(serverSnapshot);
    } catch {
      this.syncMode = "local";
    }
    return this.readState();
  }

  private updateLocalSnapshot(counts: DrinkSnapshot["counts"]): void {
    this.snapshot = buildDrinkSnapshot(counts);
    this.saveLocalSnapshot(this.snapshot);
  }

  private loadLocalSnapshot(): DrinkSnapshot {
    const raw = this.storage.readItem(COUNTS_STORAGE_KEY);
    if (raw === null) {
      return buildDrinkSnapshot(createEmptyDrinkCounts());
    }
    try {
      const parsed = JSON.parse(raw) as { counts?: unknown; updatedAt?: unknown };
      const counts = sanitizeDrinkCounts(parsed.counts);
      const updatedAt =
        typeof parsed.updatedAt === "string"
          ? parsed.updatedAt
          : new Date().toISOString();
      return buildDrinkSnapshot(counts, updatedAt);
    } catch {
      return buildDrinkSnapshot(createEmptyDrinkCounts());
    }
  }

  private saveLocalSnapshot(snapshot: DrinkSnapshot): void {
    this.storage.writeItem(COUNTS_STORAGE_KEY, JSON.stringify(snapshot));
  }

  private loadSavedTheme(): DesignThemeId {
    const saved = this.storage.readItem(THEME_STORAGE_KEY);
    if (saved !== null && isDesignThemeId(saved)) {
      return saved;
    }
    return DEFAULT_DESIGN_THEME;
  }
}
