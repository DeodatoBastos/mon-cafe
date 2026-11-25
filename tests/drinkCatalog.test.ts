import assert from "node:assert/strict";
import test from "node:test";
import {
  findDesignTheme,
  isDesignThemeId,
  toggleDesignTheme
} from "../src/shared/designThemes.js";
import {
  DRINK_CATALOG,
  applyDrinkDelta,
  buildDrinkSnapshot,
  computeTotalDrinks,
  createEmptyDrinkCounts,
  isDrinkSlug,
  readDrinkCount,
  sanitizeDrinkCounts
} from "../src/shared/drinkCatalog.js";

test("DRINK_CATALOG contains all seven requested French drinks", () => {
  assert.equal(DRINK_CATALOG.length, 7);
  const labels = DRINK_CATALOG.map((entry) => entry.label);
  assert.deepEqual(labels, [
    "Café simple",
    "Cappuccino",
    "Double",
    "Crème",
    "Allongé",
    "Thé",
    "Chocolat chaud"
  ]);
});

test("createEmptyDrinkCounts initializes every drink to zero", () => {
  const counts = createEmptyDrinkCounts();
  assert.equal(computeTotalDrinks(counts), 0);
  assert.equal(readDrinkCount(counts, "chocolat-chaud"), 0);
});

test("isDrinkSlug validates known and unknown slugs", () => {
  assert.equal(isDrinkSlug("cafe-simple"), true);
  assert.equal(isDrinkSlug("the"), true);
  assert.equal(isDrinkSlug("matcha"), false);
});

test("applyDrinkDelta increments, decrements, and clamps at zero", () => {
  let counts = createEmptyDrinkCounts();
  counts = applyDrinkDelta(counts, "cappuccino", 2);
  counts = applyDrinkDelta(counts, "creme", 1);
  assert.equal(readDrinkCount(counts, "cappuccino"), 2);
  assert.equal(computeTotalDrinks(counts), 3);

  counts = applyDrinkDelta(counts, "cappuccino", -5);
  assert.equal(readDrinkCount(counts, "cappuccino"), 0);
  assert.equal(computeTotalDrinks(counts), 1);
});

test("applyDrinkDelta throws descriptive RangeError on non-integer delta", () => {
  const counts = createEmptyDrinkCounts();
  assert.throws(
    () => applyDrinkDelta(counts, "double", 1.5),
    /Invalid drink delta "1.5": expected a finite integer/
  );
});

test("sanitizeDrinkCounts fills missing keys and rejects negative or non-object values", () => {
  const partial = sanitizeDrinkCounts({ "cafe-simple": 3, "the": 2 });
  assert.equal(partial["cafe-simple"], 3);
  assert.equal(partial["the"], 2);
  assert.equal(partial["allonge"], 0);

  assert.throws(
    () => sanitizeDrinkCounts(null),
    /Invalid drink counts "null": expected an object/
  );
  assert.throws(
    () => sanitizeDrinkCounts({ "double": -1 }),
    /Invalid count for "double" \(-1\): expected a non-negative integer/
  );
});

test("buildDrinkSnapshot computes total and preserves timestamp", () => {
  const counts = applyDrinkDelta(createEmptyDrinkCounts(), "allonge", 4);
  const snapshot = buildDrinkSnapshot(counts, "2026-11-25T20:00:00.000Z");
  assert.equal(snapshot.total, 4);
  assert.equal(snapshot.updatedAt, "2026-11-25T20:00:00.000Z");
});

test("design theme helpers validate, toggle, and resolve metadata", () => {
  assert.equal(isDesignThemeId("bistrot"), true);
  assert.equal(isDesignThemeId("noir"), true);
  assert.equal(isDesignThemeId("neon"), false);
  assert.equal(toggleDesignTheme("bistrot"), "noir");
  assert.equal(toggleDesignTheme("noir"), "bistrot");
  assert.equal(findDesignTheme("noir").name, "Espresso Noir");
  assert.throws(
    () => findDesignTheme("unknown" as "bistrot"),
    /Unknown design theme "unknown"/
  );
});
