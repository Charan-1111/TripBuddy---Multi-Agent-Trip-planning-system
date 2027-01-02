import React, { useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/theme';

export interface TextFieldProps extends TextInputProps {
  label: string;
  hint?: string;
  error?: string;
  clearable?: boolean;
  isPassword?: boolean;
  inputRef?: React.ComponentProps<typeof TextInput>['ref'];
  leftIcon?: keyof typeof Ionicons.glyphMap;
}

export function TextField({
  label,
  hint,
  error,
  clearable = false,
  isPassword = false,
  inputRef,
  leftIcon,
  value,
  onChangeText,
  onFocus,
  onBlur,
  style,
  multiline,
  ...rest
}: TextFieldProps) {
  const { colors, radius, spacing, typography, minTouchTarget } = useTheme();
  const [focused, setFocused] = useState(false);
  const [revealed, setRevealed] = useState(false);

  const borderColor = error
    ? colors.danger
    : focused
    ? colors.primary
    : colors.borderStrong;

  return (
    <View style={styles.wrapper}>
      <Text style={[typography.secondaryStrong, { color: colors.text }]}>{label}</Text>
      <View
        style={[
          styles.inputRow,
          {
            minHeight: multiline ? 96 : minTouchTarget,
            borderRadius: radius.input,
            borderColor,
            borderWidth: focused || error ? 1.5 : 1,
            backgroundColor: colors.surface,
            paddingHorizontal: spacing.md,
            alignItems: multiline ? 'flex-start' : 'center',
          },
        ]}
      >
        {leftIcon && (
          <Ionicons
            name={leftIcon}
            size={18}
            color={colors.textMuted}
            style={{ marginRight: spacing.sm, marginTop: multiline ? spacing.md : 0 }}
          />
        )}
        <TextInput
          ref={inputRef}
          value={value}
          onChangeText={onChangeText}
          secureTextEntry={isPassword && !revealed}
          placeholderTextColor={colors.textMuted}
          accessibilityLabel={label}
          accessibilityHint={error ?? hint}
          multiline={multiline}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          style={[
            typography.body,
            styles.input,
            {
              color: colors.text,
              paddingVertical: multiline ? spacing.md : spacing.sm,
              textAlignVertical: multiline ? 'top' : 'center',
            },
            style,
          ]}
          {...rest}
        />
        {clearable && !!value && !isPassword && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Clear ${label}`}
            onPress={() => onChangeText?.('')}
            hitSlop={8}
            style={styles.trailingIcon}
          >
            <Ionicons name="close-circle" size={18} color={colors.textMuted} />
          </Pressable>
        )}
        {isPassword && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={revealed ? 'Hide password' : 'Show password'}
            onPress={() => setRevealed((prev) => !prev)}
            hitSlop={8}
            style={styles.trailingIcon}
          >
            <Ionicons
              name={revealed ? 'eye-off-outline' : 'eye-outline'}
              size={20}
              color={colors.textMuted}
            />
          </Pressable>
        )}
      </View>
      {error ? (
        <Text
          accessibilityLiveRegion="polite"
          style={[typography.caption, { color: colors.danger }]}
        >
          {error}
        </Text>
      ) : hint ? (
        <Text style={[typography.caption, { color: colors.textMuted }]}>{hint}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: 6,
  },
  inputRow: {
    flexDirection: 'row',
  },
  input: {
    flex: 1,
    minWidth: 0,
  },
  trailingIcon: {
    padding: 4,
    marginLeft: 4,
  },
});
