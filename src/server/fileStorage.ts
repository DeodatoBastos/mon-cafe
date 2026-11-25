import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { dirname } from "node:path";

export interface TextFileGateway {
  readUtf8(filePath: string): Promise<string | null>;
  writeUtf8Atomic(filePath: string, content: string): Promise<void>;
  readBinary(filePath: string): Promise<Uint8Array | null>;
}

/**
 * Thin project-owned wrapper over node:fs/promises for atomic persistence.
 * Example: `const gw = new NodeTextFileGateway();`
 */
export class NodeTextFileGateway implements TextFileGateway {
  async readUtf8(filePath: string): Promise<string | null> {
    try {
      return await readFile(filePath, "utf8");
    } catch (error: unknown) {
      if (isFileNotFound(error)) {
        return null;
      }
      throw error;
    }
  }

  async writeUtf8Atomic(filePath: string, content: string): Promise<void> {
    const folder = dirname(filePath);
    await mkdir(folder, { recursive: true });
    const tempPath = `${filePath}.${process.pid}.tmp`;
    await writeFile(tempPath, content, "utf8");
    await rename(tempPath, filePath);
  }

  async readBinary(filePath: string): Promise<Uint8Array | null> {
    try {
      return await readFile(filePath);
    } catch (error: unknown) {
      if (isFileNotFound(error)) {
        return null;
      }
      throw error;
    }
  }
}

function isFileNotFound(error: unknown): boolean {
  if (typeof error !== "object" || error === null) {
    return false;
  }
  const code = (error as { code?: unknown }).code;
  return code === "ENOENT";
}
