import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import test from "node:test";
import { DEFAULT_DESIGN_THEME, DESIGN_THEMES } from "../src/shared/designThemes.js";

test("index.html defaults to the first design and uses X on the design dialog close button", () => {
  const htmlPath = resolve(process.cwd(), "public/index.html");
  const html = readFileSync(htmlPath, "utf8");

  assert.equal(DESIGN_THEMES[0]?.id, "bistrot");
  assert.equal(DEFAULT_DESIGN_THEME, "bistrot");
  assert.match(html, /<html lang="fr" data-theme="bistrot">/);
  assert.match(
    html,
    /<button[^>]*id="close-design-btn"[^>]*aria-label="Fermer"[^>]*>\s*X\s*<\/button>/
  );
  assert.doesNotMatch(html, />\s*Fermer\s*</);
});
