import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Header, Screen } from '@/components/layout/Screen';
import { EmptyState } from '@/components/feedback/StateViews';
import { TripCard } from '@/components/travel/TravelCards';
import { Button, Chip, ConfirmDialog, TextField } from '@/components/ui';
import type { Trip } from '@/models';
import { useAppStore } from '@/stores/useAppStore';
import { useTheme } from '@/theme';

type FilterTab = 'all' | 'upcoming' | 'draft' | 'past' | 'archived';

export default function MyTripsScreen() {
  const { colors, spacing, typography } = useTheme();
  const trips = useAppStore((s) => s.trips);
  const snapshots = useAppStore((s) => s.snapshots);
  const deleteTrip = useAppStore((s) => s.deleteTrip);
  const archiveTrip = useAppStore((s) => s.archiveTrip);

  const [filter, setFilter] = useState<FilterTab>('all');
  const [search, setSearch] = useState('');
  const [tripToDelete, setTripToDelete] = useState<Trip | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...trips]
      .filter((t) => {
        const matchesTab =
          filter === 'all'
            ? t.status !== 'archived'
            : filter === 'upcoming'
            ? t.status === 'active' || t.status === 'upcoming'
            : t.status === filter;
        const matchesSearch =
          !q || t.title.toLowerCase().includes(q) || t.destination.toLowerCase().includes(q);
        return matchesTab && matchesSearch;
      })
      .sort((a, b) => {
        if (a.status === 'active' && b.status !== 'active') return -1;
        if (b.status === 'active' && a.status !== 'active') return 1;
        return a.startDate.localeCompare(b.startDate);
      });
  }, [trips, filter, search]);

  return (
    <Screen
      header={
        <Header
          title="My Trips"
          subtitle={`${trips.length} saved locally`}
          rightAction={
            <Button
              label="Downloads"
              variant="ghost"
              onPress={() => router.push('/settings/downloads')}
            />
          }
        />
      }
    >
      <TextField
        label="Search trips"
        placeholder="Filter by title or destination..."
        value={search}
        onChangeText={setSearch}
        leftIcon="search-outline"
        clearable
      />

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        {(['all', 'upcoming', 'draft', 'past', 'archived'] as const).map((tab) => (
          <Chip
            key={tab}
            label={tab.charAt(0).toUpperCase() + tab.slice(1)}
            selected={filter === tab}
            onPress={() => setFilter(tab)}
          />
        ))}
      </ScrollView>

      {filtered.length === 0 ? (
        <EmptyState
          icon="briefcase-outline"
          title="No trips in this view"
          message="Plan a new trip or switch filters to see archived and draft itineraries."
          actionLabel="Plan a trip"
          onAction={() => router.push('/(tabs)/plan')}
        />
      ) : (
        <View style={{ gap: spacing.md }}>
          {filtered.map((trip) => (
            <View key={trip.id} style={{ gap: 6 }}>
              <TripCard
                trip={trip}
                downloaded={Boolean(snapshots[trip.id])}
                actionLabel={trip.status === 'active' ? 'Open Trip Mode' : 'View details'}
                onPress={() =>
                  router.push(
                    trip.status === 'active' ? `/trips/${trip.id}/active` : `/trips/${trip.id}`
                  )
                }
              />
              <View style={styles.quickRow}>
                <Button
                  label="Details"
                  variant="ghost"
                  onPress={() => router.push(`/trips/${trip.id}`)}
                />
                {trip.status !== 'archived' && (
                  <Button
                    label="Archive"
                    variant="ghost"
                    onPress={() => archiveTrip(trip.id)}
                  />
                )}
                <Button
                  label="Delete"
                  variant="ghost"
                  onPress={() => setTripToDelete(trip)}
                />
              </View>
            </View>
          ))}
        </View>
      )}

      <Text style={[typography.caption, { color: colors.textMuted, textAlign: 'center' }]}>
        Deleting removes the trip and any downloaded offline snapshot on this device.
      </Text>

      <ConfirmDialog
        visible={Boolean(tripToDelete)}
        title="Delete trip?"
        message={`This will permanently remove "${tripToDelete?.title ?? ''}" and its offline copy from this device.`}
        confirmLabel="Delete trip"
        destructive
        onCancel={() => setTripToDelete(null)}
        onConfirm={async () => {
          if (tripToDelete) await deleteTrip(tripToDelete.id);
          setTripToDelete(null);
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  quickRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 4,
  },
});
