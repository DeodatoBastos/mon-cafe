import assert from "node:assert/strict";
import test from "node:test";
import { applyDrinkDelta, createEmptyDrinkCounts } from "../src/shared/drinkCatalog.js";
import {
  DEFAULT_DRINK_PRICES,
  computeTotalCents,
  createDefaultDrinkPrices,
  formatCentsAsEuro,
  formatCentsForInput,
  parseEuroInputToCents,
  sanitizeDrinkPrices
} from "../src/shared/drinkPrices.js";

test("DEFAULT_DRINK_PRICES match the Le Monde des Arômes menu in cents", () => {
  assert.deepEqual(createDefaultDrinkPrices(), {
    "cafe-simple": 80,
    "cappuccino": 110,
    "double": 120,
    "creme": 110,
    "allonge": 105,
    "the": 75,
    "chocolat-chaud": 110
  });
});

test("computeTotalCents sums drink quantities accurately without float drift", () => {
  let counts = createEmptyDrinkCounts();
  counts = applyDrinkDelta(counts, "cafe-simple", 2);
  counts = applyDrinkDelta(counts, "allonge", 1);
  counts = applyDrinkDelta(counts, "the", 3);
  assert.equal(computeTotalCents(counts, DEFAULT_DRINK_PRICES), 2 * 80 + 105 + 3 * 75);
});

test("parseEuroInputToCents accepts dot or comma decimals and rejects invalid values", () => {
  assert.equal(parseEuroInputToCents("0.80"), 80);
  assert.equal(parseEuroInputToCents("1,10"), 110);
  assert.equal(parseEuroInputToCents("2"), 200);
  assert.equal(parseEuroInputToCents("0"), 0);

  assert.throws(
    () => parseEuroInputToCents("-1.00"),
    /Invalid price "-1\.00"/
  );
  assert.throws(
    () => parseEuroInputToCents("1.234"),
    /Invalid price "1\.234"/
  );
  assert.throws(
    () => parseEuroInputToCents("150.00"),
    /Price "150\.00" out of range/
  );
});

test("formatCentsAsEuro and formatCentsForInput format currencies properly", () => {
  assert.equal(formatCentsAsEuro(105, "fr"), "1,05 €");
  assert.equal(formatCentsAsEuro(105, "de"), "1,05 €");
  assert.equal(formatCentsAsEuro(105, "en"), "1.05 €");
  assert.equal(formatCentsForInput(80), "0.80");
});

test("sanitizeDrinkPrices fills missing keys with defaults and rejects invalid values", () => {
  const partial = sanitizeDrinkPrices({ "cafe-simple": 95 });
  assert.equal(partial["cafe-simple"], 95);
  assert.equal(partial["the"], 75);

  assert.throws(
    () => sanitizeDrinkPrices(null),
    /Invalid drink prices "null"/
  );
  assert.throws(
    () => sanitizeDrinkPrices({ "double": -5 }),
    /Invalid price cents for "double" \(-5\)/
  );
});
