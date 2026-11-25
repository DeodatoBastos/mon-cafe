import assert from "node:assert/strict";
import test from "node:test";
import type { CountsRepository } from "../src/server/countsRepository.js";
import type { TextFileGateway } from "../src/server/fileStorage.js";
import { CafeHttpRouter } from "../src/server/httpRouter.js";
import type { LogLevel, LogMetadata, StructuredLogger } from "../src/server/logger.js";
import {
  LocalStaticAssetGateway,
  detectContentType,
  type StaticAssetGateway,
  type StaticAssetPayload
} from "../src/server/staticAssets.js";
import {
  applyDrinkDelta,
  buildDrinkSnapshot,
  createEmptyDrinkCounts,
  type DrinkSlug,
  type DrinkSnapshot
} from "../src/shared/drinkCatalog.js";

class FakeCountsRepository implements CountsRepository {
  public snapshot: DrinkSnapshot = buildDrinkSnapshot(createEmptyDrinkCounts());

  async loadSnapshot(): Promise<DrinkSnapshot> {
    return this.snapshot;
  }

  async applyDelta(slug: DrinkSlug, delta: number): Promise<DrinkSnapshot> {
    const nextCounts = applyDrinkDelta(this.snapshot.counts, slug, delta);
    this.snapshot = buildDrinkSnapshot(nextCounts);
    return this.snapshot;
  }

  async resetSnapshot(): Promise<DrinkSnapshot> {
    this.snapshot = buildDrinkSnapshot(createEmptyDrinkCounts());
    return this.snapshot;
  }
}

class FakeStaticAssetGateway implements StaticAssetGateway {
  public readonly requestedPaths: string[] = [];

  async resolveAsset(requestPath: string): Promise<StaticAssetPayload | null> {
    this.requestedPaths.push(requestPath);
    if (requestPath === "/manifest.json") {
      return {
        content: Buffer.from("{}"),
        contentType: "application/manifest+json; charset=utf-8"
      };
    }
    if (requestPath === "/sw.js") {
      return {
        content: Buffer.from("// sw"),
        contentType: "application/javascript; charset=utf-8"
      };
    }
    return null;
  }
}

class FakeRouterLogger implements StructuredLogger {
  public readonly entries: Array<{ level: LogLevel; metadata: LogMetadata }> = [];

  log(level: LogLevel, metadata: LogMetadata): void {
    this.entries.push({ level, metadata });
  }
}

class FakeAssetFileGateway implements TextFileGateway {
  public lastReadPath: string | null = null;

  async readUtf8(_filePath: string): Promise<string | null> {
    return null;
  }

  async writeUtf8Atomic(_filePath: string, _content: string): Promise<void> {}

  async readBinary(filePath: string): Promise<Uint8Array | null> {
    this.lastReadPath = filePath;
    return Buffer.from("ok");
  }
}

test("CafeHttpRouter handles health, counts, delta, and reset endpoints", async () => {
  const router = new CafeHttpRouter(
    new FakeCountsRepository(),
    new FakeStaticAssetGateway(),
    new FakeRouterLogger()
  );

  const health = await router.dispatch({ method: "GET", path: "/api/health", bodyText: "" });
  assert.equal(health.statusCode, 200);
  assert.equal(health.body, JSON.stringify({ ok: true }));

  const delta = await router.dispatch({
    method: "POST",
    path: "/api/counts/delta",
    bodyText: JSON.stringify({ slug: "creme", delta: 2 })
  });
  assert.equal(delta.statusCode, 200);
  const parsed = JSON.parse(String(delta.body)) as DrinkSnapshot;
  assert.equal(parsed.counts.creme, 2);
  assert.equal(parsed.total, 2);

  const reset = await router.dispatch({
    method: "POST",
    path: "/api/counts/reset",
    bodyText: ""
  });
  assert.equal((JSON.parse(String(reset.body)) as DrinkSnapshot).total, 0);
});

test("CafeHttpRouter rejects invalid delta payloads with 400", async () => {
  const logger = new FakeRouterLogger();
  const router = new CafeHttpRouter(
    new FakeCountsRepository(),
    new FakeStaticAssetGateway(),
    logger
  );

  const badSlug = await router.dispatch({
    method: "POST",
    path: "/api/counts/delta",
    bodyText: JSON.stringify({ slug: "unknown", delta: 1 })
  });
  assert.equal(badSlug.statusCode, 400);

  const zeroDelta = await router.dispatch({
    method: "POST",
    path: "/api/counts/delta",
    bodyText: JSON.stringify({ slug: "the", delta: 0 })
  });
  assert.equal(zeroDelta.statusCode, 400);
  assert.equal(logger.entries.length, 2);
});

test("CafeHttpRouter serves PWA manifest and service worker MIME types and 404/405", async () => {
  const router = new CafeHttpRouter(
    new FakeCountsRepository(),
    new FakeStaticAssetGateway(),
    new FakeRouterLogger()
  );

  const manifest = await router.dispatch({
    method: "GET",
    path: "/manifest.json",
    bodyText: ""
  });
  assert.equal(manifest.statusCode, 200);
  assert.equal(manifest.contentType, "application/manifest+json; charset=utf-8");

  const sw = await router.dispatch({ method: "GET", path: "/sw.js", bodyText: "" });
  assert.equal(sw.statusCode, 200);
  assert.equal(sw.contentType, "application/javascript; charset=utf-8");

  const missing = await router.dispatch({ method: "GET", path: "/nope", bodyText: "" });
  assert.equal(missing.statusCode, 404);

  const badMethod = await router.dispatch({ method: "DELETE", path: "/", bodyText: "" });
  assert.equal(badMethod.statusCode, 405);
});

test("LocalStaticAssetGateway blocks path traversal and detects content types", async () => {
  const gateway = new FakeAssetFileGateway();
  const assets = new LocalStaticAssetGateway(gateway, "/srv/cafe/public");

  const escaped = await assets.resolveAsset("/../../etc/passwd");
  assert.equal(escaped, null);
  assert.equal(gateway.lastReadPath, null);

  const rootAsset = await assets.resolveAsset("/");
  if (rootAsset === null) {
    assert.fail("Expected rootAsset to resolve to index.html");
  }
  assert.equal(rootAsset.contentType, "text/html; charset=utf-8");
  assert.equal(detectContentType("icon-192.png"), "image/png");
});
