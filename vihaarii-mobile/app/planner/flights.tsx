import React, { useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import { router } from 'expo-router';
import { Header, Screen } from '@/components/layout/Screen';
import { DemoBanner, EmptyState } from '@/components/feedback/StateViews';
import { FlightCard } from '@/components/travel/TravelCards';
import { Chip } from '@/components/ui';
import { IS_DEMO_MODE_ENABLED } from '@/repositories/mock';
import { useAppStore } from '@/stores/useAppStore';
import { useTheme } from '@/theme';

export default function FlightsComparisonScreen() {
  const { colors, spacing, typography } = useTheme();
  const options = useAppStore((s) => s.draft.flightOptions);
  const selectedId = useAppStore((s) => s.draft.resultTrip?.selectedFlight?.id);
  const selectFlight = useAppStore((s) => s.selectFlightForDraft);

  const [stopsFilter, setStopsFilter] = useState<'all' | 'direct'>('all');
  const [sortBy, setSortBy] = useState<'price' | 'duration'>('price');

  const filtered = useMemo(() => {
    const base = stopsFilter === 'direct' ? options.filter((f) => f.stops === 0) : options;
    return [...base].sort((a, b) =>
      sortBy === 'price'
        ? a.totalPriceMinor - b.totalPriceMinor
        : a.durationMinutes - b.durationMinutes
    );
  }, [options, stopsFilter, sortBy]);

  return (
    <Screen header={<Header title="Compare flights" subtitle="Read-only demo selection" showBack />}>
      {IS_DEMO_MODE_ENABLED && (
        <DemoBanner label="No live flight booking — unknown baggage is never shown as zero." />
      )}

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        <Chip label="All stops" selected={stopsFilter === 'all'} onPress={() => setStopsFilter('all')} />
        <Chip label="Non-stop only" selected={stopsFilter === 'direct'} onPress={() => setStopsFilter('direct')} />
        <Chip label="Sort: Price" selected={sortBy === 'price'} onPress={() => setSortBy('price')} />
        <Chip label="Sort: Duration" selected={sortBy === 'duration'} onPress={() => setSortBy('duration')} />
      </View>

      {filtered.length === 0 ? (
        <EmptyState
          icon="airplane-outline"
          title="No matching flights"
          message="Try clearing the non-stop filter to see connecting options."
          actionLabel="Show all"
          onAction={() => setStopsFilter('all')}
        />
      ) : (
        <View style={{ gap: spacing.md }}>
          {filtered.map((flight) => (
            <FlightCard
              key={flight.id}
              flight={flight}
              selected={flight.id === selectedId}
              onSelect={() => {
                selectFlight(flight);
                router.back();
              }}
            />
          ))}
        </View>
      )}

      <Text style={[typography.caption, { color: colors.textMuted, textAlign: 'center' }]}>
        Tap any option to mark it as your demo selection. No reservation or payment occurs.
      </Text>
    </Screen>
  );
}
