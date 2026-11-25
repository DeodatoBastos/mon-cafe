import assert from "node:assert/strict";
import test from "node:test";
import {
  CafeCountsController,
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

test("CafeCountsController falls back to localStorage when offline and persists theme", async () => {
  const storage = new FakeStorageGateway();
  const remote = new FakeRemoteCountsGateway();
  remote.shouldFail = true;

  const controller = new CafeCountsController(storage, remote);
  const synced = await controller.syncFromServer();
  assert.equal(synced.syncMode, "local");

  const updated = await controller.changeDrink("allonge", 1);
  assert.equal(updated.syncMode, "local");
  assert.equal(updated.snapshot.counts.allonge, 1);

  const themed = controller.selectTheme("noir");
  assert.equal(themed.themeId, "noir");

  const reloaded = new CafeCountsController(storage, remote);
  assert.equal(reloaded.readState().snapshot.counts.allonge, 1);
  assert.equal(reloaded.readState().themeId, "noir");
});
