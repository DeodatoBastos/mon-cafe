import {
  DEFAULT_DESIGN_THEME,
  isDesignThemeId,
  type DesignThemeId
} from "../shared/designThemes.js";
import {
  DEFAULT_LOCALE_PREFERENCE,
  isLocalePreference,
  resolveActiveLocale,
  type LocaleId,
  type LocalePreference
} from "../shared/i18n.js";
import {
  applyDrinkDelta,
  buildDrinkSnapshot,
  createEmptyDrinkCounts,
  sanitizeDrinkCounts,
  type DrinkSnapshot,
  type DrinkSlug
} from "../shared/drinkCatalog.js";
import {
  computeTotalCents,
  createDefaultDrinkPrices,
  sanitizeDrinkPrices,
  type DrinkPrices
} from "../shared/drinkPrices.js";
import {
  enqueueMutation,
  parsePendingQueue,
  type PendingMutation
} from "./pendingQueue.js";

const COUNTS_STORAGE_KEY = "comptoir-cafe:snapshot:v1";
const THEME_STORAGE_KEY = "comptoir-cafe:theme:v1";
const QUEUE_STORAGE_KEY = "mon-cafe:queue:v1";
const LOCALE_STORAGE_KEY = "mon-cafe:locale:v1";
const PRICES_STORAGE_KEY = "mon-cafe:prices:v1";
const REQUEST_TIMEOUT_MS = 3500;

export type SyncMode = "server" | "local" | "static";
export type StateChangeListener = (state: CafeViewState) => void;

/**
 * Thrown when the host has no /api backend (e.g., GitHub Pages or Cloudflare Pages).
 * Example: `throw new BackendUnavailableError("Static host returned 404");`
 */
export class BackendUnavailableError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "BackendUnavailableError";
  }
}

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
  readonly prices: DrinkPrices;
  readonly totalCents: number;
  readonly themeId: DesignThemeId;
  readonly localePref: LocalePreference;
  readonly locale: LocaleId;
  readonly syncMode: SyncMode;
  readonly canUndo: boolean;
  readonly pendingCount: number;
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
 * Calls the local Node/Tailscale API with a short timeout so offline fails fast.
 * Example: `const remote = new HttpCountsGateway();`
 */
export class HttpCountsGateway implements RemoteCountsGateway {
  async fetchSnapshot(): Promise<DrinkSnapshot> {
    const response = await fetchWithTimeout("/api/counts", { cache: "no-store" });
    return parseJsonSnapshot(response);
  }

  async postDelta(slug: DrinkSlug, delta: number): Promise<DrinkSnapshot> {
    const response = await fetchWithTimeout("/api/counts/delta", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slug, delta })
    });
    return parseJsonSnapshot(response);
  }

  async postReset(): Promise<DrinkSnapshot> {
    const response = await fetchWithTimeout("/api/counts/reset", { method: "POST" });
    return parseJsonSnapshot(response);
  }
}

async function fetchWithTimeout(url: string, init: RequestInit): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function parseJsonSnapshot(response: Response): Promise<DrinkSnapshot> {
  if (response.status === 404 || response.status === 405) {
    throw new BackendUnavailableError(`Static host (${response.status}) at ${response.url}`);
  }
  if (!response.ok) {
    throw new Error(`HTTP ${response.status} from ${response.url}`);
  }
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) {
    throw new BackendUnavailableError(
      `Expected JSON from ${response.url}, received "${contentType}"`
    );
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
 * Coordinates instant optimistic counts, persistent offline queue, and serialized server sync.
 * Example: `const controller = new CafeCountsController(storage, remote);`
 */
export class CafeCountsController {
  private readonly storage: StorageGateway;
  private readonly remote: RemoteCountsGateway;
  private readonly onStateChange: StateChangeListener | undefined;
  private readonly systemLanguages: readonly string[];
  private snapshot: DrinkSnapshot;
  private prices: DrinkPrices;
  private themeId: DesignThemeId;
  private localePref: LocalePreference;
  private syncMode: SyncMode = "local";
  private pendingOps: PendingMutation[];
  private readonly undoStack: UndoRecord[] = [];
  private activeFlush: Promise<CafeViewState> | null = null;

  constructor(
    storage: StorageGateway,
    remote: RemoteCountsGateway,
    onStateChange?: StateChangeListener,
    systemLanguages: readonly string[] = []
  ) {
    this.storage = storage;
    this.remote = remote;
    this.onStateChange = onStateChange;
    this.systemLanguages = systemLanguages;
    this.snapshot = this.loadLocalSnapshot();
    this.prices = this.loadSavedPrices();
    this.themeId = this.loadSavedTheme();
    this.localePref = this.loadSavedLocale();
    this.pendingOps = parsePendingQueue(this.storage.readItem(QUEUE_STORAGE_KEY));
  }

  readState(): CafeViewState {
    return {
      snapshot: this.snapshot,
      prices: this.prices,
      totalCents: computeTotalCents(this.snapshot.counts, this.prices),
      themeId: this.themeId,
      localePref: this.localePref,
      locale: resolveActiveLocale(this.localePref, this.systemLanguages),
      syncMode: this.syncMode,
      canUndo: this.undoStack.length > 0,
      pendingCount: this.pendingOps.length
    };
  }

  /**
   * Apply a delta immediately in memory/localStorage and flush to server in background.
   * Example: `const state = controller.queueDrinkDelta("cafe-simple", 1);`
   */
  queueDrinkDelta(slug: DrinkSlug, delta: number): CafeViewState {
    const previousValue = this.snapshot.counts[slug];
    const nextCounts = applyDrinkDelta(this.snapshot.counts, slug, delta);
    const actualDelta = nextCounts[slug] - previousValue;
    if (actualDelta === 0) {
      return this.readState();
    }
    this.undoStack.push({ slug, appliedDelta: actualDelta });
    this.updateLocalSnapshot(nextCounts);
    if (this.syncMode === "static") {
      return this.readState();
    }
    this.recordPendingMutation({ kind: "delta", slug, delta: actualDelta });
    void this.flushPendingSync();
    return this.readState();
  }

  /**
   * Reset all counts immediately in memory/localStorage and flush to server in background.
   * Example: `const state = controller.queueResetAll();`
   */
  queueResetAll(): CafeViewState {
    this.undoStack.length = 0;
    this.updateLocalSnapshot(createEmptyDrinkCounts());
    if (this.syncMode === "static") {
      return this.readState();
    }
    this.recordPendingMutation({ kind: "reset" });
    void this.flushPendingSync();
    return this.readState();
  }

  async changeDrink(slug: DrinkSlug, delta: number): Promise<CafeViewState> {
    this.queueDrinkDelta(slug, delta);
    return this.flushPendingSync();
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
    this.recordPendingMutation({
      kind: "delta",
      slug: last.slug,
      delta: -last.appliedDelta
    });
    return this.flushPendingSync();
  }

  async resetAll(): Promise<CafeViewState> {
    this.queueResetAll();
    return this.flushPendingSync();
  }

  async syncFromServer(): Promise<CafeViewState> {
    if (this.syncMode === "static") {
      return this.readState();
    }
    const afterFlush = await this.flushPendingSync();
    if (afterFlush.pendingCount > 0 || afterFlush.syncMode === "static") {
      return afterFlush;
    }
    try {
      const serverSnapshot = await this.remote.fetchSnapshot();
      if (this.pendingOps.length === 0) {
        this.snapshot = serverSnapshot;
        this.saveLocalSnapshot(serverSnapshot);
      }
      this.syncMode = "server";
    } catch (error: unknown) {
      this.handleRemoteFailure(error);
    }
    return this.emitState();
  }

  flushPendingSync(): Promise<CafeViewState> {
    if (this.syncMode === "static") {
      return Promise.resolve(this.readState());
    }
    if (this.activeFlush !== null) {
      return this.activeFlush;
    }
    this.activeFlush = this.drainPendingQueue().finally(() => {
      this.activeFlush = null;
    });
    return this.activeFlush;
  }

  selectTheme(themeId: DesignThemeId): CafeViewState {
    this.themeId = themeId;
    this.storage.writeItem(THEME_STORAGE_KEY, themeId);
    return this.readState();
  }

  /**
   * Persist a manual language choice or return to automatic system language detection.
   * Example: `const state = controller.selectLocale("en");`
   */
  selectLocale(preference: LocalePreference): CafeViewState {
    this.localePref = preference;
    this.storage.writeItem(LOCALE_STORAGE_KEY, preference);
    return this.readState();
  }

  /**
   * Persist updated custom drink prices in euro cents.
   * Example: `const state = controller.updatePrices(nextPrices);`
   */
  updatePrices(prices: DrinkPrices): CafeViewState {
    this.prices = sanitizeDrinkPrices(prices);
    this.storage.writeItem(PRICES_STORAGE_KEY, JSON.stringify(this.prices));
    return this.readState();
  }

  /**
   * Restore drink prices back to the default menu values.
   * Example: `const state = controller.resetPrices();`
   */
  resetPrices(): CafeViewState {
    return this.updatePrices(createDefaultDrinkPrices());
  }

  private async drainPendingQueue(): Promise<CafeViewState> {
    let lastServerSnapshot: DrinkSnapshot | null = null;
    while (this.pendingOps.length > 0) {
      const nextOp = this.pendingOps[0];
      if (!nextOp) {
        break;
      }
      // Remove head before awaiting so rapid taps during flight queue cleanly behind it.
      this.pendingOps = this.pendingOps.slice(1);
      this.savePendingQueue();
      try {
        lastServerSnapshot = await this.sendMutation(nextOp);
        this.syncMode = "server";
      } catch (error: unknown) {
        if (error instanceof BackendUnavailableError) {
          this.enterStaticMode();
          return this.emitState();
        }
        this.pendingOps = [nextOp, ...this.pendingOps];
        this.savePendingQueue();
        this.syncMode = "local";
        return this.emitState();
      }
    }
    if (lastServerSnapshot !== null && this.pendingOps.length === 0) {
      this.snapshot = lastServerSnapshot;
      this.saveLocalSnapshot(lastServerSnapshot);
    }
    return this.emitState();
  }

  private handleRemoteFailure(error: unknown): void {
    if (error instanceof BackendUnavailableError) {
      this.enterStaticMode();
      return;
    }
    this.syncMode = "local";
  }

  private enterStaticMode(): void {
    this.syncMode = "static";
    this.pendingOps = [];
    this.savePendingQueue();
  }

  private sendMutation(mutation: PendingMutation): Promise<DrinkSnapshot> {
    if (mutation.kind === "reset") {
      return this.remote.postReset();
    }
    return this.remote.postDelta(mutation.slug, mutation.delta);
  }

  private recordPendingMutation(mutation: PendingMutation): void {
    this.pendingOps = enqueueMutation(this.pendingOps, mutation);
    this.savePendingQueue();
  }

  private savePendingQueue(): void {
    this.storage.writeItem(QUEUE_STORAGE_KEY, JSON.stringify(this.pendingOps));
  }

  private emitState(): CafeViewState {
    const current = this.readState();
    this.onStateChange?.(current);
    return current;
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

  private loadSavedLocale(): LocalePreference {
    const saved = this.storage.readItem(LOCALE_STORAGE_KEY);
    if (saved !== null && isLocalePreference(saved)) {
      return saved;
    }
    return DEFAULT_LOCALE_PREFERENCE;
  }

  private loadSavedPrices(): DrinkPrices {
    const raw = this.storage.readItem(PRICES_STORAGE_KEY);
    if (raw === null) {
      return createDefaultDrinkPrices();
    }
    try {
      return sanitizeDrinkPrices(JSON.parse(raw));
    } catch {
      return createDefaultDrinkPrices();
    }
  }
}
