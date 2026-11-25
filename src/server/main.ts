import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { JsonCountsRepository } from "./countsRepository.js";
import { NodeTextFileGateway } from "./fileStorage.js";
import { CafeHttpRouter } from "./httpRouter.js";
import { ConsoleJsonLogger, formatStartupBanner } from "./logger.js";
import { formatListenError, resolveServerConfig } from "./serverConfig.js";
import { LocalStaticAssetGateway } from "./staticAssets.js";

const MAX_BODY_BYTES = 8192;

function resolveProjectRoot(): string {
  const currentDir = dirname(fileURLToPath(import.meta.url));
  return resolve(currentDir, "../../..");
}

async function readRequestBody(req: IncomingMessage): Promise<string> {
  const chunks: Buffer[] = [];
  let totalBytes = 0;
  for await (const chunk of req) {
    const bufferChunk = Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk));
    totalBytes += bufferChunk.length;
    if (totalBytes > MAX_BODY_BYTES) {
      throw new RangeError(`Request body exceeds ${MAX_BODY_BYTES} bytes`);
    }
    chunks.push(bufferChunk);
  }
  return Buffer.concat(chunks).toString("utf8");
}

async function handleNodeRequest(
  router: CafeHttpRouter,
  logger: ConsoleJsonLogger,
  req: IncomingMessage,
  res: ServerResponse
): Promise<void> {
  const method = req.method ?? "GET";
  const path = (req.url ?? "/").split("?")[0] ?? "/";
  try {
    const bodyText = method === "POST" ? await readRequestBody(req) : "";
    const result = await router.dispatch({ method, path, bodyText });
    res.writeHead(result.statusCode, {
      "Content-Type": result.contentType,
      "Cache-Control": result.cacheControl
    });
    res.end(result.body);
  } catch (error: unknown) {
    const detail = error instanceof Error ? error.message : String(error);
    logger.log("error", { event: "request_failed", method, path, detail });
    res.writeHead(500, { "Content-Type": "application/json; charset=utf-8" });
    res.end(JSON.stringify({ error: "Internal server error" }));
  }
}

function buildRouter(projectRoot: string, logger: ConsoleJsonLogger): CafeHttpRouter {
  const dataFile = process.env.DATA_FILE ?? resolve(projectRoot, "data/counts.json");
  const publicDir = resolve(projectRoot, "public");
  const fileGateway = new NodeTextFileGateway();
  const repository = new JsonCountsRepository(fileGateway, dataFile, logger);
  const assets = new LocalStaticAssetGateway(fileGateway, publicDir);
  return new CafeHttpRouter(repository, assets, logger);
}

function startServer(): void {
  const projectRoot = resolveProjectRoot();
  const { host, port } = resolveServerConfig(
    process.argv.slice(2),
    process.env.HOST,
    process.env.PORT
  );
  const logger = new ConsoleJsonLogger();
  const router = buildRouter(projectRoot, logger);
  const server = createServer((req, res) => {
    void handleNodeRequest(router, logger, req, res);
  });
  server.on("error", (error: NodeJS.ErrnoException) => {
    logger.log("error", { event: "listen_failed", detail: error.message });
    process.stderr.write(formatListenError(error, host, port));
    process.exitCode = 1;
  });
  server.listen(port, host, () => {
    process.stdout.write(formatStartupBanner(host, port));
    logger.log("info", { event: "server_started", detail: `${host}:${port}` });
  });
}

startServer();
