import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Ionicons } from '@expo/vector-icons';
import { Header, Screen } from '@/components/layout/Screen';
import { DemoBanner, ErrorState } from '@/components/feedback/StateViews';
import { Button, TextField } from '@/components/ui';
import { authRepository, IS_DEMO_MODE_ENABLED } from '@/repositories/mock';
import { useAppStore } from '@/stores/useAppStore';
import { useTheme } from '@/theme';

const registerSchema = z
  .object({
    name: z.string().trim().min(2, 'Enter your full name'),
    email: z.string().trim().email('Enter a valid email address'),
    password: z.string().min(8, 'Use at least 8 characters'),
    confirmPassword: z.string(),
    acceptedTerms: z.boolean().refine((v) => v, 'Please accept the terms to continue'),
    marketingOptIn: z.boolean().optional(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

type RegisterForm = z.infer<typeof registerSchema>;

export default function RegisterScreen() {
  const { colors, spacing, typography } = useTheme();
  const scenario = useAppStore((s) => s.scenario);
  const setPendingEmail = useAppStore((s) => s.setPendingVerificationEmail);
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterForm>({
    resolver: zodResolver(registerSchema),
    mode: 'onBlur',
    defaultValues: {
      name: '',
      email: '',
      password: '',
      confirmPassword: '',
      acceptedTerms: false,
      marketingOptIn: false,
    },
  });

  const onSubmit = async (values: RegisterForm) => {
    if (submitting) return;
    setSubmitting(true);
    setServerError(null);
    try {
      const res = await authRepository.register(values.name, values.email, scenario);
      setPendingEmail(res.email);
      router.push('/(auth)/verify-email');
    } catch (err) {
      setServerError(err instanceof Error ? err.message : 'Unable to register.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Screen
      keyboardAvoiding
      header={<Header title="Create account" showBack />}
      contentContainerStyle={{ gap: spacing.md }}
    >
      {IS_DEMO_MODE_ENABLED && (
        <DemoBanner label="Simulated registration — no email is actually sent. Verification code is 123456." />
      )}
      {serverError && <ErrorState title="Could not create account" message={serverError} />}

      <Controller
        control={control}
        name="name"
        render={({ field: { onChange, onBlur, value } }) => (
          <TextField
            label="Full name"
            value={value}
            onChangeText={onChange}
            onBlur={onBlur}
            error={errors.name?.message}
            autoComplete="name"
            leftIcon="person-outline"
          />
        )}
      />
      <Controller
        control={control}
        name="email"
        render={({ field: { onChange, onBlur, value } }) => (
          <TextField
            label="Email"
            value={value}
            onChangeText={onChange}
            onBlur={onBlur}
            error={errors.email?.message}
            autoCapitalize="none"
            keyboardType="email-address"
            autoComplete="email"
            leftIcon="mail-outline"
          />
        )}
      />
      <Controller
        control={control}
        name="password"
        render={({ field: { onChange, onBlur, value } }) => (
          <TextField
            label="Password"
            hint="At least 8 characters"
            value={value}
            onChangeText={onChange}
            onBlur={onBlur}
            error={errors.password?.message}
            isPassword
            autoComplete="new-password"
            leftIcon="lock-closed-outline"
          />
        )}
      />
      <Controller
        control={control}
        name="confirmPassword"
        render={({ field: { onChange, onBlur, value } }) => (
          <TextField
            label="Confirm password"
            value={value}
            onChangeText={onChange}
            onBlur={onBlur}
            error={errors.confirmPassword?.message}
            isPassword
            leftIcon="lock-closed-outline"
          />
        )}
      />

      <Controller
        control={control}
        name="acceptedTerms"
        render={({ field: { onChange, value } }) => (
          <View style={{ gap: 4 }}>
            <Pressable
              accessibilityRole="checkbox"
              accessibilityState={{ checked: value }}
              onPress={() => onChange(!value)}
              style={styles.checkRow}
            >
              <Ionicons
                name={value ? 'checkbox' : 'square-outline'}
                size={22}
                color={value ? colors.primary : colors.textMuted}
              />
              <Text style={[typography.secondary, { color: colors.textSecondary, flex: 1 }]}>
                I agree to the Vihaarii demo terms and local-only data notice.
              </Text>
            </Pressable>
            {errors.acceptedTerms && (
              <Text style={[typography.caption, { color: colors.danger }]}>
                {errors.acceptedTerms.message}
              </Text>
            )}
          </View>
        )}
      />

      <Controller
        control={control}
        name="marketingOptIn"
        render={({ field: { onChange, value } }) => (
          <Pressable
            accessibilityRole="checkbox"
            accessibilityState={{ checked: Boolean(value) }}
            onPress={() => onChange(!value)}
            style={styles.checkRow}
          >
            <Ionicons
              name={value ? 'checkbox' : 'square-outline'}
              size={22}
              color={value ? colors.primary : colors.textMuted}
            />
            <Text style={[typography.secondary, { color: colors.textMuted, flex: 1 }]}>
              Send occasional travel inspiration tips (optional)
            </Text>
          </Pressable>
        )}
      />

      <Button
        label={submitting ? 'Creating account...' : 'Continue to verification'}
        loading={submitting}
        fullWidth
        onPress={handleSubmit(onSubmit)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  checkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 44,
  },
});
