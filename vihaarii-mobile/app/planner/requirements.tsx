import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Header, Screen } from '@/components/layout/Screen';
import { Button, Card, Chip, IconButton, MoneyInput, TextField } from '@/components/ui';
import type { CurrencyCode, TripType } from '@/models';
import { useAppStore } from '@/stores/useAppStore';
import { useTheme } from '@/theme';
import { formatMinorForInput, parseMajorToMinor } from '@/utils/currency';
import { compareCalendarDates, parseCalendarDate, relativeFutureDate } from '@/utils/dates';

const CURRENCIES: CurrencyCode[] = ['INR', 'USD', 'JPY', 'EUR'];
const TRIP_TYPES: TripType[] = ['leisure', 'couple', 'family', 'solo', 'adventure', 'workation'];

export default function RequirementsScreen() {
  const { colors, spacing, typography } = useTheme();
  const requirements = useAppStore((s) => s.draft.requirements);
  const updateRequirements = useAppStore((s) => s.updateRequirements);
  const setPlannerStatus = useAppStore((s) => s.setPlannerStatus);

  const [origin, setOrigin] = useState(requirements.origin);
  const [destination, setDestination] = useState(requirements.destination);
  const [startDate, setStartDate] = useState(requirements.startDate);
  const [endDate, setEndDate] = useState(requirements.endDate);
  const [adults, setAdults] = useState(requirements.adults);
  const [children, setChildren] = useState(requirements.children);
  const [currency, setCurrency] = useState<CurrencyCode>(requirements.currency);
  const [budgetText, setBudgetText] = useState(
    formatMinorForInput(requirements.totalBudgetMinor, requirements.currency)
  );
  const [tripType, setTripType] = useState<TripType>(requirements.tripType);

  const today = relativeFutureDate(0);

  const validationErrors = useMemo(() => {
    const errs: Record<string, string> = {};
    if (!origin.trim()) errs.origin = 'Enter an origin city or airport.';
    if (!destination.trim()) errs.destination = 'Enter a destination.';
    if (!parseCalendarDate(startDate)) {
      errs.startDate = 'Use YYYY-MM-DD format (trip-local date).';
    } else if (compareCalendarDates(startDate, today) < 0) {
      errs.startDate = 'Departure date cannot be in the past.';
    }
    if (!parseCalendarDate(endDate)) {
      errs.endDate = 'Use YYYY-MM-DD format.';
    } else if (parseCalendarDate(startDate) && compareCalendarDates(endDate, startDate) < 0) {
      errs.endDate = 'Return date cannot be before departure.';
    }
    if (adults + children < 1) errs.travelers = 'At least 1 traveler is required.';
    const parsedBudget = parseMajorToMinor(budgetText, currency);
    if (parsedBudget === null || parsedBudget <= 0) {
      errs.budget = 'Enter a positive trip budget.';
    }
    return errs;
  }, [origin, destination, startDate, endDate, adults, children, budgetText, currency, today]);

  const isValid = Object.keys(validationErrors).length === 0;

  const handleContinue = () => {
    if (!isValid) return;
    const totalBudgetMinor = parseMajorToMinor(budgetText, currency) ?? requirements.totalBudgetMinor;
    updateRequirements({
      origin: origin.trim(),
      destination: destination.trim(),
      startDate,
      endDate,
      adults,
      children,
      currency,
      totalBudgetMinor,
      tripType,
    });
    setPlannerStatus('requirementsConfirmed');
    router.push('/planner/budget');
  };

  return (
    <Screen
      keyboardAvoiding
      header={<Header title="Travel requirements" subtitle="Step 1 of 3" showBack />}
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
            label="Continue to budget"
            fullWidth
            disabled={!isValid}
            iconRight="arrow-forward"
            onPress={handleContinue}
          />
        </View>
      }
    >
      <TextField
        label="Origin"
        value={origin}
        onChangeText={setOrigin}
        error={validationErrors.origin}
        leftIcon="airplane-outline"
      />
      <TextField
        label="Destination"
        value={destination}
        onChangeText={setDestination}
        error={validationErrors.destination}
        leftIcon="location-outline"
      />

      <View style={styles.row2}>
        <View style={{ flex: 1 }}>
          <TextField
            label="Start date"
            hint="YYYY-MM-DD"
            value={startDate}
            onChangeText={setStartDate}
            error={validationErrors.startDate}
          />
        </View>
        <View style={{ flex: 1 }}>
          <TextField
            label="End date"
            hint="YYYY-MM-DD"
            value={endDate}
            onChangeText={setEndDate}
            error={validationErrors.endDate}
          />
        </View>
      </View>

      <Card variant="muted">
        <Text style={[typography.secondaryStrong, { color: colors.text }]}>Travelers</Text>
        <View style={styles.stepperRow}>
          <Text style={[typography.body, { color: colors.textSecondary, flex: 1 }]}>Adults</Text>
          <IconButton
            icon="remove-circle-outline"
            accessibilityLabel="Decrease adults"
            disabled={adults <= 0}
            onPress={() => setAdults((n) => Math.max(0, n - 1))}
          />
          <Text style={[typography.bodyStrong, { color: colors.text, minWidth: 28, textAlign: 'center' }]}>
            {adults}
          </Text>
          <IconButton
            icon="add-circle-outline"
            accessibilityLabel="Increase adults"
            onPress={() => setAdults((n) => n + 1)}
          />
        </View>
        <View style={styles.stepperRow}>
          <Text style={[typography.body, { color: colors.textSecondary, flex: 1 }]}>Children</Text>
          <IconButton
            icon="remove-circle-outline"
            accessibilityLabel="Decrease children"
            disabled={children <= 0}
            onPress={() => setChildren((n) => Math.max(0, n - 1))}
          />
          <Text style={[typography.bodyStrong, { color: colors.text, minWidth: 28, textAlign: 'center' }]}>
            {children}
          </Text>
          <IconButton
            icon="add-circle-outline"
            accessibilityLabel="Increase children"
            onPress={() => setChildren((n) => n + 1)}
          />
        </View>
        {validationErrors.travelers && (
          <Text style={[typography.caption, { color: colors.danger }]}>
            {validationErrors.travelers}
          </Text>
        )}
      </Card>

      <View style={{ gap: 8 }}>
        <Text style={[typography.secondaryStrong, { color: colors.text }]}>Currency</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {CURRENCIES.map((c) => (
            <Chip key={c} label={c} selected={currency === c} onPress={() => setCurrency(c)} />
          ))}
        </View>
      </View>

      <MoneyInput
        label="Total trip budget"
        currency={currency}
        valueText={budgetText}
        onChangeText={setBudgetText}
        error={validationErrors.budget}
        hint="Used for planning estimates only — never a price guarantee."
      />

      <View style={{ gap: 8 }}>
        <Text style={[typography.secondaryStrong, { color: colors.text }]}>Trip type</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {TRIP_TYPES.map((t) => (
            <Chip
              key={t}
              label={t.charAt(0).toUpperCase() + t.slice(1)}
              selected={tripType === t}
              onPress={() => setTripType(t)}
            />
          ))}
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row2: {
    flexDirection: 'row',
    gap: 12,
  },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
});
