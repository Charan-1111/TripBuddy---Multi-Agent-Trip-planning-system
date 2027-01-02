import React, { useMemo, useState } from 'react';
import { ScrollView, Switch, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Header, Screen } from '@/components/layout/Screen';
import { EmptyState, FreshnessLabel, OfflineBanner } from '@/components/feedback/StateViews';
import { ActivityCard, RemoteImage } from '@/components/travel/TravelCards';
import { Badge, Button, Card, Chip, IconButton, SheetModal } from '@/components/ui';
import { buildShareSummary, shareTripSummary } from '@/native';
import { useAppStore } from '@/stores/useAppStore';
import { useTheme } from '@/theme';
import { formatMoney } from '@/utils/currency';
import {
  findDayConflicts,
  formatCalendarDate,
  formatDateRange,
  formatRelativeSavedTime,
} from '@/utils/dates';

export default function TripDetailScreen() {
  const { tripId } = useLocalSearchParams<{ tripId: string }>();
  const { colors, radius, spacing, typography } = useTheme();
  const trips = useAppStore((s) => s.trips);
  const snapshots = useAppStore((s) => s.snapshots);
  const offlinePreview = useAppStore((s) => s.offlinePreview);
  const downloadSnapshot = useAppStore((s) => s.downloadTripSnapshot);
  const toggleComplete = useAppStore((s) => s.toggleActivityComplete);
  const moveActivity = useAppStore((s) => s.moveActivity);

  const snapshot = tripId ? snapshots[tripId] : undefined;
  const liveTrip = trips.find((t) => t.id === tripId);
  const trip = offlinePreview && snapshot ? snapshot.trip : liveTrip ?? snapshot?.trip;

  const [selectedDayId, setSelectedDayId] = useState<string | undefined>(trip?.days[0]?.id);
  const [downloading, setDownloading] = useState(false);
  const [statusNote, setStatusNote] = useState<string | null>(null);
  const [shareOpen, setShareOpen] = useState(false);
  const [includePrivate, setIncludePrivate] = useState(false);

  const activeDay = useMemo(() => {
    if (!trip || trip.days.length === 0) return undefined;
    return trip.days.find((d) => d.id === selectedDayId) ?? trip.days[0];
  }, [trip, selectedDayId]);

  if (!trip) {
    return (
      <Screen header={<Header title="Trip" showBack />}>
        <EmptyState
          icon="briefcase-outline"
          title="Trip not found"
          message="This itinerary is no longer saved on this device or the link is invalid."
          actionLabel="Go to My Trips"
          onAction={() => router.replace('/(tabs)/trips')}
        />
      </Screen>
    );
  }

  const conflicts = activeDay ? findDayConflicts(activeDay.activities) : [];
  const conflictIds = new Set(conflicts.flatMap((c) => [c.firstId, c.secondId]));

  const handleDownload = async () => {
    setDownloading(true);
    setStatusNote(null);
    try {
      await downloadSnapshot(trip.id);
      setStatusNote('Downloaded read-only snapshot for offline access.');
    } catch (err) {
      setStatusNote(err instanceof Error ? err.message : 'Download failed.');
    } finally {
      setDownloading(false);
    }
  };

  const handleShare = async () => {
    const result = await shareTripSummary(trip, includePrivate);
    setShareOpen(false);
    if (result === 'shared') setStatusNote('Summary shared via system share sheet.');
    else if (result === 'dismissed') setStatusNote('Share canceled — nothing was sent.');
    else setStatusNote('Unable to open native share sheet on this device.');
  };

  return (
    <Screen
      header={
        <Header
          title={trip.title}
          subtitle={`${formatDateRange(trip.startDate, trip.endDate)} · rev ${trip.revision}`}
          showBack
          rightAction={
            <View style={{ flexDirection: 'row' }}>
              <IconButton
                icon="share-outline"
                accessibilityLabel="Share itinerary summary"
                onPress={() => setShareOpen(true)}
              />
              <IconButton
                icon="create-outline"
                accessibilityLabel="Edit trip details"
                onPress={() => router.push(`/trips/${trip.id}/edit`)}
              />
            </View>
          }
        />
      }
    >
      {(offlinePreview || !liveTrip) && (
        <OfflineBanner
          savedLabel={snapshot ? formatRelativeSavedTime(snapshot.savedAt) : undefined}
        />
      )}

      <RemoteImage uri={trip.coverImageUrl} height={170} borderRadius={radius.card} />

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
        <Badge label={trip.status} tone={trip.status === 'active' ? 'success' : 'primary'} />
        <Badge
          label={`${trip.adults + trip.children} travelers`}
          tone="neutral"
          icon="people-outline"
        />
        <Badge
          label={`Budget ${formatMoney(trip.totalBudgetMinor, trip.currency, { showDecimals: false })}`}
          tone="info"
        />
        {snapshot && (
          <Badge label="Offline ready" tone="success" icon="cloud-done-outline" />
        )}
      </View>

      <FreshnessLabel
        label={`${formatRelativeSavedTime(snapshot?.savedAt ?? trip.savedAt)} · ${trip.timezone}`}
      />

      {statusNote && (
        <Card variant="accent">
          <Text style={[typography.secondary, { color: colors.text }]}>{statusNote}</Text>
        </Card>
      )}

      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Button
          label="Open Trip Mode"
          iconLeft="navigate-outline"
          style={{ flex: 1 }}
          onPress={() => router.push(`/trips/${trip.id}/active`)}
        />
        <Button
          label={snapshot ? 'Update copy' : 'Download'}
          variant="outline"
          loading={downloading}
          iconLeft="cloud-download-outline"
          onPress={handleDownload}
        />
      </View>

      <View style={{ gap: spacing.sm }}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {trip.days.map((day) => (
            <Chip
              key={day.id}
              label={`Day ${day.dayNumber} · ${formatCalendarDate(day.dateLocal)}`}
              selected={activeDay?.id === day.id}
              onPress={() => setSelectedDayId(day.id)}
            />
          ))}
        </ScrollView>

        {activeDay && (
          <View style={{ gap: spacing.sm }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={[typography.heading, { color: colors.text, flex: 1 }]}>
                {activeDay.title}
              </Text>
              <Button
                label="Open day"
                variant="ghost"
                onPress={() => router.push(`/trips/${trip.id}/day/${activeDay.id}`)}
              />
            </View>

            {conflicts.length > 0 && (
              <Card style={{ borderColor: colors.warning, borderWidth: 1.5 }}>
                <Badge label={`${conflicts.length} schedule conflict`} tone="warning" icon="alert-circle-outline" />
                {conflicts.map((c) => (
                  <Text key={`${c.firstId}-${c.secondId}`} style={[typography.caption, { color: colors.textSecondary }]}>
                    {c.message}
                  </Text>
                ))}
              </Card>
            )}

            {activeDay.activities.length === 0 ? (
              <EmptyState
                icon="sunny-outline"
                title="Open flexible day"
                message="Add a café stop, museum, or buffer note whenever you’re ready."
                actionLabel="Manage day"
                onAction={() => router.push(`/trips/${trip.id}/day/${activeDay.id}`)}
              />
            ) : (
              activeDay.activities.map((activity, idx) => (
                <ActivityCard
                  key={activity.id}
                  activity={activity}
                  hasConflict={conflictIds.has(activity.id)}
                  onPress={() =>
                    router.push(
                      `/trips/${trip.id}/activity/${activity.id}?dayId=${activeDay.id}`
                    )
                  }
                  onToggleComplete={
                    liveTrip
                      ? () => toggleComplete(trip.id, activeDay.id, activity.id)
                      : undefined
                  }
                  onMoveUp={
                    liveTrip && idx > 0
                      ? () => moveActivity(trip.id, activeDay.id, activity.id, 'up')
                      : undefined
                  }
                  onMoveDown={
                    liveTrip && idx < activeDay.activities.length - 1
                      ? () => moveActivity(trip.id, activeDay.id, activity.id, 'down')
                      : undefined
                  }
                />
              ))
            )}
          </View>
        )}
      </View>

      <SheetModal visible={shareOpen} title="Share itinerary summary" onClose={() => setShareOpen(false)}>
        <Text style={[typography.caption, { color: colors.textMuted }]}>
          Preview what will be exported. Private notes are excluded by default.
        </Text>
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            paddingVertical: 6,
          }}
        >
          <Text style={[typography.secondaryStrong, { color: colors.text }]}>
            Include private notes
          </Text>
          <Switch value={includePrivate} onValueChange={setIncludePrivate} />
        </View>
        <ScrollView style={{ maxHeight: 220 }}>
          <Card variant="muted">
            <Text style={[typography.caption, { color: colors.textSecondary }]}>
              {buildShareSummary(trip, includePrivate)}
            </Text>
          </Card>
        </ScrollView>
        <Button label="Share summary" fullWidth iconLeft="share-outline" onPress={handleShare} />
      </SheetModal>
    </Screen>
  );
}
