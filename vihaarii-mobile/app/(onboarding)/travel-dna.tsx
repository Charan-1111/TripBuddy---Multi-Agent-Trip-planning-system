import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Header, Screen } from '@/components/layout/Screen';
import { Button, Card, Chip } from '@/components/ui';
import type { BudgetStyle, InterestCategory, TripPace } from '@/models';
import { useAppStore } from '@/stores/useAppStore';
import { useTheme } from '@/theme';

const INTERESTS: { key: InterestCategory; label: string }[] = [
  { key: 'culture', label: 'Culture' },
  { key: 'food', label: 'Food & cafes' },
  { key: 'nature', label: 'Nature' },
  { key: 'history', label: 'History' },
  { key: 'city', label: 'City life' },
  { key: 'wellness', label: 'Wellness' },
  { key: 'adventure', label: 'Adventure' },
  { key: 'shopping', label: 'Local craft' },
];

const PACES: { key: TripPace; label: string; desc: string }[] = [
  { key: 'relaxed', label: 'Relaxed', desc: '1–2 key stops a day with generous buffers' },
  { key: 'balanced', label: 'Balanced', desc: 'Mix of iconic highlights and slow meals' },
  { key: 'packed', label: 'Packed', desc: 'Full days to cover as much ground as possible' },
];

const BUDGETS: { key: BudgetStyle; label: string; desc: string }[] = [
  { key: 'shoestring', label: 'Shoestring', desc: 'Transit, street eats, guesthouses' },
  { key: 'moderate', label: 'Moderate', desc: 'Well-located stays and selective splurges' },
  { key: 'comfort', label: 'Comfort', desc: 'Boutique hotels and flexible transfers' },
  { key: 'luxury', label: 'Luxury', desc: 'Flagship stays and curated experiences' },
];

const DIETARY = ['Vegetarian', 'Vegan', 'Gluten-free', 'Halal', 'Nut allergy'];
const ACCESSIBILITY = ['Step-free access', 'Minimal walking', 'Quiet spaces', 'Audio guides'];

export default function TravelDNAScreen() {
  const { colors, radius, spacing, typography } = useTheme();
  const existing = useAppStore((s) => s.travelDNA);
  const completeOnboarding = useAppStore((s) => s.completeOnboarding);
  const setTravelDNA = useAppStore((s) => s.setTravelDNA);

  const [step, setStep] = useState(0);
  const [interests, setInterests] = useState<InterestCategory[]>(existing?.interests ?? ['culture', 'food']);
  const [pace, setPace] = useState<TripPace>(existing?.pace ?? 'balanced');
  const [budgetStyle, setBudgetStyle] = useState<BudgetStyle>(existing?.budgetStyle ?? 'moderate');
  const [dietary, setDietary] = useState<string[]>(existing?.dietaryPreferences ?? []);
  const [accessibility, setAccessibility] = useState<string[]>(existing?.accessibilityNeeds ?? []);

  const toggleItem = <T extends string>(list: T[], item: T, setter: (next: T[]) => void) => {
    setter(list.includes(item) ? list.filter((x) => x !== item) : [...list, item]);
  };

  const persistDraft = async () => {
    await setTravelDNA({
      interests,
      pace,
      budgetStyle,
      dietaryPreferences: dietary,
      accessibilityNeeds: accessibility,
    });
  };

  const handleFinish = async () => {
    await completeOnboarding({
      interests,
      pace,
      budgetStyle,
      dietaryPreferences: dietary,
      accessibilityNeeds: accessibility,
      completedAt: new Date().toISOString(),
    });
    router.replace('/(tabs)');
  };

  const handleSkip = async () => {
    await completeOnboarding();
    router.replace('/(tabs)');
  };

  return (
    <Screen
      header={
        <Header
          title="Travel DNA"
          subtitle={`Step ${step + 1} of 3`}
          showBack={step > 0}
          onBack={() => setStep((s) => Math.max(0, s - 1))}
          rightAction={<Button label="Skip" variant="ghost" onPress={handleSkip} />}
        />
      }
      footer={
        <View
          style={[
            styles.footer,
            {
              backgroundColor: colors.surface,
              borderTopColor: colors.border,
              padding: spacing.lg,
            },
          ]}
        >
          {step < 2 ? (
            <Button
              label="Continue"
              fullWidth
              iconRight="arrow-forward"
              onPress={async () => {
                await persistDraft();
                setStep((s) => s + 1);
              }}
            />
          ) : (
            <Button label="Save Travel DNA" fullWidth onPress={handleFinish} />
          )}
        </View>
      }
    >
      <View style={[styles.progressTrack, { backgroundColor: colors.surfaceMuted, borderRadius: radius.pill }]}>
        <View
          style={{
            width: `${((step + 1) / 3) * 100}%`,
            height: '100%',
            backgroundColor: colors.primary,
            borderRadius: radius.pill,
          }}
        />
      </View>

      {step === 0 && (
        <View style={{ gap: spacing.md }}>
          <Text style={[typography.title, { color: colors.text }]}>
            What draws you to a place?
          </Text>
          <Text style={[typography.secondary, { color: colors.textMuted }]}>
            Choose as many interests as you like—you can always update them later.
          </Text>
          <View style={styles.chipGrid}>
            {INTERESTS.map((item) => (
              <Chip
                key={item.key}
                label={item.label}
                selected={interests.includes(item.key)}
                onPress={() => toggleItem(interests, item.key, setInterests)}
              />
            ))}
          </View>
        </View>
      )}

      {step === 1 && (
        <View style={{ gap: spacing.lg }}>
          <View style={{ gap: spacing.sm }}>
            <Text style={[typography.title, { color: colors.text }]}>Trip pace</Text>
            {PACES.map((p) => (
              <Card
                key={p.key}
                variant={pace === p.key ? 'accent' : 'surface'}
                style={pace === p.key ? { borderColor: colors.primary, borderWidth: 1.5 } : undefined}
                onPress={() => setPace(p.key)}
              >
                <Text style={[typography.bodyStrong, { color: colors.text }]}>{p.label}</Text>
                <Text style={[typography.secondary, { color: colors.textMuted }]}>{p.desc}</Text>
              </Card>
            ))}
          </View>

          <View style={{ gap: spacing.sm }}>
            <Text style={[typography.title, { color: colors.text }]}>Budget style</Text>
            {BUDGETS.map((b) => (
              <Card
                key={b.key}
                variant={budgetStyle === b.key ? 'accent' : 'surface'}
                style={budgetStyle === b.key ? { borderColor: colors.primary, borderWidth: 1.5 } : undefined}
                onPress={() => setBudgetStyle(b.key)}
              >
                <Text style={[typography.bodyStrong, { color: colors.text }]}>{b.label}</Text>
                <Text style={[typography.secondary, { color: colors.textMuted }]}>{b.desc}</Text>
              </Card>
            ))}
          </View>
        </View>
      )}

      {step === 2 && (
        <View style={{ gap: spacing.lg }}>
          <Text style={[typography.title, { color: colors.text }]}>
            Optional preferences
          </Text>
          <Text style={[typography.secondary, { color: colors.textMuted }]}>
            These are completely optional and stored only on your device in this preview.
          </Text>

          <View style={{ gap: spacing.sm }}>
            <Text style={[typography.bodyStrong, { color: colors.text }]}>Dietary</Text>
            <View style={styles.chipGrid}>
              {DIETARY.map((item) => (
                <Chip
                  key={item}
                  label={item}
                  selected={dietary.includes(item)}
                  onPress={() => toggleItem(dietary, item, setDietary)}
                />
              ))}
            </View>
          </View>

          <View style={{ gap: spacing.sm }}>
            <Text style={[typography.bodyStrong, { color: colors.text }]}>Accessibility</Text>
            <View style={styles.chipGrid}>
              {ACCESSIBILITY.map((item) => (
                <Chip
                  key={item}
                  label={item}
                  selected={accessibility.includes(item)}
                  onPress={() => toggleItem(accessibility, item, setAccessibility)}
                />
              ))}
            </View>
          </View>

          <Card variant="muted">
            <Text style={[typography.secondaryStrong, { color: colors.text }]}>Your summary</Text>
            <Text style={[typography.secondary, { color: colors.textSecondary }]}>
              Pace: {pace} · Budget: {budgetStyle}
            </Text>
            <Text style={[typography.caption, { color: colors.textMuted }]}>
              Interests: {interests.length ? interests.join(', ') : 'None selected'}
            </Text>
          </Card>
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  progressTrack: {
    height: 6,
    width: '100%',
    overflow: 'hidden',
  },
  chipGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  footer: {
    borderTopWidth: 1,
  },
});
