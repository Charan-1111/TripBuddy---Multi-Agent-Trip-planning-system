import React, { useState } from 'react';
import { Text } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Header, Screen } from '@/components/layout/Screen';
import { EmptyState } from '@/components/feedback/StateViews';
import { Button, TextField } from '@/components/ui';
import { useAppStore } from '@/stores/useAppStore';
import { useTheme } from '@/theme';

export default function EditTripScreen() {
  const { tripId } = useLocalSearchParams<{ tripId: string }>();
  const { colors, typography } = useTheme();
  const trip = useAppStore((s) => s.trips.find((t) => t.id === tripId));
  const updateTrip = useAppStore((s) => s.updateTrip);

  const [title, setTitle] = useState(trip?.title ?? '');
  const [notes, setNotes] = useState(trip?.notes ?? '');
  const [privateNotes, setPrivateNotes] = useState(trip?.privateNotes ?? '');

  if (!trip) {
    return (
      <Screen header={<Header title="Edit trip" showBack />}>
        <EmptyState
          icon="briefcase-outline"
          title="Trip not found"
          message="Unable to edit this trip."
          actionLabel="Go back"
          onAction={() => router.back()}
        />
      </Screen>
    );
  }

  return (
    <Screen keyboardAvoiding header={<Header title="Edit trip" showBack />}>
      <TextField label="Trip title" value={title} onChangeText={setTitle} />
      <TextField
        label="Shared notes"
        value={notes}
        onChangeText={setNotes}
        multiline
        hint="Included when sharing itinerary summaries."
      />
      <TextField
        label="Private notes"
        value={privateNotes}
        onChangeText={setPrivateNotes}
        multiline
        hint="Excluded from native sharing by default."
      />
      <Button
        label="Save trip details"
        fullWidth
        onPress={() => {
          updateTrip(trip.id, (t) => ({
            ...t,
            title: title.trim() || t.title,
            notes: notes.trim() || undefined,
            privateNotes: privateNotes.trim() || undefined,
          }));
          router.back();
        }}
      />
      <Text style={[typography.caption, { color: colors.textMuted }]}>
        Changes are saved locally on this device.
      </Text>
    </Screen>
  );
}
