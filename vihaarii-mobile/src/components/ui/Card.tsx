import React from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/theme';

export function Card({
  children,
  variant = 'surface',
  onPress,
  style,
  accessibilityLabel,
  testID,
}: {
  children: React.ReactNode;
  variant?: 'surface' | 'muted' | 'outlined' | 'accent';
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
  testID?: string;
}) {
  const { colors, radius, shadows, spacing } = useTheme();
  const bg =
    variant === 'muted'
      ? colors.surfaceMuted
      : variant === 'accent'
      ? colors.primarySoft
      : colors.surface;
  const borderColor = variant === 'outlined' ? colors.borderStrong : colors.border;

  const cardStyle: StyleProp<ViewStyle> = [
    styles.card,
    {
      backgroundColor: bg,
      borderRadius: radius.card,
      borderColor,
      padding: spacing.lg,
    },
    variant === 'surface' ? shadows.card : undefined,
    style,
  ];

  if (onPress) {
    return (
      <Pressable
        testID={testID}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        onPress={onPress}
        style={({ pressed }) => [cardStyle, pressed && { opacity: 0.92 }]}
      >
        {children}
      </Pressable>
    );
  }
  return (
    <View testID={testID} style={cardStyle}>
      {children}
    </View>
  );
}

export function Chip({
  label,
  selected = false,
  disabled = false,
  icon,
  onPress,
  accessibilityLabel,
}: {
  label: string;
  selected?: boolean;
  disabled?: boolean;
  icon?: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
  accessibilityLabel?: string;
}) {
  const { colors, radius, spacing, typography } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ selected, disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        {
          borderRadius: radius.pill,
          paddingHorizontal: spacing.md,
          paddingVertical: spacing.sm,
          backgroundColor: selected
            ? colors.primary
            : pressed
            ? colors.surfaceMuted
            : colors.surface,
          borderColor: selected ? colors.primary : colors.borderStrong,
          opacity: disabled ? 0.5 : 1,
        },
      ]}
    >
      {icon && (
        <Ionicons
          name={icon}
          size={15}
          color={selected ? colors.primaryText : colors.textSecondary}
        />
      )}
      <Text
        style={[
          typography.secondaryStrong,
          { color: selected ? colors.primaryText : colors.textSecondary },
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

export type BadgeTone = 'neutral' | 'primary' | 'success' | 'warning' | 'danger' | 'info';

export function Badge({
  label,
  tone = 'neutral',
  icon,
}: {
  label: string;
  tone?: BadgeTone;
  icon?: keyof typeof Ionicons.glyphMap;
}) {
  const { colors, radius, typography } = useTheme();
  const palette = {
    neutral: { bg: colors.surfaceMuted, fg: colors.textSecondary },
    primary: { bg: colors.primarySoft, fg: colors.primary },
    success: { bg: colors.successSoft, fg: colors.success },
    warning: { bg: colors.warningSoft, fg: colors.warning },
    danger: { bg: colors.dangerSoft, fg: colors.danger },
    info: { bg: colors.infoSoft, fg: colors.info },
  }[tone];

  return (
    <View style={[styles.badge, { backgroundColor: palette.bg, borderRadius: radius.pill }]}>
      {icon && <Ionicons name={icon} size={12} color={palette.fg} />}
      <Text style={[typography.caption, { color: palette.fg }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    gap: 8,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    minHeight: 40,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    alignSelf: 'flex-start',
  },
});
