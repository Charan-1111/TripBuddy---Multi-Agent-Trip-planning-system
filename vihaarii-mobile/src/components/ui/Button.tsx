import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/theme';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'destructive';

export interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  disabled?: boolean;
  loading?: boolean;
  fullWidth?: boolean;
  iconLeft?: keyof typeof Ionicons.glyphMap;
  iconRight?: keyof typeof Ionicons.glyphMap;
  accessibilityHint?: string;
  testID?: string;
  style?: StyleProp<ViewStyle>;
}

export function Button({
  label,
  onPress,
  variant = 'primary',
  disabled = false,
  loading = false,
  fullWidth = false,
  iconLeft,
  iconRight,
  accessibilityHint,
  testID,
  style,
}: ButtonProps) {
  const { colors, radius, spacing, typography, minTouchTarget } = useTheme();
  const isDisabled = disabled || loading;

  const getPalette = (pressed: boolean) => {
    switch (variant) {
      case 'secondary':
        return {
          bg: pressed ? colors.border : colors.primarySoft,
          fg: colors.primary,
          border: 'transparent',
        };
      case 'outline':
        return {
          bg: pressed ? colors.surfaceMuted : colors.surface,
          fg: colors.text,
          border: colors.borderStrong,
        };
      case 'ghost':
        return {
          bg: pressed ? colors.surfaceMuted : 'transparent',
          fg: colors.primary,
          border: 'transparent',
        };
      case 'destructive':
        return {
          bg: pressed ? '#8E1A11' : colors.danger,
          fg: '#FFFFFF',
          border: 'transparent',
        };
      case 'primary':
      default:
        return {
          bg: pressed ? colors.primaryPressed : colors.primary,
          fg: colors.primaryText,
          border: 'transparent',
        };
    }
  };

  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      disabled={isDisabled}
      onPress={onPress}
      style={({ pressed }) => {
        const p = getPalette(pressed);
        return [
          styles.base,
          {
            minHeight: minTouchTarget,
            borderRadius: radius.button,
            paddingHorizontal: spacing.lg,
            paddingVertical: spacing.sm + 2,
            backgroundColor: p.bg,
            borderColor: p.border,
            borderWidth: variant === 'outline' ? 1 : 0,
            opacity: isDisabled ? 0.55 : 1,
            alignSelf: fullWidth ? 'stretch' : 'flex-start',
          },
          style,
        ];
      }}
    >
      {({ pressed }) => {
        const { fg } = getPalette(pressed);
        return (
          <View style={styles.content}>
            {loading ? (
              <ActivityIndicator size="small" color={fg} />
            ) : (
              iconLeft && <Ionicons name={iconLeft} size={18} color={fg} />
            )}
            <Text
              style={[
                typography.bodyStrong,
                styles.label,
                { color: fg },
              ]}
            >
              {label}
            </Text>
            {!loading && iconRight && <Ionicons name={iconRight} size={18} color={fg} />}
          </View>
        );
      }}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    flexShrink: 1,
  },
  label: {
    textAlign: 'center',
    flexShrink: 1,
  },
});
