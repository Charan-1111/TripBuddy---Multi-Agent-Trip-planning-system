import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { Header, Screen } from '@/components/layout/Screen';
import {
  DemoBanner,
  EmptyState,
  ErrorState,
  FreshnessLabel,
  OfflineBanner,
  PermissionPanel,
  SkeletonCard,
} from '@/components/feedback/StateViews';
import { Badge, BudgetBar, Button, Card, Chip, MoneyInput, TextField } from '@/components/ui';
import { computeSuggestedAllocation } from '@/utils/currency';
import { useTheme } from '@/theme';

export default function ComponentGalleryScreen() {
  const { colors, spacing, typography } = useTheme();
  const [text, setText] = useState('');
  const [money, setMoney] = useState('120000');
  const [selectedChip, setSelectedChip] = useState(true);

  return (
    <Screen header={<Header title="Component gallery" subtitle="Dev-only light/dark verification" showBack />}>
      <DemoBanner label="Verify contrast, touch targets (>=48dp), and dynamic text scaling here." />

      <Card>
        <Text style={[typography.heading, { color: colors.text }]}>Buttons</Text>
        <Button label="Primary action" onPress={() => undefined} fullWidth />
        <Button label="Secondary action" variant="secondary" onPress={() => undefined} fullWidth />
        <Button label="Outline action" variant="outline" onPress={() => undefined} fullWidth />
        <Button label="Destructive action" variant="destructive" onPress={() => undefined} fullWidth />
        <Button label="Loading state" loading onPress={() => undefined} fullWidth />
        <Button label="Disabled state" disabled onPress={() => undefined} fullWidth />
      </Card>

      <Card>
        <Text style={[typography.heading, { color: colors.text }]}>Inputs</Text>
        <TextField label="Standard input" value={text} onChangeText={setText} clearable hint="Optional hint" />
        <TextField label="Error state" value="bad@" onChangeText={() => undefined} error="Enter a valid email" />
        <TextField label="Password field" value="secret123" onChangeText={() => undefined} isPassword />
        <MoneyInput label="Budget input" currency="INR" valueText={money} onChangeText={setMoney} />
      </Card>

      <Card>
        <Text style={[typography.heading, { color: colors.text }]}>Chips & Badges</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          <Chip label="Selected chip" selected={selectedChip} onPress={() => setSelectedChip((v) => !v)} />
          <Chip label="Disabled chip" disabled onPress={() => undefined} />
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          <Badge label="Primary" tone="primary" />
          <Badge label="Success" tone="success" icon="checkmark-circle" />
          <Badge label="Warning" tone="warning" icon="alert-circle" />
          <Badge label="Danger" tone="danger" />
          <Badge label="Info" tone="info" />
        </View>
      </Card>

      <Card>
        <Text style={[typography.heading, { color: colors.text }]}>Budget bar</Text>
        <BudgetBar
          totalMinor={18000000}
          allocation={computeSuggestedAllocation(18000000)}
          currency="INR"
          travelers={2}
        />
      </Card>

      <View style={{ gap: spacing.sm }}>
        <OfflineBanner savedLabel="Saved 5m ago" />
        <FreshnessLabel label="Updated just now" />
        <SkeletonCard height={64} />
        <PermissionPanel
          icon="locate-outline"
          title="Location permission"
          message="Explained before the OS prompt."
          primaryLabel="Allow"
          onRequest={() => undefined}
        />
        <EmptyState title="Empty state" message="Clear next step for the traveler." />
        <ErrorState message="Retryable error feedback." onRetry={() => undefined} />
      </View>
    </Screen>
  );
}
