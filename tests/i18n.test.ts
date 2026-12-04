import assert from "node:assert/strict";
import test from "node:test";
import { DRINK_CATALOG } from "../src/shared/drinkCatalog.js";
import {
  DEFAULT_LOCALE,
  LOCALE_CATALOG,
  detectSystemLocale,
  getDrinkCopy,
  getLocaleBundle,
  isLocaleId,
  isLocalePreference,
  resolveActiveLocale
} from "../src/shared/i18n.js";

test("detectSystemLocale matches regional BCP-47 tags and falls back to French", () => {
  assert.equal(detectSystemLocale(["en-US", "fr-FR"]), "en");
  assert.equal(detectSystemLocale(["pt_BR"]), "pt");
  assert.equal(detectSystemLocale(["ja-JP", "de-AT"]), "de");
  assert.equal(detectSystemLocale(["es-MX"]), "es");
  assert.equal(detectSystemLocale(["it-IT", "nl-NL"]), DEFAULT_LOCALE);
  assert.equal(detectSystemLocale([]), DEFAULT_LOCALE);
});

test("resolveActiveLocale honors manual preference over system language", () => {
  assert.equal(resolveActiveLocale("auto", ["de-DE"]), "de");
  assert.equal(resolveActiveLocale("pt", ["de-DE"]), "pt");
  assert.equal(isLocaleId("es"), true);
  assert.equal(isLocaleId("ja"), false);
  assert.equal(isLocalePreference("auto"), true);
  assert.equal(isLocalePreference("en"), true);
  assert.equal(isLocalePreference("zh"), false);
});

test("every supported locale defines complete translations for all seven drinks", () => {
  assert.equal(LOCALE_CATALOG.length, 5);
  for (const bundle of LOCALE_CATALOG) {
    assert.equal(bundle.appTitle, "Mon Café");
    for (const entry of DRINK_CATALOG) {
      const copy = getDrinkCopy(bundle.id, entry.slug);
      assert.ok(copy.label.length > 0, `Missing label for ${bundle.id}/${entry.slug}`);
      assert.ok(copy.subtitle.length > 0, `Missing subtitle for ${bundle.id}/${entry.slug}`);
    }
  }
  assert.equal(getLocaleBundle("en").drinks["chocolat-chaud"].label, "Hot chocolate");
  assert.throws(
    () => getLocaleBundle("it" as "fr"),
    /Unknown locale "it"/
  );
});
