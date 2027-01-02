import React from 'react';
import { Text, View } from 'react-native';
import { Header, Screen } from '@/components/layout/Screen';
import { Card } from '@/components/ui';
import { useAppStore } from '@/stores/useAppStore';
import { useTheme, type ThemeMode } from '@/theme';

const OPTIONS: { mode: ThemeMode; title: string; desc: string }[] = [
  { mode: 'system', title: 'Match system', desc: 'Follows your device light/dark appearance automatically' },
  { mode: 'light', title: 'Light mode', desc: 'Warm nature-inspired daylight canvas with pine accents' },
  { mode: 'dark', title: 'Dark mode', desc: 'Low-glare forest surface palette for evening reading' },
];

export default function AppearanceScreen() {
  const { colors, spacing, typography } = useTheme();
  const themeMode = useAppStore((s) => s.themeMode);
  const setThemeMode = useAppStore((s) => s.setThemeMode);

  return (
    <Screen header={<Header title="Appearance" showBack />}>
      <View style={{ gap: spacing.md }}>
        {OPTIONS.map((opt) => {
          const selected = themeMode === opt.mode;
          return (
            <Card
              key={opt.mode}
              variant={selected ? 'accent' : 'surface'}
              style={selected ? { borderColor: colors.primary, borderWidth: 1.5 } : undefined}
              onPress={() => void setThemeMode(opt.mode)}
            >
              <Text style={[typography.bodyStrong, { color: colors.text }]}>{opt.title}</Text>
              <Text style={[typography.secondary, { color: colors.textMuted }]}>{opt.desc}</Text>
            </Card>
          );
        })}
      </View>
    </Screen>
  );
}
