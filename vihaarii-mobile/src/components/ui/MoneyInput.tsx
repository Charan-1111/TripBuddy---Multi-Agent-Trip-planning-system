import React from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { BudgetAllocation, CurrencyCode } from '@/models';
import { useTheme } from '@/theme';
import { computeBudgetSummary, formatMoney } from '@/utils/currency';

export function MoneyInput({
  label,
  currency,
  valueText,
  onChangeText,
  error,
  hint,
}: {
  label: string;
  currency: CurrencyCode;
  valueText: string;
  onChangeText: (text: string) => void;
  error?: string;
  hint?: string;
}) {
  const { colors, radius, spacing, typography, minTouchTarget } = useTheme();
  return (
    <View style={{ gap: 6 }}>
      <Text style={[typography.secondaryStrong, { color: colors.text }]}>{label}</Text>
      <View
        style={[
          styles.moneyRow,
          {
            minHeight: minTouchTarget,
            borderRadius: radius.input,
            borderColor: error ? colors.danger : colors.borderStrong,
            borderWidth: error ? 1.5 : 1,
            backgroundColor: colors.surface,
            paddingHorizontal: spacing.md,
          },
        ]}
      >
        <Text style={[typography.secondaryStrong, { color: colors.textMuted }]}>{currency}</Text>
        <TextInput
          value={valueText}
          onChangeText={(t) => onChangeText(t.replace(/[^\d.]/g, ''))}
          keyboardType="decimal-pad"
          accessibilityLabel={`${label} in ${currency}`}
          placeholder="0"
          placeholderTextColor={colors.textMuted}
          style={[typography.bodyStrong, styles.input, { color: colors.text }]}
        />
      </View>
      {error ? (
        <Text style={[typography.caption, { color: colors.danger }]}>{error}</Text>
      ) : hint ? (
        <Text style={[typography.caption, { color: colors.textMuted }]}>{hint}</Text>
      ) : null}
    </View>
  );
}

const SEGMENT_LABELS: { key: keyof BudgetAllocation; label: string; color: string }[] = [
  { key: 'flightsMinor', label: 'Flights', color: '#0D3B2E' },
  { key: 'staysMinor', label: 'Stays', color: '#1F7A5C' },
  { key: 'foodMinor', label: 'Food', color: '#AD3F24' },
  { key: 'activitiesMinor', label: 'Activities', color: '#D97706' },
  { key: 'localTransportMinor', label: 'Transit', color: '#2563EB' },
  { key: 'reserveMinor', label: 'Reserve', color: '#64748B' },
];

export function BudgetBar({
  totalMinor,
  allocation,
  currency,
  travelers,
}: {
  totalMinor: number;
  allocation: BudgetAllocation;
  currency: CurrencyCode;
  travelers: number;
}) {
  const { colors, radius, spacing, typography } = useTheme();
  const summary = computeBudgetSummary(totalMinor, allocation, travelers);
  const denominator = Math.max(totalMinor, summary.allocatedMinor, 1);

  return (
    <View style={{ gap: spacing.sm }}>
      <View
        style={[
          styles.track,
          { backgroundColor: colors.surfaceMuted, borderRadius: radius.pill },
        ]}
        accessibilityRole="progressbar"
        accessibilityLabel={`Allocated ${formatMoney(summary.allocatedMinor, currency)} of ${formatMoney(totalMinor, currency)}`}
      >
        {SEGMENT_LABELS.map((seg) => {
          const val = Math.max(0, allocation[seg.key]);
          if (val === 0) return null;
          return (
            <View
              key={seg.key}
              style={{
                flex: val / denominator,
                backgroundColor: seg.color,
                height: '100%',
              }}
            />
          );
        })}
      </View>

      <View style={styles.summaryRow}>
        <Text style={[typography.secondary, { color: colors.textSecondary }]}>
          Allocated: {formatMoney(summary.allocatedMinor, currency, { showDecimals: false })}
        </Text>
        <Text
          style={[
            typography.secondaryStrong,
            { color: summary.isOverBudget ? colors.danger : colors.success },
          ]}
        >
          {summary.isOverBudget
            ? `Over by ${formatMoney(Math.abs(summary.remainingMinor), currency, { showDecimals: false })}`
            : `Remaining: ${formatMoney(summary.remainingMinor, currency, { showDecimals: false })}`}
        </Text>
      </View>

      {summary.isOverBudget && (
        <View style={[styles.warningBox, { backgroundColor: colors.dangerSoft, borderRadius: radius.input }]}>
          <Ionicons name="alert-circle-outline" size={16} color={colors.danger} />
          <Text style={[typography.caption, { color: colors.danger, flex: 1 }]}>
            Allocation exceeds your total budget. Reduce a category or increase the total budget before continuing.
          </Text>
        </View>
      )}

      <View style={styles.legend}>
        {SEGMENT_LABELS.map((seg) => (
          <View key={seg.key} style={styles.legendItem}>
            <View style={[styles.dot, { backgroundColor: seg.color }]} />
            <Text style={[typography.caption, { color: colors.textMuted }]}>{seg.label}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  moneyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  input: {
    flex: 1,
    paddingVertical: 10,
  },
  track: {
    height: 12,
    flexDirection: 'row',
    overflow: 'hidden',
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
  },
  warningBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
  },
  legend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
});
