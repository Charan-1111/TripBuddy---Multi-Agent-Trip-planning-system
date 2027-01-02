import React from 'react';
import { router } from 'expo-router';
import { Screen } from '@/components/layout/Screen';
import { EmptyState } from '@/components/feedback/StateViews';

export default function NotFoundScreen() {
  return (
    <Screen contentContainerStyle={{ justifyContent: 'center', flexGrow: 1 }}>
      <EmptyState
        icon="map-outline"
        title="We couldn't find that screen"
        message="The link may be invalid, expired, or point to a trip that is no longer stored on this device."
        actionLabel="Return to Home"
        onAction={() => router.replace('/(tabs)')}
      />
    </Screen>
  );
}
