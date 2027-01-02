import React, { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { Stack, router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '@/components/ui/Button';
import { useAppStore } from '@/stores/useAppStore';
import { ThemeProvider, useTheme } from '@/theme';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 1000 * 30,
    },
  },
});

export function ErrorBoundary({ error: _error, retry }: { error: Error; retry: () => void }) {
  return (
    <SafeAreaProvider>
      <View style={styles.errorContainer}>
        <Ionicons name="warning-outline" size={40} color="#B42318" />
        <Text style={styles.errorTitle}>Something interrupted Vihaarii</Text>
        <Text style={styles.errorMessage}>
          You can retry this screen or return home. No sensitive details are shown here.
        </Text>
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <Button label="Retry" onPress={retry} />
          <Button label="Go Home" variant="outline" onPress={() => router.replace('/(tabs)')} />
        </View>
      </View>
    </SafeAreaProvider>
  );
}

function RootNavigator() {
  const { isDark, colors } = useTheme();
  const hydrated = useAppStore((s) => s.hydrated);
  const hydrate = useAppStore((s) => s.hydrate);

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  if (!hydrated) {
    return (
      <View style={[styles.splash, { backgroundColor: colors.background }]}>
        <StatusBar style={isDark ? 'light' : 'dark'} />
        <View style={[styles.logoMark, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Ionicons name="compass" size={34} color={colors.accent} />
        </View>
        <Text style={[styles.brandText, { color: colors.primary }]}>vihaarii</Text>
        <ActivityIndicator size="small" color={colors.primary} style={{ marginTop: 12 }} />
      </View>
    );
  }

  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.background },
          animation: 'slide_from_right',
        }}
      >
        <Stack.Screen name="index" />
        <Stack.Screen name="(auth)" options={{ animation: 'fade' }} />
        <Stack.Screen name="(onboarding)/travel-dna" />
        <Stack.Screen name="(tabs)" options={{ animation: 'fade' }} />
        <Stack.Screen name="planner/requirements" />
        <Stack.Screen name="planner/budget" />
        <Stack.Screen name="planner/progress" />
        <Stack.Screen name="planner/results" />
        <Stack.Screen name="planner/flights" />
        <Stack.Screen name="planner/hotels" />
        <Stack.Screen name="destinations/[destinationId]" />
        <Stack.Screen name="places/[placeId]" />
        <Stack.Screen name="trips/[tripId]/index" />
        <Stack.Screen name="trips/[tripId]/day/[dayId]" />
        <Stack.Screen name="trips/[tripId]/activity/[activityId]" />
        <Stack.Screen name="trips/[tripId]/active" />
        <Stack.Screen name="trips/[tripId]/edit" />
        <Stack.Screen name="settings/notifications" />
        <Stack.Screen name="settings/downloads" />
        <Stack.Screen name="settings/privacy" />
        <Stack.Screen name="settings/appearance" />
        <Stack.Screen name="settings/help" />
        <Stack.Screen name="settings/gallery" />
        <Stack.Screen name="+not-found" />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  const themeMode = useAppStore((s) => s.themeMode);
  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider mode={themeMode}>
          <RootNavigator />
        </ThemeProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  splash: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  logoMark: {
    width: 72,
    height: 72,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandText: {
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: -0.8,
  },
  errorContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 12,
    backgroundColor: '#EEF9F1',
  },
  errorTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#12231B',
    textAlign: 'center',
  },
  errorMessage: {
    fontSize: 14,
    color: '#52635B',
    textAlign: 'center',
  },
});
