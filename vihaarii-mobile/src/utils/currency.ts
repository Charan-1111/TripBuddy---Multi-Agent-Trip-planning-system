import type { BudgetAllocation, CurrencyCode } from '../models';

const CURRENCY_LOCALES: Record<CurrencyCode, string> = {
  INR: 'en-IN',
  USD: 'en-US',
  JPY: 'ja-JP',
  EUR: 'en-IE',
};

const ZERO_DECIMAL_CURRENCIES: ReadonlySet<CurrencyCode> = new Set(['JPY']);

export function getMinorUnitFactor(currency: CurrencyCode): number {
  return ZERO_DECIMAL_CURRENCIES.has(currency) ? 1 : 100;
}

export function formatMoney(
  minorUnits: number | undefined | null,
  currency: CurrencyCode,
  options?: { showDecimals?: boolean }
): string {
  if (minorUnits === undefined || minorUnits === null || Number.isNaN(minorUnits)) {
    return 'Unavailable';
  }
  const factor = getMinorUnitFactor(currency);
  const amount = minorUnits / factor;
  const maxFractionDigits =
    ZERO_DECIMAL_CURRENCIES.has(currency) || options?.showDecimals === false ? 0 : 2;
  const minFractionDigits =
    ZERO_DECIMAL_CURRENCIES.has(currency) || options?.showDecimals === false
      ? 0
      : Number.isInteger(amount)
      ? 0
      : 2;

  try {
    return new Intl.NumberFormat(CURRENCY_LOCALES[currency] ?? 'en-IN', {
      style: 'currency',
      currency,
      minimumFractionDigits: minFractionDigits,
      maximumFractionDigits: maxFractionDigits,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toFixed(maxFractionDigits)}`;
  }
}

export function parseMajorToMinor(input: string, currency: CurrencyCode): number | null {
  const cleaned = input.replaceAll(',', '').replace(/[^\d.-]/g, '').trim();
  if (!cleaned) return null;
  const num = Number(cleaned);
  if (!Number.isFinite(num) || num < 0) return null;
  const factor = getMinorUnitFactor(currency);
  return Math.round(num * factor);
}

export function formatMinorForInput(minorUnits: number, currency: CurrencyCode): string {
  const factor = getMinorUnitFactor(currency);
  const major = minorUnits / factor;
  return factor === 1 ? String(Math.round(major)) : String(Math.round(major * 100) / 100);
}

export function sumBudgetAllocation(allocation: BudgetAllocation): number {
  return (
    allocation.flightsMinor +
    allocation.staysMinor +
    allocation.foodMinor +
    allocation.activitiesMinor +
    allocation.localTransportMinor +
    allocation.reserveMinor
  );
}

export function computeSuggestedAllocation(totalMinor: number): BudgetAllocation {
  const safeTotal = Math.max(0, Math.round(totalMinor));
  const flightsMinor = Math.floor(safeTotal * 0.28);
  const staysMinor = Math.floor(safeTotal * 0.3);
  const foodMinor = Math.floor(safeTotal * 0.16);
  const activitiesMinor = Math.floor(safeTotal * 0.12);
  const localTransportMinor = Math.floor(safeTotal * 0.08);
  // Absorb integer remainder into reserve so the sum is always exact.
  const assigned = flightsMinor + staysMinor + foodMinor + activitiesMinor + localTransportMinor;
  const reserveMinor = safeTotal - assigned;

  return {
    flightsMinor,
    staysMinor,
    foodMinor,
    activitiesMinor,
    localTransportMinor,
    reserveMinor,
  };
}

export function computeBudgetSummary(
  totalMinor: number,
  allocation: BudgetAllocation,
  travelers: number
): {
  allocatedMinor: number;
  remainingMinor: number;
  isOverBudget: boolean;
  perPersonMinor: number;
  hasNegative: boolean;
} {
  const values = Object.values(allocation);
  const hasNegative = values.some((v) => v < 0);
  const allocatedMinor = sumBudgetAllocation(allocation);
  const remainingMinor = totalMinor - allocatedMinor;
  const safeTravelers = Math.max(1, travelers);
  const perPersonMinor = Math.round(totalMinor / safeTravelers);

  return {
    allocatedMinor,
    remainingMinor,
    isOverBudget: remainingMinor < 0,
    perPersonMinor,
    hasNegative,
  };
}
