import assert from "node:assert/strict";
import test from "node:test";
import { JsonCountsRepository } from "../src/server/countsRepository.js";
import type { TextFileGateway } from "../src/server/fileStorage.js";
import type { LogLevel, LogMetadata, StructuredLogger } from "../src/server/logger.js";

class FakeTextFileGateway implements TextFileGateway {
  public storedContent: string | null = null;
  public writeCount = 0;

  async readUtf8(_filePath: string): Promise<string | null> {
    return this.storedContent;
  }

  async writeUtf8Atomic(_filePath: string, content: string): Promise<void> {
    this.writeCount += 1;
    this.storedContent = content;
  }

  async readBinary(_filePath: string): Promise<Uint8Array | null> {
    return null;
  }
}

class FakeStructuredLogger implements StructuredLogger {
  public readonly entries: Array<{ level: LogLevel; metadata: LogMetadata }> = [];

  log(level: LogLevel, metadata: LogMetadata): void {
    this.entries.push({ level, metadata });
  }
}

test("JsonCountsRepository returns empty snapshot when file does not exist", async () => {
  const gateway = new FakeTextFileGateway();
  const logger = new FakeStructuredLogger();
  const repo = new JsonCountsRepository(gateway, "/tmp/counts.json", logger);

  const snapshot = await repo.loadSnapshot();
  assert.equal(snapshot.total, 0);
  assert.equal(snapshot.counts["cafe-simple"], 0);
});

test("JsonCountsRepository persists deltas sequentially and resets cleanly", async () => {
  const gateway = new FakeTextFileGateway();
  const logger = new FakeStructuredLogger();
  const repo = new JsonCountsRepository(gateway, "/tmp/counts.json", logger);

  await Promise.all([
    repo.applyDelta("cafe-simple", 1),
    repo.applyDelta("cafe-simple", 1),
    repo.applyDelta("the", 1)
  ]);

  const afterDeltas = await repo.loadSnapshot();
  assert.equal(afterDeltas.counts["cafe-simple"], 2);
  assert.equal(afterDeltas.counts["the"], 1);
  assert.equal(afterDeltas.total, 3);
  assert.equal(gateway.writeCount, 3);

  const afterReset = await repo.resetSnapshot();
  assert.equal(afterReset.total, 0);
  assert.equal(afterReset.counts["cafe-simple"], 0);
});

test("JsonCountsRepository recovers from corrupt JSON and logs a warning", async () => {
  const gateway = new FakeTextFileGateway();
  gateway.storedContent = "{not valid json";
  const logger = new FakeStructuredLogger();
  const repo = new JsonCountsRepository(gateway, "/tmp/counts.json", logger);

  const snapshot = await repo.loadSnapshot();
  assert.equal(snapshot.total, 0);
  assert.equal(logger.entries.length, 1);
  assert.equal(logger.entries[0]?.level, "warn");
  assert.equal(logger.entries[0]?.metadata.event, "corrupt_counts_file");
});
