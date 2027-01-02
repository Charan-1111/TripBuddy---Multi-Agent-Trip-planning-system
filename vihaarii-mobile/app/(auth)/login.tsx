import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { router } from 'expo-router';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Header, Screen } from '@/components/layout/Screen';
import { DemoBanner, ErrorState } from '@/components/feedback/StateViews';
import { Button, TextField } from '@/components/ui';
import { authRepository, IS_DEMO_MODE_ENABLED } from '@/repositories/mock';
import { useAppStore } from '@/stores/useAppStore';
import { useTheme } from '@/theme';

const loginSchema = z.object({
  email: z.string().trim().min(1, 'Email is required').email('Enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

type LoginForm = z.infer<typeof loginSchema>;

export default function LoginScreen() {
  const { colors, spacing, typography } = useTheme();
  const scenario = useAppStore((s) => s.scenario);
  const setSession = useAppStore((s) => s.setSession);
  const setPendingEmail = useAppStore((s) => s.setPendingVerificationEmail);
  const onboardingDone = useAppStore((s) => s.onboardingDone);
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
    mode: 'onBlur',
    defaultValues: { email: 'aarav.demo@vihaarii.example', password: 'password123' },
  });

  const onSubmit = async (values: LoginForm) => {
    if (submitting) return;
    setSubmitting(true);
    setServerError(null);
    try {
      const res = await authRepository.login(values.email, values.password, scenario);
      if (res.status === 'pending') {
        setPendingEmail(res.email);
        router.push('/(auth)/verify-email');
        return;
      }
      await setSession(res.user);
      router.replace(onboardingDone ? '/(tabs)' : '/(onboarding)/travel-dna');
    } catch (err) {
      setServerError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Screen
      keyboardAvoiding
      header={<Header title="Sign in" showBack />}
      contentContainerStyle={{ gap: spacing.lg }}
    >
      {IS_DEMO_MODE_ENABLED && (
        <DemoBanner label="Tip: emails containing “pending” resume verification; “invalid” triggers an error." />
      )}
      {serverError && <ErrorState title="Sign-in failed" message={serverError} />}

      <View style={{ gap: spacing.md }}>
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
              textContentType="emailAddress"
              leftIcon="mail-outline"
              clearable
            />
          )}
        />
        <Controller
          control={control}
          name="password"
          render={({ field: { onChange, onBlur, value } }) => (
            <TextField
              label="Password"
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              error={errors.password?.message}
              isPassword
              autoComplete="password"
              textContentType="password"
              leftIcon="lock-closed-outline"
            />
          )}
        />
      </View>

      <Button
        label="Forgot password?"
        variant="ghost"
        onPress={() => router.push('/(auth)/forgot-password')}
      />

      <Button
        label={submitting ? 'Signing in...' : 'Sign in'}
        loading={submitting}
        fullWidth
        onPress={handleSubmit(onSubmit)}
      />

      <View style={{ alignItems: 'center', gap: 4 }}>
        <Text style={[typography.secondary, { color: colors.textMuted }]}>New to Vihaarii?</Text>
        <Button
          label="Create an account"
          variant="secondary"
          onPress={() => router.replace('/(auth)/register')}
        />
      </View>
    </Screen>
  );
}
