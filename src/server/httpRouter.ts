import { isDrinkSlug, type DrinkSlug } from "../shared/drinkCatalog.js";
import type { CountsRepository } from "./countsRepository.js";
import type { StructuredLogger } from "./logger.js";
import type { StaticAssetGateway } from "./staticAssets.js";

export interface HttpRouteInput {
  readonly method: string;
  readonly path: string;
  readonly bodyText: string;
}

export interface HttpRouteResponse {
  readonly statusCode: number;
  readonly contentType: string;
  readonly body: Uint8Array | string;
  readonly cacheControl: string;
}

interface DeltaPayloadShape {
  readonly slug?: unknown;
  readonly delta?: unknown;
}

/**
 * Routes API counter endpoints and static PWA asset requests.
 * Example: `const response = await router.dispatch({ method: "GET", path: "/api/counts", bodyText: "" });`
 */
export class CafeHttpRouter {
  private readonly repository: CountsRepository;
  private readonly assets: StaticAssetGateway;
  private readonly logger: StructuredLogger;

  constructor(
    repository: CountsRepository,
    assets: StaticAssetGateway,
    logger: StructuredLogger
  ) {
    this.repository = repository;
    this.assets = assets;
    this.logger = logger;
  }

  async dispatch(input: HttpRouteInput): Promise<HttpRouteResponse> {
    if (input.path === "/api/health" && input.method === "GET") {
      return jsonResponse(200, JSON.stringify({ ok: true }));
    }
    if (input.path === "/api/counts" && input.method === "GET") {
      return this.handleGetCounts();
    }
    if (input.path === "/api/counts/delta" && input.method === "POST") {
      return this.handleDelta(input.bodyText);
    }
    if (input.path === "/api/counts/reset" && input.method === "POST") {
      return this.handleReset();
    }
    return this.handleStatic(input);
  }

  private async handleGetCounts(): Promise<HttpRouteResponse> {
    const snapshot = await this.repository.loadSnapshot();
    return jsonResponse(200, JSON.stringify(snapshot));
  }

  private async handleDelta(bodyText: string): Promise<HttpRouteResponse> {
    const parsed = parseDeltaBody(bodyText);
    if (!parsed.ok) {
      this.logger.log("warn", {
        event: "invalid_delta_request",
        detail: parsed.errorMessage
      });
      return jsonResponse(400, JSON.stringify({ error: parsed.errorMessage }));
    }
    const snapshot = await this.repository.applyDelta(parsed.slug, parsed.delta);
    return jsonResponse(200, JSON.stringify(snapshot));
  }

  private async handleReset(): Promise<HttpRouteResponse> {
    const snapshot = await this.repository.resetSnapshot();
    return jsonResponse(200, JSON.stringify(snapshot));
  }

  private async handleStatic(input: HttpRouteInput): Promise<HttpRouteResponse> {
    if (input.method !== "GET" && input.method !== "HEAD") {
      return jsonResponse(405, JSON.stringify({ error: "Method not allowed" }));
    }
    const asset = await this.assets.resolveAsset(input.path);
    if (asset === null) {
      return jsonResponse(404, JSON.stringify({ error: "Not found" }));
    }
    return {
      statusCode: 200,
      contentType: asset.contentType,
      body: input.method === "HEAD" ? "" : asset.content,
      cacheControl: "no-cache"
    };
  }
}

type DeltaParseResult =
  | { readonly ok: true; readonly slug: DrinkSlug; readonly delta: number }
  | { readonly ok: false; readonly errorMessage: string };

function parseDeltaBody(bodyText: string): DeltaParseResult {
  let raw: DeltaPayloadShape;
  try {
    raw = JSON.parse(bodyText) as DeltaPayloadShape;
  } catch {
    return { ok: false, errorMessage: `Malformed JSON body: expected {"slug","delta"}` };
  }
  if (typeof raw !== "object" || raw === null) {
    return { ok: false, errorMessage: `Invalid body "${String(raw)}": expected JSON object` };
  }
  if (typeof raw.slug !== "string" || !isDrinkSlug(raw.slug)) {
    return { ok: false, errorMessage: `Unknown drink slug "${String(raw.slug)}"` };
  }
  if (typeof raw.delta !== "number" || !Number.isInteger(raw.delta) || raw.delta === 0) {
    return {
      ok: false,
      errorMessage: `Invalid delta "${String(raw.delta)}": expected non-zero integer`
    };
  }
  return { ok: true, slug: raw.slug, delta: raw.delta };
}

function jsonResponse(statusCode: number, body: string): HttpRouteResponse {
  return {
    statusCode,
    contentType: "application/json; charset=utf-8",
    body,
    cacheControl: "no-store"
  };
}
