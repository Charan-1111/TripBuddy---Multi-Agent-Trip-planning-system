import React, { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { router } from 'expo-router';
import { Header, Screen } from '@/components/layout/Screen';
import { DemoBanner, ErrorState } from '@/components/feedback/StateViews';
import { Button, TextField } from '@/components/ui';
import { DEMO_VERIFICATION_CODE } from '@/fixtures/data';
import { authRepository, IS_DEMO_MODE_ENABLED } from '@/repositories/mock';
import { useAppStore } from '@/stores/useAppStore';
import { useTheme } from '@/theme';
import { maskEmail } from '@/utils/dates';

export default function VerifyEmailScreen() {
  const { colors, spacing, typography } = useTheme();
  const pendingEmail = useAppStore((s) => s.pendingVerificationEmail) ?? 'aarav.demo@vihaarii.example';
  const scenario = useAppStore((s) => s.scenario);
  const setSession = useAppStore((s) => s.setSession);
  const setPendingEmail = useAppStore((s) => s.setPendingVerificationEmail);

  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [resendUntil, setResendUntil] = useState(() => Date.now() + 30_000);
  const [secondsLeft, setSecondsLeft] = useState(30);

  useEffect(() => {
    const id = setInterval(() => {
      const remaining = Math.max(0, Math.ceil((resendUntil - Date.now()) / 1000));
      setSecondsLeft(remaining);
    }, 500);
    return () => clearInterval(id);
  }, [resendUntil]);

  const handleVerify = async () => {
    if (submitting) return;
    if (!/^\d{6}$/.test(code.trim())) {
      setError('Enter the 6-digit verification code.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const user = await authRepository.verifyEmail(pendingEmail, code, scenario);
      await setSession(user);
      setPendingEmail(null);
      router.replace('/(onboarding)/travel-dna');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Verification failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Screen
      keyboardAvoiding
      header={<Header title="Verify email" showBack />}
      contentContainerStyle={{ gap: spacing.lg }}
    >
      {IS_DEMO_MODE_ENABLED && (
        <DemoBanner
          label={`Demo code: ${DEMO_VERIFICATION_CODE} (enter 000000 to test expired-code state).`}
        />
      )}

      <View style={{ gap: 6 }}>
        <Text style={[typography.body, { color: colors.text }]}>
          Enter the 6-digit code sent to
        </Text>
        <Text style={[typography.bodyStrong, { color: colors.primary }]}>
          {maskEmail(pendingEmail)}
        </Text>
      </View>

      {error && <ErrorState title="Verification error" message={error} />}

      <TextField
        label="Verification code"
        value={code}
        onChangeText={(t) => setCode(t.replace(/\D/g, '').slice(0, 6))}
        keyboardType="number-pad"
        autoComplete="one-time-code"
        textContentType="oneTimeCode"
        placeholder="123456"
        error={error ?? undefined}
      />

      <Button
        label={submitting ? 'Verifying...' : 'Verify & continue'}
        loading={submitting}
        fullWidth
        onPress={handleVerify}
      />

      <View style={{ flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
        <Button
          label={secondsLeft > 0 ? `Resend in ${secondsLeft}s` : 'Resend code'}
          variant="ghost"
          disabled={secondsLeft > 0}
          onPress={() => setResendUntil(Date.now() + 30_000)}
        />
        <Button
          label="Change email"
          variant="ghost"
          onPress={() => router.back()}
        />
      </View>
    </Screen>
  );
}
