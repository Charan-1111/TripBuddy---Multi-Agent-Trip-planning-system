import React, { useEffect, useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { Header, Screen } from '@/components/layout/Screen';
import {
  EmptyState,
  ErrorState,
  OfflineBanner,
  PermissionPanel,
  SkeletonCard,
} from '@/components/feedback/StateViews';
import { DestinationCard } from '@/components/travel/TravelCards';
import { Badge, Button, Card, Chip, TextField } from '@/components/ui';
import type { Destination, InterestCategory } from '@/models';
import { openAppSettings, requestForegroundLocation } from '@/native';
import { exploreRepository } from '@/repositories/mock';
import { useAppStore } from '@/stores/useAppStore';
import { useTheme } from '@/theme';

const CATEGORIES: { key: InterestCategory | 'all'; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'culture', label: 'Culture' },
  { key: 'food', label: 'Food' },
  { key: 'nature', label: 'Nature' },
  { key: 'history', label: 'History' },
  { key: 'wellness', label: 'Wellness' },
  { key: 'adventure', label: 'Adventure' },
];

export default function ExploreScreen() {
  const { colors, radius, spacing, typography } = useTheme();
  const scenario = useAppStore((s) => s.scenario);
  const offlinePreview = useAppStore((s) => s.offlinePreview);

  const [queryInput, setQueryInput] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [category, setCategory] = useState<InterestCategory | 'all'>('all');
  const [viewMode, setViewMode] = useState<'list' | 'map'>('list');
  const [locationState, setLocationState] = useState<'idle' | 'granted' | 'denied' | 'unavailable'>('idle');
  const [locationMessage, setLocationMessage] = useState<string | null>(null);
  const [selectedPin, setSelectedPin] = useState<Destination | null>(null);

  useEffect(() => {
    const id = setTimeout(() => setDebouncedQuery(queryInput), 250);
    return () => clearTimeout(id);
  }, [queryInput]);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['destinations', debouncedQuery, category, scenario],
    queryFn: () =>
      exploreRepository.listDestinations(
        debouncedQuery,
        category === 'all' ? null : category,
        scenario
      ),
  });

  const handleRequestLocation = async () => {
    const result = await requestForegroundLocation();
    setLocationState(result.status);
    setLocationMessage(result.message ?? null);
  };

  const destinations = data ?? [];

  const clearFilters = () => {
    setQueryInput('');
    setDebouncedQuery('');
    setCategory('all');
  };

  return (
    <Screen
      scroll={false}
      header={
        <Header
          title="Explore"
          subtitle="Curated sample destinations"
          rightAction={
            <View style={{ flexDirection: 'row', gap: 4 }}>
              <Chip
                label={viewMode === 'list' ? 'Map' : 'List'}
                icon={viewMode === 'list' ? 'map-outline' : 'list-outline'}
                onPress={() => setViewMode((m) => (m === 'list' ? 'map' : 'list'))}
              />
            </View>
          }
        />
      }
    >
      <View style={{ paddingHorizontal: spacing.lg, paddingTop: spacing.md, gap: spacing.sm }}>
        {offlinePreview && (
          <OfflineBanner message="Offline mode: map tiles unavailable. Browse the cached list below." />
        )}

        <TextField
          label="Search destinations"
          placeholder="Kyoto, Kerala, Jaipur..."
          value={queryInput}
          onChangeText={setQueryInput}
          leftIcon="search-outline"
          clearable
        />

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: spacing.sm, paddingBottom: 4 }}
        >
          {CATEGORIES.map((item) => (
            <Chip
              key={item.key}
              label={item.label}
              selected={category === item.key}
              onPress={() => setCategory(item.key)}
            />
          ))}
        </ScrollView>
      </View>

      {isLoading ? (
        <View style={{ padding: spacing.lg, gap: spacing.md }}>
          <SkeletonCard height={180} />
          <SkeletonCard height={180} />
        </View>
      ) : isError ? (
        <View style={{ padding: spacing.lg }}>
          <ErrorState
            message={error instanceof Error ? error.message : 'Unable to load destinations.'}
            onRetry={() => refetch()}
          />
        </View>
      ) : destinations.length === 0 ? (
        <View style={{ padding: spacing.lg }}>
          <EmptyState
            icon="search-outline"
            title="No matching destinations"
            message="Try another search term or reset your active filters."
            actionLabel="Clear filters"
            onAction={clearFilters}
          />
        </View>
      ) : viewMode === 'map' ? (
        <ScrollView
          contentContainerStyle={{ padding: spacing.lg, gap: spacing.md }}
          showsVerticalScrollIndicator={false}
        >
          {locationState === 'idle' && (
            <PermissionPanel
              icon="locate-outline"
              title="Use your location for nearby picks?"
              message="Vihaarii asks for foreground location only when you tap below—never in the background."
              primaryLabel="Allow foreground location"
              onRequest={handleRequestLocation}
              secondaryLabel="Keep browsing manually"
              onSecondary={() => setViewMode('list')}
            />
          )}

          {(locationState === 'denied' || locationState === 'unavailable') && (
            <PermissionPanel
              denied
              icon="location-outline"
              title="Location unavailable"
              message={locationMessage ?? 'Select a destination pin below or switch to the list view.'}
              primaryLabel={locationState === 'denied' ? 'Open settings' : 'Switch to list'}
              onRequest={() =>
                locationState === 'denied' ? void openAppSettings() : setViewMode('list')
              }
            />
          )}

          <Card variant="muted" style={{ gap: spacing.md }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={[typography.bodyStrong, { color: colors.text }]}>
                Interactive pin preview
              </Text>
              <Badge label="Map-ready adapter" tone="info" />
            </View>
            <Text style={[typography.caption, { color: colors.textMuted }]}>
              Native map tiles require a configured EAS build with provider keys. Tap any pin below or switch to List for full accessibility.
            </Text>
            <View
              style={[
                styles.mapCanvas,
                { backgroundColor: colors.primarySoft, borderRadius: radius.card, borderColor: colors.borderStrong },
              ]}
            >
              {destinations.map((dest, idx) => {
                const isSelected = selectedPin?.id === dest.id;
                const positions = [
                  { top: '24%', left: '62%' },
                  { top: '62%', left: '34%' },
                  { top: '38%', left: '26%' },
                  { top: '54%', left: '56%' },
                ] as const;
                const pos = positions[idx % positions.length];
                return (
                  <Pressable
                    key={dest.id}
                    accessibilityRole="button"
                    accessibilityLabel={`Pin for ${dest.name}`}
                    onPress={() => setSelectedPin(dest)}
                    style={[
                      styles.pin,
                      {
                        top: pos.top,
                        left: pos.left,
                        backgroundColor: isSelected ? colors.accent : colors.primary,
                      },
                    ]}
                  >
                    <Ionicons name="location" size={14} color="#FFFFFF" />
                    <Text style={styles.pinLabel}>{dest.name.split(' ')[0]}</Text>
                  </Pressable>
                );
              })}
            </View>
          </Card>

          {selectedPin && (
            <DestinationCard
              destination={selectedPin}
              onPress={() => router.push(`/destinations/${selectedPin.id}`)}
            />
          )}

          <Button
            label="Show accessible list"
            variant="outline"
            iconLeft="list-outline"
            onPress={() => setViewMode('list')}
          />
        </ScrollView>
      ) : (
        <FlatList
          data={destinations}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ padding: spacing.lg, gap: spacing.md }}
          renderItem={({ item }) => (
            <DestinationCard
              destination={item}
              onPress={() => router.push(`/destinations/${item.id}`)}
            />
          )}
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  mapCanvas: {
    height: 220,
    borderWidth: 1,
    position: 'relative',
    overflow: 'hidden',
  },
  pin: {
    position: 'absolute',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  pinLabel: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
});
