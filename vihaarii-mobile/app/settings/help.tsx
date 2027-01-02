import React from 'react';
import { Text } from 'react-native';
import { Header, Screen } from '@/components/layout/Screen';
import { Card } from '@/components/ui';
import { useTheme } from '@/theme';

const GLOSSARY = [
  { term: 'Travel DNA', desc: 'Optional travel style preferences (interests, pace, budget style, dietary & accessibility).' },
  { term: 'Trip Mode', desc: 'Focused on-trip screen prioritizing today, the next activity, completion toggles, and directions.' },
  { term: 'Offline Snapshot', desc: 'A read-only local SQLite copy of a trip saved for airplane mode or low-signal travel.' },
  { term: 'Demo Data', desc: 'Clearly labeled sample destinations, flights, stays, and itineraries used during frontend previews.' },
];

export default function HelpScreen() {
  const { colors, typography } = useTheme();
  return (
    <Screen header={<Header title="Help & glossary" showBack />}>
      <Text style={[typography.secondary, { color: colors.textMuted }]}>
        Shared terminology aligned with Vihaarii Web so planning feels familiar on every screen.
      </Text>
      {GLOSSARY.map((item) => (
        <Card key={item.term}>
          <Text style={[typography.bodyStrong, { color: colors.primary }]}>{item.term}</Text>
          <Text style={[typography.secondary, { color: colors.textSecondary }]}>{item.desc}</Text>
        </Card>
      ))}
    </Screen>
  );
}
