import { Linking, Platform, Share } from 'react-native';
import * as Haptics from 'expo-haptics';
import * as Location from 'expo-location';
import * as Notifications from 'expo-notifications';
import type { Coordinates, Trip } from '@/models';
import { formatDateRange } from '@/utils/dates';

export type PermissionOutcome = 'granted' | 'denied' | 'unavailable';

export async function getForegroundLocationPermission(): Promise<PermissionOutcome> {
  if (Platform.OS === 'web') return 'unavailable';
  try {
    const res = await Location.getForegroundPermissionsAsync();
    return res.granted ? 'granted' : 'denied';
  } catch {
    return 'unavailable';
  }
}

export async function requestForegroundLocation(): Promise<{
  status: PermissionOutcome;
  coords?: Coordinates;
  message?: string;
}> {
  if (Platform.OS === 'web') {
    return { status: 'unavailable', message: 'Location is best supported on Android and iOS devices.' };
  }
  try {
    const perm = await Location.requestForegroundPermissionsAsync();
    if (!perm.granted) {
      return {
        status: 'denied',
        message: 'Location permission denied. You can still browse places by destination.',
      };
    }
    const pos = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    });
    // Never log precise coordinates.
    return {
      status: 'granted',
      coords: {
        latitude: pos.coords.latitude,
        longitude: pos.coords.longitude,
      },
    };
  } catch {
    return {
      status: 'unavailable',
      message: 'GPS unavailable right now. Browse the curated list instead.',
    };
  }
}

export async function requestLocalNotificationPermission(): Promise<PermissionOutcome> {
  if (Platform.OS === 'web') return 'unavailable';
  try {
    const existing = await Notifications.getPermissionsAsync();
    if (existing.granted) return 'granted';
    const asked = await Notifications.requestPermissionsAsync();
    return asked.granted ? 'granted' : 'denied';
  } catch {
    return 'unavailable';
  }
}

export async function scheduleActivityReminder({
  title,
  body,
  tripId,
  activityId,
  secondsFromNow = 10,
}: {
  title: string;
  body: string;
  tripId: string;
  activityId: string;
  secondsFromNow?: number;
}): Promise<string | undefined> {
  if (Platform.OS === 'web') return undefined;
  try {
    const perm = await requestLocalNotificationPermission();
    if (perm !== 'granted') return undefined;
    const id = await Notifications.scheduleNotificationAsync({
      content: {
        title,
        body,
        data: { tripId, activityId },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds: Math.max(2, secondsFromNow),
      },
    });
    return id;
  } catch {
    return undefined;
  }
}

export async function cancelScheduledReminder(notificationId?: string): Promise<void> {
  if (!notificationId || Platform.OS === 'web') return;
  try {
    await Notifications.cancelScheduledNotificationAsync(notificationId);
  } catch {
    // Ignore already-fired or unknown notification IDs.
  }
}

export function buildShareSummary(trip: Trip, includePrivateNotes = false): string {
  const lines = [
    `Vihaarii Trip Summary: ${trip.title}`,
    `${trip.destination} (${formatDateRange(trip.startDate, trip.endDate)})`,
    `Travelers: ${trip.adults} adult${trip.adults === 1 ? '' : 's'}${trip.children ? `, ${trip.children} child(ren)` : ''}`,
    '',
  ];
  for (const day of trip.days) {
    lines.push(`Day ${day.dayNumber} · ${day.dateLocal} — ${day.title}`);
    if (day.activities.length === 0) {
      lines.push('  • Open / flexible day');
    } else {
      for (const act of day.activities) {
        lines.push(`  • ${act.startTime}–${act.endTime}: ${act.title}${act.locationName ? ` (${act.locationName})` : ''}`);
      }
    }
    lines.push('');
  }
  if (includePrivateNotes && trip.privateNotes) {
    lines.push(`Private notes: ${trip.privateNotes}`);
  }
  if (trip.isDemo) {
    lines.push('(Generated with Vihaarii demo data)');
  }
  return lines.join('\n').trim();
}

export async function shareTripSummary(
  trip: Trip,
  includePrivateNotes = false
): Promise<'shared' | 'dismissed' | 'failed'> {
  try {
    const result = await Share.share({
      title: trip.title,
      message: buildShareSummary(trip, includePrivateNotes),
    });
    if (result.action === Share.sharedAction) return 'shared';
    return 'dismissed';
  } catch {
    return 'failed';
  }
}

export async function openExternalMaps(label: string, coords?: Coordinates, address?: string): Promise<boolean> {
  const query = coords
    ? `${coords.latitude},${coords.longitude}`
    : encodeURIComponent(address ?? label);
  const url =
    Platform.OS === 'ios'
      ? `maps:0,0?q=${encodeURIComponent(label)}@${query}`
      : `https://www.google.com/maps/search/?api=1&query=${query}`;
  try {
    const supported = await Linking.canOpenURL(url);
    if (!supported) return false;
    await Linking.openURL(url);
    return true;
  } catch {
    return false;
  }
}

export async function openAppSettings(): Promise<void> {
  try {
    await Linking.openSettings();
  } catch {
    // Ignore on platforms where settings cannot open.
  }
}

export function triggerLightHaptic(): void {
  if (Platform.OS === 'web') return;
  void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
}
