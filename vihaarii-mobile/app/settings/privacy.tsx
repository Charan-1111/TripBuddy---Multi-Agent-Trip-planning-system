import React, { useState } from 'react';
import { Text } from 'react-native';
import { router } from 'expo-router';
import { Header, Screen } from '@/components/layout/Screen';
import { Button, Card, ConfirmDialog } from '@/components/ui';
import { useAppStore } from '@/stores/useAppStore';
import { useTheme } from '@/theme';

export default function PrivacyScreen() {
  const { colors, typography } = useTheme();
  const signOutAndResetLocal = useAppStore((s) => s.signOutAndResetLocal);
  const clearAllSnapshots = useAppStore((s) => s.clearAllSnapshots);
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <Screen header={<Header title="Privacy & local data" showBack />}>
      <Card>
        <Text style={[typography.bodyStrong, { color: colors.text }]}>
          Local-first demo boundary
        </Text>
        <Text style={[typography.secondary, { color: colors.textSecondary }]}>
          This build performs no live account authentication, no background location tracking, no payment processing, and no server uploads. Passwords are never saved to fixtures or logs.
        </Text>
      </Card>

      <Card variant="muted">
        <Text style={[typography.bodyStrong, { color: colors.text }]}>
          Permissions used
        </Text>
        <Text style={[typography.secondary, { color: colors.textSecondary }]}>
          • Foreground location: requested only when you tap to discover nearby places.
        </Text>
        <Text style={[typography.secondary, { color: colors.textSecondary }]}>
          • Local notifications: requested only when you enable an activity reminder.
        </Text>
      </Card>

      <Button
        label="Delete offline trip copies"
        variant="outline"
        fullWidth
        onPress={() => void clearAllSnapshots()}
      />
      <Button
        label="Reset all local demo data"
        variant="destructive"
        fullWidth
        onPress={() => setConfirmReset(true)}
      />

      <ConfirmDialog
        visible={confirmReset}
        title="Reset local demo data?"
        message="This clears your local demo session, Travel DNA, reminders, and offline snapshots. It does not delete any remote server account."
        confirmLabel="Reset data"
        destructive
        onCancel={() => setConfirmReset(false)}
        onConfirm={async () => {
          setConfirmReset(false);
          await signOutAndResetLocal();
          router.replace('/(auth)/welcome');
        }}
      />
    </Screen>
  );
}
