import assert from "node:assert/strict";
import test from "node:test";
import {
  BackendUnavailableError,
  CafeCountsController,
  type CafeViewState,
  type RemoteCountsGateway,
  type StorageGateway
} from "../src/client/countsStore.js";
import {
  applyDrinkDelta,
  buildDrinkSnapshot,
  createEmptyDrinkCounts,
  type DrinkSlug,
  type DrinkSnapshot
} from "../src/shared/drinkCatalog.js";

class FakeStorageGateway implements StorageGateway {
  private readonly items = new Map<string, string>();

  readItem(key: string): string | null {
    return this.items.get(key) ?? null;
  }

  writeItem(key: string, value: string): void {
    this.items.set(key, value);
  }
}

class FakeRemoteCountsGateway implements RemoteCountsGateway {
  public snapshot: DrinkSnapshot = buildDrinkSnapshot(createEmptyDrinkCounts());
  public shouldFail = false;
  public deltaCalls: Array<{ slug: DrinkSlug; delta: number }> = [];

  async fetchSnapshot(): Promise<DrinkSnapshot> {
    if (this.shouldFail) {
      throw new Error("Offline");
    }
    return this.snapshot;
  }

  async postDelta(slug: DrinkSlug, delta: number): Promise<DrinkSnapshot> {
    if (this.shouldFail) {
      throw new Error("Offline");
    }
    this.deltaCalls.push({ slug, delta });
    const nextCounts = applyDrinkDelta(this.snapshot.counts, slug, delta);
    this.snapshot = buildDrinkSnapshot(nextCounts);
    return this.snapshot;
  }

  async postReset(): Promise<DrinkSnapshot> {
    if (this.shouldFail) {
      throw new Error("Offline");
    }
    this.snapshot = buildDrinkSnapshot(createEmptyDrinkCounts());
    return this.snapshot;
  }
}

class DelayedRemoteCountsGateway implements RemoteCountsGateway {
  public snapshot: DrinkSnapshot = buildDrinkSnapshot(createEmptyDrinkCounts());
  public deltaCalls: Array<{ slug: DrinkSlug; delta: number }> = [];
  private resolvers: Array<() => void> = [];

  async fetchSnapshot(): Promise<DrinkSnapshot> {
    return this.snapshot;
  }

  async postDelta(slug: DrinkSlug, delta: number): Promise<DrinkSnapshot> {
    this.deltaCalls.push({ slug, delta });
    await new Promise<void>((resolve) => {
      this.resolvers.push(resolve);
    });
    const nextCounts = applyDrinkDelta(this.snapshot.counts, slug, delta);
    this.snapshot = buildDrinkSnapshot(nextCounts);
    return this.snapshot;
  }

  async postReset(): Promise<DrinkSnapshot> {
    this.snapshot = buildDrinkSnapshot(createEmptyDrinkCounts());
    return this.snapshot;
  }

  resolveNext(): void {
    const next = this.resolvers.shift();
    if (next) {
      next();
    }
  }
}

test("CafeCountsController syncs with server, supports undo, and resets", async () => {
  const storage = new FakeStorageGateway();
  const remote = new FakeRemoteCountsGateway();
  const controller = new CafeCountsController(storage, remote);

  await controller.changeDrink("cafe-simple", 1);
  let state = await controller.changeDrink("chocolat-chaud", 1);
  assert.equal(state.syncMode, "server");
  assert.equal(state.snapshot.total, 2);
  assert.equal(state.canUndo, true);

  state = await controller.undoLast();
  assert.equal(state.snapshot.counts["chocolat-chaud"], 0);
  assert.equal(state.snapshot.total, 1);

  state = await controller.resetAll();
  assert.equal(state.snapshot.total, 0);
  assert.equal(state.canUndo, false);
});

test("CafeCountsController applies rapid taps synchronously and coalesces in-flight deltas", async () => {
  const storage = new FakeStorageGateway();
  const remote = new DelayedRemoteCountsGateway();
  const observedTotals: number[] = [];
  const controller = new CafeCountsController(
    storage,
    remote,
    (state: CafeViewState) => observedTotals.push(state.snapshot.total)
  );

  // Five rapid taps happen synchronously before any network response arrives.
  assert.equal(controller.queueDrinkDelta("cafe-simple", 1).snapshot.counts["cafe-simple"], 1);
  assert.equal(controller.queueDrinkDelta("cafe-simple", 1).snapshot.counts["cafe-simple"], 2);
  assert.equal(controller.queueDrinkDelta("cafe-simple", 1).snapshot.counts["cafe-simple"], 3);
  assert.equal(controller.queueDrinkDelta("cafe-simple", 1).snapshot.counts["cafe-simple"], 4);
  assert.equal(controller.queueDrinkDelta("cafe-simple", 1).snapshot.counts["cafe-simple"], 5);

  // First tap is in flight (+1); remaining four taps are coalesced into one +4 batch.
  assert.equal(remote.deltaCalls.length, 1);
  remote.resolveNext();
  await new Promise((resolve) => setTimeout(resolve, 10));
  assert.equal(controller.readState().snapshot.counts["cafe-simple"], 5);

  remote.resolveNext();
  const finalState = await controller.flushPendingSync();
  assert.equal(finalState.snapshot.counts["cafe-simple"], 5);
  assert.equal(finalState.syncMode, "server");
  assert.deepEqual(remote.deltaCalls, [
    { slug: "cafe-simple", delta: 1 },
    { slug: "cafe-simple", delta: 4 }
  ]);
  assert.equal(observedTotals.includes(1), false);
});

test("CafeCountsController persists offline taps and replays them when reconnected", async () => {
  const storage = new FakeStorageGateway();
  const remote = new FakeRemoteCountsGateway();
  remote.shouldFail = true;

  const controller = new CafeCountsController(storage, remote);
  await controller.syncFromServer();
  const updated = await controller.changeDrink("allonge", 1);
  assert.equal(updated.syncMode, "local");
  assert.equal(updated.snapshot.counts.allonge, 1);
  assert.equal(updated.pendingCount, 1);

  const themed = controller.selectTheme("noir");
  assert.equal(themed.themeId, "noir");

  // Reloading offline preserves both counts and queued mutations; reconnecting replays them.
  remote.shouldFail = false;
  const reloaded = new CafeCountsController(storage, remote);
  assert.equal(reloaded.readState().snapshot.counts.allonge, 1);
  assert.equal(reloaded.readState().themeId, "noir");

  const synced = await reloaded.syncFromServer();
  assert.equal(synced.syncMode, "server");
  assert.equal(synced.snapshot.counts.allonge, 1);
  assert.equal(synced.pendingCount, 0);
  assert.equal(remote.snapshot.counts.allonge, 1);
});

class StaticHostRemoteGateway implements RemoteCountsGateway {
  public callCount = 0;

  async fetchSnapshot(): Promise<DrinkSnapshot> {
    this.callCount += 1;
    throw new BackendUnavailableError("Static host 404");
  }

  async postDelta(): Promise<DrinkSnapshot> {
    this.callCount += 1;
    throw new BackendUnavailableError("Static host 404");
  }

  async postReset(): Promise<DrinkSnapshot> {
    this.callCount += 1;
    throw new BackendUnavailableError("Static host 404");
  }
}

test("CafeCountsController switches to static mode on 404 backend and stops API calls", async () => {
  const storage = new FakeStorageGateway();
  const remote = new StaticHostRemoteGateway();
  const controller = new CafeCountsController(storage, remote);

  const synced = await controller.syncFromServer();
  assert.equal(synced.syncMode, "static");
  assert.equal(remote.callCount, 1);

  const afterTap = controller.queueDrinkDelta("the", 1);
  assert.equal(afterTap.snapshot.counts.the, 1);
  assert.equal(afterTap.pendingCount, 0);
  assert.equal(remote.callCount, 1);

  const afterReset = controller.queueResetAll();
  assert.equal(afterReset.snapshot.total, 0);
  assert.equal(remote.callCount, 1);
});

test("CafeCountsController detects system language and persists manual override", () => {
  const storage = new FakeStorageGateway();
  const remote = new FakeRemoteCountsGateway();
  const controller = new CafeCountsController(storage, remote, undefined, ["pt-BR"]);

  assert.equal(controller.readState().localePref, "auto");
  assert.equal(controller.readState().locale, "pt");

  const manual = controller.selectLocale("de");
  assert.equal(manual.localePref, "de");
  assert.equal(manual.locale, "de");

  const reloaded = new CafeCountsController(storage, remote, undefined, ["pt-BR"]);
  assert.equal(reloaded.readState().localePref, "de");
  assert.equal(reloaded.readState().locale, "de");

  const backToAuto = reloaded.selectLocale("auto");
  assert.equal(backToAuto.locale, "pt");
});

test("CafeCountsController computes total cost, persists custom prices, and resets prices", () => {
  const storage = new FakeStorageGateway();
  const remote = new FakeRemoteCountsGateway();
  const controller = new CafeCountsController(storage, remote);

  controller.queueDrinkDelta("cafe-simple", 2);
  assert.equal(controller.readState().totalCents, 160);

  const custom = { ...controller.readState().prices, "cafe-simple": 95 };
  const updated = controller.updatePrices(custom);
  assert.equal(updated.totalCents, 190);

  const reloaded = new CafeCountsController(storage, remote);
  assert.equal(reloaded.readState().prices["cafe-simple"], 95);
  assert.equal(reloaded.readState().totalCents, 190);

  const reset = reloaded.resetPrices();
  assert.equal(reset.prices["cafe-simple"], 80);
  assert.equal(reset.totalCents, 160);
});
