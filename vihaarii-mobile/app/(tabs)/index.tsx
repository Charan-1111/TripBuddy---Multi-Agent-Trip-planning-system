import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Screen } from '@/components/layout/Screen';
import { DemoBanner, EmptyState, OfflineBanner } from '@/components/feedback/StateViews';
import { DestinationCard, TripCard } from '@/components/travel/TravelCards';
import { Badge, Button, Card, IconButton } from '@/components/ui';
import { DESTINATIONS } from '@/fixtures/data';
import { IS_DEMO_MODE_ENABLED } from '@/repositories/mock';
import { useAppStore } from '@/stores/useAppStore';
import { useTheme } from '@/theme';

export default function HomeScreen() {
  const { colors, spacing, typography } = useTheme();
  const session = useAppStore((s) => s.session);
  const trips = useAppStore((s) => s.trips);
  const snapshots = useAppStore((s) => s.snapshots);
  const draft = useAppStore((s) => s.draft);
  const reminders = useAppStore((s) => s.reminders);
  const offlinePreview = useAppStore((s) => s.offlinePreview);

  const activeTrip = trips.find((t) => t.status === 'active') ?? trips.find((t) => t.status === 'upcoming');
  const unreadCount = reminders.filter((r) => !r.read).length;
  const hasActiveDraft = draft.messages.length > 1 || draft.status === 'results';

  const firstName = session?.name?.split(' ')[0] ?? 'Traveler';

  return (
    <Screen>
      <View style={styles.topRow}>
        <View style={{ flex: 1 }}>
          <Text style={[typography.caption, { color: colors.textMuted }]}>
            Welcome back
          </Text>
          <Text style={[typography.hero, { color: colors.text }]}>
            Hi, {firstName}
          </Text>
        </View>
        <View style={{ position: 'relative' }}>
          <IconButton
            icon="notifications-outline"
            accessibilityLabel={`Notifications${unreadCount ? `, ${unreadCount} unread` : ''}`}
            backgroundColor={colors.surface}
            onPress={() => router.push('/settings/notifications')}
          />
          {unreadCount > 0 && (
            <View style={[styles.dotBadge, { backgroundColor: colors.accent }]}>
              <Text style={styles.dotBadgeText}>{unreadCount}</Text>
            </View>
          )}
        </View>
      </View>

      {offlinePreview && <OfflineBanner />}
      {IS_DEMO_MODE_ENABLED && (
        <DemoBanner label="Preview mode: itineraries, flights, and stays use sample demo data." />
      )}

      {activeTrip ? (
        <View style={{ gap: spacing.sm }}>
          <View style={styles.sectionHeader}>
            <Text style={[typography.heading, { color: colors.text }]}>
              {activeTrip.status === 'active' ? 'Current trip' : 'Next trip'}
            </Text>
            <Button
              label="Trip Mode"
              variant="secondary"
              iconLeft="navigate-outline"
              onPress={() => router.push(`/trips/${activeTrip.id}/active`)}
            />
          </View>
          <TripCard
            trip={activeTrip}
            downloaded={Boolean(snapshots[activeTrip.id])}
            actionLabel="Open itinerary"
            onPress={() => router.push(`/trips/${activeTrip.id}`)}
          />
        </View>
      ) : (
        <EmptyState
          icon="airplane-outline"
          title="No upcoming trips yet"
          message="Start a quick planning chat and build your first day-by-day itinerary."
          actionLabel="Plan a trip"
          onAction={() => router.push('/(tabs)/plan')}
        />
      )}

      <Card variant="accent" style={{ gap: spacing.md }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Ionicons name="sparkles" size={22} color={colors.primary} />
          <Text style={[typography.heading, { color: colors.text, flex: 1 }]}>
            Where to next?
          </Text>
        </View>
        <Text style={[typography.secondary, { color: colors.textSecondary }]}>
          Describe your ideal days, budget, and pace. Edit every requirement before generating options.
        </Text>
        <Button
          label="Start planning"
          iconRight="arrow-forward"
          fullWidth
          onPress={() => router.push('/(tabs)/plan')}
        />
      </Card>

      {hasActiveDraft && (
        <Card
          onPress={() =>
            router.push(
              draft.status === 'results' ? '/planner/results' : '/(tabs)/plan'
            )
          }
          accessibilityLabel="Resume planning draft"
        >
          <View style={styles.sectionHeader}>
            <View style={{ flex: 1, gap: 2 }}>
              <Badge label="Draft in progress" tone="warning" />
              <Text style={[typography.bodyStrong, { color: colors.text }]}>
                {draft.requirements.destination}
              </Text>
              <Text style={[typography.caption, { color: colors.textMuted }]}>
                {draft.requirements.adults + draft.requirements.children} travelers · {draft.status}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
          </View>
        </Card>
      )}

      <View style={{ gap: spacing.sm }}>
        <View style={styles.sectionHeader}>
          <Text style={[typography.heading, { color: colors.text }]}>
            Featured destinations
          </Text>
          <Button
            label="Explore all"
            variant="ghost"
            onPress={() => router.push('/(tabs)/explore')}
          />
        </View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: spacing.md, paddingRight: spacing.lg }}
        >
          {DESTINATIONS.filter((d) => d.featured).map((dest) => (
            <DestinationCard
              key={dest.id}
              destination={dest}
              compact
              onPress={() => router.push(`/destinations/${dest.id}`)}
            />
          ))}
        </ScrollView>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  dotBadge: {
    position: 'absolute',
    top: 6,
    right: 6,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  dotBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
  },
});
