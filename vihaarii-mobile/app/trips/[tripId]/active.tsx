import React, { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Header, Screen } from '@/components/layout/Screen';
import { EmptyState, OfflineBanner } from '@/components/feedback/StateViews';
import { ActivityCard } from '@/components/travel/TravelCards';
import { Badge, Button, Card, Chip } from '@/components/ui';
import { openExternalMaps, triggerLightHaptic } from '@/native';
import { useAppStore } from '@/stores/useAppStore';
import { useTheme } from '@/theme';
import {
  formatCalendarDate,
  getCurrentTimeInTimezone,
  getNextActivity,
  resolveActiveDay,
} from '@/utils/dates';

export default function TripModeScreen() {
  const { tripId } = useLocalSearchParams<{ tripId: string }>();
  const { colors, spacing, typography } = useTheme();
  const trips = useAppStore((s) => s.trips);
  const snapshots = useAppStore((s) => s.snapshots);
  const offlinePreview = useAppStore((s) => s.offlinePreview);
  const toggleComplete = useAppStore((s) => s.toggleActivityComplete);

  const snapshot = tripId ? snapshots[tripId] : undefined;
  const liveTrip = trips.find((t) => t.id === tripId);
  const trip = offlinePreview && snapshot ? snapshot.trip : liveTrip ?? snapshot?.trip;

  const [manualDayId, setManualDayId] = useState<string | undefined>(undefined);

  if (!trip) {
    return (
      <Screen header={<Header title="Trip Mode" showBack />}>
        <EmptyState
          icon="navigate-outline"
          title="Trip unavailable"
          message="Download a trip snapshot before going offline so Trip Mode can open anytime."
          actionLabel="Go to My Trips"
          onAction={() => router.replace('/(tabs)/trips')}
        />
      </Screen>
    );
  }

  const { day, state } = resolveActiveDay(trip, manualDayId);
  const nextActivity = getNextActivity(day);
  const destClock = getCurrentTimeInTimezone(trip.timezone);

  return (
    <Screen
      header={
        <Header
          title="Trip Mode"
          subtitle={`${trip.title} · ${destClock} (${trip.timezone})`}
          showBack
        />
      }
    >
      {(offlinePreview || !liveTrip) && <OfflineBanner />}

      {state === 'before' && (
        <Badge label={`Trip starts ${formatCalendarDate(trip.startDate)} — previewing Day 1`} tone="info" />
      )}
      {state === 'after' && (
        <Badge label="Trip has ended — showing final day recap" tone="neutral" />
      )}

      {nextActivity && day ? (
        <Card variant="accent" style={{ borderColor: colors.primary, borderWidth: 1.5, gap: spacing.sm }}>
          <Badge label="Next activity" tone="success" icon="navigate" />
          <Text style={[typography.title, { color: colors.text }]}>{nextActivity.title}</Text>
          <Text style={[typography.bodyStrong, { color: colors.primary }]}>
            {nextActivity.startTime} – {nextActivity.endTime} · {nextActivity.locationName ?? trip.destination}
          </Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 }}>
            <Button
              label="Mark complete"
              iconLeft="checkmark-circle-outline"
              onPress={() => {
                if (liveTrip) {
                  toggleComplete(trip.id, day.id, nextActivity.id);
                  triggerLightHaptic();
                }
              }}
            />
            <Button
              label="Directions"
              variant="outline"
              iconLeft="map-outline"
              onPress={() =>
                void openExternalMaps(
                  nextActivity.title,
                  nextActivity.coordinates,
                  nextActivity.address ?? nextActivity.locationName
                )
              }
            />
          </View>
        </Card>
      ) : (
        <Card variant="muted">
          <Text style={[typography.bodyStrong, { color: colors.text }]}>
            All scheduled items complete for this day!
          </Text>
          <Text style={[typography.caption, { color: colors.textMuted }]}>
            Enjoy the free time or switch to another day below.
          </Text>
        </Card>
      )}

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        {trip.days.map((d) => (
          <Chip
            key={d.id}
            label={`Day ${d.dayNumber}`}
            selected={day?.id === d.id}
            onPress={() => setManualDayId(d.id)}
          />
        ))}
      </ScrollView>

      {day && day.activities.length > 0 ? (
        <View style={{ gap: spacing.md }}>
          {day.activities.map((activity) => (
            <ActivityCard
              key={activity.id}
              activity={activity}
              onPress={() =>
                router.push(`/trips/${trip.id}/activity/${activity.id}?dayId=${day.id}`)
              }
              onToggleComplete={
                liveTrip
                  ? () => {
                      toggleComplete(trip.id, day.id, activity.id);
                      triggerLightHaptic();
                    }
                  : undefined
              }
            />
          ))}
        </View>
      ) : (
        <EmptyState
          icon="sunny-outline"
          title="No activities scheduled"
          message="This day is completely open."
        />
      )}
    </Screen>
  );
}
