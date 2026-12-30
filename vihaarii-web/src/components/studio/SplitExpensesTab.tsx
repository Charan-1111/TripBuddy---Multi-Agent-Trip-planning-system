"use client";

import type { CurrencyCode, Trip } from "./types";
import { computeSettlements, formatMoney } from "./data";
import { TrashIcon } from "./Artwork";

interface SplitExpensesTabProps {
  trip: Trip;
  currency: CurrencyCode;
  onOpenLogExpenseModal: () => void;
  onDeleteExpense: (expenseId: string) => void;
  onToggleSettled: (key: string) => void;
}

export function SplitExpensesTab({
  trip,
  currency,
  onOpenLogExpenseModal,
  onDeleteExpense,
  onToggleSettled,
}: SplitExpensesTabProps) {
  const { totalSpendInr, perPersonInr, yourNetInr, transfers } =
    computeSettlements(trip);

  const memberName = (id: string) =>
    trip.squad.find((m) => m.id === id)?.name ?? "Traveler";

  return (
    <div className="space-y-6">
      {/* Phase 2 Banner */}
      <div className="p-4 rounded-2xl bg-teal-soft border border-[var(--accent-teal)]/30 flex flex-wrap items-center justify-between gap-3">
        <span className="text-xs sm:text-sm font-bold">
          Phase 2 Beta • Splitwise-Style Ledger
        </span>
        <button
          type="button"
          onClick={onOpenLogExpenseModal}
          className="btn-primary px-4 py-2 rounded-xl text-xs"
        >
          + Log Expense
        </button>
      </div>

      {/* 3 KPI Cards */}
      <div className="tb-kpi-grid">
        <div className="card-tactile rounded-2xl p-5">
          <div className="text-xs text-muted font-semibold">Total Group Spend</div>
          <div className="text-2xl font-mono-num font-bold mt-1">
            {formatMoney(totalSpendInr, currency)}
          </div>
        </div>
        <div className="card-tactile rounded-2xl p-5">
          <div className="text-xs text-muted font-semibold">Per-Person Average</div>
          <div className="text-2xl font-mono-num font-bold mt-1">
            {formatMoney(perPersonInr, currency)}
          </div>
        </div>
        <div className="card-tactile rounded-2xl p-5">
          <div className="text-xs text-muted font-semibold">Your Net Balance</div>
          <div
            className={`text-2xl font-mono-num font-bold mt-1 ${
              yourNetInr >= 0 ? "text-teal" : "text-accent"
            }`}
          >
            {yourNetInr >= 0 ? "+" : "-"}
            {formatMoney(Math.abs(yourNetInr), currency)}
          </div>
        </div>
      </div>

      {/* Expense History + Simplified Settlements */}
      <div className="tb-split-grid">
        <div className="card-tactile rounded-2xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-warm font-bold text-sm">
            Itemized Expense History ({trip.expenses.length})
          </div>
          <div className="divide-y divide-[var(--border-warm)]">
            {trip.expenses.map((ex) => (
              <div
                key={ex.id}
                className="p-4 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm truncate">{ex.title}</span>
                    <span className="px-2 py-0.5 rounded-full text-10 font-bold bg-subtle text-secondary">
                      {ex.category}
                    </span>
                  </div>
                  <div className="text-xs text-muted mt-0.5">
                    Paid by <strong className="text-primary">{memberName(ex.paidById)}</strong> · {ex.splitMode}
                  </div>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="font-mono-num font-bold text-sm">
                    {formatMoney(ex.amountInr, currency)}
                  </span>
                  <button
                    type="button"
                    onClick={() => onDeleteExpense(ex.id)}
                    className="p-1.5 rounded-lg bg-subtle border-0 text-muted hover:text-red-500 transition"
                    aria-label={`Delete ${ex.title}`}
                  >
                    <TrashIcon className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="card-tactile rounded-2xl p-5 space-y-4 self-start">
          <div>
            <h3 className="font-serif-display font-bold text-xl m-0">
              Simplified Settlements
            </h3>
            <p className="text-xs text-muted m-0 mt-0.5">
              Greedy debt-simplification for minimum transfers.
            </p>
          </div>
          <div className="space-y-3">
            {transfers.length === 0 ? (
              <div className="p-3.5 rounded-xl border bg-canvas border-warm text-xs text-secondary">
                All group balances are even!
              </div>
            ) : (
              transfers.map((tr) => {
                const isSettled = trip.settledKeys.includes(tr.key);
                return (
                  <div
                    key={tr.key}
                    className="p-3.5 rounded-xl border transition bg-canvas border-warm"
                  >
                    <div className="flex items-center justify-between text-xs gap-2">
                      <span className={isSettled ? "opacity-60" : ""}>
                        <strong>{tr.fromName}</strong> pays <strong>{tr.toName}</strong>
                      </span>
                      <span
                        className={`font-mono-num font-bold text-sm text-accent ${
                          isSettled ? "line-through opacity-60" : ""
                        }`}
                      >
                        {formatMoney(tr.amountInr, currency)}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onToggleSettled(tr.key)}
                      className={`mt-2.5 w-full py-1.5 rounded-lg text-11 font-bold border transition ${
                        isSettled
                          ? "tb-settled-btn"
                          : "bg-surface border-warm text-secondary hover:text-primary"
                      }`}
                    >
                      {isSettled ? "✓ Settled" : "Mark Settled"}
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
