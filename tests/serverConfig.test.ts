import assert from "node:assert/strict";
import test from "node:test";
import {
  DEFAULT_HOST,
  DEFAULT_PORT,
  formatListenError,
  parsePort,
  resolveServerConfig
} from "../src/server/serverConfig.js";

test("parsePort defaults to 3456 and validates port bounds", () => {
  assert.equal(DEFAULT_PORT, 3456);
  assert.equal(parsePort(undefined), 3456);
  assert.equal(parsePort(""), 3456);
  assert.equal(parsePort("8787"), 8787);

  assert.throws(
    () => parsePort("99999"),
    /Invalid PORT "99999": expected integer between 1 and 65535/
  );
  assert.throws(
    () => parsePort("abc"),
    /Invalid PORT "abc": expected integer between 1 and 65535/
  );
});

test("resolveServerConfig prefers --port flag over PORT env var", () => {
  const defaults = resolveServerConfig([], undefined, undefined);
  assert.deepEqual(defaults, { host: DEFAULT_HOST, port: 3456 });
  assert.equal(DEFAULT_HOST, "127.0.0.1");

  const fromEnv = resolveServerConfig([], "0.0.0.0", "4100");
  assert.deepEqual(fromEnv, { host: "0.0.0.0", port: 4100 });

  const fromFlag = resolveServerConfig(["--port", "4200"], undefined, "4100");
  assert.deepEqual(fromFlag, { host: DEFAULT_HOST, port: 4200 });

  const fromEqualsFlag = resolveServerConfig(["--port=4300"], undefined, "4100");
  assert.deepEqual(fromEqualsFlag, { host: DEFAULT_HOST, port: 4300 });
});

test("formatListenError produces clear plain-text message on EADDRINUSE", () => {
  const err = Object.assign(new Error("address in use"), { code: "EADDRINUSE" });
  const message = formatListenError(err, "0.0.0.0", 3456);
  assert.match(message, /port 3456 on 0\.0\.0\.0 is already in use/);
  assert.match(message, /PORT=3457 npm start/);
});
