import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { router } from 'expo-router';
import { Header, Screen } from '@/components/layout/Screen';
import { EmptyState, FreshnessLabel } from '@/components/feedback/StateViews';
import { Badge, Button, Card, ConfirmDialog } from '@/components/ui';
import { formatSnapshotSize } from '@/storage/offlineDb';
import { useAppStore } from '@/stores/useAppStore';
import { useTheme } from '@/theme';
import { formatRelativeSavedTime } from '@/utils/dates';

export default function DownloadsScreen() {
  const { colors, spacing, typography } = useTheme();
  const snapshots = useAppStore((s) => s.snapshots);
  const removeSnapshot = useAppStore((s) => s.removeTripSnapshot);
  const clearAll = useAppStore((s) => s.clearAllSnapshots);
  const [confirmClear, setConfirmClear] = useState(false);

  const list = Object.values(snapshots).sort((a, b) => b.savedAt - a.savedAt);
  const totalBytes = list.reduce((acc, s) => acc + s.sizeBytes, 0);

  return (
    <Screen
      header={
        <Header
          title="Offline downloads"
          subtitle={list.length ? `${formatSnapshotSize(totalBytes)} stored` : 'No offline copies'}
          showBack
          rightAction={
            list.length > 0 ? (
              <Button label="Clear all" variant="ghost" onPress={() => setConfirmClear(true)} />
            ) : undefined
          }
        />
      }
    >
      <Text style={[typography.secondary, { color: colors.textMuted }]}>
        Downloaded snapshots store read-only itineraries, addresses, local dates, and notes atomically in SQLite (AsyncStorage fallback on web). Removing a download keeps your trip in My Trips.
      </Text>

      {list.length === 0 ? (
        <EmptyState
          icon="cloud-download-outline"
          title="No downloaded itineraries"
          message="Open any trip and tap Download to view it offline without connectivity."
          actionLabel="Open My Trips"
          onAction={() => router.replace('/(tabs)/trips')}
        />
      ) : (
        <View style={{ gap: spacing.md }}>
          {list.map((snap) => (
            <Card key={snap.tripId}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <Text style={[typography.bodyStrong, { color: colors.text, flex: 1 }]}>
                  {snap.title}
                </Text>
                <Badge label={`rev ${snap.revision}`} tone="neutral" />
              </View>
              <Text style={[typography.caption, { color: colors.textMuted }]}>
                {snap.destination} · {formatSnapshotSize(snap.sizeBytes)}
              </Text>
              <FreshnessLabel label={formatRelativeSavedTime(snap.savedAt)} />
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <Button
                  label="Open offline"
                  variant="secondary"
                  onPress={() => router.push(`/trips/${snap.tripId}`)}
                />
                <Button
                  label="Remove copy"
                  variant="outline"
                  onPress={() => void removeSnapshot(snap.tripId)}
                />
              </View>
            </Card>
          ))}
        </View>
      )}

      <ConfirmDialog
        visible={confirmClear}
        title="Remove all offline copies?"
        message="This frees local snapshot storage without deleting your trips."
        confirmLabel="Remove all"
        destructive
        onCancel={() => setConfirmClear(false)}
        onConfirm={async () => {
          setConfirmClear(false);
          await clearAll();
        }}
      />
    </Screen>
  );
}
