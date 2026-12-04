import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import test from "node:test";
import { DEFAULT_DESIGN_THEME, DESIGN_THEMES } from "../src/shared/designThemes.js";

test("index.html uses Mon Café branding, sync icon button, and sun/moon toggle", () => {
  const htmlPath = resolve(process.cwd(), "public/index.html");
  const html = readFileSync(htmlPath, "utf8");

  assert.equal(DESIGN_THEMES.length, 2);
  assert.equal(DESIGN_THEMES[0]?.id, "bistrot");
  assert.equal(DEFAULT_DESIGN_THEME, "bistrot");
  assert.match(html, /<title>Mon Café<\/title>/);
  assert.match(html, /<h1 id="app-title">Mon Café<\/h1>/);
  assert.match(html, /<link rel="icon" type="image\/svg\+xml" href="\.\/icon\.svg">/);
  assert.match(html, /<link rel="manifest" href="\.\/manifest\.json">/);
  assert.match(html, /id="sync-btn"/);
  assert.match(html, /id="prices-btn"/);
  assert.match(html, /id="prices-dialog"/);
  assert.match(html, /id="total-pay-label"/);
  assert.match(html, /id="total-cost"/);
  assert.match(html, /id="lang-btn"/);
  assert.match(html, /id="lang-dialog"/);
  assert.match(html, /id="close-lang-btn"/);
  assert.match(html, /id="theme-toggle-btn"/);
  assert.doesNotMatch(html, /Comptoir Café/);
  assert.doesNotMatch(html, /id="sync-status"/);
  assert.doesNotMatch(html, /id="undo-btn"/);
  assert.doesNotMatch(html, /id="design-dialog"/);
  assert.match(html, /Tous les compteurs passeront à 0\./);
  assert.doesNotMatch(html, /de boissons passeront/);
});

test("styles.css aligns total-stats with single-row banner and non-button drink-info", () => {
  const cssPath = resolve(process.cwd(), "public/styles.css");
  const css = readFileSync(cssPath, "utf8");
  const rendererPath = resolve(process.cwd(), "src/client/cafeRenderer.ts");
  const rendererSrc = readFileSync(rendererPath, "utf8");

  assert.match(css, /\*,\s*\*::before,\s*\*::after\s*\{[^}]*touch-action:\s*manipulation;/);
  assert.match(css, /\.total-stats\s*\{[^}]*display:\s*flex;/);
  assert.match(css, /\.total-banner\s*\{[^}]*flex-wrap:\s*nowrap;/);
  assert.match(css, /\.drink-info\s*\{/);
  assert.doesNotMatch(rendererSrc, /drink-tap/);
  assert.match(css, /\.ios-blur-guard::backdrop/);
  assert.match(css, /padding-top:\s*calc\(env\(safe-area-inset-top,\s*0px\)\s*\+\s*0\.75rem\);/);
});

test("sw.js precaches all app shell assets with relative paths and excludes /api/", () => {
  const swPath = resolve(process.cwd(), "public/sw.js");
  const sw = readFileSync(swPath, "utf8");

  assert.match(sw, /cache\.addAll\(APP_SHELL_ASSETS\)/);
  assert.match(sw, /"\.\/index\.html"/);
  assert.match(sw, /"\.\/styles\.css"/);
  assert.match(sw, /"\.\/dialogs\.css"/);
  assert.match(sw, /"\.\/js\/client\/cafeApp\.js"/);
  assert.match(sw, /"\.\/js\/client\/iosBlurWorkaround\.js"/);
  assert.match(sw, /"\.\/js\/client\/pendingQueue\.js"/);
  assert.match(sw, /"\.\/js\/client\/touchZoomGuard\.js"/);
  assert.match(sw, /"\.\/js\/shared\/drinkPrices\.js"/);
  assert.match(sw, /"\.\/js\/shared\/i18n\.js"/);
  assert.match(sw, /"\.\/js\/shared\/localeCatalog\.js"/);
  assert.match(sw, /pathname\.includes\("\/api\/"\)/);
});
