import { extname, resolve, sep } from "node:path";
import type { TextFileGateway } from "./fileStorage.js";

export interface StaticAssetPayload {
  readonly content: Uint8Array;
  readonly contentType: string;
}

export interface StaticAssetGateway {
  resolveAsset(requestPath: string): Promise<StaticAssetPayload | null>;
}

/**
 * Safely serves static files from a single root directory with PWA MIME types.
 * Example: `const assets = new LocalStaticAssetGateway(gw, "./public");`
 */
export class LocalStaticAssetGateway implements StaticAssetGateway {
  private readonly gateway: TextFileGateway;
  private readonly rootDir: string;

  constructor(gateway: TextFileGateway, rootDir: string) {
    this.gateway = gateway;
    this.rootDir = resolve(rootDir);
  }

  async resolveAsset(requestPath: string): Promise<StaticAssetPayload | null> {
    const relativePath = mapUrlPathToFile(requestPath);
    if (relativePath === null) {
      return null;
    }
    const candidatePath = resolve(this.rootDir, relativePath);
    if (!isInsideRoot(this.rootDir, candidatePath)) {
      return null;
    }
    const content = await this.gateway.readBinary(candidatePath);
    if (content === null) {
      return null;
    }
    return { content, contentType: detectContentType(candidatePath) };
  }
}

function mapUrlPathToFile(requestPath: string): string | null {
  const cleanPath = requestPath.split("?")[0] ?? "/";
  if (cleanPath.includes("\0") || cleanPath.includes("\\")) {
    return null;
  }
  if (cleanPath === "/") {
    return "index.html";
  }
  return cleanPath.replace(/^\/+/, "");
}

function isInsideRoot(rootDir: string, candidatePath: string): boolean {
  return candidatePath === rootDir || candidatePath.startsWith(rootDir + sep);
}

/**
 * Map static file extensions to HTTP Content-Type headers required for PWAs.
 * Example: `detectContentType("manifest.json");`
 */
export function detectContentType(filePath: string): string {
  switch (extname(filePath).toLowerCase()) {
    case ".html":
      return "text/html; charset=utf-8";
    case ".css":
      return "text/css; charset=utf-8";
    case ".js":
      return "application/javascript; charset=utf-8";
    case ".json":
      return filePath.endsWith("manifest.json")
        ? "application/manifest+json; charset=utf-8"
        : "application/json; charset=utf-8";
    case ".png":
      return "image/png";
    case ".svg":
      return "image/svg+xml; charset=utf-8";
    default:
      return "application/octet-stream";
  }
}
