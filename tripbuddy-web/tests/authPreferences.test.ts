import test from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  AUTH_DEST_PREVIEWS,
  BUDGET_BY_STYLE,
  checkMobileOptional,
  checkUserIdOptional,
  deriveHandleFromEmailOrId,
  evaluatePasswordStrength,
  formatCompactBudget,
  isValidEmail,
  syncPreferencesToBuilderPatch,
} from "../src/utils/authPreferences";
import { AuthSplitStudio } from "../src/components/studio/AuthSplitStudio";
import {
  loadAccountWorkspace,
  saveAccountWorkspace,
  type StorageLike,
} from "../src/utils/conversationStorage";
import { createInitialAccountWorkspace } from "../src/components/studio/data";

function makeMemoryStorage(): StorageLike {
  const map = new Map<string, string>();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => {
      map.set(k, v);
    },
    removeItem: (k) => {
      map.delete(k);
    },
  };
}

test("checkUserIdOptional skips blank, blocks reserved handles, and validates format", () => {
  assert.deepEqual(checkUserIdOptional(""), { valid: true, normalized: "" });
  assert.deepEqual(checkUserIdOptional("  @Charan.Dev "), {
    valid: true,
    normalized: "charan.dev",
  });
  assert.equal(checkUserIdOptional("admin").valid, false);
  assert.equal(checkUserIdOptional("ab").valid, false);
  assert.equal(checkUserIdOptional("valid_id", ["valid_id"]).valid, false);
});

test("checkMobileOptional skips blank and validates 7-15 digits", () => {
  assert.deepEqual(checkMobileOptional("  "), { valid: true, normalized: "" });
  assert.deepEqual(checkMobileOptional("+91 98201-44510"), {
    valid: true,
    normalized: "+919820144510",
  });
  assert.equal(checkMobileOptional("12345").valid, false);
  assert.equal(checkMobileOptional("abc").valid, false);
});

test("evaluatePasswordStrength scores 4 criteria independently", () => {
  assert.equal(evaluatePasswordStrength("abc").score, 0);
  const weak = evaluatePasswordStrength("abcdefgh");
  assert.equal(weak.score, 1);
  assert.equal(weak.rules.length8, true);

  const strong = evaluatePasswordStrength("Travel@2027");
  assert.equal(strong.score, 4);
  assert.equal(strong.label, "Strong");
  assert.equal(isValidEmail("traveler@vihaarii.app"), true);
  assert.equal(isValidEmail("bad-email"), false);
});

test("formatCompactBudget formats single compact currency strings cleanly without extra labels", () => {
  assert.equal(formatCompactBudget(BUDGET_BY_STYLE.Budget, "INR"), "~₹25k");
  assert.equal(formatCompactBudget(BUDGET_BY_STYLE.Balanced, "INR"), "~₹45k");
  assert.equal(formatCompactBudget(BUDGET_BY_STYLE.Luxury, "INR"), "~₹1.2L");
  assert.equal(formatCompactBudget(45000, "USD"), "~$536");
});

test("deriveHandleFromEmailOrId resets cleanly when User ID is cleared", () => {
  assert.equal(deriveHandleFromEmailOrId("Kabir.Mehta@example.com", "myid"), "@myid");
  assert.equal(deriveHandleFromEmailOrId("Kabir.Mehta@example.com", ""), "@kabir.mehta");
});

test("syncPreferencesToBuilderPatch maps budgetStyle, homeCity, and currency into builder defaults", () => {
  const patch = syncPreferencesToBuilderPatch(
    {
      budgetStyle: "Luxury",
      homeCity: "BLR",
      travelStyle: "Local Food, Sightseeing",
    },
    "INR",
  );
  assert.equal(patch.origin, "Bengaluru");
  assert.equal(patch.budget, "120000");
  assert.equal(patch.travelStyle, "LUXURY");
  assert.equal(patch.currency, "INR");
});

test("saveAccountWorkspace strips any accidental password property from persisted storage", () => {
  const store = makeMemoryStorage();
  const base = createInitialAccountWorkspace();
  const dirty = {
    ...base,
    profile: {
      ...base.profile,
      password: "ShouldNeverBeStored!",
    },
  } as typeof base;

  saveAccountWorkspace("guest", dirty, store);
  const loaded = loadAccountWorkspace("guest", store);
  assert.ok(loaded?.profile);
  assert.equal("password" in (loaded.profile as unknown as Record<string, unknown>), false);
});

test("AUTH_DEST_PREVIEWS places Manali, Goa, and Kyoto pins clear of mini-map badges", () => {
  for (const dest of Object.values(AUTH_DEST_PREVIEWS)) {
    assert.equal(dest.stops.length, 3);
    for (const stop of dest.stops) {
      assert.ok(stop.y >= 28 && stop.y <= 58, `${dest.id} pin y=${stop.y} risks badge overlap`);
      assert.ok(stop.x >= 50 && stop.x <= 270, `${dest.id} pin x=${stop.x} out of safe corridor`);
    }
  }
});

test("AuthSplitStudio renders Sign In first with gliding pill switch and guest access", () => {
  const noop = () => {};
  const asyncNoop = async () => {};

  const signInHtml = renderToStaticMarkup(
    createElement(AuthSplitStudio, {
      theme: "light",
      currency: "INR",
      guestName: "Guest Explorer",
      onSelectTheme: noop,
      onSelectCurrency: noop,
      onSignInSuccess: asyncNoop,
      onCompleteSignup: noop,
      onContinueAsGuest: noop,
      onToast: noop,
    }),
  );

  const signInIdx = signInHtml.indexOf(">Sign In<");
  const createIdx = signInHtml.indexOf(">Create Account<");
  assert.ok(signInIdx !== -1 && createIdx !== -1 && signInIdx < createIdx);
  assert.match(signInHtml, /class="auth-switch"[^>]*data-active="signin"/);
  assert.match(signInHtml, /class="auth-switch-pill"/);
  assert.match(signInHtml, /Continue as Guest/);

  const signUpHtml = renderToStaticMarkup(
    createElement(AuthSplitStudio, {
      initialMode: "signup",
      theme: "light",
      currency: "INR",
      guestName: "Guest Explorer",
      onSelectTheme: noop,
      onSelectCurrency: noop,
      onSignInSuccess: asyncNoop,
      onCompleteSignup: noop,
      onContinueAsGuest: noop,
      onToast: noop,
    }),
  );
  assert.match(signUpHtml, /class="auth-switch"[^>]*data-active="signup"/);
  assert.match(signUpHtml, /id="su-terms"/);
  assert.match(signUpHtml, /Terms &amp; Conditions/);
  assert.match(signUpHtml, /Continue as Guest/);
});
