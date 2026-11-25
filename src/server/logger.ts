export type LogLevel = "info" | "warn" | "error";

export interface LogMetadata {
  readonly event: string;
  readonly path?: string;
  readonly method?: string;
  readonly statusCode?: number;
  readonly detail?: string;
}

export interface StructuredLogger {
  log(level: LogLevel, metadata: LogMetadata): void;
}

/**
 * Emit structured JSON logs to stdout/stderr for observability.
 * Example: `logger.log("info", { event: "server_started", detail: "8080" });`
 */
export class ConsoleJsonLogger implements StructuredLogger {
  log(level: LogLevel, metadata: LogMetadata): void {
    const payload = JSON.stringify({
      timestamp: new Date().toISOString(),
      level,
      ...metadata
    });
    if (level === "error") {
      console.error(payload);
      return;
    }
    console.log(payload);
  }
}

/**
 * Format a plain-text CLI startup banner without emojis.
 * Example: `process.stdout.write(formatStartupBanner("0.0.0.0", 8080));`
 */
export function formatStartupBanner(host: string, port: number): string {
  return [
    `Comptoir Cafe server listening on http://${host}:${port}`,
    `Tailscale HTTPS example: tailscale serve --https 8443 http://127.0.0.1:${port}`
  ].join("\n") + "\n";
}
