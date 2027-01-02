import React from 'react';
import { Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { Header, Screen } from '@/components/layout/Screen';
import { EmptyState, ErrorState, SkeletonCard } from '@/components/feedback/StateViews';
import { PlaceCard, RemoteImage } from '@/components/travel/TravelCards';
import { Badge, Button, Card, IconButton } from '@/components/ui';
import { exploreRepository } from '@/repositories/mock';
import { useAppStore } from '@/stores/useAppStore';
import { useTheme } from '@/theme';
import { formatMoney } from '@/utils/currency';

export default function DestinationDetailScreen() {
  const { destinationId } = useLocalSearchParams<{ destinationId: string }>();
  const { colors, radius, spacing, typography } = useTheme();
  const scenario = useAppStore((s) => s.scenario);
  const savedIds = useAppStore((s) => s.savedDestinationIds);
  const toggleSave = useAppStore((s) => s.toggleSaveDestination);
  const resetDraft = useAppStore((s) => s.resetDraft);

  const { data: destination, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['destination', destinationId, scenario],
    queryFn: () => exploreRepository.getDestination(destinationId ?? '', scenario),
    enabled: Boolean(destinationId),
  });

  if (isLoading) {
    return (
      <Screen header={<Header title="Destination" showBack />}>
        <SkeletonCard height={220} />
        <SkeletonCard height={120} />
      </Screen>
    );
  }

  if (isError) {
    return (
      <Screen header={<Header title="Destination" showBack />}>
        <ErrorState
          message={error instanceof Error ? error.message : 'Unable to load destination.'}
          onRetry={() => refetch()}
        />
      </Screen>
    );
  }

  if (!destination) {
    return (
      <Screen header={<Header title="Destination" showBack />}>
        <EmptyState
          icon="compass-outline"
          title="Destination not found"
          message="This sample destination link could not be matched locally."
          actionLabel="Back to Explore"
          onAction={() => router.replace('/(tabs)/explore')}
        />
      </Screen>
    );
  }

  const isSaved = savedIds.includes(destination.id);

  return (
    <Screen
      header={
        <Header
          title={destination.name}
          subtitle={`${destination.region}, ${destination.country}`}
          showBack
          rightAction={
            <IconButton
              icon={isSaved ? 'bookmark' : 'bookmark-outline'}
              color={isSaved ? colors.primary : colors.text}
              accessibilityLabel={isSaved ? 'Remove bookmark' : 'Save destination'}
              onPress={() => toggleSave(destination.id)}
            />
          }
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
            label={`Plan a trip to ${destination.name}`}
            fullWidth
            iconRight="arrow-forward"
            onPress={() => {
              resetDraft({
                destination: destination.name,
                destinationId: destination.id,
                timezone: destination.timezone,
              });
              router.push('/planner/requirements');
            }}
          />
        </View>
      }
    >
      <RemoteImage
        uri={destination.imageUrl}
        height={220}
        borderRadius={radius.card}
        fallbackLabel="No photo available for this sample destination"
      />

      <View style={{ gap: spacing.sm }}>
        <Text style={[typography.title, { color: colors.text }]}>{destination.name}</Text>
        <Text style={[typography.body, { color: colors.textSecondary }]}>
          {destination.tagline}
        </Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          {destination.interests.map((tag) => (
            <Badge key={tag} label={tag} tone="primary" />
          ))}
        </View>
      </View>

      {destination.overview && (
        <Card>
          <Text style={[typography.bodyStrong, { color: colors.text }]}>Overview</Text>
          <Text style={[typography.secondary, { color: colors.textSecondary }]}>
            {destination.overview}
          </Text>
        </Card>
      )}

      {(destination.bestSeason || destination.dailyBudgetMinor !== undefined) && (
        <Card variant="muted">
          {destination.bestSeason && (
            <Text style={[typography.secondary, { color: colors.textSecondary }]}>
              Best season: {destination.bestSeason}
            </Text>
          )}
          {destination.dailyBudgetMinor !== undefined && (
            <Text style={[typography.secondary, { color: colors.textSecondary }]}>
              Illustrative daily spend: ~
              {formatMoney(destination.dailyBudgetMinor, destination.currency, { showDecimals: false })}
            </Text>
          )}
          <Text style={[typography.caption, { color: colors.textMuted }]}>
            Timezone: {destination.timezone} · Sample info only
          </Text>
        </Card>
      )}

      <View style={{ gap: spacing.sm }}>
        <Text style={[typography.heading, { color: colors.text }]}>Sample attractions</Text>
        {destination.samplePlaces.map((place) => (
          <PlaceCard
            key={place.id}
            place={place}
            onPress={() => router.push(`/places/${place.id}`)}
          />
        ))}
      </View>
    </Screen>
  );
}
