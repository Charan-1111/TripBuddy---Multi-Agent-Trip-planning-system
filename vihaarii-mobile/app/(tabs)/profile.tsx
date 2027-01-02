import React, { useState } from 'react';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Header, Screen } from '@/components/layout/Screen';
import { DemoBanner } from '@/components/feedback/StateViews';
import { Badge, Button, Card, Chip, ConfirmDialog } from '@/components/ui';
import type { DemoScenario } from '@/models';
import { IS_DEMO_MODE_ENABLED } from '@/repositories/mock';
import { useAppStore } from '@/stores/useAppStore';
import { useTheme } from '@/theme';

const SCENARIOS: DemoScenario[] = ['success', 'slow', 'empty', 'partial', 'failure'];

function SettingsRow({
  icon,
  title,
  subtitle,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle?: string;
  onPress: () => void;
}) {
  const { colors, typography } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.settingsRow,
        { backgroundColor: pressed ? colors.surfaceMuted : 'transparent' },
      ]}
    >
      <View style={[styles.rowIcon, { backgroundColor: colors.primarySoft }]}>
        <Ionicons name={icon} size={18} color={colors.primary} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[typography.bodyStrong, { color: colors.text }]}>{title}</Text>
        {subtitle && (
          <Text style={[typography.caption, { color: colors.textMuted }]}>{subtitle}</Text>
        )}
      </View>
      <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
    </Pressable>
  );
}

export default function ProfileScreen() {
  const { colors, spacing, typography } = useTheme();
  const session = useAppStore((s) => s.session);
  const travelDNA = useAppStore((s) => s.travelDNA);
  const themeMode = useAppStore((s) => s.themeMode);
  const scenario = useAppStore((s) => s.scenario);
  const snapshots = useAppStore((s) => s.snapshots);
  const reminders = useAppStore((s) => s.reminders);
  const offlinePreview = useAppStore((s) => s.offlinePreview);

  const setScenario = useAppStore((s) => s.setScenario);
  const setOfflinePreview = useAppStore((s) => s.setOfflinePreview);
  const signOutAndResetLocal = useAppStore((s) => s.signOutAndResetLocal);

  const [confirmSignOut, setConfirmSignOut] = useState(false);

  return (
    <Screen header={<Header title="Profile" />}>
      <Card>
        <View style={styles.profileHead}>
          <View style={[styles.avatar, { backgroundColor: colors.primary }]}>
            <Text style={[typography.heading, { color: colors.primaryText }]}>
              {(session?.name ?? 'V').slice(0, 1).toUpperCase()}
            </Text>
          </View>
          <View style={{ flex: 1, gap: 3 }}>
            <Text style={[typography.heading, { color: colors.text }]}>
              {session?.name ?? 'Demo Traveler'}
            </Text>
            <Text style={[typography.secondary, { color: colors.textMuted }]}>
              {session?.email ?? 'Not signed in'}
            </Text>
            <Badge label={session?.isDemo ? 'Local demo session' : 'Verified'} tone="info" />
          </View>
        </View>
      </Card>

      <Card style={{ padding: 8 }}>
        <SettingsRow
          icon="sparkles-outline"
          title="Travel DNA"
          subtitle={
            travelDNA
              ? `${travelDNA.pace} pace · ${travelDNA.budgetStyle} budget`
              : 'Set your travel style'
          }
          onPress={() => router.push('/(onboarding)/travel-dna')}
        />
        <SettingsRow
          icon="color-palette-outline"
          title="Appearance"
          subtitle={`Theme: ${themeMode}`}
          onPress={() => router.push('/settings/appearance')}
        />
        <SettingsRow
          icon="notifications-outline"
          title="Notifications & reminders"
          subtitle={`${reminders.length} local reminder${reminders.length === 1 ? '' : 's'}`}
          onPress={() => router.push('/settings/notifications')}
        />
        <SettingsRow
          icon="cloud-download-outline"
          title="Offline downloads"
          subtitle={`${Object.keys(snapshots).length} downloaded snapshot${Object.keys(snapshots).length === 1 ? '' : 's'}`}
          onPress={() => router.push('/settings/downloads')}
        />
        <SettingsRow
          icon="shield-checkmark-outline"
          title="Privacy & local data"
          onPress={() => router.push('/settings/privacy')}
        />
        <SettingsRow
          icon="help-circle-outline"
          title="Help & glossary"
          onPress={() => router.push('/settings/help')}
        />
      </Card>

      {IS_DEMO_MODE_ENABLED && (
        <Card variant="muted" style={{ gap: spacing.md }}>
          <DemoBanner label="Developer controls (hidden in production builds)" />
          <View style={{ gap: 6 }}>
            <Text style={[typography.secondaryStrong, { color: colors.text }]}>
              Mock repository scenario
            </Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {SCENARIOS.map((item) => (
                <Chip
                  key={item}
                  label={item}
                  selected={scenario === item}
                  onPress={() => void setScenario(item)}
                />
              ))}
            </View>
          </View>

          <View style={styles.switchRow}>
            <View style={{ flex: 1 }}>
              <Text style={[typography.secondaryStrong, { color: colors.text }]}>
                Simulate offline mode
              </Text>
              <Text style={[typography.caption, { color: colors.textMuted }]}>
                Shows offline banners and prioritizes snapshots
              </Text>
            </View>
            <Switch value={offlinePreview} onValueChange={setOfflinePreview} />
          </View>

          <Button
            label="Open component gallery"
            variant="outline"
            iconLeft="grid-outline"
            onPress={() => router.push('/settings/gallery')}
          />
        </Card>
      )}

      <Button
        label="Sign out & clear local demo data"
        variant="destructive"
        fullWidth
        iconLeft="log-out-outline"
        onPress={() => setConfirmSignOut(true)}
      />

      <ConfirmDialog
        visible={confirmSignOut}
        title="Sign out of demo session?"
        message="This clears your local demo profile, Travel DNA, reminders, and downloaded snapshots on this device."
        confirmLabel="Sign out"
        destructive
        onCancel={() => setConfirmSignOut(false)}
        onConfirm={async () => {
          setConfirmSignOut(false);
          await signOutAndResetLocal();
          router.replace('/(auth)/welcome');
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  profileHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  settingsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 10,
    paddingVertical: 12,
    borderRadius: 10,
    minHeight: 56,
  },
  rowIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
});
