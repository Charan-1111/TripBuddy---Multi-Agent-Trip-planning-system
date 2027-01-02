import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Header, Screen } from '@/components/layout/Screen';
import { EmptyState, ErrorState } from '@/components/feedback/StateViews';
import { Button, Card, ConfirmDialog, TextField } from '@/components/ui';
import { openExternalMaps, scheduleActivityReminder, triggerLightHaptic } from '@/native';
import { useAppStore } from '@/stores/useAppStore';
import { useTheme } from '@/theme';
import { timeToMinutes } from '@/utils/dates';
import { createLocalId } from '@/utils/id';

export default function ActivityDetailScreen() {
  const { tripId, activityId, dayId: paramDayId } = useLocalSearchParams<{
    tripId: string;
    activityId: string;
    dayId?: string;
  }>();
  const { colors, typography } = useTheme();
  const trip = useAppStore((s) => s.trips.find((t) => t.id === tripId));
  const updateActivity = useAppStore((s) => s.updateActivity);
  const deleteActivity = useAppStore((s) => s.deleteActivity);
  const addReminder = useAppStore((s) => s.addReminder);

  const day =
    trip?.days.find((d) => d.id === paramDayId) ??
    trip?.days.find((d) => d.activities.some((a) => a.id === activityId));
  const activity = day?.activities.find((a) => a.id === activityId);

  const [title, setTitle] = useState(activity?.title ?? '');
  const [startTime, setStartTime] = useState(activity?.startTime ?? '09:00');
  const [endTime, setEndTime] = useState(activity?.endTime ?? '10:00');
  const [locationName, setLocationName] = useState(activity?.locationName ?? '');
  const [notes, setNotes] = useState(activity?.notes ?? '');
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  if (!trip || !day || !activity) {
    return (
      <Screen header={<Header title="Activity" showBack />}>
        <EmptyState
          icon="time-outline"
          title="Activity not found"
          message="This item may have been removed."
          actionLabel="Go back"
          onAction={() => router.back()}
        />
      </Screen>
    );
  }

  const handleSave = () => {
    const startMin = timeToMinutes(startTime);
    const endMin = timeToMinutes(endTime);
    if (!title.trim()) {
      setError('Title cannot be empty.');
      return;
    }
    if (startMin === null || endMin === null || endMin <= startMin) {
      setError('End time must be after start time (HH:mm format).');
      return;
    }
    setError(null);
    updateActivity(trip.id, day.id, {
      ...activity,
      title: title.trim(),
      startTime,
      endTime,
      durationMinutes: endMin - startMin,
      locationName: locationName.trim() || undefined,
      notes: notes.trim() || undefined,
    });
    triggerLightHaptic();
    setFeedback('Saved activity changes to your itinerary.');
  };

  const handleScheduleReminder = async () => {
    const notificationId = await scheduleActivityReminder({
      title: `Upcoming: ${activity.title}`,
      body: `${startTime} (${trip.timezone}) · ${trip.title}`,
      tripId: trip.id,
      activityId: activity.id,
      secondsFromNow: 10,
    });
    await addReminder({
      id: createLocalId('rem'),
      tripId: trip.id,
      tripTitle: trip.title,
      activityId: activity.id,
      activityTitle: activity.title,
      timezone: trip.timezone,
      scheduledForIso: new Date(Date.now() + 10_000).toISOString(),
      dateLocal: day.dateLocal,
      timeLocal: startTime,
      enabled: true,
      read: false,
      notificationId,
    });
    setFeedback(
      notificationId
        ? `Local reminder scheduled (${trip.timezone}).`
        : 'Saved to Reminders list (OS notifications unavailable on this platform).'
    );
  };

  return (
    <Screen keyboardAvoiding header={<Header title="Edit activity" subtitle={`Day ${day.dayNumber} · ${trip.timezone}`} showBack />}>
      {error && <ErrorState title="Check times" message={error} />}
      {feedback && (
        <Card variant="accent">
          <Text style={[typography.secondary, { color: colors.text }]}>{feedback}</Text>
        </Card>
      )}

      <TextField label="Activity title" value={title} onChangeText={setTitle} />
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{ flex: 1 }}>
          <TextField label="Start time (HH:mm)" value={startTime} onChangeText={setStartTime} />
        </View>
        <View style={{ flex: 1 }}>
          <TextField label="End time (HH:mm)" value={endTime} onChangeText={setEndTime} />
        </View>
      </View>
      <TextField label="Location" value={locationName} onChangeText={setLocationName} />
      <TextField label="Notes" value={notes} onChangeText={setNotes} multiline />

      <Button label="Save changes" fullWidth onPress={handleSave} />
      <Button
        label="Set local reminder"
        variant="secondary"
        fullWidth
        iconLeft="notifications-outline"
        onPress={handleScheduleReminder}
      />
      {(activity.coordinates || activity.address || activity.locationName) && (
        <Button
          label="Open directions"
          variant="outline"
          fullWidth
          iconLeft="navigate-outline"
          onPress={() =>
            void openExternalMaps(
              activity.title,
              activity.coordinates,
              activity.address ?? activity.locationName
            )
          }
        />
      )}
      <Button
        label="Remove activity"
        variant="destructive"
        fullWidth
        iconLeft="trash-outline"
        onPress={() => setConfirmDelete(true)}
      />

      <ConfirmDialog
        visible={confirmDelete}
        title="Remove activity?"
        message="This removes the activity and cancels any linked reminder."
        confirmLabel="Remove"
        destructive
        onCancel={() => setConfirmDelete(false)}
        onConfirm={async () => {
          setConfirmDelete(false);
          await deleteActivity(trip.id, day.id, activity.id);
          router.back();
        }}
      />
    </Screen>
  );
}
