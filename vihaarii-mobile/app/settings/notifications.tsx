import React from 'react';
import { Switch, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Header, Screen } from '@/components/layout/Screen';
import { EmptyState } from '@/components/feedback/StateViews';
import { Badge, Button, Card } from '@/components/ui';
import { useAppStore } from '@/stores/useAppStore';
import { useTheme } from '@/theme';

export default function NotificationsScreen() {
  const { colors, spacing, typography } = useTheme();
  const reminders = useAppStore((s) => s.reminders);
  const toggleEnabled = useAppStore((s) => s.toggleReminderEnabled);
  const markRead = useAppStore((s) => s.markReminderRead);
  const deleteReminder = useAppStore((s) => s.deleteReminder);

  return (
    <Screen header={<Header title="Notifications & reminders" showBack />}>
      {reminders.length === 0 ? (
        <EmptyState
          icon="notifications-off-outline"
          title="No reminders scheduled"
          message="Open any activity inside a trip to set a local reminder in the trip's timezone."
          actionLabel="Go to My Trips"
          onAction={() => router.replace('/(tabs)/trips')}
        />
      ) : (
        <View style={{ gap: spacing.md }}>
          {reminders.map((rem) => (
            <Card key={rem.id}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <View style={{ flex: 1, gap: 2 }}>
                  <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
                    {!rem.read && <Badge label="Unread" tone="primary" />}
                    <Badge label={rem.timezone} tone="neutral" />
                  </View>
                  <Text style={[typography.bodyStrong, { color: colors.text }]}>
                    {rem.activityTitle}
                  </Text>
                  <Text style={[typography.caption, { color: colors.textMuted }]}>
                    {rem.tripTitle} · {rem.dateLocal} at {rem.timeLocal}
                  </Text>
                </View>
                <Switch
                  value={rem.enabled}
                  onValueChange={() => void toggleEnabled(rem.id)}
                />
              </View>
              <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
                <Button
                  label="Open trip"
                  variant="secondary"
                  onPress={async () => {
                    await markRead(rem.id);
                    router.push(`/trips/${rem.tripId}`);
                  }}
                />
                {!rem.read && (
                  <Button label="Mark read" variant="ghost" onPress={() => void markRead(rem.id)} />
                )}
                <Button label="Remove" variant="ghost" onPress={() => void deleteReminder(rem.id)} />
              </View>
            </Card>
          ))}
        </View>
      )}
    </Screen>
  );
}
