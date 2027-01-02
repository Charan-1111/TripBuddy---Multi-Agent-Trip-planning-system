import React from 'react';
import { Redirect } from 'expo-router';
import { useAppStore } from '@/stores/useAppStore';

export default function IndexGate() {
  const session = useAppStore((s) => s.session);
  const onboardingDone = useAppStore((s) => s.onboardingDone);

  if (!session) {
    return <Redirect href="/(auth)/welcome" />;
  }
  if (!onboardingDone) {
    return <Redirect href="/(onboarding)/travel-dna" />;
  }
  return <Redirect href="/(tabs)" />;
}
