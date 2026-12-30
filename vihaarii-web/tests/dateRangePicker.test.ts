import test from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  VihaariiDateRangePicker,
  addDays,
  computePresetRange,
  diffDays,
  makeLocal,
  parseLocalIso,
  toLocalIso,
} from "../src/components/studio/VihaariiDateRangePicker";

test("toLocalIso and parseLocalIso preserve local calendar dates without UTC shifts", () => {
  const jan1Local = makeLocal(2027, 0, 1);
  assert.equal(toLocalIso(jan1Local), "2027-01-01");
  assert.equal(toLocalIso(null), "");

  const parsed = parseLocalIso("2027-02-28");
  assert.ok(parsed);
  assert.equal(parsed.getFullYear(), 2027);
  assert.equal(parsed.getMonth(), 1);
  assert.equal(parsed.getDate(), 28);

  // Invalid calendar date or format must return null
  assert.equal(parseLocalIso("2027-02-29"), null);
  assert.equal(parseLocalIso("2027-13-01"), null);
  assert.equal(parseLocalIso("01-01-2027"), null);
});

test("computePresetRange builds accurate weekend, 4d, 7d, and 10d ranges", () => {
  // Wednesday Dec 30, 2026 -> next Friday is Jan 1, 2027 (+2 days -> Jan 3, 2027)
  const wed = makeLocal(2026, 11, 30);
  const weekend = computePresetRange("weekend", wed, null);
  assert.equal(toLocalIso(weekend.start), "2027-01-01");
  assert.equal(toLocalIso(weekend.end), "2027-01-03");
  assert.equal(diffDays(weekend.start, weekend.end), 2);

  const customStart = makeLocal(2027, 0, 10);
  const sevenDays = computePresetRange("7d", wed, customStart);
  assert.equal(toLocalIso(sevenDays.start), "2027-01-10");
  assert.equal(toLocalIso(sevenDays.end), "2027-01-16");
  assert.equal(diffDays(sevenDays.start, sevenDays.end), 6);

  const fourDays = computePresetRange("4d", wed, addDays(wed, -1));
  assert.equal(toLocalIso(fourDays.start), "2026-12-31");
  assert.equal(toLocalIso(fourDays.end), "2027-01-03");
});

test("VihaariiDateRangePicker renders formatted round-trip dates, duration pill, and one-way state", () => {
  const noop = () => {};
  const roundTripHtml = renderToStaticMarkup(
    createElement(VihaariiDateRangePicker, {
      tripType: "roundtrip",
      departureDate: "2027-01-15",
      returnDate: "2027-01-20",
      onChange: noop,
    }),
  );

  assert.match(roundTripHtml, /15 Jan 2027/);
  assert.match(roundTripHtml, /20 Jan 2027/);
  assert.match(roundTripHtml, /6D · 5N/);

  const oneWayHtml = renderToStaticMarkup(
    createElement(VihaariiDateRangePicker, {
      tripType: "oneway",
      departureDate: "2027-01-15",
      returnDate: "2027-01-20",
      onChange: noop,
    }),
  );

  assert.match(oneWayHtml, /15 Jan 2027/);
  assert.match(oneWayHtml, />One way</);
  assert.equal(oneWayHtml.includes("20 Jan 2027"), false);
});
