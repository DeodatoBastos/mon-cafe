export const DEFAULT_PORT = 3456;
export const DEFAULT_HOST = "127.0.0.1";

export interface ServerConfig {
  readonly host: string;
  readonly port: number;
}

/**
 * Parse a port string into a valid TCP port (1..65535), falling back to DEFAULT_PORT.
 * Example: `const port = parsePort(process.env.PORT);`
 */
export function parsePort(rawPort: string | undefined): number {
  if (rawPort === undefined || rawPort === "") {
    return DEFAULT_PORT;
  }
  const parsed = Number(rawPort);
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > 65535) {
    throw new RangeError(
      `Invalid PORT "${rawPort}": expected integer between 1 and 65535`
    );
  }
  return parsed;
}

/**
 * Resolve host and port from CLI arguments (--port) and environment variables.
 * Example: `const cfg = resolveServerConfig(process.argv.slice(2), process.env);`
 */
export function resolveServerConfig(
  argv: readonly string[],
  envHost: string | undefined,
  envPort: string | undefined
): ServerConfig {
  const cliPort = readCliPortArg(argv);
  const port = parsePort(cliPort ?? envPort);
  const host = envHost && envHost.length > 0 ? envHost : DEFAULT_HOST;
  return { host, port };
}

function readCliPortArg(argv: readonly string[]): string | undefined {
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token === "--port") {
      return argv[i + 1];
    }
    if (token?.startsWith("--port=")) {
      return token.slice("--port=".length);
    }
  }
  return undefined;
}

/**
 * Format a plain-text CLI error message when binding a listening socket fails.
 * Example: `process.stderr.write(formatListenError(err, "0.0.0.0", 3456));`
 */
export function formatListenError(
  error: NodeJS.ErrnoException,
  host: string,
  port: number
): string {
  if (error.code === "EADDRINUSE") {
    return (
      `Error: port ${port} on ${host} is already in use.\n` +
      `Run with another port: PORT=3457 npm start\n`
    );
  }
  return `Error: failed to listen on ${host}:${port}: ${error.message}\n`;
}
