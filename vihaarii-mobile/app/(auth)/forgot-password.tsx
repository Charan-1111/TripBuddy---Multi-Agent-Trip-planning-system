import React, { useState } from 'react';
import { router } from 'expo-router';
import { Header, Screen } from '@/components/layout/Screen';
import { EmptyState, ErrorState } from '@/components/feedback/StateViews';
import { Button, TextField } from '@/components/ui';
import { authRepository } from '@/repositories/mock';
import { useAppStore } from '@/stores/useAppStore';

export default function ForgotPasswordScreen() {
  const scenario = useAppStore((s) => s.scenario);
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!email.includes('@')) {
      setError('Enter a valid email address.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await authRepository.requestPasswordReset(email, scenario);
      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send reset request.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Screen keyboardAvoiding header={<Header title="Password recovery" showBack />}>
      {sent ? (
        <EmptyState
          icon="mail-open-outline"
          title="Check your inbox (simulated)"
          message="If an account matches that email, a reset link would be sent. You can preview the reset screen below."
          actionLabel="Open demo reset screen"
          onAction={() => router.push('/(auth)/reset-password')}
        />
      ) : (
        <>
          {error && <ErrorState message={error} />}
          <TextField
            label="Account email"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            leftIcon="mail-outline"
            hint="We show a neutral confirmation message to protect privacy."
          />
          <Button
            label={submitting ? 'Sending...' : 'Send reset instructions'}
            loading={submitting}
            fullWidth
            onPress={handleSubmit}
          />
          <Button label="Back to sign in" variant="ghost" onPress={() => router.back()} />
        </>
      )}
    </Screen>
  );
}
