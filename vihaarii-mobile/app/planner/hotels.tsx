import React, { useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import { router } from 'expo-router';
import { Header, Screen } from '@/components/layout/Screen';
import { DemoBanner, EmptyState } from '@/components/feedback/StateViews';
import { HotelCard } from '@/components/travel/TravelCards';
import { Chip } from '@/components/ui';
import { IS_DEMO_MODE_ENABLED } from '@/repositories/mock';
import { useAppStore } from '@/stores/useAppStore';
import { useTheme } from '@/theme';

export default function HotelsComparisonScreen() {
  const { colors, spacing, typography } = useTheme();
  const options = useAppStore((s) => s.draft.hotelOptions);
  const selectedId = useAppStore((s) => s.draft.resultTrip?.selectedHotel?.id);
  const selectHotel = useAppStore((s) => s.selectHotelForDraft);

  const [sortBy, setSortBy] = useState<'price' | 'rating'>('price');
  const [breakfastOnly, setBreakfastOnly] = useState(false);

  const filtered = useMemo(() => {
    const base = breakfastOnly
      ? options.filter((h) => h.amenities.some((a) => a.toLowerCase().includes('breakfast')))
      : options;
    return [...base].sort((a, b) =>
      sortBy === 'price'
        ? a.totalPriceMinor - b.totalPriceMinor
        : (b.rating ?? -1) - (a.rating ?? -1)
    );
  }, [options, sortBy, breakfastOnly]);

  return (
    <Screen header={<Header title="Compare stays" subtitle="Nightly and total shown separately" showBack />}>
      {IS_DEMO_MODE_ENABLED && (
        <DemoBanner label="Demo stays only — missing tax or rating data is labeled unknown." />
      )}

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        <Chip label="Sort: Total price" selected={sortBy === 'price'} onPress={() => setSortBy('price')} />
        <Chip label="Sort: Rating" selected={sortBy === 'rating'} onPress={() => setSortBy('rating')} />
        <Chip
          label="Breakfast included"
          selected={breakfastOnly}
          onPress={() => setBreakfastOnly((v) => !v)}
        />
      </View>

      {filtered.length === 0 ? (
        <EmptyState
          icon="bed-outline"
          title="No matching stays"
          message="Adjust your amenity filter to view available demo stays."
          actionLabel="Clear filter"
          onAction={() => setBreakfastOnly(false)}
        />
      ) : (
        <View style={{ gap: spacing.md }}>
          {filtered.map((hotel) => (
            <HotelCard
              key={hotel.id}
              hotel={hotel}
              selected={hotel.id === selectedId}
              onSelect={() => {
                selectHotel(hotel);
                router.back();
              }}
            />
          ))}
        </View>
      )}

      <Text style={[typography.caption, { color: colors.textMuted, textAlign: 'center' }]}>
        Selecting a hotel updates your draft locally. No room is held or booked.
      </Text>
    </Screen>
  );
}
