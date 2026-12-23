import test from "node:test";
import assert from "node:assert/strict";
import {
  CURRENCY_OPTIONS,
  convertCurrencyToInr,
  formatMoney,
  getCurrencySymbol,
} from "../src/components/studio/data";
import type { CurrencyCode } from "../src/components/studio/types";

test("supports all 10 display currencies with accurate symbols and formatting", () => {
  const expectedCodes: CurrencyCode[] = [
    "INR",
    "USD",
    "EUR",
    "GBP",
    "JPY",
    "AED",
    "SGD",
    "AUD",
    "THB",
    "CAD",
  ];

  assert.deepEqual(
    CURRENCY_OPTIONS.map((c) => c.code),
    expectedCodes,
  );

  assert.equal(formatMoney(8400, "INR"), "₹8,400");
  assert.equal(formatMoney(8400, "USD"), "$100");
  assert.equal(formatMoney(9100, "EUR"), "€100");
  assert.equal(formatMoney(10600, "GBP"), "£100");
  assert.equal(getCurrencySymbol("AED"), "AED");
  assert.match(formatMoney(2287, "AED"), /^AED\s100$/);

  for (const code of expectedCodes) {
    const formatted = formatMoney(10000, code);
    assert.ok(formatted.length > 0, `Expected non-empty money output for ${code}`);
    assert.ok(
      convertCurrencyToInr(100, code) > 0,
      `Expected positive INR conversion for ${code}`,
    );
  }
});
