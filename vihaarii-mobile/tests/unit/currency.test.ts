import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  computeBudgetSummary,
  computeSuggestedAllocation,
  formatMinorForInput,
  parseMajorToMinor,
  sumBudgetAllocation,
} from '../../src/utils/currency.ts';

describe('currency and budget allocation utilities', () => {
  it('absorbs integer rounding remainder so suggested allocation matches total exactly', () => {
    const oddTotals = [10001, 99999, 18000000, 1, 7];
    for (const total of oddTotals) {
      const alloc = computeSuggestedAllocation(total);
      assert.equal(sumBudgetAllocation(alloc), total);
      assert.ok(alloc.reserveMinor >= 0);
    }
  });

  it('detects over-budget allocations and negative entries', () => {
    const alloc = computeSuggestedAllocation(100000);
    const over = { ...alloc, flightsMinor: alloc.flightsMinor + 5000 };
    const overSummary = computeBudgetSummary(100000, over, 2);
    assert.equal(overSummary.isOverBudget, true);
    assert.equal(overSummary.remainingMinor, -5000);
    assert.equal(overSummary.perPersonMinor, 50000);

    const negSummary = computeBudgetSummary(100000, { ...alloc, foodMinor: -1 }, 1);
    assert.equal(negSummary.hasNegative, true);
  });

  it('handles zero-decimal currencies like JPY and two-decimal INR', () => {
    assert.equal(parseMajorToMinor('15000', 'JPY'), 15000);
    assert.equal(formatMinorForInput(15000, 'JPY'), '15000');
    assert.equal(parseMajorToMinor('180,000.50', 'INR'), 18000050);
    assert.equal(formatMinorForInput(18000050, 'INR'), '180000.5');
    assert.equal(parseMajorToMinor('-10', 'INR'), null);
    assert.equal(parseMajorToMinor('abc', 'USD'), null);
  });
});
