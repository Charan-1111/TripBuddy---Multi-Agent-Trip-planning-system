import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { Header, Screen } from '@/components/layout/Screen';
import { EmptyState, SkeletonCard } from '@/components/feedback/StateViews';
import { Badge, Button, Card } from '@/components/ui';
import { openExternalMaps } from '@/native';
import { exploreRepository } from '@/repositories/mock';
import { useAppStore } from '@/stores/useAppStore';
import { useTheme } from '@/theme';
import { formatMoney } from '@/utils/currency';
import { formatDuration } from '@/utils/dates';
import { createLocalId } from '@/utils/id';

export default function PlaceDetailScreen() {
  const { placeId } = useLocalSearchParams<{ placeId: string }>();
  const { colors, typography } = useTheme();
  const trips = useAppStore((s) => s.trips);
  const addActivityToDay = useAppStore((s) => s.addActivityToDay);
  const [feedback, setFeedback] = useState<string | null>(null);

  const { data: place, isLoading } = useQuery({
    queryKey: ['place', placeId],
    queryFn: () => exploreRepository.getPlace(placeId ?? ''),
    enabled: Boolean(placeId),
  });

  if (isLoading) {
    return (
      <Screen header={<Header title="Place" showBack />}>
        <SkeletonCard height={160} />
      </Screen>
    );
  }

  if (!place) {
    return (
      <Screen header={<Header title="Place" showBack />}>
        <EmptyState
          icon="location-outline"
          title="Place not found"
          message="This sample attraction isn't available locally."
          actionLabel="Go back"
          onAction={() => router.back()}
        />
      </Screen>
    );
  }

  const targetTrip = trips.find((t) => t.status === 'active' || t.status === 'upcoming');

  const handleOpenMaps = async () => {
    const ok = await openExternalMaps(place.name, place.coordinates, place.address);
    if (!ok) {
      setFeedback(`Map app unavailable. Copy this address manually: ${place.address}`);
    }
  };

  const handleAddToTrip = () => {
    if (!targetTrip || targetTrip.days.length === 0) {
      setFeedback('Create or save a trip first to add this place.');
      return;
    }
    const day = targetTrip.days[0];
    addActivityToDay(targetTrip.id, day.id, {
      id: createLocalId('act'),
      title: place.name,
      category: place.category,
      startTime: '14:00',
      endTime: '15:30',
      durationMinutes: place.durationMinutes,
      locationName: place.neighborhood,
      address: place.address,
      description: place.description,
      estimatedCostMinor: place.estimatedCostMinor,
      currency: place.currency,
      completed: false,
      coordinates: place.coordinates,
      placeId: place.id,
    });
    setFeedback(`Added to ${targetTrip.title} (Day ${day.dayNumber}).`);
  };

  return (
    <Screen header={<Header title={place.name} subtitle={place.neighborhood} showBack />}>
      <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
        <Badge label={place.category} tone="primary" />
        <Badge label={formatDuration(place.durationMinutes)} tone="neutral" icon="time-outline" />
        <Badge
          label={
            place.estimatedCostMinor === undefined
              ? 'Cost unknown'
              : place.estimatedCostMinor === 0
              ? 'Free entry'
              : formatMoney(place.estimatedCostMinor, place.currency, { showDecimals: false })
          }
          tone="info"
        />
      </View>

      {place.description && (
        <Card>
          <Text style={[typography.body, { color: colors.textSecondary }]}>
            {place.description}
          </Text>
        </Card>
      )}

      <Card variant="muted">
        <Text style={[typography.secondaryStrong, { color: colors.text }]}>Address</Text>
        <Text selectable style={[typography.secondary, { color: colors.textSecondary }]}>
          {place.address}
        </Text>
        <Text style={[typography.secondaryStrong, { color: colors.text, marginTop: 6 }]}>
          Opening hours
        </Text>
        <Text style={[typography.secondary, { color: place.openingHours ? colors.textSecondary : colors.warning }]}>
          {place.openingHours ?? 'Hours unknown — verify before visiting.'}
        </Text>
      </Card>

      {feedback && (
        <Card variant="accent">
          <Text style={[typography.secondary, { color: colors.text }]}>{feedback}</Text>
        </Card>
      )}

      <Button
        label="Open directions in maps"
        iconLeft="navigate-outline"
        fullWidth
        onPress={handleOpenMaps}
      />
      <Button
        label={targetTrip ? `Add to ${targetTrip.title}` : 'Add to trip'}
        variant="secondary"
        iconLeft="add-circle-outline"
        fullWidth
        onPress={handleAddToTrip}
      />
    </Screen>
  );
}
