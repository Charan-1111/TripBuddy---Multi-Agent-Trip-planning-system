import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Screen } from '@/components/layout/Screen';
import { DemoBanner } from '@/components/feedback/StateViews';
import { RemoteImage } from '@/components/travel/TravelCards';
import { Button } from '@/components/ui';
import { DEMO_ACCOUNT } from '@/fixtures/data';
import { IS_DEMO_MODE_ENABLED } from '@/repositories/mock';
import { useAppStore } from '@/stores/useAppStore';
import { useTheme } from '@/theme';

const HIGHLIGHTS = [
  { icon: 'sparkles-outline' as const, text: 'Plan trips conversationally and tweak every detail' },
  { icon: 'cloud-offline-outline' as const, text: 'Download read-only itineraries for offline access' },
  { icon: 'navigate-outline' as const, text: 'Switch into Trip Mode for today’s next activity' },
];

export default function WelcomeScreen() {
  const { colors, radius, spacing, typography } = useTheme();
  const setSession = useAppStore((s) => s.setSession);
  const onboardingDone = useAppStore((s) => s.onboardingDone);

  const handleDemoEntry = async () => {
    await setSession(DEMO_ACCOUNT);
    if (onboardingDone) {
      router.replace('/(tabs)');
    } else {
      router.replace('/(onboarding)/travel-dna');
    }
  };

  return (
    <Screen contentContainerStyle={{ justifyContent: 'space-between', gap: spacing.xl }}>
      <View style={{ gap: spacing.lg }}>
        <View style={styles.brandRow}>
          <View style={[styles.brandMark, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Ionicons name="compass" size={20} color={colors.accent} />
          </View>
          <Text style={[typography.heading, { color: colors.primary, letterSpacing: -0.6 }]}>
            vihaarii
          </Text>
        </View>

        <RemoteImage
          uri="https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?w=900&q=80"
          height={230}
          borderRadius={radius.sheet}
          fallbackIcon="earth-outline"
          fallbackLabel="Your next journey starts here"
        />

        <View style={{ gap: spacing.sm }}>
          <Text style={[typography.hero, { color: colors.text }]}>
            Calm, pocket-sized travel planning.
          </Text>
          <Text style={[typography.body, { color: colors.textSecondary }]}>
            Bring your Vihaarii itineraries everywhere—edit plans on the go, stay on budget, and view saved days even without signal.
          </Text>
        </View>

        <View style={{ gap: spacing.sm }}>
          {HIGHLIGHTS.map((item) => (
            <View key={item.text} style={styles.highlightRow}>
              <View style={[styles.highlightIcon, { backgroundColor: colors.primarySoft }]}>
                <Ionicons name={item.icon} size={18} color={colors.primary} />
              </View>
              <Text style={[typography.secondary, { color: colors.textSecondary, flex: 1 }]}>
                {item.text}
              </Text>
            </View>
          ))}
        </View>

        {IS_DEMO_MODE_ENABLED && (
          <DemoBanner label="Development preview: mock-first flows with clearly labeled sample travel data." />
        )}
      </View>

      <View style={{ gap: spacing.sm }}>
        <Button
          label="Create account"
          fullWidth
          onPress={() => router.push('/(auth)/register')}
        />
        <Button
          label="Sign in"
          variant="outline"
          fullWidth
          onPress={() => router.push('/(auth)/login')}
        />
        {IS_DEMO_MODE_ENABLED && (
          <Button
            label="Explore with demo account"
            variant="ghost"
            fullWidth
            iconRight="arrow-forward"
            onPress={handleDemoEntry}
          />
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  brandMark: {
    width: 34,
    height: 34,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  highlightRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  highlightIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
