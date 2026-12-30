import test from "node:test";
import assert from "node:assert/strict";
import {
  CURRENCY_OPTIONS,
  convertCurrencyToInr,
  createInitialAccountWorkspace,
  formatMoney,
  getCurrencySymbol,
} from "../src/components/studio/data";
import {
  clearCurrencyPreference,
  loadAccountWorkspace,
  loadCurrencyPreference,
  saveAccountWorkspace,
  saveCurrencyPreference,
  type StorageLike,
} from "../src/utils/conversationStorage";
import type { CurrencyCode } from "../src/components/studio/types";

function createMockStorage(): StorageLike {
  const map = new Map<string, string>();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => map.set(k, v),
    removeItem: (k) => {
      map.delete(k);
    },
  };
}

test("supports all 10 display currencies with accurate flags, symbols, and formatting", () => {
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
  for (const opt of CURRENCY_OPTIONS) {
    assert.ok(opt.flag.length > 0);
    assert.ok(opt.name.length > 0);
  }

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

test("hydrates account workspace from authenticated profile and persists per account scope", () => {
  const store = createMockStorage();

  const workspace = createInitialAccountWorkspace({
    authenticated: true,
    name: "Ananya Sharma",
    email: "ananya@tripbuddy.app",
    mobileNumber: "+91 98765 43210",
    travelPreferences: {
      interests: ["Temples", "Tea Houses", "Slow Travel"],
    },
  });

  assert.equal(workspace.profile.name, "Ananya Sharma");
  assert.equal(workspace.profile.email, "ananya@tripbuddy.app");
  assert.equal(workspace.profile.handle, "@ananya.sharma");
  assert.equal(workspace.profile.phone, "+91 98765 43210");
  assert.equal(workspace.profile.travelStyle, "Temples, Tea Houses, Slow Travel");
  assert.equal(workspace.profile.memberSince, "Jan 2026");

  saveAccountWorkspace("user:ananya@tripbuddy.app", workspace, store);
  const loaded = loadAccountWorkspace("user:ananya@tripbuddy.app", store);
  assert.equal(loaded?.profile?.name, "Ananya Sharma");
  assert.equal(loadAccountWorkspace("guest", store), null);

  saveCurrencyPreference("JPY", store);
  assert.equal(loadCurrencyPreference(store), "JPY");
  clearCurrencyPreference(store);
  assert.equal(loadCurrencyPreference(store), null);
});
