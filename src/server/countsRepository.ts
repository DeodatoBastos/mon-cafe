import {
  applyDrinkDelta,
  buildDrinkSnapshot,
  createEmptyDrinkCounts,
  sanitizeDrinkCounts,
  type DrinkCounts,
  type DrinkSlug,
  type DrinkSnapshot
} from "../shared/drinkCatalog.js";
import type { TextFileGateway } from "./fileStorage.js";
import type { StructuredLogger } from "./logger.js";

export interface CountsRepository {
  loadSnapshot(): Promise<DrinkSnapshot>;
  applyDelta(slug: DrinkSlug, delta: number): Promise<DrinkSnapshot>;
  resetSnapshot(): Promise<DrinkSnapshot>;
}

interface PersistedSnapshotShape {
  readonly counts?: unknown;
  readonly updatedAt?: unknown;
}

/**
 * Persists drink counts to a single JSON file with serialized write ordering.
 * Example: `const repo = new JsonCountsRepository(gw, "./data/counts.json", logger);`
 */
export class JsonCountsRepository implements CountsRepository {
  private readonly gateway: TextFileGateway;
  private readonly filePath: string;
  private readonly logger: StructuredLogger;
  private writeChain: Promise<void> = Promise.resolve();

  constructor(
    gateway: TextFileGateway,
    filePath: string,
    logger: StructuredLogger
  ) {
    this.gateway = gateway;
    this.filePath = filePath;
    this.logger = logger;
  }

  async loadSnapshot(): Promise<DrinkSnapshot> {
    const raw = await this.gateway.readUtf8(this.filePath);
    if (raw === null) {
      return buildDrinkSnapshot(createEmptyDrinkCounts());
    }
    return this.parseStoredSnapshot(raw);
  }

  async applyDelta(slug: DrinkSlug, delta: number): Promise<DrinkSnapshot> {
    return this.enqueueWrite(async () => {
      const current = await this.loadSnapshot();
      const nextCounts = applyDrinkDelta(current.counts, slug, delta);
      const nextSnapshot = buildDrinkSnapshot(nextCounts);
      await this.persistSnapshot(nextSnapshot);
      return nextSnapshot;
    });
  }

  async resetSnapshot(): Promise<DrinkSnapshot> {
    return this.enqueueWrite(async () => {
      const nextSnapshot = buildDrinkSnapshot(createEmptyDrinkCounts());
      await this.persistSnapshot(nextSnapshot);
      return nextSnapshot;
    });
  }

  private parseStoredSnapshot(raw: string): DrinkSnapshot {
    try {
      const parsed = JSON.parse(raw) as PersistedSnapshotShape;
      const counts = sanitizeDrinkCounts(parsed.counts);
      const updatedAt = readIsoTimestamp(parsed.updatedAt);
      return buildDrinkSnapshot(counts, updatedAt);
    } catch (error: unknown) {
      const detail = error instanceof Error ? error.message : String(error);
      this.logger.log("warn", {
        event: "corrupt_counts_file",
        path: this.filePath,
        detail
      });
      return buildDrinkSnapshot(createEmptyDrinkCounts());
    }
  }

  private async persistSnapshot(snapshot: DrinkSnapshot): Promise<void> {
    const serialized = JSON.stringify(snapshot, null, 2) + "\n";
    await this.gateway.writeUtf8Atomic(this.filePath, serialized);
  }

  private enqueueWrite<T>(operation: () => Promise<T>): Promise<T> {
    const run = this.writeChain.then(operation, operation);
    this.writeChain = run.then(
      () => undefined,
      () => undefined
    );
    return run;
  }
}

function readIsoTimestamp(candidate: unknown): string {
  if (typeof candidate === "string" && candidate.length > 0) {
    return candidate;
  }
  return new Date().toISOString();
}

export type { DrinkCounts };
