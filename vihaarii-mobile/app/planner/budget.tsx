import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { router } from 'expo-router';
import { Header, Screen } from '@/components/layout/Screen';
import { BudgetBar, Button, Card, MoneyInput } from '@/components/ui';
import type { BudgetAllocation } from '@/models';
import { useAppStore } from '@/stores/useAppStore';
import { useTheme } from '@/theme';
import {
  computeBudgetSummary,
  computeSuggestedAllocation,
  formatMinorForInput,
  formatMoney,
  parseMajorToMinor,
} from '@/utils/currency';

const CATEGORY_FIELDS: { key: keyof BudgetAllocation; label: string }[] = [
  { key: 'flightsMinor', label: 'Flights' },
  { key: 'staysMinor', label: 'Stays' },
  { key: 'foodMinor', label: 'Food & dining' },
  { key: 'activitiesMinor', label: 'Activities & tickets' },
  { key: 'localTransportMinor', label: 'Local transit' },
  { key: 'reserveMinor', label: 'Buffer / reserve' },
];

export default function BudgetAllocationScreen() {
  const { colors, spacing, typography } = useTheme();
  const requirements = useAppStore((s) => s.draft.requirements);
  const allocation = useAppStore((s) => s.draft.budgetAllocation);
  const updateBudgetAllocation = useAppStore((s) => s.updateBudgetAllocation);
  const setPlannerStatus = useAppStore((s) => s.setPlannerStatus);

  const [inputs, setInputs] = useState<Record<keyof BudgetAllocation, string>>(() => ({
    flightsMinor: formatMinorForInput(allocation.flightsMinor, requirements.currency),
    staysMinor: formatMinorForInput(allocation.staysMinor, requirements.currency),
    foodMinor: formatMinorForInput(allocation.foodMinor, requirements.currency),
    activitiesMinor: formatMinorForInput(allocation.activitiesMinor, requirements.currency),
    localTransportMinor: formatMinorForInput(allocation.localTransportMinor, requirements.currency),
    reserveMinor: formatMinorForInput(allocation.reserveMinor, requirements.currency),
  }));

  const currentAllocation: BudgetAllocation = {
    flightsMinor: parseMajorToMinor(inputs.flightsMinor, requirements.currency) ?? 0,
    staysMinor: parseMajorToMinor(inputs.staysMinor, requirements.currency) ?? 0,
    foodMinor: parseMajorToMinor(inputs.foodMinor, requirements.currency) ?? 0,
    activitiesMinor: parseMajorToMinor(inputs.activitiesMinor, requirements.currency) ?? 0,
    localTransportMinor: parseMajorToMinor(inputs.localTransportMinor, requirements.currency) ?? 0,
    reserveMinor: parseMajorToMinor(inputs.reserveMinor, requirements.currency) ?? 0,
  };

  const travelers = Math.max(1, requirements.adults + requirements.children);
  const summary = computeBudgetSummary(requirements.totalBudgetMinor, currentAllocation, travelers);

  const handleReset = () => {
    const suggested = computeSuggestedAllocation(requirements.totalBudgetMinor);
    setInputs({
      flightsMinor: formatMinorForInput(suggested.flightsMinor, requirements.currency),
      staysMinor: formatMinorForInput(suggested.staysMinor, requirements.currency),
      foodMinor: formatMinorForInput(suggested.foodMinor, requirements.currency),
      activitiesMinor: formatMinorForInput(suggested.activitiesMinor, requirements.currency),
      localTransportMinor: formatMinorForInput(suggested.localTransportMinor, requirements.currency),
      reserveMinor: formatMinorForInput(suggested.reserveMinor, requirements.currency),
    });
    updateBudgetAllocation(suggested);
  };

  const handleGenerate = () => {
    if (summary.isOverBudget || summary.hasNegative) return;
    updateBudgetAllocation(currentAllocation);
    setPlannerStatus('budgetConfirmed');
    router.push('/planner/progress');
  };

  return (
    <Screen
      keyboardAvoiding
      header={
        <Header
          title="Budget allocation"
          subtitle="Step 2 of 3"
          showBack
          rightAction={<Button label="Reset" variant="ghost" onPress={handleReset} />}
        />
      }
      footer={
        <View
          style={{
            padding: spacing.lg,
            backgroundColor: colors.surface,
            borderTopWidth: 1,
            borderTopColor: colors.border,
          }}
        >
          <Button
            label="Generate sample plan"
            fullWidth
            disabled={summary.isOverBudget || summary.hasNegative || requirements.totalBudgetMinor <= 0}
            iconRight="sparkles-outline"
            onPress={handleGenerate}
          />
        </View>
      }
    >
      <Card>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
          <View>
            <Text style={[typography.caption, { color: colors.textMuted }]}>Total budget</Text>
            <Text style={[typography.title, { color: colors.text }]}>
              {formatMoney(requirements.totalBudgetMinor, requirements.currency, { showDecimals: false })}
            </Text>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={[typography.caption, { color: colors.textMuted }]}>
              Per traveler ({travelers})
            </Text>
            <Text style={[typography.heading, { color: colors.primary }]}>
              {formatMoney(summary.perPersonMinor, requirements.currency, { showDecimals: false })}
            </Text>
          </View>
        </View>

        <BudgetBar
          totalMinor={requirements.totalBudgetMinor}
          allocation={currentAllocation}
          currency={requirements.currency}
          travelers={travelers}
        />
      </Card>

      <View style={{ gap: spacing.md }}>
        {CATEGORY_FIELDS.map((field) => (
          <MoneyInput
            key={field.key}
            label={field.label}
            currency={requirements.currency}
            valueText={inputs[field.key]}
            onChangeText={(text) => setInputs((prev) => ({ ...prev, [field.key]: text }))}
          />
        ))}
      </View>

      <Text style={[typography.caption, { color: colors.textMuted }]}>
        All arithmetic uses integer minor units to prevent rounding drift. Estimates are illustrative and do not guarantee live booking prices.
      </Text>
    </Screen>
  );
}
