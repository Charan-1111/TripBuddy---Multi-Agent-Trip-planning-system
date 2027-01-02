import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import type { ActivityItem, Destination, FlightOption, HotelOption, Place, Trip } from '@/models';
import { useTheme } from '@/theme';
import { formatMoney } from '@/utils/currency';
import { formatDateRange, formatDuration } from '@/utils/dates';
import { Badge, Card } from '../ui/Card';
import { IconButton } from '../ui/IconButton';

export function RemoteImage({
  uri,
  height,
  borderRadius = 10,
  fallbackIcon = 'image-outline',
  fallbackLabel,
}: {
  uri?: string;
  height: number;
  borderRadius?: number;
  fallbackIcon?: keyof typeof Ionicons.glyphMap;
  fallbackLabel?: string;
}) {
  const { colors, typography } = useTheme();
  const [failed, setFailed] = useState(false);

  if (!uri || failed) {
    return (
      <View
        style={[
          styles.imageFallback,
          { height, borderRadius, backgroundColor: colors.primarySoft },
        ]}
      >
        <Ionicons name={fallbackIcon} size={28} color={colors.primary} />
        {fallbackLabel && (
          <Text style={[typography.caption, { color: colors.primary }]}>{fallbackLabel}</Text>
        )}
      </View>
    );
  }

  return (
    <Image
      source={{ uri }}
      style={{ width: '100%', height, borderRadius }}
      contentFit="cover"
      transition={200}
      onError={() => setFailed(true)}
    />
  );
}

export function DestinationCard({
  destination,
  onPress,
  compact = false,
}: {
  destination: Destination;
  onPress: () => void;
  compact?: boolean;
}) {
  const { colors, typography, radius } = useTheme();
  return (
    <Card
      onPress={onPress}
      accessibilityLabel={`${destination.name}, ${destination.country}`}
      style={compact ? { width: 240, padding: 12 } : { padding: 12 }}
    >
      <RemoteImage
        uri={destination.imageUrl}
        height={compact ? 124 : 156}
        borderRadius={radius.input}
        fallbackLabel="Image unavailable"
      />
      <View style={{ gap: 4 }}>
        <View style={styles.rowBetween}>
          <Text style={[typography.bodyStrong, { color: colors.text, flex: 1 }]} numberOfLines={1}>
            {destination.name}
          </Text>
          <Text style={[typography.caption, { color: colors.textMuted }]}>
            {destination.country}
          </Text>
        </View>
        <Text style={[typography.secondary, { color: colors.textMuted }]} numberOfLines={2}>
          {destination.tagline}
        </Text>
        <View style={styles.chipWrap}>
          {destination.interests.slice(0, 3).map((tag) => (
            <Badge key={tag} label={tag} tone="primary" />
          ))}
          {destination.dailyBudgetMinor !== undefined && (
            <Badge
              label={`~${formatMoney(destination.dailyBudgetMinor, destination.currency, { showDecimals: false })}/day`}
              tone="neutral"
            />
          )}
        </View>
      </View>
    </Card>
  );
}

export function PlaceCard({
  place,
  onPress,
}: {
  place: Place;
  onPress: () => void;
}) {
  const { colors, typography } = useTheme();
  return (
    <Card onPress={onPress} accessibilityLabel={`${place.name} in ${place.neighborhood}`}>
      <View style={styles.rowBetween}>
        <View style={{ flex: 1, gap: 3 }}>
          <Text style={[typography.bodyStrong, { color: colors.text }]}>{place.name}</Text>
          <Text style={[typography.caption, { color: colors.textMuted }]}>
            {place.neighborhood} · {formatDuration(place.durationMinutes)}
          </Text>
        </View>
        <Badge label={place.category} tone="primary" />
      </View>
      <View style={styles.metaRow}>
        <Ionicons name="time-outline" size={14} color={colors.textMuted} />
        <Text style={[typography.caption, { color: colors.textMuted }]}>
          {place.openingHours ?? 'Hours unknown'}
        </Text>
        <Text style={[typography.caption, { color: colors.textMuted }]}>•</Text>
        <Text style={[typography.caption, { color: colors.textMuted }]}>
          {place.estimatedCostMinor === undefined
            ? 'Cost unknown'
            : place.estimatedCostMinor === 0
            ? 'Free entry'
            : formatMoney(place.estimatedCostMinor, place.currency, { showDecimals: false })}
        </Text>
      </View>
    </Card>
  );
}

export function TripCard({
  trip,
  downloaded = false,
  onPress,
  actionLabel,
}: {
  trip: Trip;
  downloaded?: boolean;
  onPress: () => void;
  actionLabel?: string;
}) {
  const { colors, typography, radius } = useTheme();
  const statusTone =
    trip.status === 'active'
      ? 'success'
      : trip.status === 'upcoming'
      ? 'primary'
      : trip.status === 'draft'
      ? 'warning'
      : 'neutral';

  return (
    <Card onPress={onPress} accessibilityLabel={`${trip.title}, ${trip.status}`}>
      <View style={styles.rowStart}>
        <View style={{ width: 72 }}>
          <RemoteImage uri={trip.coverImageUrl} height={72} borderRadius={radius.input} />
        </View>
        <View style={{ flex: 1, gap: 4 }}>
          <View style={styles.rowBetween}>
            <Text style={[typography.bodyStrong, { color: colors.text, flex: 1 }]} numberOfLines={1}>
              {trip.title}
            </Text>
          </View>
          <Text style={[typography.secondary, { color: colors.textMuted }]}>
            {formatDateRange(trip.startDate, trip.endDate)}
          </Text>
          <View style={styles.chipWrap}>
            <Badge label={trip.status} tone={statusTone} />
            <Badge
              label={`${trip.adults + trip.children} traveler${trip.adults + trip.children === 1 ? '' : 's'}`}
              tone="neutral"
              icon="people-outline"
            />
            {downloaded && <Badge label="Offline" tone="success" icon="cloud-done-outline" />}
            {trip.isPartial && <Badge label="Partial" tone="warning" icon="alert-circle-outline" />}
          </View>
        </View>
      </View>
      {actionLabel && (
        <View style={styles.rowBetween}>
          <Text style={[typography.caption, { color: colors.textMuted }]}>
            Budget: {formatMoney(trip.totalBudgetMinor, trip.currency, { showDecimals: false })}
          </Text>
          <Text style={[typography.secondaryStrong, { color: colors.primary }]}>
            {actionLabel} →
          </Text>
        </View>
      )}
    </Card>
  );
}

export function FlightCard({
  flight,
  selected = false,
  onSelect,
}: {
  flight: FlightOption;
  selected?: boolean;
  onSelect?: () => void;
}) {
  const { colors, typography } = useTheme();
  return (
    <Card
      onPress={onSelect}
      variant={selected ? 'accent' : 'surface'}
      style={selected ? { borderColor: colors.primary, borderWidth: 1.5 } : undefined}
    >
      <View style={styles.rowBetween}>
        <View style={{ flex: 1 }}>
          <Text style={[typography.bodyStrong, { color: colors.text }]}>{flight.airline}</Text>
          <Text style={[typography.caption, { color: colors.textMuted }]}>
            {flight.cabinClass} · {flight.quoteAgeLabel}
          </Text>
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <Text style={[typography.heading, { color: colors.primary }]}>
            {formatMoney(flight.totalPriceMinor, flight.currency, { showDecimals: false })}
          </Text>
          <Text style={[typography.caption, { color: colors.textMuted }]}>
            {flight.priceBasis === 'total_all_travelers' ? 'Total (all travelers)' : 'Per traveler'}
          </Text>
        </View>
      </View>

      <View style={styles.flightRoute}>
        <View>
          <Text style={[typography.bodyStrong, { color: colors.text }]}>
            {flight.departureTimeLocal}
          </Text>
          <Text style={[typography.caption, { color: colors.textMuted }]}>{flight.fromCode}</Text>
        </View>
        <View style={styles.flightLine}>
          <Text style={[typography.caption, { color: colors.textMuted }]}>
            {formatDuration(flight.durationMinutes)}
          </Text>
          <View style={[styles.dividerLine, { backgroundColor: colors.borderStrong }]} />
          <Text style={[typography.caption, { color: colors.textMuted }]}>
            {flight.stops === 0 ? 'Non-stop' : `${flight.stops} stop${flight.stops > 1 ? 's' : ''}`}
          </Text>
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <Text style={[typography.bodyStrong, { color: colors.text }]}>
            {flight.arrivalTimeLocal}
            {flight.overnightArrival ? ' +1' : ''}
          </Text>
          <Text style={[typography.caption, { color: colors.textMuted }]}>{flight.toCode}</Text>
        </View>
      </View>

      <View style={styles.chipWrap}>
        <Badge
          label={flight.baggageInfo ? `Baggage: ${flight.baggageInfo}` : 'Baggage info unknown'}
          tone={flight.baggageInfo ? 'neutral' : 'warning'}
          icon="briefcase-outline"
        />
        {flight.overnightArrival && <Badge label="Overnight arrival" tone="info" />}
        {flight.isStale && <Badge label="Quote may be stale" tone="warning" />}
        {selected && <Badge label="Demo selected" tone="success" icon="checkmark-circle" />}
      </View>
    </Card>
  );
}

export function HotelCard({
  hotel,
  selected = false,
  onSelect,
}: {
  hotel: HotelOption;
  selected?: boolean;
  onSelect?: () => void;
}) {
  const { colors, typography, radius } = useTheme();
  return (
    <Card
      onPress={onSelect}
      variant={selected ? 'accent' : 'surface'}
      style={selected ? { borderColor: colors.primary, borderWidth: 1.5 } : undefined}
    >
      <RemoteImage uri={hotel.imageUrl} height={128} borderRadius={radius.input} fallbackLabel="No hotel photo" />
      <View style={styles.rowBetween}>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={[typography.bodyStrong, { color: colors.text }]}>{hotel.name}</Text>
          <Text style={[typography.caption, { color: colors.textMuted }]}>
            {hotel.area} · {hotel.roomType}
          </Text>
        </View>
        {hotel.rating !== undefined ? (
          <Badge label={`${hotel.rating.toFixed(1)} ★`} tone="primary" />
        ) : (
          <Badge label="No rating" tone="neutral" />
        )}
      </View>

      <View style={styles.rowBetween}>
        <View>
          <Text style={[typography.caption, { color: colors.textMuted }]}>Nightly</Text>
          <Text style={[typography.bodyStrong, { color: colors.text }]}>
            {formatMoney(hotel.nightlyPriceMinor, hotel.currency, { showDecimals: false })}
          </Text>
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <Text style={[typography.caption, { color: colors.textMuted }]}>
            Total ({hotel.nights} nights)
          </Text>
          <Text style={[typography.heading, { color: colors.primary }]}>
            {formatMoney(hotel.totalPriceMinor, hotel.currency, { showDecimals: false })}
          </Text>
        </View>
      </View>

      <View style={styles.chipWrap}>
        <Badge
          label={
            hotel.taxesIncluded === undefined
              ? 'Taxes unknown'
              : hotel.taxesIncluded
              ? 'Taxes included'
              : 'Taxes excluded'
          }
          tone={hotel.taxesIncluded === undefined ? 'warning' : 'neutral'}
        />
        <Badge
          label={
            hotel.availabilityStatus === 'available'
              ? 'Available (demo)'
              : hotel.availabilityStatus === 'limited'
              ? 'Limited (demo)'
              : 'Unconfirmed'
          }
          tone={hotel.availabilityStatus === 'available' ? 'success' : 'warning'}
        />
        {selected && <Badge label="Demo selected" tone="success" icon="checkmark-circle" />}
      </View>
    </Card>
  );
}

export function ActivityCard({
  activity,
  onPress,
  onToggleComplete,
  onMoveUp,
  onMoveDown,
  hasConflict = false,
}: {
  activity: ActivityItem;
  onPress: () => void;
  onToggleComplete?: () => void;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
  hasConflict?: boolean;
}) {
  const { colors, typography } = useTheme();
  return (
    <Card
      onPress={onPress}
      style={[
        hasConflict ? { borderColor: colors.warning, borderWidth: 1.5 } : undefined,
        activity.completed ? { opacity: 0.72 } : undefined,
      ]}
    >
      <View style={styles.rowStart}>
        <View style={{ width: 58, gap: 2 }}>
          <Text style={[typography.secondaryStrong, { color: colors.primary }]}>
            {activity.startTime}
          </Text>
          <Text style={[typography.caption, { color: colors.textMuted }]}>
            {activity.endTime}
          </Text>
        </View>

        <View style={{ flex: 1, gap: 4 }}>
          <Text
            style={[
              typography.bodyStrong,
              {
                color: colors.text,
                textDecorationLine: activity.completed ? 'line-through' : 'none',
              },
            ]}
          >
            {activity.title}
          </Text>
          {activity.locationName && (
            <Text style={[typography.caption, { color: colors.textMuted }]}>
              {activity.locationName} · {formatDuration(activity.durationMinutes)}
            </Text>
          )}
          <View style={styles.chipWrap}>
            <Badge label={activity.category} tone="neutral" />
            {activity.estimatedCostMinor !== undefined && (
              <Badge
                label={
                  activity.estimatedCostMinor === 0
                    ? 'Free'
                    : formatMoney(activity.estimatedCostMinor, activity.currency, {
                        showDecimals: false,
                      })
                }
                tone="primary"
              />
            )}
            {hasConflict && (
              <Badge label="Time conflict" tone="warning" icon="alert-circle-outline" />
            )}
          </View>
        </View>

        <View style={{ flexDirection: 'column', alignItems: 'center' }}>
          {onToggleComplete && (
            <Pressable
              accessibilityRole="checkbox"
              accessibilityLabel={`Mark ${activity.title} as ${activity.completed ? 'incomplete' : 'complete'}`}
              accessibilityState={{ checked: activity.completed }}
              onPress={onToggleComplete}
              hitSlop={6}
              style={{ padding: 6 }}
            >
              <Ionicons
                name={activity.completed ? 'checkmark-circle' : 'ellipse-outline'}
                size={24}
                color={activity.completed ? colors.success : colors.borderStrong}
              />
            </Pressable>
          )}
          {(onMoveUp || onMoveDown) && (
            <View style={{ flexDirection: 'row' }}>
              {onMoveUp && (
                <IconButton
                  icon="chevron-up"
                  size={18}
                  accessibilityLabel={`Move ${activity.title} up`}
                  onPress={onMoveUp}
                />
              )}
              {onMoveDown && (
                <IconButton
                  icon="chevron-down"
                  size={18}
                  accessibilityLabel={`Move ${activity.title} down`}
                  onPress={onMoveDown}
                />
              )}
            </View>
          )}
        </View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  imageFallback: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  rowStart: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 2,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  flightRoute: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 4,
  },
  flightLine: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  dividerLine: {
    height: 1.5,
    width: '100%',
  },
});
