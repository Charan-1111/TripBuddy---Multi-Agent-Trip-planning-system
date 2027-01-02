import React, { useState } from 'react';
import { router } from 'expo-router';
import { Header, Screen } from '@/components/layout/Screen';
import { EmptyState, ErrorState } from '@/components/feedback/StateViews';
import { Button, TextField } from '@/components/ui';

export default function ResetPasswordScreen() {
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const handleSave = () => {
    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }
    setError(null);
    // Passwords are never persisted or logged in fixtures.
    setPassword('');
    setConfirm('');
    setDone(true);
  };

  return (
    <Screen keyboardAvoiding header={<Header title="Reset password" showBack />}>
      {done ? (
        <EmptyState
          icon="checkmark-circle-outline"
          title="Password updated (demo)"
          message="Your simulated password reset succeeded. Sign in to continue."
          actionLabel="Return to Sign in"
          onAction={() => router.replace('/(auth)/login')}
        />
      ) : (
        <>
          {error && <ErrorState message={error} />}
          <TextField
            label="New password"
            hint="At least 8 characters"
            value={password}
            onChangeText={setPassword}
            isPassword
          />
          <TextField
            label="Confirm new password"
            value={confirm}
            onChangeText={setConfirm}
            isPassword
          />
          <Button label="Save new password" fullWidth onPress={handleSave} />
        </>
      )}
    </Screen>
  );
}
