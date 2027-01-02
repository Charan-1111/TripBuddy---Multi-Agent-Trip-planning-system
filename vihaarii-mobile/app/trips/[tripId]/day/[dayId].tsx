import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Header, Screen } from '@/components/layout/Screen';
import { EmptyState } from '@/components/feedback/StateViews';
import { ActivityCard } from '@/components/travel/TravelCards';
import { Button, SheetModal, TextField } from '@/components/ui';
import { useAppStore } from '@/stores/useAppStore';
import { useTheme } from '@/theme';
import { findDayConflicts, formatCalendarDate, timeToMinutes } from '@/utils/dates';
import { createLocalId } from '@/utils/id';

export default function TripDayScreen() {
  const { tripId, dayId } = useLocalSearchParams<{ tripId: string; dayId: string }>();
  const { colors, spacing, typography } = useTheme();
  const trip = useAppStore((s) => s.trips.find((t) => t.id === tripId));
  const toggleComplete = useAppStore((s) => s.toggleActivityComplete);
  const moveActivity = useAppStore((s) => s.moveActivity);
  const addActivity = useAppStore((s) => s.addActivityToDay);

  const day = trip?.days.find((d) => d.id === dayId);
  const [addOpen, setAddOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [startTime, setStartTime] = useState('14:00');
  const [endTime, setEndTime] = useState('15:30');
  const [locationName, setLocationName] = useState('');
  const [error, setError] = useState<string | null>(null);

  if (!trip || !day) {
    return (
      <Screen header={<Header title="Day plan" showBack />}>
        <EmptyState
          icon="calendar-outline"
          title="Day not found"
          message="Return to the trip overview to pick a valid day."
          actionLabel="Go back"
          onAction={() => router.back()}
        />
      </Screen>
    );
  }

  const conflicts = findDayConflicts(day.activities);
  const conflictIds = new Set(conflicts.flatMap((c) => [c.firstId, c.secondId]));

  const handleAdd = () => {
    const startMin = timeToMinutes(startTime);
    const endMin = timeToMinutes(endTime);
    if (!title.trim()) {
      setError('Enter an activity title.');
      return;
    }
    if (startMin === null || endMin === null || endMin <= startMin) {
      setError('End time must be after start time (HH:mm).');
      return;
    }
    addActivity(trip.id, day.id, {
      id: createLocalId('act'),
      title: title.trim(),
      category: 'culture',
      startTime,
      endTime,
      durationMinutes: endMin - startMin,
      locationName: locationName.trim() || undefined,
      currency: trip.currency,
      completed: false,
    });
    setTitle('');
    setLocationName('');
    setError(null);
    setAddOpen(false);
  };

  return (
    <Screen
      header={
        <Header
          title={`Day ${day.dayNumber} · ${formatCalendarDate(day.dateLocal, true)}`}
          subtitle={day.title}
          showBack
          rightAction={<Button label="Add" variant="ghost" onPress={() => setAddOpen(true)} />}
        />
      }
    >
      {day.summary && (
        <Text style={[typography.secondary, { color: colors.textMuted }]}>{day.summary}</Text>
      )}

      {day.activities.length === 0 ? (
        <EmptyState
          icon="add-circle-outline"
          title="No activities planned"
          message="Add a stop to build out this day."
          actionLabel="Add activity"
          onAction={() => setAddOpen(true)}
        />
      ) : (
        <View style={{ gap: spacing.md }}>
          {day.activities.map((activity, idx) => (
            <ActivityCard
              key={activity.id}
              activity={activity}
              hasConflict={conflictIds.has(activity.id)}
              onPress={() =>
                router.push(`/trips/${trip.id}/activity/${activity.id}?dayId=${day.id}`)
              }
              onToggleComplete={() => toggleComplete(trip.id, day.id, activity.id)}
              onMoveUp={
                idx > 0 ? () => moveActivity(trip.id, day.id, activity.id, 'up') : undefined
              }
              onMoveDown={
                idx < day.activities.length - 1
                  ? () => moveActivity(trip.id, day.id, activity.id, 'down')
                  : undefined
              }
            />
          ))}
        </View>
      )}

      <SheetModal visible={addOpen} title="Add activity" onClose={() => setAddOpen(false)}>
        <TextField label="Title" value={title} onChangeText={setTitle} placeholder="Evening tea house" />
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 1 }}>
            <TextField label="Start (HH:mm)" value={startTime} onChangeText={setStartTime} />
          </View>
          <View style={{ flex: 1 }}>
            <TextField label="End (HH:mm)" value={endTime} onChangeText={setEndTime} />
          </View>
        </View>
        <TextField label="Location (optional)" value={locationName} onChangeText={setLocationName} />
        {error && <Text style={[typography.caption, { color: colors.danger }]}>{error}</Text>}
        <Button label="Save activity" fullWidth onPress={handleAdd} />
      </SheetModal>
    </Screen>
  );
}
