import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { router } from 'expo-router';
import { Header, Screen } from '@/components/layout/Screen';
import { DemoBanner, EmptyState } from '@/components/feedback/StateViews';
import { ActivityCard, FlightCard, HotelCard } from '@/components/travel/TravelCards';
import { Badge, Button, Card, ConfirmDialog } from '@/components/ui';
import { IS_DEMO_MODE_ENABLED } from '@/repositories/mock';
import { useAppStore } from '@/stores/useAppStore';
import { useTheme } from '@/theme';
import { formatMoney } from '@/utils/currency';
import { formatDateRange } from '@/utils/dates';

export default function PlanResultsScreen() {
  const { colors, spacing, typography } = useTheme();
  const draft = useAppStore((s) => s.draft);
  const saveDraftTrip = useAppStore((s) => s.saveDraftTrip);
  const [confirmPartial, setConfirmPartial] = useState(false);

  const trip = draft.resultTrip;

  if (!trip) {
    return (
      <Screen header={<Header title="Plan results" showBack />}>
        <EmptyState
          icon="document-text-outline"
          title="No generated plan yet"
          message="Confirm your requirements and budget to generate a sample itinerary."
          actionLabel="Open requirements"
          onAction={() => router.replace('/planner/requirements')}
        />
      </Screen>
    );
  }

  const commitSave = () => {
    const saved = saveDraftTrip();
    if (saved) {
      router.replace(`/trips/${saved.id}`);
    }
  };

  const handleSaveTap = () => {
    if (trip.isPartial) {
      setConfirmPartial(true);
    } else {
      commitSave();
    }
  };

  return (
    <Screen
      header={
        <Header
          title="Plan overview"
          subtitle={`${trip.destination} · ${formatDateRange(trip.startDate, trip.endDate)}`}
          showBack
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
          <Button label="Save trip to My Trips" fullWidth onPress={handleSaveTap} />
        </View>
      }
    >
      {IS_DEMO_MODE_ENABLED && (
        <DemoBanner label="Simulated results — prices and availability are illustrative placeholders." />
      )}

      {trip.isPartial && (
        <Card style={{ borderColor: colors.warning, borderWidth: 1.5 }}>
          <Badge label="Partial result" tone="warning" icon="alert-circle-outline" />
          <Text style={[typography.secondary, { color: colors.textSecondary }]}>
            Some sections are missing ({trip.missingSections?.join(', ') || 'partial data'}). You can still inspect and save this draft locally.
          </Text>
        </Card>
      )}

      <Card variant="accent">
        <Text style={[typography.title, { color: colors.text }]}>{trip.title}</Text>
        <Text style={[typography.secondary, { color: colors.textSecondary }]}>
          {trip.adults + trip.children} travelers · Estimated budget:{' '}
          {formatMoney(trip.totalBudgetMinor, trip.currency, { showDecimals: false })}
        </Text>
        <Text style={[typography.caption, { color: colors.textMuted }]}>
          Timezone: {trip.timezone}
        </Text>
      </Card>

      <View style={{ gap: spacing.sm }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={[typography.heading, { color: colors.text }]}>Flight estimate</Text>
          <Button
            label={`Compare (${draft.flightOptions.length})`}
            variant="ghost"
            onPress={() => router.push('/planner/flights')}
          />
        </View>
        {trip.selectedFlight ? (
          <FlightCard
            flight={trip.selectedFlight}
            selected
            onSelect={() => router.push('/planner/flights')}
          />
        ) : (
          <Card variant="muted">
            <Text style={[typography.secondary, { color: colors.textMuted }]}>
              Flight options unavailable for this scenario.
            </Text>
          </Card>
        )}
      </View>

      <View style={{ gap: spacing.sm }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={[typography.heading, { color: colors.text }]}>Stay estimate</Text>
          <Button
            label={`Compare (${draft.hotelOptions.length})`}
            variant="ghost"
            onPress={() => router.push('/planner/hotels')}
          />
        </View>
        {trip.selectedHotel ? (
          <HotelCard
            hotel={trip.selectedHotel}
            selected
            onSelect={() => router.push('/planner/hotels')}
          />
        ) : (
          <Card variant="muted">
            <Text style={[typography.secondary, { color: colors.textMuted }]}>
              Hotel options unavailable for this scenario.
            </Text>
          </Card>
        )}
      </View>

      <View style={{ gap: spacing.sm }}>
        <Text style={[typography.heading, { color: colors.text }]}>Itinerary preview</Text>
        {trip.days.map((day) => (
          <View key={day.id} style={{ gap: 8 }}>
            <Text style={[typography.bodyStrong, { color: colors.primary }]}>
              Day {day.dayNumber} · {day.dateLocal} — {day.title}
            </Text>
            {day.activities.length === 0 ? (
              <Text style={[typography.caption, { color: colors.textMuted }]}>
                Flexible / open day
              </Text>
            ) : (
              day.activities.map((act) => (
                <ActivityCard
                  key={act.id}
                  activity={act}
                  onPress={() => {
                    // Save first to edit full trip activities easily.
                    handleSaveTap();
                  }}
                />
              ))
            )}
          </View>
        ))}
      </View>

      <ConfirmDialog
        visible={confirmPartial}
        title="Save incomplete plan?"
        message="This demo result is missing some sections. Save it anyway so you can edit or fill in details later?"
        confirmLabel="Save anyway"
        onCancel={() => setConfirmPartial(false)}
        onConfirm={() => {
          setConfirmPartial(false);
          commitSave();
        }}
      />
    </Screen>
  );
}
